import { HostError } from '../command/errors.ts';
import {
  type CheckoutIdentity,
  createOperation,
  type HostSelection,
  locateCheckouts,
  type Operation,
} from '../command/operation.ts';
import type { Config, Host } from '../config/core.ts';
import { sourcePlugin } from '../contract/check.ts';
import { type ExitCode, exits } from '../contract/contract.ts';
import type { Lifecycle, LifecycleNote } from '../daemon/lifecycle.ts';
import type { Hold, Slots } from '../daemon/slots.ts';
import { codexStopLine, stopKeptLine } from '../daemon/types.ts';
import {
  type Action,
  actionLabels,
  actionsOf,
  brokenLine,
  causeLabels,
  continueText,
  type FailureView,
} from '../failure/failure.ts';
import { versionFolderGone } from '../install/version-folder.ts';
import { childEnv } from '../process/process.ts';
import { readSetAside } from '../queue/set-aside.ts';
import type { Next } from '../resolver/lines.ts';
import { projectMissingKey, projectNeedsGh, services } from '../services/services.ts';
import { recordEvent } from '../state/events.ts';
import { createLockOwner, type Identity, isRecorded, issueLock, type LockOwner, lockHolder } from '../state/locks.ts';
import type { RepositoryLayout } from '../state/state.ts';
import { closeTerminal, requireTerminals, TerminalError } from '../terminal/terminal.ts';
import type { IssueKey } from '../tracker/key.ts';
import type { KeptTimelines } from '../tracker/tracker.ts';
import type { Level, Model } from '../workflow/effort.ts';
import {
  acceptanceLine,
  asUnattended,
  autoWork,
  type EpicWait,
  type SessionWork,
  type Step,
} from '../workflow/workflow.ts';
import { activities, createIo, detachRun, die, failedOf, type Io, type Options, perform } from './activities.ts';
import { transitionNotes } from './lifecycle.ts';
import { type Effect, type Event, initial, on, type RunFacts, type State, type Working } from './machine.ts';
import { type End, holdLine, isQuiet, noQuiet, pickIssue, pickOrder, quietAfter, skipText } from './pick.ts';
import type { RunRecord } from './record.ts';

export type Place = Readonly<{ main: string; top: string; common: string; state: RepositoryLayout; root: string }>;
export type RunInput =
  | Readonly<{
      kind: 'number';
      number: IssueKey;
      selection: HostSelection;
      effort: Level | null;
      model: Model | null;
      step?: Step;
    }>
  | Readonly<{ kind: 'auto'; number: IssueKey; selection: HostSelection }>
  | Readonly<{ kind: 'queue'; id: string; token: string; selection: HostSelection }>
  | Readonly<{ kind: 'resume'; number: IssueKey; selection: HostSelection }>
  | Readonly<{ kind: 'assist'; number: IssueKey; selection: HostSelection }>
  | Readonly<{ kind: 'accept'; number: IssueKey; selection: HostSelection; wait: EpicWait }>;
export type RunState =
  | 'starting'
  | 'running'
  | 'checking'
  | 'waiting'
  | 'exiting'
  | 'quota-wait'
  | 'slot-wait'
  | 'stopping'
  | 'ending'
  | 'taken-over'
  | 'finished';
export type Admission =
  | Readonly<{ ok: true; waits?: Readonly<{ working: number; max: number | null }> }>
  | Readonly<{ ok: false; line: string; code: ExitCode }>;
export type RunEnd = Readonly<{ kind: 'closed' | 'gate' | 'stopped' | 'detached'; code: ExitCode; reason: string }>;
export type RunHooks = Readonly<{
  ready?: () => Promise<void>;
  removed: () => void;
  fatal: () => void;
  unattended: () => boolean;
  chief: () => boolean;
}>;
export type RunView = Readonly<{
  issue: IssueKey | null;
  numbers: readonly IssueKey[] | null;
  step: SessionWork | null;
  host: Host | null;
  tab: string | null;
  state: RunState;
  changedMs: number;
  barrier: Identity | null;
  revision: string | null;
  terminal: string | null;
  turn: number | null;
  failure: FailureView | null;
  hold: Hold;
}>;
export interface RunHandle {
  readonly id: string;
  readonly input: RunInput;
  readonly admitted: Promise<Admission>;
  readonly done: Promise<RunEnd>;
  view(): RunView;
  halt(terminal: string): Promise<void>;
  resume(terminal: string | null): Promise<void>;
  fresh(terminal: string | null): Promise<void>;
  detach(): void;
}

export { barrierOf, removed } from './activities.ts';
export { unwatched } from './machine.ts';

export const staleLine = (n: IssueKey) =>
  `daemon: the card of #${n} is stale: its run has another session now; read the board again`;

export type Press = Readonly<{ refusal: string } | { refusal: null; failure: FailureView; terminal: string }>;

export function checkPress(n: IssueKey, view: RunView, terminal: string | null, action: Action): Press {
  const refuse = (refusal: string) => ({ refusal });
  if (action === 'fresh' && view.host === 'codex') return refuse(`daemon: ${codexStopLine}`);
  if (view.terminal === null || view.host === null || view.terminal !== terminal) return refuse(staleLine(n));
  if (view.state === 'stopping') return refuse(`daemon: #${n} is stopping; read the board again`);
  const { failure } = view;
  if (failure === null) return refuse(`daemon: #${n} has no failed session now; read the board again`);
  if (failure.retry !== null)
    return refuse(`daemon: #${n} waits for automatic retry ${failure.retry.index} of 2; read the board again`);
  if (actionsOf(failure.cause, view.host).includes(action)) return { refusal: null, failure, terminal: view.terminal };
  if (action === 'resume' && failure.cause === 'broken-session') return refuse(brokenLine(n, view.step ?? 'the step'));
  return refuse(`daemon: #${n}: ${causeLabels[failure.cause]} has no ${actionLabels[action]}; read the board again`);
}

export async function requireSetup(gh: boolean, main: string): Promise<void> {
  if (gh && projectNeedsGh(main) && !Bun.which('gh', { PATH: childEnv().PATH }))
    die('gh is not on PATH', exits.prerequisite);
  const keyless = gh ? projectMissingKey(main, process.env) : null;
  if (keyless !== null) die(keyless, exits.prerequisite);
  try {
    await requireTerminals();
  } catch (error) {
    if (!(error instanceof TerminalError)) throw error;
    die(error.message, error.code);
  }
}

type Filter = Options['filter'];
type Tabs = NonNullable<Options['tabs']>;
type Journal = Options['journal'];
type Started = Options & Readonly<{ from?: RunRecord }>;
type Settled = Readonly<{ end: RunEnd; started: boolean }>;

function handled<T>(work: Promise<T>): Promise<T> {
  work.catch(() => {});
  return work;
}

export function createRun(
  place: Place,
  input: RunInput,
  options: {
    hooks: RunHooks;
    locks?: LockOwner;
    journal: Journal;
    lifecycle: Lifecycle;
    slots: Slots;
    from?: RunRecord;
  },
): RunHandle {
  return begin(place, input, {
    hooks: options.hooks,
    slots: options.slots,
    locks: options.locks ?? createLockOwner(place.main),
    filter: { said: '', repeat: input.kind === 'auto' },
    journal: options.journal,
    lifecycle: options.lifecycle,
    from: options.from,
  }).handle;
}

type Entry = (state: State, event: Event, run: RunFacts) => Readonly<{ state: State; effects: readonly Effect[] }>;
const act = activities as Record<Working, (state: State, io: Io) => Promise<Event>>;
const table = on as Record<Working, Record<Event['kind'], Entry>>;

function holdOf(state: State, input: RunInput, label: RunState): Hold {
  if (input.kind === 'assist') return null;
  if (state.kind === 'preparing' || state.kind === 'opening') return { kind: 'admitted' };
  // A taken-over run keeps the slot of its session until a read of the session can classify it.
  if (state.kind === 'adopting' || state.kind === 'observing') return state.record.session && { kind: 'admitted' };
  if (state.kind === 'binding') return state.session?.live ? { kind: 'admitted' } : null;
  if (state.kind !== 'live') return null;
  return { kind: 'session', terminal: state.terminal, held: ['stopping', 'checking', 'exiting'].includes(label) };
}

function begin(place: Place, input: RunInput, options: Started): { handle: RunHandle; settled: Promise<Settled> } {
  const { from, lifecycle } = options;
  const io = createIo(place, input, options, from);
  const { id, admit, admitted } = io;
  const run: RunFacts = { input, shared: io.shared };
  const record = (notes: () => readonly LifecycleNote[]) => lifecycle.record({ run: id, issue: io.shown.issue }, notes);
  let state = initial(input, from);
  const drive = async (): Promise<Settled> => {
    let located = false;
    while (state.kind !== 'finished') {
      const previous = state;
      const entries = table[state.kind];
      let event: Event;
      try {
        if (!located) {
          located = true;
          io.checkout = options.checkout ?? (await locateCheckouts(process.cwd()));
        }
        event = await act[state.kind](state, io);
      } catch (error) {
        event = failedOf(io, error);
      }
      let ran = event;
      let dropped: Event['kind'] | null = null;
      let step: ReturnType<Entry>;
      try {
        step = entries[event.kind](state, event, run);
        for (const effect of step.effects) await perform(effect, io);
      } catch (error) {
        dropped = event.kind;
        ran = failedOf(io, error, event);
        step = entries.failed(state, ran, run);
        for (const effect of step.effects) await perform(effect, io);
      }
      state = step.state;
      record(() => transitionNotes(previous, ran, state, dropped));
    }
    if (!state.result.ok) throw state.result.error;
    return { end: state.result.end, started: state.result.started };
  };
  record(() => [
    { type: 'run.started', data: { kind: input.kind, numbers: io.shown.numbers, adopted: from !== undefined } },
  ]);
  const ended = handled(
    drive().then(
      ({ end, started }) => {
        io.mark('finished');
        record(() => [{ type: 'run.ended', data: { end: end.kind, code: end.code, reason: end.reason } }]);
        admit({ ok: false, line: io.told ?? end.reason, code: end.code });
        return { end, started };
      },
      (error: unknown) => {
        const reason = error instanceof Error ? error.message : String(error);
        state = { kind: 'finished', result: { ok: false, error } };
        io.mark('finished');
        record(() => [{ type: 'run.ended', data: { end: 'failed', code: exits.internal, reason } }]);
        admit({ ok: false, line: reason, code: exits.internal });
        throw error;
      },
    ),
  );
  const done = handled(ended.then((each) => each.end));
  const pressed = (terminal: string | null, action: Action) => {
    const view = io.shown;
    const n = view.issue;
    if (n === null) throw new HostError('daemon: this run has no issue now; read the board again', exits.prerequisite);
    const press = checkPress(n, view, terminal, action);
    if (press.refusal !== null) throw new HostError(press.refusal, exits.prerequisite);
    return { n, ...press };
  };
  const handle: RunHandle = {
    id,
    input,
    admitted,
    done,
    view: () => Object.freeze({ ...io.shown, hold: holdOf(state, input, io.shown.state) }),
    halt: (terminal) => io.requestStop(terminal),
    async resume(terminal) {
      const { n } = pressed(terminal, 'resume');
      const sent = await io.continueSession('press');
      if (sent === 'skipped')
        throw new HostError(`#${n}: the session works or shows a dialog; answer it in its tab`, exits.prerequisite);
      if (sent === 'unknown')
        throw new HostError(
          `#${n}: the daemon cannot confirm the send of ${continueText}; the text can be in the session: read the tab ${io.tab} before you press Resume again`,
          exits.blocked,
        );
    },
    async fresh(terminal) {
      const { n, terminal: id, failure } = pressed(terminal, 'fresh');
      const { cause, detail, error } = failure;
      await io.requestStop(id, { cause, detail, error });
      const end = await Promise.race([done, io.flagCleared().then(() => null)]);
      if (end === null) throw new HostError(`daemon: ${stopKeptLine(n)}`, exits.prerequisite);
      if (io.keepsLock) throw new HostError(end.reason, exits.prerequisite);
    },
    detach() {
      detachRun(io);
    },
  };
  return { handle, settled: ended };
}

const SLOT_RETRY_MS = 5_000;

const epicWaitOf = (next: Next | undefined): EpicWait | null =>
  next?.kind === 'stop' && next.reason === 'epic-waits'
    ? { why: next.why, closed: next.closed, total: next.total }
    : null;

export function autoLoop(
  place: Place,
  input: { selection: HostSelection },
  options: {
    hooks: RunHooks;
    active: () => boolean;
    signal: AbortSignal;
    launch: <T extends Readonly<{ handle: RunHandle }>>(start: () => T) => T;
    unattended: () => boolean;
    leaving?: () => void;
    ending: (why: End) => void;
    journal: Journal;
    lifecycle: Lifecycle;
    slots: Slots;
    adopted?: Promise<ExitCode>;
  },
): { admitted: Promise<Admission>; done: Promise<ExitCode> } {
  const { main, common, root } = place;
  const { hooks, signal } = options;
  const filter: Filter = { said: '', repeat: true };
  const locks = createLockOwner(main);
  let admit: (admission: Admission) => void = () => {};
  const admitted = new Promise<Admission>((done) => {
    admit = done;
  });
  const say = (message: string) => {
    if (message === filter.said) return false;
    filter.said = message;
    console.log(`daemon: ${message}`);
    return true;
  };
  const aborted = new Promise<null>((done) => {
    if (signal.aborted) done(null);
    else signal.addEventListener('abort', () => done(null), { once: true });
  });
  const running = () => !signal.aborted && options.active();
  const tabs: Tabs = { finished: '' };
  const live = new Set<Promise<void>>();
  let failure: ExitCode | null = null;
  let crash: { error: unknown } | null = null;
  let quiet = noQuiet;
  const picking = () => running() && failure === null && crash === null;
  const drain = async () => {
    while (live.size) await Promise.allSettled([...live]);
  };
  const pause = async (ms: number) => {
    const until = performance.now() + ms;
    while (picking() && performance.now() < until) await Bun.sleep(50);
  };
  const pickRun = (
    work: Extract<RunInput, { kind: 'auto' | 'accept' }>,
    checkout: CheckoutIdentity,
  ): Promise<boolean> => {
    let answer: (taken: boolean) => void = () => {};
    const answered = new Promise<boolean>((done) => {
      answer = done;
    });
    let refused = false;
    const slots: Slots = {
      ...options.slots,
      async reserve(id) {
        const taken = await options.slots.reserve(id);
        refused = !taken;
        answer(taken);
        return taken;
      },
    };
    const run = options.launch(() =>
      begin(place, work, {
        hooks: { removed: hooks.removed, fatal: hooks.fatal, unattended: hooks.unattended, chief: hooks.chief },
        locks: createLockOwner(main),
        filter: { said: '', repeat: true },
        checkout,
        tabs,
        journal: options.journal,
        lifecycle: options.lifecycle,
        slots,
      }),
    );
    const ended = run.settled.then(
      ({ end, started }) => {
        if (end.code !== exits.done && work.kind === 'auto') {
          if (failure === null) options.ending('run');
          failure ??= end.code;
        } else if (!refused && !started) quiet = quietAfter(quiet, work, performance.now());
        answer(false);
      },
      (error: unknown) => {
        if (crash === null) options.ending('error');
        crash ??= { error };
        answer(false);
      },
    );
    live.add(ended);
    void ended.finally(() => live.delete(ended));
    return answered;
  };
  const loop = async (): Promise<ExitCode> => {
    try {
      const checkout = await locateCheckouts(process.cwd());
      const fresh = () => createOperation(checkout, input.selection, 'main');
      let initial: Operation | undefined = await fresh();
      let pulled: number | undefined;
      const kept: KeptTimelines = new Map();
      await hooks.ready?.();
      const holder = await locks.take('auto');
      if (holder !== null) die(`auto mode of another daemon or its session has PID ${holder}`, exits.prerequisite);
      admit({ ok: true });
      if (options.adopted) {
        const code = await Promise.race([options.adopted, aborted]);
        if (code) {
          options.ending('run');
          return code;
        }
        initial = undefined;
      }
      do {
        while (picking()) {
          if (await versionFolderGone(root)) {
            hooks.removed();
            await aborted;
            await drain();
            options.leaving?.();
            return exits.done;
          }
          if (!picking()) break;
          if (performance.now() < quiet.all) {
            await pause(quiet.all - performance.now());
            continue;
          }
          if (!(await options.slots.free())) {
            say('no free slot; auto mode asks again each 5 seconds');
            await pause(SLOT_RETRY_MS);
            continue;
          }
          const current = initial ?? (await fresh());
          initial = undefined;
          const config = current.mainConfig as Config;
          if (options.unattended() && config.holdLanding === true) die(holdLine, exits.prerequisite);
          if (current.choice.kind === 'explicit' && (await sourcePlugin(current.host, main, root)) === null)
            await (await import('../plugin/policy.ts')).requireUpdatePolicy(current.host, main);
          const { nextIssue, nextOpen } = await import('../resolver/resolver.ts');
          const { lineOf } = await import('../resolver/lines.ts');
          const { tracker } = services(config, main, signal);
          if (pulled === undefined || performance.now() - pulled >= 60_000) {
            pulled = performance.now();
            await tracker.pull('daemon');
            process.stderr.write(tracker.stderr());
          }
          const { rows, stderr } = await nextOpen(current, 'batch', signal, kept);
          process.stderr.write(stderr);
          if (signal.aborted) break;
          let started = false;
          const aside =
            rows &&
            (await readSetAside(common).catch((error: unknown) =>
              error instanceof Error ? error : new Error(String(error)),
            ));
          if (aside instanceof Error) {
            const cause = aside.cause instanceof Error ? aside.cause.message : aside.message;
            say(`stop cannot read the set-aside record: ${cause}; auto mode asks again each 60 seconds`);
          } else if (rows && aside) {
            let latest: Next | undefined;
            const { pick, skipped } = await pickIssue(pickOrder(rows), {
              async passes({ number: key, next }) {
                const mode = asUnattended(config, hooks.unattended());
                if (autoWork(mode, next) === null || aside.has(key) || isQuiet(quiet, key, performance.now()))
                  return false;
                const wait = epicWaitOf(next);
                const line = wait ? acceptanceLine(key, wait) : lineOf(key, next);
                return !((await lockHolder(main, issueLock(key))) || (await isRecorded(common, key, line)));
              },
              blockers: (n) => tracker.blockers(n),
              async fresh(n) {
                const read = await nextIssue(n, current, signal);
                process.stderr.write(read.stderr);
                latest = read.next;
                return read.next;
              },
              running,
            });
            // No await may come between this check and `launch`, or a signal can miss the run.
            if (!running()) break;
            if (pick !== null) {
              if (isQuiet(quiet, pick, performance.now())) continue;
              if (skipped.length) say(skipText(skipped));
              const wait = epicWaitOf(latest);
              const picked = { number: pick, selection: input.selection };
              started = await pickRun(
                wait ? { kind: 'accept', ...picked, wait } : { kind: 'auto', ...picked },
                checkout,
              );
              if (!started) {
                await pause(SLOT_RETRY_MS);
                continue;
              }
            } else {
              const skips = skipped.length ? `${skipText(skipped)}; ` : '';
              say(`no auto step can start; ${skips}auto mode asks again each 60 seconds`);
            }
          } else {
            const line = `stop cannot read the open issues from ${tracker.name}`;
            if (say(line)) recordEvent({ name: 'issues-read', message: `daemon: ${line}` });
          }
          if (!started) await pause(60_000);
        }
        while (live.size && !picking()) await Bun.sleep(50);
      } while (picking());
      options.leaving?.();
      if (crash !== null) throw crash.error;
      return failure ?? exits.done;
    } catch (error) {
      if (error instanceof HostError) {
        if (error.message) console.error(error.message);
        admit({ ok: false, line: error.message, code: error.code });
        return error.code;
      }
      throw error;
    } finally {
      if (!signal.aborted) options.ending('error');
      await drain();
      options.leaving?.();
      const id = tabs.finished;
      tabs.finished = '';
      if (id) await closeTerminal(id);
      await locks.releaseAll();
    }
  };
  const done = handled(
    loop().then(
      (code) => {
        admit({ ok: false, line: '', code });
        return code;
      },
      (error: unknown) => {
        admit({ ok: false, line: error instanceof Error ? error.message : String(error), code: exits.internal });
        throw error;
      },
    ),
  );
  return { admitted, done };
}
