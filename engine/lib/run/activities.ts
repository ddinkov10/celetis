import { AsyncResource } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { constants } from 'node:os';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { z } from 'zod';
import { readAgentOrder, readWiredHosts } from '../agent/order.ts';
import { beginUsageAttempt, readUsage, recordUsage, type UsageState, type UsageTicket } from '../agent/usage.ts';
import {
  attemptModel,
  readFailedAttempt,
  recordAttemptEnd,
  recordAttemptStart,
  recordAttemptUse,
} from '../attempt/attempt.ts';
import { HostError } from '../command/errors.ts';
import { type CheckoutIdentity, createOperation, type HostSelection, type Operation } from '../command/operation.ts';
import type { AgentChoice, Config, Host } from '../config/core.ts';
import { requireContract, sessionPlugin, sourcePlugin } from '../contract/check.ts';
import { acceptHeader, type ExitCode, exits, passThrough, signalExit } from '../contract/contract.ts';
import type { Lifecycle } from '../daemon/lifecycle.ts';
import type { Slots } from '../daemon/slots.ts';
import { daemonArgv } from '../daemon/start.ts';
import { stopKeptLine } from '../daemon/types.ts';
import {
  actionsOf,
  brokenLine,
  continueText,
  type EndCause,
  type EndFacts,
  endCause,
  failureView,
  seriesOf,
} from '../failure/failure.ts';
import { hostAvailability } from '../host/host.ts';
import { canRun, hostAdapter, type Need, requireCan, writeSessionEnv } from '../host/hosts.ts';
import { acceptEpicPrompt, assistPrompt, interactiveHost } from '../host/interactive.ts';
import { hosts } from '../host/names.ts';
import type { SessionInput } from '../host/types.ts';
import type { ObservedUsage, UsageAttempt } from '../host/usage.ts';
import { versionFolderGone } from '../install/version-folder.ts';
import {
  controllingTerminal,
  daemonScript,
  processScript,
  processStart,
  processState,
  processTable,
  signalable,
  terminateChild,
} from '../process/identity.ts';
import { engineTabEnv } from '../process/process.ts';
import { sameStart } from '../process/start.ts';
import { openJob, sessionJobName } from '../process/windows.ts';
import { explicitHost, queueSchema, readQueue, requireQueueChoice, updateQueue } from '../queue/queue.ts';
import { clearAside, readSetAside, setAside } from '../queue/set-aside.ts';
import type { QueueEntry, QueueRecord } from '../queue/types.ts';
import { engineRevision } from '../release/release.ts';
import { requireWired } from '../setup/status.ts';
import type { Waiter, Why } from '../slot/slot.ts';
import { recordEvent } from '../state/events.ts';
import { addRecord, type Identity, issueLock, type LockClaim, type LockOwner, lockHolder } from '../state/locks.ts';
import { identityFields } from '../state/schemas.ts';
import { startFiles } from '../state/state.ts';
import {
  closeTerminal,
  exitGraceMs,
  inSequence,
  openTab,
  readTerminal,
  requestExit,
  sendText,
  TerminalError,
  terminalState,
  waitTerminal,
} from '../terminal/terminal.ts';
import type { TerminalStatus } from '../terminal/types.ts';
import type { IssueKey } from '../tracker/key.ts';
import { startPair } from '../workflow/effort.ts';
import {
  type Decision,
  type EpicWait,
  type Run,
  type SessionWork,
  type Step,
  sameResult,
  sessionChief,
  tabLabel,
} from '../workflow/workflow.ts';
import {
  type AttemptEnd,
  endOwnedAttempt,
  type OwnedSession,
  recordMembers,
  type StopEvidence,
} from './attempt-end.ts';
import type { Admission, Place, RunHooks, RunInput, RunState, RunView } from './engine.ts';
import {
  type Basis,
  type Effect,
  type Event,
  type EventOf,
  type Facts,
  type Flags,
  type Loop,
  type Own,
  type Seen,
  type SessionEnd,
  type SessionUsage,
  type StateOf,
  type Steered,
  unwatched,
  type Working,
} from './machine.ts';
import {
  archiveSession,
  permitHolds,
  type QuotaBlock,
  type QuotaRecovery,
  quotaWake,
  type RecoveryAuthority,
  RecoveryError,
  readRecovery,
  snapshotLane,
  updateRecovery,
  validateRecovery,
  withPrior,
} from './quota-recovery.ts';
import type { RunRecord } from './record.ts';
import {
  lastLine,
  observeSession,
  readSession,
  type SessionRecord,
  selectSavedSession,
  startLine,
  startupError,
  stepText,
  submitPrompt,
  writeSession,
} from './session.ts';
import {
  heldBy,
  removeStepEnd,
  type StepEndRecord,
  type StepEndState,
  type TurnKey,
  verdictOf,
  writeStepEnd,
} from './step-end.ts';

export const removed = 'the engine version of this daemon was removed after an update; start the daemon again';

const attentive: ReadonlySet<RunState> = new Set(['running', 'checking', 'waiting', 'exiting', 'stopping']);
const waitingReadMs = 60_000;
const idle: Record<TerminalStatus, boolean> = { idle: true, done: true, error: true, working: false, blocked: false };
export const die = (message: string, code: ExitCode): never => {
  throw new HostError(`daemon: ${message}`, code);
};

export function renewedHost(
  order: readonly Host[],
  wired: readonly Host[],
  step: Step,
  usage: UsageState,
  seen: NonNullable<RunRecord['wait']>['seen'],
): boolean {
  const eligible = order.filter((each) => canRun(each, { kind: 'step', step }) && wired.includes(each));
  return (
    !eligible.length ||
    eligible.some((each) => {
      const now = usage[each];
      const before = seen[each];
      return (
        now !== null &&
        now.block === null &&
        (before === null || now.ordinal !== before.ordinal || now.sequence !== before.sequence)
      );
    })
  );
}

let preflights: Promise<unknown> = Promise.resolve();
function preflight<T>(work: () => Promise<T>): Promise<T> {
  const next = preflights.then(work);
  preflights = next.catch(() => {});
  return next;
}

export type Options = Readonly<{
  hooks: RunHooks;
  locks: LockOwner;
  filter: { said: string; repeat: boolean };
  checkout?: CheckoutIdentity;
  tabs?: { finished: string };
  journal: (record: RunRecord) => Promise<void>;
  lifecycle: Lifecycle;
  slots: Slots;
}>;
type Live = Steered & Readonly<{ ended: Promise<number | null>; barrier: Identity; startedMs: number }>;
export type IssueHooks = {
  beforeStart?: (next: Run, host: Host) => Promise<void>;
  onWait?: (waitId: string, reason: string) => Promise<void>;
};

export const barrierFile = z.looseObject(identityFields);

function pidOf(source: string): Identity | null {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    return null;
  }
  const found = barrierFile.safeParse(value);
  return found.success ? { pid: found.data.pid, start: found.data.start } : null;
}

export async function barrierOf(source: string): Promise<Identity | null | 'unknown'> {
  const found = pidOf(source);
  if (found === null) return null;
  const { pid, start } = found;
  const state = await processState(pid, start);
  const script = state === 'gone' ? 'gone' : await processScript(pid, daemonScript);
  if (state === 'gone' || script === 'gone') return null;
  return state === 'runs' && script === 'runs' ? { pid, start } : 'unknown';
}

async function releasedLive(dir: string): Promise<boolean> {
  const files = startFiles(dir);
  if (!(await stat(files.go).catch(() => null))?.isFile()) return false;
  const source = await readFile(files.pid, 'utf8').catch(() => null);
  return source !== null && (await barrierOf(source)) !== null;
}

function steered(session: Facts): Steered & Readonly<{ barrier: Identity; startedMs: number }> {
  const { step, record, next, authority, choice, ticket, capture, owned, barrier, startedMs } = session;
  if (
    step === 'assist' ||
    step === 'accept-epic' ||
    !record ||
    !next ||
    !authority ||
    !choice ||
    !ticket ||
    !capture ||
    !owned ||
    !barrier ||
    startedMs === null
  )
    throw new Error('run record: the session of an issue run lacks its facts');
  return {
    ...session,
    step,
    record,
    next,
    authority,
    choice,
    ticket,
    capture,
    owned,
    barrier: { pid: barrier.pid, start: barrier.start },
    startedMs,
  };
}

type Sessions = Map<string, Readonly<{ host: Host; sessionId: string }>>;

function keepSession(
  sessions: Sessions,
  attempt: Readonly<{ id: string; host: Host; sessionId: string | null }> | undefined,
): void {
  if (!attempt || attempt.sessionId === null) return;
  sessions.set(attempt.id, { host: attempt.host, sessionId: attempt.sessionId });
}

export function createIo(place: Place, input: RunInput, options: Options, from: RunRecord | undefined) {
  const { main, top, common, state, root } = place;
  const { hooks, locks, filter } = options;
  const id = from?.id ?? randomUUID();
  let admit: (admission: Admission) => void = () => {};
  const admitted = new Promise<Admission>((done) => {
    admit = done;
  });
  let checkout: CheckoutIdentity;
  let operation: Operation;
  let initial: Operation | undefined;
  let selection: HostSelection = input.selection;
  let queue: QueueRecord | null = null;
  let queueIssue: IssueKey | null = null;
  let queueWritable = false;
  let storageFailed = false;
  let terminal = '';
  let tab = '';
  let unreleased = '';
  const tabs = options.tabs ?? { finished: '' };
  const detach = new AbortController();
  const halt = new AbortController();
  const quit = new AbortController();
  const halted = new Promise<null>((done) => halt.signal.addEventListener('abort', () => done(null), { once: true }));
  const rest = (ms: number) => pause(ms, undefined, { signal: halt.signal }).catch(() => {});
  let watcher: AbortController | undefined;
  let watching: Promise<void> | undefined;
  let stepEndIssue: IssueKey | undefined;
  let stepEndOwner: StepEndRecord['daemon'];
  let unremovable = false;
  let watchDir = '';
  const sessions: Sessions = new Map();
  let exitBegun = false;
  let shown: RunView = {
    issue: input.kind === 'queue' ? null : input.number,
    numbers: null,
    step: null,
    host: null,
    tab: null,
    state: 'starting',
    changedMs: Date.now(),
    barrier: null,
    revision: null,
    terminal: null,
    turn: null,
    failure: null,
    hold: null,
  };
  let stop: NonNullable<RunRecord['stop']> | null = from?.stop ?? null;
  let evidence: StopEvidence | null = null;
  let held: RunState = shown.state;
  let open = false;
  let claimed = false;
  let keepsLock = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const frame = new AsyncResource('run-io');
  let kept = Promise.withResolvers<void>();
  const mark = (next: RunState) => {
    if (stop) held = next;
    const label = stop && next !== 'ending' && next !== 'finished' ? 'stopping' : next;
    const before = shown.state;
    shown = {
      ...shown,
      state: label,
      changedMs: Date.now(),
      ...(attentive.has(label) ? {} : { terminal: null, turn: null }),
    };
    if (label !== before)
      options.lifecycle.record({ run: id, issue: shown.issue }, () => [
        { type: 'run.status', data: { from: before, to: label } },
      ]);
  };
  let told: string | null = null;
  const say = (message: string) => {
    if (filter.repeat && message === filter.said) return false;
    filter.said = message;
    told = `daemon: ${message}`;
    console.log(told);
    return true;
  };
  const stopped = () => {
    if (detach.signal.aborted) throw new HostError('', exits.prerequisite);
  };
  // A detach keeps the owner records for the next daemon.
  const handOff = () => !detach.signal.aborted;
  let fact: RunRecord | null = from ?? null;
  let self: Identity | undefined;
  const note = async (change: Partial<RunRecord> = {}) => {
    if (!self?.start) self = { pid: process.pid, start: await processStart(process.pid) };
    const { stop: _stop, ...next }: RunRecord = {
      ...(fact ?? {
        schema: 5,
        id,
        daemon: self,
        input,
        issue: input.kind === 'queue' ? null : input.number,
        lock: null,
        queue: input.kind === 'queue' ? { id: input.id } : null,
        request: null,
        loop: {
          first: input.kind === 'number' ? 'any' : 'gated',
          last: null,
          lastHost: 'claude',
          exitCode: 0,
          started: false,
          attempted: [],
          retrying: false,
          retryBlocked: false,
          finished: null,
        },
        wait: null,
        session: null,
      }),
      ...change,
      daemon: self,
      state: shown.state,
      changedMs: shown.changedMs,
    };
    fact = stop ? { ...next, stop } : next;
    await options.journal(fact);
  };
  const expire = () => {
    if (!stop || claimed || detach.signal.aborted) return;
    if (!open) {
      timer = setTimeout(expire, 250);
      return;
    }
    evidence?.job?.close();
    evidence = null;
    stop = null;
    kept.resolve();
    kept = Promise.withResolvers<void>();
    mark(held);
    if (shown.issue !== null) say(stopKeptLine(shown.issue));
    note().catch((error: unknown) => console.error((error as Error).message));
  };
  const arm = () => {
    clearTimeout(timer);
    if (stop) timer = setTimeout(frame.bind(expire), Math.max(0, stop.at + 60_000 - Date.now()));
  };
  const openStop = () => {
    open = true;
  };
  const claimStop = () => {
    open = false;
    if (stop) {
      claimed = true;
      clearTimeout(timer);
    }
    return stop;
  };
  // An open session window and the flag change together, so a Stop is either refused or ends the run as a Stop.
  const requestStop = async (id: string, fresh?: EndCause) => {
    if (stop) return;
    if (shown.state === 'slot-wait') {
      quit.abort();
      return;
    }
    if (!open) die(`#${shown.issue} has no session that runs now`, exits.prerequisite);
    stop = fresh ? { terminal: id, at: Date.now(), fresh } : { terminal: id, at: Date.now() };
    claimed = false;
    mark(shown.state);
    try {
      await note();
    } catch (error) {
      if (!claimed) {
        stop = null;
        mark(held);
      }
      throw error;
    }
    arm();
    const session = fact?.session;
    if (session?.owned && session.barrier && hostAdapter(session.owned.host).terminatesAfterGrace) {
      const owned = ownedOf(session.barrier);
      let members: StopEvidence['members'] = null;
      let job: StopEvidence['job'] = null;
      try {
        if (process.platform === 'win32') job = openJob(sessionJobName(session.owned.id, ''));
        else members = await recordMembers(session.owned.id, owned);
      } catch {}
      evidence = { members, job, closedAt: performance.now() };
    }
    await closeTerminal(id);
  };
  const takeEvidence = () => {
    const taken = evidence;
    evidence = null;
    return taken;
  };
  arm();
  const noteBarrier = async (barrier: Identity, startedMs: number, change: Partial<RunRecord> = {}) => {
    if (!fact?.session) return;
    const row = (await processTable())?.find((each) => each.pid === barrier.pid);
    await note({
      ...change,
      session: {
        ...fact.session,
        barrier: {
          ...barrier,
          shell: row ? row.ppid : null,
          tty: row && controllingTerminal(row.tty) ? row.tty : null,
        },
        startedMs,
      },
    });
  };
  const ownedOf = (barrier: Identity): OwnedSession => {
    const recorded = fact?.session?.barrier;
    const same = recorded?.pid === barrier.pid && sameStart(recorded.start, barrier.start);
    return {
      ...barrier,
      terminal,
      shell: same ? recorded.shell : null,
      tty: same ? recorded.tty : null,
      folder: same ? (fact?.session?.folder ?? null) : null,
    };
  };
  const removal = async (): Promise<never> => {
    hooks.removed();
    await halted;
    stopped();
    throw new HostError('', exits.prerequisite);
  };
  const saveQueue = async (change: Partial<QueueEntry>) => {
    stopped();
    if (queue === null || queueIssue === null) throw new HostError('daemon: queue: no submitted queue', exits.internal);
    const expected = queue;
    const number = queueIssue;
    try {
      queue = await updateQueue(
        main,
        async (current) => {
          if (!current || current.id !== expected.id || !current.entries.some((entry) => entry.number === number))
            throw new Error(`queue: the entry of #${number} changed; refresh the queue`);
          return {
            ...current,
            entries: current.entries.map((entry) => (entry.number === number ? { ...entry, ...change } : entry)),
          };
        },
        common,
        locks,
      );
    } catch (error) {
      storageFailed = true;
      throw new HostError(
        `daemon: queue: cannot save recovery state: ${(error as Error).message}; no further session will start. Repair access to the queue record, then use Try again.`,
        exits.blocked,
      );
    }
  };
  const fresh = () => createOperation(checkout, selection, 'main');
  const nextOperation = async () => {
    const current = initial ?? (await fresh());
    initial = undefined;
    return current;
  };
  const requireStart = async (n: IssueKey, host: Host, cwd: string, need: Need) => {
    requireCan(host, need, 'daemon');
    await requireWired(main, host, `daemon: #${n}`);
    await hostAdapter(host).checkHome();
    if ((await sourcePlugin(host, main, root)) === null) {
      const { requireUpdatePolicy } = await import('../plugin/policy.ts');
      await (await import('../update/lock.ts')).withPluginRead(host, async () => {
        await requireUpdatePolicy(host, cwd);
        if (cwd !== main) await requireUpdatePolicy(host, main);
      });
    }
    const availability = hostAvailability(host);
    if (!availability.available) throw new HostError(availability.cause, exits.prerequisite);
  };
  const nextOf = async (
    n: IssueKey,
    current: Operation,
    abort?: AbortSignal,
    permit?: Awaited<ReturnType<typeof validateRecovery>>,
  ) => {
    const { nextIssue } = await import('../resolver/resolver.ts');
    const { lineOf } = await import('../resolver/lines.ts');
    const keeps =
      permit && (async (lane: string) => lane === permit.lane && permitHolds(current.checkout.main as string, permit));
    const { next, decided, authority, linked, stderr } = await nextIssue(n, current, abort, keeps);
    process.stderr.write(stderr);
    return { next, decided, authority, linked, line: lineOf(n, next) };
  };
  const blockedText = (blocked: readonly QuotaBlock[]) =>
    blocked
      .map(
        (each) =>
          `${each.host}: ${each.reason} Reset: ${each.resetAt === null ? 'unknown' : new Date(each.resetAt).toISOString()}`,
      )
      .join('; ') || 'no included agent can start';
  const usageWarning = (n: IssueKey) => {
    let warned = false;
    return (error: unknown) => {
      if (!warned) console.error(`daemon: #${n} cannot record usage: ${(error as Error).message}`);
      warned = true;
    };
  };
  const observeUsage = async (
    n: IssueKey,
    ticket: UsageTicket,
    capture: string,
    warn: (error: unknown) => void,
  ): Promise<ObservedUsage | null> => {
    const saved = await readSession(main, n, common, locks).then(
      (record) => record.session_id,
      () => null,
    );
    if (saved === null || (ticket.attempt.sessionId !== null && ticket.attempt.sessionId !== saved)) return null;
    ticket.attempt.sessionId = saved;
    keepSession(sessions, ticket.attempt);
    const observed = await hostAdapter(ticket.attempt.host).readUsage(ticket.attempt, capture);
    await recordUsage(common, ticket, observed).catch(warn);
    return observed;
  };
  const watchUsage = async (
    n: IssueKey,
    ticket: UsageTicket,
    capture: string,
    abort: AbortSignal,
  ): Promise<ObservedUsage | null> => {
    const warn = usageWarning(n);
    while (!abort.aborted) {
      const observed = await observeUsage(n, ticket, capture, warn);
      if (observed?.observation.kind === 'blocked') return observed;
      await pause(2000, undefined, { signal: abort }).catch(() => {});
    }
    return null;
  };
  let watched: Readonly<{
    n: IssueKey;
    ticket: UsageTicket;
    capture: string;
    terminal: string;
    abort: AbortSignal;
    started: number;
  }> | null = null;
  const continueSession = async (kind: 'auto' | 'press'): Promise<'sent' | 'skipped' | 'unknown'> => {
    const at = watched;
    if (at === null) return 'skipped';
    const { attempt } = at.ticket;
    const adapter = hostAdapter(attempt.host);
    return inSequence(at.terminal, async () => {
      if (at.abort.aborted || stop !== null || exitBegun) return 'skipped';
      const { observations, retries } = await adapter.readFailures(attempt, at.capture);
      const series = seriesOf(observations, retries);
      const due = series.nextRetryAt !== null && Date.now() >= Math.max(series.nextRetryAt, at.started);
      if (retries === null || series.open === null || (kind === 'auto' && !due)) return 'skipped';
      if (
        kind === 'press' &&
        (series.nextRetryAt !== null ||
          series.cause === null ||
          !actionsOf(series.cause, attempt.host).includes('resume'))
      )
        return 'skipped';
      const view = await readTerminal(at.terminal, { signal: at.abort });
      if (view?.host !== attempt.host || view.status === null) return 'skipped';
      const entry = { answers: series.open.key, kind, at: Date.now() };
      const report = (result: 'sent' | 'skipped' | 'unknown') => {
        if (kind !== 'auto') return result;
        const index = series.automatic + 1;
        const line = {
          sent: `daemon: #${at.n} sent ${continueText} after a provider fault (automatic retry ${index} of 2)`,
          skipped: `daemon: #${at.n} skipped automatic retry ${index} of 2: the session is not at an ended turn; answer it in the tab ${tab}`,
          unknown: `daemon: #${at.n} cannot confirm automatic retry ${index} of 2; ${continueText} can be in the session in the tab ${tab}`,
        }[result];
        console.error(line);
        recordEvent({ name: 'provider-retry', message: line, issue: at.n });
        return result;
      };
      if (!idle[view.status]) {
        if (kind === 'auto') await adapter.recordRetry(attempt, at.capture, { ...entry, sent: 'skipped' });
        return report('skipped');
      }
      // The entry before the send keeps a crash between the two writes from typing the text again.
      await adapter.recordRetry(attempt, at.capture, { ...entry, sent: 'unknown' });
      const sent = await sendText(at.terminal, continueText).catch(() => 'unknown' as const);
      const result = sent === 'sent' || sent === 'unknown' ? sent : 'skipped';
      await adapter.recordRetry(attempt, at.capture, { ...entry, sent: result });
      return report(result);
    });
  };
  const watchFailure = async (
    n: IssueKey,
    ticket: UsageTicket,
    capture: string,
    id: string,
    abort: AbortSignal,
  ): Promise<void> => {
    const started = Date.now();
    const adapter = hostAdapter(ticket.attempt.host);
    const current = { n, ticket, capture, terminal: id, abort, started };
    watched = current;
    let warned = false;
    let damaged = false;
    try {
      while (!abort.aborted) {
        try {
          const { observations, retries } = await adapter.readFailures(ticket.attempt, capture);
          if (retries === null && !damaged)
            console.error(
              `daemon: #${n} cannot read retries.json in ${capture}: no automatic retry runs, and Resume types nothing; continue in the tab ${tab}`,
            );
          damaged ||= retries === null;
          const view = failureView(seriesOf(observations, retries), ticket.attempt.id, started);
          const failure = view && (stop !== null || exitBegun) ? { ...view, retry: null } : view;
          shown = { ...shown, failure };
          if (failure?.retry && Date.now() >= failure.retry.at) await continueSession('auto');
        } catch (error) {
          if (!warned) console.error(`daemon: #${n} cannot retry a provider fault: ${(error as Error).message}`);
          warned = true;
        }
        await pause(2000, undefined, { signal: abort }).catch(() => {});
      }
    } finally {
      if (watched === current) watched = null;
      shown = { ...shown, failure: null };
    }
  };
  const clearStepEnd = async () => {
    if (stepEndIssue === undefined || unremovable) return;
    try {
      await removeStepEnd(main, stepEndIssue);
    } catch (error) {
      console.error(`daemon: #${stepEndIssue} cannot remove step-end: ${(error as Error).message}`);
      console.error(
        `daemon: cannot revoke watcher ownership; the daemon stops. Exit the session in the tab ${tab} when ready.`,
      );
      unremovable = true;
      hooks.fatal();
    }
  };
  const publish = async (host: Host, state: StepEndState, turn: TurnKey | null) => {
    try {
      await writeStepEnd(main, stepEndIssue as IssueKey, { daemon: stepEndOwner, terminal, host, state, turn });
      mark(state);
      shown = { ...shown, turn: turn?.sequence ?? null };
      return true;
    } catch (error) {
      await clearStepEnd();
      const line = `daemon: #${stepEndIssue} cannot write step-end: ${(error as Error).message}`;
      console.error(line);
      recordEvent({ name: 'step-end-write', message: line, issue: stepEndIssue });
      return false;
    }
  };
  const sessionTurn = async (
    id: string,
    host: Host,
    startedMs: number,
    abort: AbortSignal,
  ): Promise<{ turn: TurnKey; idle: boolean } | null> => {
    const view = await readTerminal(terminal, { signal: abort });
    if (!view || view.host !== host || view.status === null || view.statusMs === null || view.statusMs < startedMs)
      return null;
    return { turn: { terminalId: terminal, sessionId: id, sequence: view.turn }, idle: idle[view.status] };
  };
  const sameTurn = (a: TurnKey | null, b: TurnKey | null) =>
    a !== null &&
    b !== null &&
    a.terminalId === b.terminalId &&
    a.sessionId === b.sessionId &&
    a.sequence === b.sequence;
  const endAtNewResult = async (
    n: IssueKey,
    host: Host,
    id: string,
    start: Decision,
    startedMs: number,
    ended: Promise<number | null>,
    barrier: Identity,
    abort: AbortSignal,
  ) => {
    const adapter = hostAdapter(host);
    let retained: TurnKey | null = null;
    let decidedMs = 0;
    let reported: string | null = null;
    let waitFailed = false;
    while (!abort.aborted) {
      const cause = await waitTerminal(terminal, 60, { signal: abort });
      if (abort.aborted) break;
      if (cause !== null && !waitFailed) {
        const line = `daemon: #${n} the step end cannot wait for the session: ${cause}; it reads the session each 5 seconds`;
        console.error(line);
        recordEvent({ name: 'step-end-wait', message: line, issue: n });
      }
      waitFailed = cause !== null;
      if (await versionFolderGone(root)) {
        await removal();
      }
      const observed = await sessionTurn(id, host, startedMs, abort);
      const turn = observed?.turn;
      if (observed && !observed.idle) {
        retained = null;
        if (!(await publish(host, 'checking', observed.turn))) return false;
      } else if (turn && sameTurn(turn, retained) && performance.now() - decidedMs < waitingReadMs) {
        // The verdict of this turn holds: only a change from outside the session can move it.
      } else if (turn) {
        if (!sameTurn(turn, retained) && !(await publish(host, 'checking', turn))) return false;
        const { next: first, line: firstLine } = await nextOf(n, await fresh(), abort);
        let changed = false;
        if (first.kind !== 'observed' && !sameResult(first, start)) {
          const { next: second } = await nextOf(n, await fresh(), abort);
          changed = second.kind !== 'observed' && sameResult(second, first);
        }
        const current = await sessionTurn(id, host, startedMs, abort);
        if (!current) {
          retained = null;
          await clearStepEnd();
        } else if (!current.idle || !sameTurn(turn, current.turn)) {
          retained = null;
          if (!(await publish(host, 'checking', current.turn))) return false;
          if (current.idle) continue;
        } else if (!abort.aborted) {
          const held = heldBy(first, reported);
          reported = held.path;
          if (held.report) {
            const line = `daemon: #${n} the step end waits: ${firstLine}`;
            console.error(line);
            recordEvent({ name: 'step-end-dirty', message: line, issue: n });
          }
          const verdict = verdictOf(first, changed);
          const requested =
            verdict === 'exiting'
              ? await inSequence(terminal, async () => {
                  if (abort.aborted) return null;
                  const again = await sessionTurn(id, host, startedMs, abort);
                  if (!again?.idle || !sameTurn(turn, again.turn)) return null;
                  if (!(await publish(host, 'exiting', turn))) return false;
                  exitBegun = true;
                  // hc send can return seconds after the delivery, while it waits for a turn to start.
                  const begun = performance.now();
                  if (await requestExit(terminal, host, abort)) return begun;
                  if (!abort.aborted) {
                    await publish(host, 'waiting', turn);
                    const line = `daemon: #${n} cannot request ${host} exit; the session stays open. Exit it in the tab ${tab} when ready.`;
                    console.error(line);
                    recordEvent({ name: 'exit-request', message: line, issue: n });
                  }
                  return false;
                })
              : null;
          if (requested === false) return false;
          if (requested !== null) {
            const mark = startFiles(watchDir).terminated;
            let settled = false;
            let after: ReturnType<typeof setTimeout> | undefined;
            const report = (name: string, line: string) => {
              console.error(line);
              recordEvent({ name, message: line, issue: n });
            };
            const signalHost = async () => {
              try {
                await writeFile(mark, '');
              } catch {
                return null;
              }
              const pid = await terminateChild(barrier, abort);
              if (pid === null) await rm(mark, { force: true }).catch(() => {});
              return pid;
            };
            const escalate = async () => {
              if (settled || abort.aborted) return;
              const pid = adapter.terminatesAfterGrace ? await signalHost() : null;
              if (pid === null) {
                if (!settled && !abort.aborted)
                  report(
                    'exit-timeout',
                    `daemon: #${n} ${host} did not exit within 10 seconds; the session stays open. Exit it in the tab ${tab} when ready.`,
                  );
                return;
              }
              report(
                'exit-signal',
                process.platform === 'win32'
                  ? `daemon: #${n} ${host} did not exit within 10 seconds; the daemon ended its host process (PID ${pid}).`
                  : `daemon: #${n} ${host} did not exit within 10 seconds; the daemon sent SIGTERM to its host process (PID ${pid}).`,
              );
              if (settled || abort.aborted) return;
              after = setTimeout(() => {
                if (abort.aborted) return;
                report(
                  'exit-timeout',
                  process.platform === 'win32'
                    ? `daemon: #${n} ${host} did not exit within 10 seconds after the end of its host process; the session stays open. Exit it in the tab ${tab} when ready.`
                    : `daemon: #${n} ${host} did not exit within 10 seconds after SIGTERM; the session stays open. Exit it in the tab ${tab} when ready.`,
                );
              }, exitGraceMs);
            };
            const timer = setTimeout(() => void escalate(), requested + exitGraceMs - performance.now());
            try {
              await Promise.race([ended, halted]);
            } finally {
              settled = true;
              clearTimeout(timer);
              clearTimeout(after);
            }
            return true;
          }
          if (verdict !== 'exiting' && !(await publish(host, verdict, turn))) return false;
          retained = verdict === 'waiting' ? turn : null;
          decidedMs = performance.now();
        }
      } else {
        retained = null;
        await clearStepEnd();
      }
      await pause(5000, undefined, { signal: abort }).catch(() => {});
    }
  };
  const endWhenDone = async (
    n: IssueKey,
    start: Run,
    record: SessionRecord,
    announced: string,
    startedMs: number,
    ended: Promise<number | null>,
    barrier: Identity,
    abort: AbortSignal,
  ) => {
    const startedAt = Math.floor(startedMs / 1000);
    const deadline = performance.now() + 60_000;
    const adapter = hostAdapter(record.host);
    let saved = false;
    let warned = false;
    while (!abort.aborted) {
      const claim = await adapter.claim(main, adapter.stepPrompt(record.step, n), announced, startedAt);
      const result = await observeSession(record, claim, startedAt, locks);
      if (result.kind === 'saved') {
        saved = true;
        break;
      }
      if (result.kind === 'refused') {
        await writeFile(startFiles(watchDir).error, '');
        await startupError(n, record.host, result, terminal, tab);
        return;
      }
      if (!warned && performance.now() >= deadline) {
        warned = true;
        console.error(
          `daemon: #${n} ${record.host} startup: no saved turn with a verified identity after 60 seconds; monitoring continues. Check setup prompts in the tab ${tab}.`,
        );
      }
      await Bun.sleep(1000);
    }
    if (!saved || abort.aborted) return false;
    const id = (await readSession(main, n, common, locks)).session_id ?? '';
    return endAtNewResult(n, record.host, id, start, startedMs, ended, barrier, abort);
  };
  const stepEndStopped = (n: IssueKey, abort: AbortSignal) => (error: unknown) => {
    const { message } = error as Error;
    if (message && !abort.aborted) {
      const line = `daemon: #${n} the step end stopped: ${message}; the session stays open. Exit it in the tab ${tab} when ready.`;
      console.error(line);
      recordEvent({ name: 'step-end-stopped', message: line, issue: n });
    }
    throw error;
  };
  const forgetTab = async (change: Partial<RunRecord>) =>
    note(change).catch((error: unknown) => console.error((error as Error).message));
  const closeFinished = async () => {
    const id = tabs.finished;
    tabs.finished = '';
    if (!id) return;
    await closeTerminal(id);
    if (fact?.loop.finished === id) await forgetTab({ loop: { ...fact.loop, finished: null } });
  };
  const closeUnreleased = async () => {
    const id = unreleased;
    unreleased = '';
    if (!id) return;
    await closeTerminal(id);
    if (fact?.session?.terminal === id) await forgetTab({ session: { ...fact.session, terminal: null } });
  };
  const closeTabs = async () => {
    await closeUnreleased();
    await closeFinished();
  };
  const sessionExit = async (dir: string, barrier: Identity): Promise<number | null> => {
    for (let polls = 0; !halt.signal.aborted; polls++) {
      // A signal probe starts no process, so `ps` runs only at each tenth poll and when the PID is gone.
      const due = process.platform === 'win32' || polls % 10 === 0 || !signalable(barrier.pid);
      if (due && (await processState(barrier.pid, barrier.start)) === 'gone') break;
      await rest(500);
    }
    const status = await readFile(startFiles(dir).status, 'utf8').catch(() => '');
    if (!/^\d+\n$/.test(status)) return null;
    const code = Number(status);
    if (code !== signalExit(constants.signals.SIGTERM)) return code;
    return (await stat(startFiles(dir).terminated).catch(() => null))?.isFile() ? exits.done : code;
  };
  const startSession = async (
    n: IssueKey,
    work: SessionWork,
    host: Host,
    args: string[],
    facts: Omit<Facts, 'folder' | 'terminal' | 'tab' | 'barrier' | 'revision' | 'startedMs'>,
    session: SessionInput,
    attempt = '-',
    recovery = false,
    opened: () => Promise<Partial<Facts>> = async () => ({}),
  ) => {
    keepSession(sessions, facts.owned);
    args = [...(await hostAdapter(host).pin(main)), ...args];
    const revision = await engineRevision(root);
    const dir = await mkdtemp(state.startPrefix);
    watchDir = dir;
    exitBegun = false;
    tab = tabLabel(n, work);
    shown = { ...shown, issue: n, step: work, host, tab, barrier: null, revision, terminal: null, turn: null };
    const unstarted = async () => {
      if (!detach.signal.aborted) return;
      await note({ session: null });
      stopped();
    };
    stopped();
    const opening: Facts = { ...facts, folder: dir, revision, terminal: null, tab, barrier: null, startedMs: null };
    await note({ session: opening });
    await unstarted();
    try {
      await writeSessionEnv(host, dir, session);
    } catch (error) {
      die(
        `#${n} cannot prepare the session environment: ${(error as Error).message}`,
        error instanceof HostError ? error.code : exits.blocked,
      );
    }
    try {
      terminal = await openTab({
        repository: { top, common },
        folder: main,
        name: tab,
        argv: daemonArgv(root, [
          '--session-start',
          dir,
          String(process.pid),
          host,
          attempt,
          recovery ? 'recovery' : work === 'assist' || work === 'accept-epic' ? 'assist' : '-',
          ...args,
        ]),
        env: engineTabEnv(),
        focus: false,
        keepShell: true,
      });
    } catch (error) {
      if (!(error instanceof TerminalError)) throw error;
      die(`#${n} cannot open the session tab: ${error.message}`, error.code);
    }
    unreleased = terminal;
    await unstarted();
    await note({ session: { ...opening, terminal } });
    const more = await opened();
    if (Object.keys(more).length) await note({ session: { ...opening, terminal, ...more } });
    await closeFinished();
    const waited = performance.now();
    let checked = waited;
    let warned = false;
    let barrier: Identity;
    for (;;) {
      stopped();
      const source = await readFile(startFiles(dir).pid, 'utf8').catch(() => null);
      const read = source === null ? 'unknown' : await barrierOf(source);
      if (read !== 'unknown') {
        barrier =
          read ??
          die(
            `#${n} ${host} startup: the start barrier record of the tab ${tab} is not valid; start the step again`,
            exits.blocked,
          );
        break;
      }
      const now = performance.now();
      if (now - checked >= 1000) {
        checked = now;
        if ((await terminalState(terminal)) === 'ended')
          die(
            process.platform === 'win32'
              ? `#${n} ${host} startup: the tab ${tab} ended before its start barrier reported; start the step again`
              : `#${n} ${host} startup: the tab ${tab} ended before its start barrier reported; check the login files of $SHELL, then start the step again`,
            exits.blocked,
          );
      }
      if (!warned && now - waited >= 60_000) {
        warned = true;
        console.error(
          process.platform === 'win32'
            ? `daemon: #${n} ${host} startup: the start barrier of the tab ${tab} did not report after 60 seconds; waiting continues. Read that tab.`
            : `daemon: #${n} ${host} startup: the start barrier of the tab ${tab} did not report after 60 seconds; waiting continues. Check the login files of $SHELL in that tab.`,
        );
      }
      await rest(250);
    }
    shown = { ...shown, barrier };
    await locks.registerSession(barrier.pid);
    stopped();
    return { ended: sessionExit(dir, barrier), barrier };
  };
  const releaseBarrier = async () => {
    stopped();
    await writeFile(startFiles(watchDir).go, '');
    unreleased = '';
    mark('running');
    shown = { ...shown, terminal };
  };
  const sessionEnd = async (ended: Promise<number | null>) => {
    const code = await Promise.race([ended, halted]);
    if (!detach.signal.aborted) return code;
    // The released barrier can still be waiting to read go in the start folder.
    watchDir = '';
    throw new HostError('', exits.prerequisite);
  };
  const queueHooks: IssueHooks = {
    beforeStart: (next, activeHost) =>
      saveQueue({
        state: 'running',
        current: next,
        last: next,
        reason: null,
        act: null,
        activeHost,
        waitId: null,
      }),
    onWait: (waitId, reason) =>
      saveQueue({
        state: 'quota-wait',
        activeHost: null,
        waitId,
        reason,
        act: 'Wait for the reset, or use Try again of this issue.',
      }),
  };
  const sessionPhase = async (session: Facts): Promise<'missing' | 'live' | 'ended'> => {
    for (;;) {
      stopped();
      const go = await stat(startFiles(session.folder).go).then(
        () => true,
        (error: NodeJS.ErrnoException) => (error.code === 'ENOENT' ? false : null),
      );
      if (go === false) return 'missing';
      if (go) {
        if (!session.barrier) throw new Error('run record: a released session has no start barrier');
        const { pid, start } = session.barrier;
        const state = await processState(pid, start);
        const script = state === 'gone' ? 'gone' : await processScript(pid, daemonScript);
        if (state === 'gone' || script === 'gone') return 'ended';
        if (state === 'runs' && script === 'runs') return 'live';
      }
      await rest(2000);
    }
  };
  const issueHooks = input.kind === 'queue' ? queueHooks : undefined;
  let recovery: QuotaRecovery | null = null;
  let daemon: Identity;
  const issueOf = (n: IssueKey, attempted: readonly Host[] = []) => {
    const issue = n;
    const hooks = issueHooks;
    const saveRecovery = async (
      authority: RecoveryAuthority,
      choice: AgentChoice,
      change: (current: QuotaRecovery) => QuotaRecovery,
    ) => {
      stopped();
      recovery = await updateRecovery(main, issue, (current) =>
        change(
          current ?? {
            schema: 4,
            id: randomUUID(),
            revision: 1,
            issue,
            authority,
            main,
            common,
            lane: null,
            choice,
            attempt: null,
            prior: [],
            daemon,
            lock: issueLock(issue),
            attempted: [],
            state: 'recovering',
            waitId: null,
            wake: null,
            blocked: [],
            nextResetAt: null,
          },
        ),
      );
    };
    const endRecovery = async () => {
      stopped();
      if (recovery) await updateRecovery(main, issue, () => null);
      recovery = null;
    };
    const waitQuota = async (
      authority: RecoveryAuthority,
      choice: AgentChoice,
      blocked: readonly QuotaBlock[],
      nextResetAt: number | null,
      kept: RunRecord['wait'] = null,
    ) => {
      admit({ ok: true });
      const waitId = kept?.waitId ?? randomUUID();
      if (!kept)
        await saveRecovery(authority, choice, (current) => ({
          ...current,
          state: 'waiting',
          waitId,
          wake: null,
          blocked: [...blocked],
          nextResetAt,
          attempted: [...attempted],
        }));
      mark('quota-wait');
      const deadline =
        nextResetAt === null ? 'no reset is known' : `the run waits until ${new Date(nextResetAt).toISOString()}`;
      const line = `#${n}: all default agents are limited (${blockedText(blocked)}); ${deadline}. Retry: celetis run retry ${n} ${waitId}`;
      say(line);
      if (!kept) {
        recordEvent({ name: 'quota-wait', message: `daemon: ${line}`, issue });
        await hooks?.onWait?.(waitId, line);
      }
      const snapshot = kept ? null : await readUsage(common);
      const seenOf = (host: Host) => {
        const each = snapshot?.[host];
        return each ? { ordinal: each.ordinal, sequence: each.sequence } : null;
      };
      const seen =
        kept?.seen ??
        (Object.fromEntries(hosts.map((host) => [host, seenOf(host)])) as NonNullable<RunRecord['wait']>['seen']);
      await note({ wait: { waitId, authority, choice, seen } });
      for (;;) {
        stopped();
        const current = await readRecovery(main, issue);
        if (!current || current.waitId !== waitId)
          throw new HostError(`daemon: #${n}: the quota wait record changed; start the run again`, exits.prerequisite);
        const usage = await readUsage(common);
        const renewed = renewedHost(
          (await readAgentOrder(main)).order,
          await readWiredHosts(main),
          authority.step,
          usage,
          seen,
        );
        const woke = quotaWake(current, Date.now()) ?? (renewed ? 'available' : null);
        if (woke) {
          await saveRecovery(authority, choice, (record) => ({ ...record, state: 'recovering', attempted: [] }));
          mark('starting');
          return woke;
        }
        await rest(1000);
      }
    };
    const endAttempt = async (s: Steered, barrier: Identity): Promise<AttemptEnd> => {
      await saveRecovery(s.authority, s.choice, (record) => ({
        ...record,
        attempt: { ...s.owned, sessionId: s.ticket.attempt.sessionId },
        state: 'recovering',
      }));
      return endOwnedAttempt(s.ticket.attempt, ownedOf(barrier));
    };
    return { saveRecovery, endRecovery, waitQuota, endAttempt };
  };
  return {
    place,
    input,
    id,
    hooks,
    locks,
    slots: options.slots,
    tabs,
    shared: options.tabs !== undefined,
    detach,
    halt,
    quit,
    rest,
    admitted,
    admit: (admission: Admission) => admit(admission),
    get checkout() {
      return checkout;
    },
    set checkout(value: CheckoutIdentity) {
      checkout = value;
    },
    get operation() {
      return operation;
    },
    set operation(value: Operation) {
      operation = value;
    },
    get initial() {
      return initial;
    },
    set initial(value: Operation | undefined) {
      initial = value;
    },
    get selection() {
      return selection;
    },
    set selection(value: HostSelection) {
      selection = value;
    },
    get queue() {
      return queue;
    },
    set queue(value: QueueRecord | null) {
      queue = value;
    },
    get queueIssue() {
      return queueIssue;
    },
    set queueIssue(value: IssueKey | null) {
      queueIssue = value;
    },
    get queueWritable() {
      return queueWritable;
    },
    set queueWritable(value: boolean) {
      queueWritable = value;
    },
    get storageFailed() {
      return storageFailed;
    },
    set storageFailed(value: boolean) {
      storageFailed = value;
    },
    get recovery() {
      return recovery;
    },
    set recovery(value: QuotaRecovery | null) {
      recovery = value;
    },
    get daemon() {
      return daemon;
    },
    set daemon(value: Identity) {
      daemon = value;
    },
    get terminal() {
      return terminal;
    },
    set terminal(value: string) {
      terminal = value;
    },
    get tab() {
      return tab;
    },
    set tab(value: string) {
      tab = value;
    },
    get shown() {
      return shown;
    },
    set shown(value: RunView) {
      shown = value;
    },
    get told() {
      return told;
    },
    set told(value: string | null) {
      told = value;
    },
    get stopping() {
      return stop !== null;
    },
    flagCleared: () => kept.promise,
    get keepsLock() {
      return keepsLock;
    },
    set keepsLock(value: boolean) {
      keepsLock = value;
    },
    get recorded() {
      return fact;
    },
    ledger: {
      sessions,
      get watchDir() {
        return watchDir;
      },
      set watchDir(value: string) {
        watchDir = value;
      },
      get unreleased() {
        return unreleased;
      },
      stepEnd: {
        get issue() {
          return stepEndIssue;
        },
        set issue(value: IssueKey | undefined) {
          stepEndIssue = value;
        },
        get owner() {
          return stepEndOwner;
        },
        set owner(value: StepEndRecord['daemon']) {
          stepEndOwner = value;
        },
        get unremovable() {
          return unremovable;
        },
      },
      watch: {
        get watcher() {
          return watcher;
        },
        set watcher(value: AbortController | undefined) {
          watcher = value;
        },
        get watching() {
          return watching;
        },
        set watching(value: Promise<void> | undefined) {
          watching = value;
        },
      },
    },
    issueHooks,
    issueOf,
    mark,
    openStop,
    claimStop,
    requestStop,
    takeEvidence,
    ownedOf,
    say,
    stopped,
    handOff,
    note,
    noteBarrier,
    removal,
    saveQueue,
    fresh,
    nextOperation,
    requireStart,
    nextOf,
    usageWarning,
    observeUsage,
    watchUsage,
    continueSession,
    watchFailure,
    clearStepEnd,
    publish,
    endWhenDone: (...args: Parameters<typeof endWhenDone>) =>
      endWhenDone(...args).catch(stepEndStopped(args[0], args[7])),
    endAtNewResult: (...args: Parameters<typeof endAtNewResult>) =>
      endAtNewResult(...args).catch(stepEndStopped(args[0], args[7])),
    closeUnreleased,
    closeTabs,
    sessionExit,
    startSession,
    releaseBarrier,
    sessionEnd,
    sessionPhase,
  };
}

export type Io = ReturnType<typeof createIo>;
export type Activities = { [S in Working]: (state: StateOf<S>, io: Io) => Promise<EventOf<Own[S]>> };

const flagsOf = (io: Io): Flags => ({
  detached: io.detach.signal.aborted,
  queueWritable: io.queueWritable,
  storageFailed: io.storageFailed,
});
const basisOf = (queue: QueueRecord | null, n: IssueKey | null): Basis => ({
  lastHost: explicitHost(queue?.choice) ?? 'claude',
  last: queue?.entries.find((entry) => entry.number === n)?.last ?? null,
});
type ResumeFailed = Extract<SessionEnd, { scope: 'unwatched' }>['failed'];
const unwatchedEnded = (
  code: number | null,
  attempt: string | null,
  failed: ResumeFailed,
  unmoved: boolean,
): EventOf<'session-ended'> => ({
  kind: 'session-ended',
  code,
  end: { scope: 'unwatched', passed: code === null ? exits.blocked : passThrough(code), attempt, failed, unmoved },
});
const usageOf = (session: Facts): SessionUsage | null =>
  session.ticket === null || session.capture === null ? null : { ticket: session.ticket, capture: session.capture };

const waitsStill = (next: Decision | Readonly<{ kind: 'observed' }>, wait: EpicWait) =>
  next.kind !== 'observed' && sameResult(next, { kind: 'stop', reason: 'epic-waits', ...wait });

async function epicUnmoved(io: Io, n: IssueKey): Promise<boolean> {
  if (io.input.kind !== 'accept') return false;
  try {
    const { readDecision } = await import('../resolver/resolver.ts');
    const { next, stderr } = await readDecision(n, await io.fresh());
    process.stderr.write(stderr);
    return next.kind === 'observed' || waitsStill(next, io.input.wait);
  } catch (error) {
    console.error(`daemon: #${n} cannot read the result of the acceptance: ${(error as Error).message}`);
    return true;
  }
}

async function resumeFailure(
  io: Io,
  n: IssueKey,
  work: SessionWork,
  code: number | null,
  terminal: string,
  usage: SessionUsage | null,
): Promise<ResumeFailed> {
  if (usage === null) return null;
  try {
    const { attempt } = usage.ticket;
    const { observations, retries } = await hostAdapter(attempt.host).readFailures(attempt, usage.capture);
    const { open } = seriesOf(observations, retries);
    if (open === null && code === exits.done) return null;
    const { next, line } = await io.nextOf(n, await io.fresh(), io.halt.signal);
    if (next.kind !== 'run' || next.step !== work) return null;
    const shown = open === null ? await lastLine(terminal) : null;
    const failed = endCause({ host: attempt.host, saved: true, code, open, lastLine: shown });
    return failed && { ...failed, line };
  } catch (error) {
    console.error(`daemon: #${n} cannot read the end of the resumed session: ${(error as Error).message}`);
    return null;
  }
}

async function daemonOf(): Promise<Identity> {
  return { pid: process.pid, start: await processStart(process.pid) };
}

async function sessionEnded(
  io: Io,
  issue: IssueKey,
  session: Steered,
  code: number | null,
  terminal: string,
  shown: string | null = null,
): Promise<EventOf<'session-ended'>> {
  const { main, common } = io.place;
  const saved = (await readSession(main, issue, common, io.locks)).session_id !== null;
  const reported = !saved && Boolean(await stat(startFiles(io.ledger.watchDir).error).catch(() => null));
  const { observations, retries } = await hostAdapter(session.host).readFailures(
    session.ticket.attempt,
    session.capture,
  );
  const { open } = seriesOf(observations, retries);
  const uses = !saved || (open === null && code !== exits.done);
  const facts: EndFacts = {
    host: session.host,
    saved,
    code,
    open,
    lastLine: shown ?? (uses ? await lastLine(terminal) : null),
  };
  return { kind: 'session-ended', code, end: { scope: 'issue', session, saved, reported, facts, at: Date.now() } };
}

function blocked(
  io: Io,
  s: Steered,
  reason: string,
  ownership: AttemptEnd,
  ended: Readonly<{ code: number | null }> | null,
): EventOf<'usage-blocked'> {
  const detached = io.detach.signal.aborted;
  // The next daemon proves this session end again from the start folder and the run record.
  if (detached) io.ledger.watchDir = '';
  return { kind: 'usage-blocked', session: s, reason, ownership, detached, resume: resumeOf(s), ended };
}

function resumeOf(s: Steered): string {
  const sessionId = s.ticket.attempt.sessionId ?? '';
  const args = hostAdapter(s.record.host).resumeArguments({ ...s.record, session_id: sessionId }, null, null);
  return `${s.host} ${args.join(' ')}`;
}

type Stop = NonNullable<RunRecord['stop']>;
type Halt = EventOf<'halted'> | EventOf<'freshened'>;
const haltOf = (stop: Stop, end: Omit<EventOf<'halted'>, 'kind'>): Halt =>
  stop.fresh ? { kind: 'freshened', ...end, failed: stop.fresh } : { kind: 'halted', ...end };

async function halting(io: Io, s: Steered, barrier: Identity, tab: string, stop: Stop): Promise<Halt> {
  const ownership = await endOwnedAttempt(s.ticket.attempt, io.ownedOf(barrier), io.takeEvidence());
  return haltOf(stop, { ownership, host: s.host, tab, resume: resumeOf(s), attempt: s.owned.id });
}

async function haltingUnwatched(io: Io, barrier: Identity, n: IssueKey, stop: Stop): Promise<Halt> {
  const session = io.recorded?.session;
  if (!session) throw new Error('run record: an unwatched run has no session');
  const { host, record, owned, tab } = session;
  const resume = record
    ? `${host} ${hostAdapter(host)
        .resumeArguments({ ...record, session_id: record.session_id ?? '' }, null, null)
        .join(' ')}`
    : `celetis --agent ${host} ${session.step === 'accept-epic' ? 'accept-epic' : 'assist'} ${n}`;
  const ownership: AttemptEnd = owned
    ? await endOwnedAttempt({ ...owned, main: io.place.main }, io.ownedOf(barrier), io.takeEvidence())
    : { kind: 'unverified', reason: 'the session has no attempt marker', running: [], signalled: [] };
  return haltOf(stop, { ownership, host, tab, resume, attempt: owned?.id ?? null });
}

async function starting(_at: StateOf<'starting'>, io: Io): Promise<EventOf<Own['starting']>> {
  const { input, checkout, selection, locks, hooks, stopped, note, fresh, saveQueue } = io;
  const { main, common } = io.place;
  if (input.kind === 'queue') {
    const claim = input;
    io.operation = await createOperation(checkout, selection, 'main');
    stopped();
    let entry: QueueEntry | undefined;
    io.queue = await updateQueue(
      main,
      async (current) => {
        stopped();
        entry = current?.id === claim.id ? current.entries.find((one) => one.launch?.token === claim.token) : undefined;
        if (!current || !entry)
          throw new HostError('queue: stale launch token; no session started', exits.prerequisite);
        if (!current.choice) throw new HostError('queue: no recorded agent choice', exits.prerequisite);
        requireQueueChoice(current.choice, io.operation.choice);
        if (await lockHolder(main, issueLock(entry.number)))
          throw new HostError('queue: a run or its foreground still owns this work', exits.prerequisite);
        return current;
      },
      common,
      locks,
    );
    const { number, request } = entry as QueueEntry;
    io.queueIssue = number;
    io.queueWritable = true;
    await note({ issue: number, request });
    io.shown = { ...io.shown, numbers: io.queue.numbers };
    const pinned = explicitHost(io.queue.choice);
    io.selection = pinned === null ? {} : { saved: pinned };
    io.operation = await fresh();
    await hooks.ready?.();
    await saveQueue({ state: 'running', launch: null, request: null });
    return { kind: 'started', issue: number, request, basis: basisOf(io.queue, number) };
  }
  io.operation = await createOperation(checkout, selection, 'main');
  io.initial = io.operation;
  await hooks.ready?.();
  const request = input.kind === 'number' && input.step ? { step: input.step, retry: true } : null;
  return { kind: 'started', issue: input.number, request, basis: basisOf(io.queue, input.number) };
}

async function admitting(at: StateOf<'admitting'>, io: Io): Promise<EventOf<Own['admitting']>> {
  const issue = at.scope === 'issue' ? at.issue.number : at.number;
  if (at.scope === 'issue') io.shown = { ...io.shown, issue, step: null, host: null, tab: null };
  const holder = await io.locks.take(issueLock(issue));
  if (holder !== null) return { kind: 'lock-held', holder, flags: flagsOf(io) };
  if (io.input.kind === 'resume') {
    const { step } = await selectSavedSession(io.place.main, issue, io.selection.explicit, io.place.common, io.locks);
    return { kind: 'admitted', step, now: Date.now() };
  }
  const { kind } = io.input;
  if (kind !== 'auto') return { kind: 'admitted', step: kind === 'accept' ? 'accept-epic' : null, now: Date.now() };
  // The read comes after the lock take, so a Set aside that writes under the issue lock cannot race this start.
  const aside = await readSetAside(io.place.common).catch((error: unknown) =>
    error instanceof Error && error.cause instanceof Error ? error.cause : new Error(String(error)),
  );
  if (aside instanceof Error)
    return {
      kind: 'aside',
      reason: `stop cannot read the set-aside record: ${aside.message}; auto mode asks again each 60 seconds`,
    };
  return aside.has(issue)
    ? { kind: 'aside', reason: `#${issue} is set aside; auto mode skips it` }
    : { kind: 'admitted', step: null, now: Date.now() };
}

async function binding(at: StateOf<'binding'>, io: Io): Promise<EventOf<Own['binding']>> {
  const { stopped, rest, daemon } = io;
  const { main } = io.place;
  const issue = at.issue.number;
  io.recovery = null;
  io.shown = { ...io.shown, issue, ...(at.keepRow ? {} : { step: null, host: null, tab: null }) };
  const adoptRecovery = async () => {
    for (;;) {
      stopped();
      let unknown = false;
      const kept = await updateRecovery(main, issue, async (current) => {
        if (!current || current.lock !== issueLock(issue)) return current;
        const state = await processState(current.daemon.pid, current.daemon.start);
        unknown = state === 'unknown';
        return state === 'gone' ? { ...current, daemon } : current;
      });
      if (!unknown) return kept;
      await rest(2000);
    }
  };
  if (!at.adopt) {
    stopped();
    await updateRecovery(main, issue, () => null);
  } else io.recovery = await adoptRecovery();
  return { kind: 'bound' };
}

async function resolving(at: StateOf<'resolving'>, io: Io): Promise<EventOf<Own['resolving']>> {
  const { stopped, removal, nextOperation, say, nextOf, halt, recovery } = io;
  const { main, root } = io.place;
  const issue = at.issue.number;
  const n = issue;
  const { retrying } = at.issue.loop;
  stopped();
  if (await versionFolderGone(root)) {
    await removal();
  }
  const current = await nextOperation();
  const bound = recovery as QuotaRecovery | null;
  let permit: Awaited<ReturnType<typeof validateRecovery>> | undefined;
  if (retrying && bound?.lane && bound.attempt)
    permit = await validateRecovery(main, issue, bound.attempt.id).catch((error: unknown) => {
      if (!(error instanceof RecoveryError)) throw error;
      say(error.message);
      return undefined;
    });
  const { next, decided, authority, linked, line } = await nextOf(n, current, halt.signal, permit);
  stopped();
  return {
    kind: 'resolved',
    operation: current,
    config: current.mainConfig as Config,
    next,
    decided,
    authority,
    linked,
    line,
    recovery: bound,
  };
}

async function selecting(_at: StateOf<'selecting'>, io: Io): Promise<EventOf<Own['selecting']>> {
  const { common } = io.place;
  return {
    kind: 'selected',
    order: (await readAgentOrder(io.place.main)).order,
    wired: await readWiredHosts(io.place.main),
    usage: await readUsage(common),
    now: Date.now(),
  };
}

async function quotaWait(at: StateOf<'quota-wait'>, io: Io): Promise<EventOf<Own['quota-wait']>> {
  const { recovery } = io;
  io.slots.leave(io.id);
  const n = at.issue.number;
  const { waitQuota } = io.issueOf(n, at.issue.loop.attempted);
  if (at.wait.kind === 'kept') {
    const waiting = at.wait.wait;
    const bound = recovery as QuotaRecovery | null;
    if (bound?.waitId !== waiting.waitId)
      throw new HostError(`daemon: #${n}: the quota wait record changed; start the run again`, exits.prerequisite);
    const woke = await waitQuota(waiting.authority, waiting.choice, bound.blocked, bound.nextResetAt, waiting);
    return { kind: 'woke', woke };
  }
  const { authority, choice, blocked, nextResetAt } = at.wait;
  return { kind: 'woke', woke: await waitQuota(authority, choice, blocked, nextResetAt) };
}

async function slotWait(at: StateOf<'slot-wait'>, io: Io): Promise<EventOf<Own['slot-wait']>> {
  const { slots, id, stopped } = io;
  const issue = at.scope === 'issue' ? at.issue.number : at.number;
  io.mark('slot-wait');
  await io.note({ line: at.scope === 'issue' ? at.line : { ...at.line, step: at.step } });
  const { kind } = io.input;
  const step = at.scope === 'issue' ? at.resolution.next.step : at.step;
  const stop = AbortSignal.any([io.quit.signal, io.halt.signal]);
  const left = (reason = 'the run left the line for a free slot', code: ExitCode = exits.prerequisite) => {
    slots.leave(id);
    stopped();
    return new HostError(`#${issue}: Stop: ${reason}; nothing started`, code);
  };
  if (kind === 'auto') {
    if (!(await slots.reserve(id))) throw left('no slot is free', exits.done);
    if (stop.aborted) throw left();
    io.mark('starting');
    return { kind: 'slot-taken' };
  }
  const why: Why = at.line.next ? 'next' : kind === 'queue' || kind === 'resume' ? kind : 'run';
  const waiter: Waiter = { id, issue, step, why, at: at.line.at, next: at.line.next };
  const queued = () => {
    const { working, max } = slots.view();
    io.admit({ ok: true, waits: { working, max } });
  };
  await slots.wait(waiter, stop, queued).catch(() => {
    throw left();
  });
  if (stop.aborted) throw left();
  io.mark('starting');
  return { kind: 'slot-taken' };
}

async function prepareResume(
  at: Extract<StateOf<'preparing'>, { scope: 'unwatched' }>,
  io: Io,
): Promise<EventOf<'prepared'>> {
  const { selection, checkout, locks, stopped, requireStart, hooks, admit } = io;
  const { main, common } = io.place;
  const n = at.number;
  const saved = await selectSavedSession(main, n, selection.explicit, common, locks);
  const failed = await readFailedAttempt(common, n);
  if (failed?.cause === 'broken-session' && failed.attempt.work === saved.step)
    throw new HostError(brokenLine(n, saved.step), exits.prerequisite);
  io.operation = await createOperation(checkout, { ...selection, saved: saved.host }, 'main');
  const host = io.operation.host;
  const { landing } = io.operation.mainConfig as Config;
  await preflight(async () => {
    stopped();
    await requireStart(n, host, io.operation.checkout.cwd, { kind: 'step', step: saved.step });
  });
  stopped();
  const adapter = hostAdapter(host);
  const attempt: UsageAttempt = { id: randomUUID(), host, main, startedAt: Date.now(), sessionId: saved.session_id };
  const local = await sourcePlugin(host, main, io.place.root);
  let contract: Promise<string> | undefined;
  const plugin = () => {
    contract ??= local === null ? requireContract(host, main) : Promise.resolve(local);
    return contract;
  };
  const { chief } = saved;
  const text = async () =>
    stepText({ issue: n, step: saved.step, host, main, pluginRoot: await plugin(), landing, chief });
  const args = [
    ...adapter.resumeArguments(saved, local, chief ? await text() : null),
    ...(await adapter.prepareUsage(attempt, io.place.state, { resumed: true })),
  ];
  if (at.ready) await hooks.ready?.();
  admit({ ok: true });
  return {
    kind: 'prepared',
    start: {
      scope: 'unwatched',
      work: saved.step,
      host,
      args,
      record: saved,
      sessionId: saved.session_id,
      attempt: attempt.id,
      entry: {
        id: attempt.id,
        issue: n,
        work: saved.step,
        start: 'resume',
        host,
        model: null,
        effort: saved.effort,
        startedAt: attempt.startedAt,
      },
      session: { plugin, stepText: text },
      usage: { attempt, capture: io.place.state.usageCapture(attempt.id).path },
      press: null,
    },
  };
}

async function prepareAssist(
  at: Extract<StateOf<'preparing'>, { scope: 'unwatched' }>,
  io: Io,
): Promise<EventOf<'prepared'>> {
  const { selection, checkout, stopped, requireStart, hooks, admit } = io;
  const { main } = io.place;
  const n = at.number;
  io.operation = await createOperation(checkout, selection, 'main');
  if (at.ready) await hooks.ready?.();
  const { readDecision } = await import('../resolver/resolver.ts');
  const { lineOf } = await import('../resolver/lines.ts');
  const { next, stderr } = await readDecision(n, io.operation);
  process.stderr.write(stderr);
  if (next.kind === 'observed') die(lineOf(n, next), exits.blocked);
  if (next.kind === 'stop' && (next.reason === 'finished' || next.reason === 'wontfix'))
    die(`#${n} is closed; no assist session starts`, exits.prerequisite);
  if (next.kind !== 'stop' || !['needs-info', 'ready-for-human', 'deferred'].includes(next.reason))
    die(`#${n} has no hold (needs-info, ready-for-human, or deferred); no assist session starts`, exits.prerequisite);
  const host = await interactiveHost(io.operation, 'assist', 'celetis');
  await preflight(async () => {
    stopped();
    await requireStart(n, host, io.operation.checkout.cwd, { kind: 'interactive', command: 'assist' });
  });
  stopped();
  const { root: plugin, local } = await sessionPlugin(host, main, io.place.root);
  const skill = join(plugin, 'skills/assist/SKILL.md');
  if (!(await stat(skill).catch(() => null))?.isFile())
    die(`cannot read the assistance skill: ${skill}`, exits.prerequisite);
  admit({ ok: true });
  const adapter = hostAdapter(host);
  const attempt = randomUUID();
  const sessionId = adapter.startId();
  const { args: interactive } = await adapter.interactiveArguments({
    title: tabLabel(n, 'assist'),
    prompt: assistPrompt(host, n, plugin, true),
    attempt,
    cwd: main,
    sessionId,
    env: process.env,
    daemon: true,
    pluginDir: local ? plugin : null,
    mode: 'user',
    stepText: null,
  });
  const args = [...(sessionId === null ? [] : adapter.sessionArguments(sessionId)), ...interactive];
  return {
    kind: 'prepared',
    start: {
      scope: 'unwatched',
      work: 'assist',
      host,
      args,
      record: null,
      sessionId,
      attempt,
      entry: {
        id: attempt,
        issue: n,
        work: 'assist',
        start: 'new',
        host,
        model: null,
        effort: null,
        startedAt: Date.now(),
      },
      session: { plugin: async () => plugin, stepText: null },
      usage: null,
      press: adapter.promptWaits ? (interactive.at(-1) ?? null) : null,
    },
  };
}

async function prepareAccept(
  at: Extract<StateOf<'preparing'>, { scope: 'unwatched' }>,
  wait: EpicWait,
  io: Io,
): Promise<EventOf<'prepared'>> {
  const { selection, checkout, stopped, requireStart, hooks, admit } = io;
  const { main } = io.place;
  const n = at.number;
  io.operation = await createOperation(checkout, selection, 'main');
  if (at.ready) await hooks.ready?.();
  const { readDecision } = await import('../resolver/resolver.ts');
  const { lineOf } = await import('../resolver/lines.ts');
  const { next, stderr } = await readDecision(n, io.operation);
  process.stderr.write(stderr);
  if (next.kind === 'observed') die(lineOf(n, next), exits.blocked);
  if (!waitsStill(next, wait))
    throw new HostError(`#${n} does not wait for this acceptance any more; nothing started`, exits.prerequisite);
  const host = await interactiveHost(io.operation, 'accept-epic', 'celetis');
  await preflight(async () => {
    stopped();
    await requireStart(n, host, io.operation.checkout.cwd, { kind: 'interactive', command: 'accept-epic' });
  });
  stopped();
  const { root: plugin, local } = await sessionPlugin(host, main, io.place.root);
  const skill = join(plugin, 'skills/accept-epic/SKILL.md');
  if (!(await stat(skill).catch(() => null))?.isFile())
    die(`cannot read the acceptance skill: ${skill}`, exits.prerequisite);
  admit({ ok: true });
  const stepText = hooks.chief() ? acceptHeader({ issue: n, host, main, pluginRoot: plugin }) : null;
  const adapter = hostAdapter(host);
  const attempt = randomUUID();
  const sessionId = adapter.startId();
  const { args: interactive } = await adapter.interactiveArguments({
    title: tabLabel(n, 'accept-epic'),
    prompt: acceptEpicPrompt(host, n, plugin),
    attempt,
    cwd: main,
    sessionId,
    env: process.env,
    daemon: true,
    pluginDir: local ? plugin : null,
    mode: stepText === null ? 'user' : 'auto',
    stepText,
  });
  return {
    kind: 'prepared',
    start: {
      scope: 'unwatched',
      work: 'accept-epic',
      host,
      args: [...(sessionId === null ? [] : adapter.sessionArguments(sessionId)), ...interactive],
      record: null,
      sessionId,
      attempt,
      entry: {
        id: attempt,
        issue: n,
        work: 'accept-epic',
        start: 'new',
        host,
        model: null,
        effort: null,
        startedAt: Date.now(),
      },
      session: { plugin: async () => plugin, stepText: stepText === null ? null : async () => stepText },
      usage: null,
      press: adapter.promptWaits ? (interactive.at(-1) ?? null) : null,
    },
  };
}

async function preparing(at: StateOf<'preparing'>, io: Io): Promise<EventOf<Own['preparing']>> {
  if (at.scope === 'unwatched') {
    if (io.input.kind === 'accept') return prepareAccept(at, io.input.wait, io);
    return io.input.kind === 'assist' ? prepareAssist(at, io) : prepareResume(at, io);
  }
  const { stopped, requireStart, removal, say, hooks } = io;
  const { main, root, state } = io.place;
  const { operation: current, config, next, authority, decided, prompt, linked } = at.resolution;
  const { step } = next;
  const issue = at.issue.number;
  const { override } = at.issue;
  const { retrying } = at.issue.loop;
  const stepHost = at.host;
  const adapter = hostAdapter(stepHost);
  const sessionId = adapter.startId();
  const chief = sessionChief(hooks.chief() || linked, next.lane);
  const prepared = await preflight(async () => {
    stopped();
    await requireStart(issue, stepHost, current.checkout.cwd, { kind: 'step', step });
    const { root: pluginRoot, local } = await sessionPlugin(stepHost, main, root);
    if (await versionFolderGone(root)) return null;
    const pair = startPair(decided, config.sessions?.[step], override);
    const text = () =>
      stepText({
        issue,
        step,
        host: stepHost,
        main,
        pluginRoot,
        landing: config.landing,
        chief,
        recovery: retrying,
      });
    const { args, applied, model } = await adapter.stepArguments({
      issue,
      step,
      cwd: main,
      start: pair,
      sessionId,
      stepText: text,
      noDialog: chief,
      pluginDir: local ? pluginRoot : null,
    });
    return { args, applied, model, pair, session: { plugin: async () => pluginRoot, stepText: text } };
  });
  stopped();
  if (prepared === null) return removal();
  const { args, applied, model, pair, session } = prepared;
  say(startLine(prompt, pair, stepHost, applied, model));
  const attempt: UsageAttempt = {
    id: randomUUID(),
    host: stepHost,
    main,
    startedAt: Date.now(),
    sessionId,
    model,
  };
  const capture = state.usageCapture(attempt.id).path;
  const sessionArgs = [...(await adapter.prepareUsage(attempt, state, { resumed: false })), ...args];
  const owned = {
    id: attempt.id,
    host: stepHost,
    startedAt: attempt.startedAt,
    sessionId: attempt.sessionId,
  };
  const record: SessionRecord = {
    schema: 3,
    host: stepHost,
    issue,
    step,
    checkout: main,
    session_id: null,
    effort: applied,
    ...(chief ? { chief } : {}),
  };
  const facts = {
    step,
    host: stepHost,
    next,
    authority,
    choice: current.choice,
    record,
    announced: attempt.sessionId ?? '',
    ticket: null,
    capture,
    owned,
  };
  const entry = {
    id: attempt.id,
    issue,
    work: step,
    start: 'new',
    host: stepHost,
    model: attemptModel(stepHost, pair.model, model),
    effort: applied,
    startedAt: attempt.startedAt,
  } as const;
  return { kind: 'prepared', start: { scope: 'issue', args: sessionArgs, facts, attempt, entry, session } };
}

async function openUnwatched(
  at: Extract<StateOf<'opening'>, { scope: 'unwatched' }>,
  io: Io,
): Promise<EventOf<'barrier-reported'>> {
  const { startSession } = io;
  const n = at.number;
  const { work, host, args, record, sessionId, attempt, entry, session, usage } = at.start;
  let ticket: UsageTicket | undefined;
  let begun: Awaited<ReturnType<typeof startSession>>;
  try {
    begun = await startSession(
      n,
      work,
      host,
      args,
      {
        step: work,
        host,
        next: null,
        authority: null,
        choice: null,
        record,
        announced: '',
        ticket: null,
        capture: usage?.capture ?? null,
        owned: { id: attempt, host, startedAt: entry.startedAt, sessionId },
      },
      session,
      attempt,
      false,
      async () => {
        if (usage === null) return {};
        ticket = await beginUsageAttempt(io.place.common, usage.attempt);
        return { ticket };
      },
    );
  } catch (error) {
    if (usage !== null && ticket === undefined) await rm(usage.capture, { recursive: true, force: true });
    throw error;
  }
  await recordAttemptStart(io.place.common, entry);
  const { ended, barrier } = begun;
  return { kind: 'barrier-reported', terminal: io.terminal, tab: io.tab, barrier, exit: ended, ticket: ticket ?? null };
}

async function opening(at: StateOf<'opening'>, io: Io): Promise<EventOf<Own['opening']>> {
  if (at.scope === 'unwatched') return openUnwatched(at, io);
  const { admit, startSession, locks } = io;
  const { main, common } = io.place;
  const { args: sessionArgs, facts, attempt, session } = at.start;
  const { step, host: stepHost, authority, owned, record, capture } = facts;
  const n = at.issue.number;
  const { retrying } = at.issue.loop;
  const { saveRecovery } = io.issueOf(n);
  let ticket: UsageTicket | undefined;
  let begun: Awaited<ReturnType<typeof startSession>>;
  admit({ ok: true });
  try {
    begun = await startSession(n, step, stepHost, sessionArgs, facts, session, attempt.id, retrying, async () => {
      ticket = await beginUsageAttempt(common, attempt);
      if (retrying)
        await saveRecovery(authority, facts.choice, (each) => ({
          ...each,
          attempt: owned,
          state: 'recovering',
        }));
      await writeSession(main, record, locks);
      return { ticket };
    });
  } catch (error) {
    if (ticket === undefined) await rm(capture, { recursive: true, force: true });
    throw error;
  }
  if (ticket === undefined) throw new Error('usage: a session started with no usage attempt');
  await recordAttemptStart(common, at.start.entry);
  return {
    kind: 'barrier-reported',
    terminal: io.terminal,
    tab: io.tab,
    barrier: begun.barrier,
    exit: begun.ended,
    ticket,
  };
}

async function begunLive(at: Extract<StateOf<'live'>, { scope: 'issue'; fresh: true }>, io: Io): Promise<Live> {
  const { ledger, daemon, publish } = io;
  const issue = at.issue.number;
  const { barrier, exit: ended, session: steering } = at;
  const stepHost = steering.host;
  ledger.stepEnd.issue = issue;
  ledger.stepEnd.owner = daemon;
  await publish(stepHost, 'checking', null);
  return { ...steering, ended, barrier, startedMs: Date.now() };
}

async function adoptedLive(at: Extract<StateOf<'live'>, { scope: 'issue'; fresh: false }>, io: Io): Promise<Live> {
  const { ledger, daemon, publish, sessionExit } = io;
  const issue = at.issue.number;
  const { session } = at;
  const s = steered(session);
  ledger.stepEnd.issue = issue;
  ledger.stepEnd.owner = daemon;
  await publish(s.host, 'checking', null);
  ledger.watchDir = session.folder;
  return { ...s, ended: sessionExit(session.folder, s.barrier) };
}

async function watchAcceptance(
  io: Io,
  n: IssueKey,
  ended: Promise<number | null>,
  barrier: Identity,
): Promise<() => Promise<void>> {
  const session = io.recorded?.session;
  const id = session?.owned?.sessionId;
  if (io.input.kind !== 'accept' || !session || !id || session.startedMs === null) return async () => {};
  const { watch, stepEnd } = io.ledger;
  stepEnd.issue = n;
  stepEnd.owner = await daemonOf();
  await io.publish(session.host, 'checking', null);
  const watcher = new AbortController();
  watch.watcher = watcher;
  const start = { kind: 'stop', reason: 'epic-waits', ...io.input.wait } as const;
  watch.watching = io
    .endAtNewResult(n, session.host, id, start, session.startedMs, ended, barrier, watcher.signal)
    .then(async (exiting) => {
      if (!exiting) await io.clearStepEnd();
    })
    .catch(() => io.clearStepEnd());
  return async () => {
    watcher.abort();
    await watch.watching;
    watch.watching = undefined;
    watch.watcher = undefined;
    await io.clearStepEnd();
    stepEnd.issue = undefined;
  };
}

async function unwatchedEnd(
  io: Io,
  n: IssueKey,
  work: SessionWork,
  ended: Promise<number | null>,
  barrier: Identity,
  terminal: string,
  usage: SessionUsage | null,
): Promise<EventOf<Own['live']>> {
  const watch = new AbortController();
  const signal = AbortSignal.any([watch.signal, io.detach.signal]);
  const endWatch = await watchAcceptance(io, n, ended, barrier);
  const failing = usage && io.watchFailure(n, usage.ticket, usage.capture, terminal, signal);
  io.openStop();
  try {
    const code = await io.sessionEnd(ended);
    watch.abort();
    await failing;
    await endWatch();
    const stop = io.claimStop();
    if (stop) return await haltingUnwatched(io, barrier, n, stop);
    const failed = await resumeFailure(io, n, work, code, terminal, usage);
    return unwatchedEnded(code, io.recorded?.session?.owned?.id ?? null, failed, await epicUnmoved(io, n));
  } finally {
    watch.abort();
    io.claimStop();
  }
}

async function liveUnwatched(
  at: Extract<StateOf<'live'>, { scope: 'unwatched'; fresh: true }>,
  io: Io,
): Promise<EventOf<Own['live']>> {
  const { noteBarrier, releaseBarrier } = io;
  const { barrier, exit: ended } = at;
  await noteBarrier(barrier, Date.now());
  await releaseBarrier();
  const { press } = at;
  const pressing = new AbortController();
  if (press !== null)
    void submitPrompt(
      `#${at.number}`,
      at.host,
      at.terminal,
      press.tab,
      press.prompt,
      io.place.main,
      press.sessionId,
      Math.floor(press.startedAt / 1000),
      AbortSignal.any([pressing.signal, io.detach.signal]),
    );
  try {
    return await unwatchedEnd(io, at.number, at.work, ended, barrier, at.terminal, at.usage);
  } finally {
    pressing.abort();
  }
}

async function adoptedUnwatched(
  at: Extract<StateOf<'live'>, { scope: 'unwatched'; fresh: false }>,
  io: Io,
): Promise<EventOf<Own['live']>> {
  const { sessionExit, mark, ledger } = io;
  const { session } = at;
  const exit = sessionExit(session.folder, session.barrier);
  mark('running');
  ledger.watchDir = session.folder;
  return unwatchedEnd(io, at.number, session.step, exit, session.barrier, at.terminal, usageOf(session));
}

async function live(at: StateOf<'live'>, io: Io): Promise<EventOf<Own['live']>> {
  if (at.scope === 'unwatched') return at.fresh ? liveUnwatched(at, io) : adoptedUnwatched(at, io);
  const { clearStepEnd, endWhenDone, watchUsage, watchFailure, detach, noteBarrier, releaseBarrier, sessionEnd, say } =
    io;
  const { watch, stepEnd } = io.ledger;
  const hooks = io.issueHooks;
  const issue = at.issue.number;
  const n = issue;
  const { endAttempt } = io.issueOf(n);
  const s = at.fresh ? await begunLive(at, io) : await adoptedLive(at, io);
  let watchError: unknown;
  watch.watcher = new AbortController();
  watch.watching = endWhenDone(n, s.next, s.record, s.announced, s.startedMs, s.ended, s.barrier, watch.watcher.signal)
    .then(async (exiting) => {
      if (!exiting) await clearStepEnd();
    })
    .catch(async (error: unknown) => {
      await clearStepEnd();
      watchError = error;
    });
  const usageWatch = new AbortController();
  const watched = AbortSignal.any([usageWatch.signal, detach.signal]);
  if (at.fresh) {
    await hooks?.beforeStart?.(s.next, s.host);
  }
  if (at.fresh) {
    await noteBarrier(s.barrier, s.startedMs, { request: null });
    await releaseBarrier();
    const adapter = hostAdapter(s.host);
    if (adapter.promptWaits)
      void submitPrompt(
        `#${n}`,
        s.host,
        at.terminal,
        at.tab,
        adapter.stepPrompt(s.record.step, n),
        s.record.checkout,
        s.announced,
        Math.floor(s.startedMs / 1000),
        watched,
      );
  }
  io.openStop();
  const refusal = watchUsage(n, s.ticket, s.capture, watched);
  const failing = watchFailure(n, s.ticket, s.capture, at.terminal, watched);
  try {
    const ending = sessionEnd(s.ended);
    ending.catch(() => {});
    let refused = await Promise.race([ending.then(() => null), refusal]);
    if (refused?.observation.kind === 'blocked' && s.choice.kind === 'explicit') {
      say(
        `#${n}: the explicit agent ${s.host} reports: ${refused.observation.reason} The session stays open; no other agent starts.`,
      );
      refused = null;
    } else if (refused?.observation.kind === 'blocked' && io.stopping) {
      const first = await Promise.race([
        ending.then(() => 'ended' as const),
        io.flagCleared().then(() => 'kept' as const),
      ]);
      if (first === 'ended') refused = null;
    }
    if (refused?.observation.kind !== 'blocked') {
      const exitCode = await ending;
      const stop = io.claimStop();
      usageWatch.abort();
      await refusal;
      await failing;
      watch.watcher?.abort();
      await watch.watching;
      watch.watching = undefined;
      watch.watcher = undefined;
      await clearStepEnd();
      stepEnd.issue = undefined;
      if (watchError !== undefined) throw watchError;
      return stop ? await halting(io, s, s.barrier, at.tab, stop) : sessionEnded(io, issue, s, exitCode, at.terminal);
    }
    io.claimStop();
    const reason = refused.observation.reason;
    usageWatch.abort();
    await failing;
    watch.watcher?.abort();
    const ownership = await endAttempt(s, s.barrier);
    await watch.watching;
    watch.watching = undefined;
    watch.watcher = undefined;
    await clearStepEnd();
    stepEnd.issue = undefined;
    if (watchError !== undefined) throw watchError;
    return blocked(io, s, reason, ownership, null);
  } finally {
    usageWatch.abort();
    io.claimStop();
  }
}

async function ended(at: StateOf<'ended'>, io: Io): Promise<EventOf<Own['ended']>> {
  const stop = io.claimStop();
  if (at.scope === 'unwatched') {
    const { session } = at;
    const code = await io.sessionExit(session.folder, session.barrier);
    if (stop) return haltingUnwatched(io, session.barrier, at.number, stop);
    const failed = await resumeFailure(io, at.number, session.step, code, at.terminal, usageOf(session));
    return unwatchedEnded(code, session.owned?.id ?? null, failed, await epicUnmoved(io, at.number));
  }
  const { sessionExit, observeUsage, usageWarning, locks } = io;
  const { main, common } = io.place;
  const { watchDir } = io.ledger;
  const { session, terminal, tab } = at;
  const issue = at.issue.number;
  const n = issue;
  const { endAttempt } = io.issueOf(n);
  const s = steered(session);
  const exitCode = await sessionExit(session.folder, s.barrier);
  const startedAt = Math.floor(s.startedMs / 1000);
  let shown: string | null = null;
  if ((await readSession(main, issue, common, locks)).session_id === null) {
    const adapter = hostAdapter(s.host);
    const claim = await adapter.claim(main, adapter.stepPrompt(s.record.step, issue), s.announced, startedAt);
    const result = await observeSession(s.record, claim, startedAt, locks);
    if (result.kind === 'refused') {
      await writeFile(startFiles(watchDir).error, '');
      shown = await startupError(issue, s.host, result, terminal, tab);
    }
  }
  if (stop) return halting(io, s, s.barrier, tab, stop);
  const observed = await observeUsage(n, s.ticket, s.capture, usageWarning(n));
  if (observed?.observation.kind === 'blocked' && s.choice.kind === 'default')
    return blocked(io, s, observed.observation.reason, await endAttempt(s, s.barrier), { code: exitCode });
  return sessionEnded(io, issue, s, exitCode, terminal, shown);
}

async function closing(at: StateOf<'closing'>, io: Io): Promise<EventOf<Own['closing']>> {
  const { clearStepEnd, closeUnreleased, locks, handOff } = io;
  const { watch, stepEnd } = io.ledger;
  const n = at.number;
  io.slots.leave(io.id);
  watch.watcher?.abort();
  await watch.watching;
  await clearStepEnd();
  stepEnd.issue = undefined;
  await closeUnreleased();
  if (!io.keepsLock) await locks.release(issueLock(n), handOff());
  return { kind: 'closed', flags: flagsOf(io) };
}

async function advancing(at: StateOf<'advancing'>, io: Io): Promise<EventOf<Own['advancing']>> {
  const { locks, nextOf, fresh, halt, stopped } = io;
  const { main, common } = io.place;
  if (io.queue === null) throw new HostError('daemon: queue: no submitted queue', exits.internal);
  const { id } = io.queue;
  const n = at.number;
  const { next } = await nextOf(n, await fresh(), halt.signal);
  stopped();
  if (next.kind !== 'stop' || (next.reason !== 'finished' && next.reason !== 'wontfix'))
    die('queue: cannot advance without a fresh closed resolver result', exits.prerequisite);
  try {
    io.queue = await updateQueue(
      main,
      async (current) => {
        if (!current || current.id !== id)
          throw new HostError('queue: identity changed during drain', exits.prerequisite);
        const numbers = current.numbers.filter((number) => number !== n);
        return {
          ...current,
          choice: numbers.length ? current.choice : null,
          numbers,
          entries: current.entries.filter((entry) => entry.number !== n),
        };
      },
      common,
      locks,
    );
  } catch (error) {
    io.storageFailed = true;
    throw error;
  }
  io.shown = { ...io.shown, numbers: io.queue.numbers };
  io.queueWritable = false;
  return { kind: 'advanced' };
}

async function reporting(at: StateOf<'reporting'>, io: Io): Promise<EventOf<Own['reporting']>> {
  const { closeTabs, saveQueue } = io;
  const { error } = at;
  const reason = error instanceof Error ? error.message : String(error);
  await closeTabs();
  try {
    await saveQueue({
      state: 'error',
      activeHost: null,
      waitId: null,
      launch: null,
      reason,
      act: 'Fix the cause, then use Try again for the displayed step.',
      request: null,
    });
  } catch (failure) {
    return { kind: 'unsaved', line: (failure as Error).message };
  }
  return { kind: 'reported', issue: io.queueIssue };
}

async function adopting(at: StateOf<'adopting'>, io: Io): Promise<EventOf<Own['adopting']>> {
  const { mark, locks, admit, rest, stopped } = io;
  const { record } = at;
  mark('taken-over');
  const { session } = record;
  const claimed = session?.barrier
    ? { pid: session.barrier.pid, start: session.barrier.start }
    : session
      ? pidOf(await readFile(startFiles(session.folder).pid, 'utf8').catch(() => ''))
      : null;
  const ownLock = record.lock ?? (record.queue && record.issue !== null ? issueLock(record.issue) : null);
  const legacy = record.queue !== null && (await queueSchema(io.place.common)) === 4;
  const names = (legacy ? ['queue', ownLock] : [ownLock]).filter((name) => name !== null);
  for (;;) {
    let claim: LockClaim = { kind: 'taken' };
    for (const name of names) {
      claim = await locks.adopt(name, claimed);
      if (claim.kind !== 'taken') break;
    }
    if (claim.kind === 'taken') break;
    if (claim.kind === 'held') return { kind: 'lock-held', holder: claim.holder, flags: flagsOf(io) };
    admit({ ok: true });
    await rest(2000);
    stopped();
  }
  if (legacy) {
    await readQueue(io.place.main, io.place.common, locks);
    await locks.release('queue', io.handOff());
  }
  return { kind: 'adopted', claimed, lock: ownLock };
}

async function observing(at: StateOf<'observing'>, io: Io): Promise<EventOf<Own['observing']>> {
  const { note, locks, saveQueue, tabs, sessionPhase, ledger, checkout } = io;
  const { main, common } = io.place;
  const { record, claimed, lock: ownLock } = at;
  const { session } = record;
  const n = record.issue;
  keepSession(ledger.sessions, session?.owned);
  keepSession(ledger.sessions, session?.ticket?.attempt);
  await note({ lock: ownLock });
  if (record.queue) {
    const found = await readQueue(main, common, locks);
    const entry = found?.entries.find((one) => one.number === record.issue);
    if (!found || found.id !== record.queue.id || !entry || n === null) {
      return { kind: 'observed', seen: { kind: 'queue-changed' }, basis: basisOf(io.queue, n) };
    }
    io.queue = found;
    io.queueIssue = n;
    io.queueWritable = true;
    io.shown = { ...io.shown, numbers: io.queue.numbers };
    const pinned = explicitHost(io.queue.choice);
    io.selection = pinned === null ? {} : { saved: pinned };
    if (record.input.kind === 'queue' && entry.launch?.token === record.input.token)
      await saveQueue({ state: 'running', launch: null, request: null });
  }
  tabs.finished = record.loop.finished ?? '';
  let seen: Seen = { kind: 'no-session' };
  if (session) {
    io.terminal = session.terminal ?? '';
    io.tab = session.tab;
    const read = await sessionPhase(session);
    io.shown = {
      ...io.shown,
      issue: n,
      step: session.step,
      host: session.host,
      tab: io.tab,
      barrier: claimed,
      revision: session.revision ?? null,
      terminal: read === 'live' && io.terminal ? io.terminal : null,
    };
    if (read !== 'live') ledger.watchDir = session.folder;
    if (read === 'missing') {
      // A recorded barrier read pid, and ending removes pid first, so pid with no go proves no release.
      const neverReleased =
        session.barrier === null ||
        (await stat(startFiles(session.folder).pid).then(
          (found) => found.isFile(),
          () => false,
        ));
      return { kind: 'observed', seen: { kind: 'not-started', session, neverReleased }, basis: basisOf(io.queue, n) };
    }
    seen = { kind: read, session };
  }
  if (!unwatched(record.input.kind)) {
    io.operation = await createOperation(checkout, io.selection, 'main');
    io.initial = io.operation;
    io.daemon = await daemonOf();
  }
  return { kind: 'observed', seen, basis: basisOf(io.queue, n) };
}

async function ending(_at: StateOf<'ending'>, io: Io): Promise<EventOf<Own['ending']>> {
  const { mark, ledger, shared, detach, closeUnreleased, closeTabs, clearStepEnd, locks, handOff } = io;
  io.claimStop();
  io.takeEvidence()?.job?.close();
  mark('ending');
  io.slots.leave(io.id);
  ledger.watch.watcher?.abort();
  await ledger.watch.watching;
  if (shared && !detach.signal.aborted) await closeUnreleased();
  else await closeTabs();
  // A released session that still runs reads its step text from the start folder at each turn.
  if (ledger.watchDir && !(await releasedLive(ledger.watchDir))) {
    await rm(startFiles(ledger.watchDir).pid, { force: true });
    await rm(ledger.watchDir, { recursive: true, force: true });
  }
  await clearStepEnd();
  if (!io.keepsLock) await locks.releaseAll(handOff());
  mark('finished');
  return { kind: 'cleaned' };
}

export const activities: Activities = {
  starting,
  admitting,
  binding,
  resolving,
  selecting,
  'quota-wait': quotaWait,
  'slot-wait': slotWait,
  preparing,
  opening,
  live,
  closing,
  advancing,
  reporting,
  adopting,
  observing,
  ended,
  ending,
};

const noteLoop = (io: Io, loop: Loop, change: Partial<RunRecord>) =>
  io.note({
    loop: {
      first: loop.first,
      last: loop.last,
      lastHost: loop.lastHost,
      exitCode: loop.exitCode,
      started: loop.started,
      attempted: [...loop.attempted],
      retrying: loop.retrying,
      retryBlocked: loop.retryBlocked,
      finished: io.tabs.finished || null,
    },
    ...change,
  });

async function archive(io: Io, effect: Extract<Effect, { kind: 'archive' }>): Promise<void> {
  const { locks, tabs, ledger } = io;
  const { main } = io.place;
  const { issue, attemptId, terminal, loop, authority, choice } = effect;
  const { attempted } = loop;
  const { saveRecovery } = io.issueOf(issue);
  const archived = await archiveSession(main, issue, attemptId, locks);
  tabs.finished = terminal;
  await noteLoop(io, loop, { session: null });
  await rm(ledger.watchDir, { recursive: true, force: true });
  ledger.watchDir = '';
  const lane = await snapshotLane(main, issue);
  await saveRecovery(authority, choice, (record) => ({
    ...record,
    lane,
    prior: withPrior(record.prior, archived),
    attempted: [...attempted],
  }));
}

async function recordUse(effect: Extract<Effect, { kind: 'attempt-end' }>, io: Io, limitMs: number): Promise<void> {
  const session = io.ledger.sessions.get(effect.attempt);
  if (!session || effect.finish.outcome === 'not-started') return;
  const { main, common } = io.place;
  await recordAttemptUse(common, effect.issue, effect.attempt, ({ startedAt, end }) => {
    if (end === null) return Promise.resolve(null);
    const limit = AbortSignal.timeout(limitMs);
    const window = {
      main,
      sessionId: session.sessionId,
      startedMs: Date.parse(startedAt),
      endedMs: Date.parse(end.at),
    };
    // A file act and the export of a host do not all take the signal.
    const late = new Promise<never>((_, fail) => {
      limit.addEventListener('abort', () => fail(limit.reason), { once: true });
    });
    return Promise.race([hostAdapter(session.host).readSessionUse(window, limit), late]);
  });
}

export async function perform(effect: Effect, io: Io, useLimitMs = 30_000): Promise<void> {
  switch (effect.kind) {
    case 'say':
      if (io.say(effect.line) && effect.record)
        recordEvent({ name: effect.record.name, message: `daemon: ${effect.line}`, issue: effect.record.issue });
      return;
    case 'event':
      recordEvent({
        name: effect.name,
        message: effect.message,
        issue: effect.issue ?? io.queueIssue,
        error: effect.error,
      });
      return;
    case 'admit':
      io.admit(effect.admission);
      return;
    case 'note':
      await io.note(effect.change);
      return;
    case 'note-loop':
      await noteLoop(io, effect.loop, effect.change);
      return;
    case 'mark':
      io.mark(effect.label);
      return;
    case 'enter-line': {
      const { issue, line } = effect;
      io.slots.enter({ id: io.id, issue, step: null, why: line.next ? 'next' : 'run', ...line });
      return;
    }
    case 'no-progress':
      await addRecord(io.place.common, effect.issue, effect.line);
      return;
    case 'set-aside':
      await setAside(io.place.common, effect.issue);
      return;
    case 'clear-aside':
      await clearAside(io.place.common, effect.issue);
      return;
    case 'keep-lock':
      io.keepsLock = true;
      return;
    case 'end-recovery':
      await io.issueOf(effect.issue).endRecovery();
      return;
    case 'archive':
      await archive(io, effect);
      return;
    case 'archive-session':
      await archiveSession(io.place.main, effect.issue, effect.attemptId, io.locks);
      return;
    case 'attempt-end':
      await recordAttemptEnd(io.place.common, effect.issue, effect.attempt, effect.finish);
      await recordUse(effect, io, useLimitMs);
      return;
    case 'save-queue':
      await io.saveQueue(effect.change);
      return;
    case 'startup-error':
      await startupError(
        effect.issue,
        effect.host,
        { detail: 'the session ended before a saved turn had a verified identity', act: 'prompts' },
        effect.terminal,
        effect.tab,
      );
      return;
    case 'finish-tab':
      io.tabs.finished = effect.terminal;
      return;
    case 'remove-start':
      await rm(io.ledger.watchDir, { recursive: true, force: true });
      io.ledger.watchDir = '';
      return;
    case 'close-tab':
      await closeTerminal(effect.terminal);
      return;
    case 'error-line':
      io.told = effect.line;
      console.error(effect.line);
      return;
    case 'daemon':
      io.daemon = await daemonOf();
      return;
    default: {
      const unknown: never = effect;
      throw new Error(`run machine: no act for the effect ${JSON.stringify(unknown)}`);
    }
  }
}

export function failedOf(io: Io, error: unknown, dropped: Event | null = null): EventOf<'failed'> {
  return { kind: 'failed', failure: { ...flagsOf(io), error }, dropped };
}

export function detachRun(io: Io): void {
  const { detach, halt } = io;
  detach.abort();
  io.ledger.watch.watcher?.abort();
  halt.abort();
}
