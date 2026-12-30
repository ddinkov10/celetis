import { AsyncLocalStorage } from 'node:async_hooks';
import { existsSync, rmSync } from 'node:fs';
import { realpath, rm } from 'node:fs/promises';
import { constants } from 'node:os';
import { join, resolve } from 'node:path';
import { format } from 'node:util';
import { type BoardDaemon, celetisAdapter } from '../../board/adapter.ts';
import { type BoardHandle, startBoard } from '../../board/start.ts';
import { readFailedAttempt } from '../attempt/attempt.ts';
import { createDesk } from '../channel/desk.ts';
import { createQuestions } from '../channel/questions.ts';
import { createChief } from '../chief/chief.ts';
import { createDecisions } from '../chief/decisions.ts';
import { createDuty } from '../chief/duty.ts';
import { HostError } from '../command/errors.ts';
import { createOperation, type HostSelection, locateCheckouts, type Operation } from '../command/operation.ts';
import { readAsDaemon } from '../config/config.ts';
import type { Config } from '../config/core.ts';
import { type ExitCode, exits, signalExit } from '../contract/contract.ts';
import { createCoordinator, type RunFacts } from '../coordinator/coordinator.ts';
import { createSession, sessionKinds } from '../coordinator/session.ts';
import { actionsOf, causeLabels } from '../failure/failure.ts';
import { type Engine, engineBranch, enginePaths } from '../install/installation.ts';
import { versionFolderGone } from '../install/version-folder.ts';
import { landingResult, type PressAnswer, type PressIo, pressDiscard, pressLand } from '../landing/press.ts';
import { shownTarget, targetOf, targetTag } from '../landing/target.ts';
import { createMessageRouter } from '../message-router/message-router.ts';
import { daemonState, type ProcessState, processStart, processState } from '../process/identity.ts';
import { childEnv } from '../process/process.ts';
import { sameStart } from '../process/start.ts';
import { holdFolder, makePrivateFolder, privateFolderProblem } from '../process/windows.ts';
import { admitQueue, failQueueLaunch, reconcileQueue, startQueue } from '../queue/actions.ts';
import { explicitHost, queueSelection, readQueue } from '../queue/queue.ts';
import { readSetAside, setAside } from '../queue/set-aside.ts';
import { createQueueStarter } from '../queue/starter.ts';
import type { QueueReceipt } from '../queue/types.ts';
import { sameChoice } from '../queue/types.ts';
import { engineRevision } from '../release/release.ts';
import {
  type Admission,
  autoLoop,
  createRun,
  type Place,
  type RunEnd,
  type RunHandle,
  type RunHooks,
  type RunInput,
  type RunState,
  type RunView,
  requireSetup,
  staleLine,
  unwatched,
} from '../run/engine.ts';
import { archiveSession, type QuotaRecovery, retryOwner, retryQuota } from '../run/quota-recovery.ts';
import {
  type ReadRecord,
  type RunRecord,
  readRunRecords,
  removeRunRecord,
  sessionsFirst,
  writeRunRecord,
} from '../run/record.ts';
import { type Disposal, disposeRunRecord, refusalSession } from '../run/refused.ts';
import { services } from '../services/services.ts';
import { createTrunkMove, type TrunkMove } from '../source/move.ts';
import { runsTrunkCopy } from '../source/source.ts';
import { nextStage } from '../source/stage.ts';
import { installTrunkCopy, moveTrunkCopy } from '../source/trunk.ts';
import { installRecorder, recordEvent } from '../state/events.ts';
import { createLockOwner, type Identity, isRecorded, issueLock, type LockOwner } from '../state/locks.ts';
import { forbidden } from '../state/schemas.ts';
import { daemonSockets, ensureFolder, privateState, type RepositoryLayout, writeAtomic } from '../state/state.ts';
import { readTerminal } from '../terminal/terminal.ts';
import type { IssueKey } from '../tracker/key.ts';
import { acceptanceLine, slotWorks, steps } from '../workflow/workflow.ts';
import {
  type AutoRequest,
  autoAtStart,
  type Carried,
  type CarriedAuto,
  type Control,
  carriedOf,
  endingAfter,
  endLine,
  turnOf,
} from './autostart.ts';
import { shortRevision, socketFolderRefusal } from './client.ts';
import { beginHandover, cancelHandover, cancelLine, claimHandover, endHandover, nameSuccessor } from './handover.ts';
import { createLandings, type Sink } from './landing.ts';
import { createLifecycle, type Lifecycle, type LifecycleData } from './lifecycle.ts';
import { createSlots } from './slots.ts';
import { daemonArgv, startDetached } from './start.ts';
import {
  type ChiefCommentAnswer,
  type ChiefCommentsAnswer,
  type ChiefStatusAnswer,
  type CoordinatorAnswer,
  codexStopLine,
  type DaemonAnswer,
  type DaemonIdentity,
  type DaemonRequest,
  type DaemonStatus,
  daemonPaths,
  landingOf,
  parseRequest,
  type QueueAnswer,
  type RunRow,
  requestPaths,
  requestUsage,
  type ScreenAnswer,
  type Selection,
  stopLine,
  textLimit,
} from './types.ts';

type Frame = { tag: string; last: string | null; sink: Sink | null };
type Said = Readonly<{ status: number; answer: DaemonAnswer }>;
type Wake = Omit<Extract<DaemonRequest, { kind: 'queue' }>, 'kind'>;
type Answer = 'none' | 'pending' | 'sent' | 'refused';
type Entry = { handle: RunHandle; frame: Frame; outcome: RunRow['outcome']; settled: Promise<void>; answer: Answer };
type Loop = {
  control: Control;
  abort: AbortController;
  admitted: Promise<Admission>;
  done: Promise<void>;
  selection: Selection;
  adopts: boolean;
};
type Successor = Readonly<{ engine: Engine; auto: CarriedAuto | null; common: string | null }>;
type Spawn = Successor & Readonly<{ port: number; start: string; main: string; layout: RepositoryLayout }>;
type Handover = Readonly<{ after: Identity | null; auto: Carried | null }>;

const takeoverLine = 'daemon: the daemon takes over its runs; send the request again after its start';
const removedLine = 'daemon: the engine version of this daemon was removed after an update; start the daemon again';
const boardRequests: ReadonlySet<DaemonRequest['kind']> = new Set([
  'run',
  'resume',
  'assist',
  'run-accept',
  'retry',
  'aside',
  'halt',
  'continue',
  'fresh',
  'queue-action',
  'queue-reconcile',
  'held-land',
  'held-discard',
  'trunk-move',
]);
const bodyLimit = 16 * 1024;
const stoppable: ReadonlySet<RunState> = new Set(['running', 'waiting', 'checking', 'stopping', 'slot-wait']);

export function stopRefusal(
  number: IssueKey,
  view: RunView | null,
  kind: RunInput['kind'] | null,
  landing: boolean,
  terminal: string,
): string | null {
  if (view === null || kind === null)
    return `#${number} has no live run of the daemon; close its tab, then use Set aside`;
  if (landing) return `a landing of #${number} runs. Wait for the landing to end, then stop again.`;
  if (view.state !== 'slot-wait' && view.terminal !== terminal)
    return `the card of #${number} is stale: its run has another session now; read the board again`;
  if (!stoppable.has(view.state)) return `#${number} has no session that runs now`;
  if (view.host === 'codex') return codexStopLine;
  return null;
}

export function landingStopRefusal(
  number: IssueKey,
  views: readonly Pick<RunView, 'issue' | 'state'>[],
): string | null {
  return views.some((view) => view.issue === number && view.state === 'stopping')
    ? `#${number} is stopping; the landing does not start`
    : null;
}
const root = resolve(import.meta.dir, '../../..');

const clip = (line: string) => line.slice(0, textLimit);
const printable = (text: string) => text.replace(forbidden, ' ');
function refusalLine(
  read: Extract<ReadRecord, { kind: 'refused' }>,
  session: ProcessState | null,
  disposal: Disposal,
): string {
  const head = `daemon: cannot take over ${read.path}: ${read.reason}`;
  if (!disposal.moved)
    return `${head}; cannot move it to ${disposal.target}: ${disposal.cause}; the next start tries again; its session stays in its tab`;
  const tab = read.tab === null ? 'its tab' : `the tab ${clip(printable(read.tab))}`;
  const state =
    session === 'gone'
      ? 'its session has ended'
      : session === 'runs'
        ? `its session still runs in ${tab}: close the tab when its work is done`
        : session === 'unknown'
          ? `the state of its session in ${tab} is unknown`
          : 'it names no session';
  return `${head}; moved it to ${disposal.target}; ${state}`;
}
const reply = (
  status: number,
  value:
    | DaemonAnswer
    | QueueAnswer
    | CoordinatorAnswer
    | ChiefStatusAnswer
    | ChiefCommentAnswer
    | ChiefCommentsAnswer
    | ScreenAnswer
    | DaemonStatus,
) => Response.json(value, { status });
const refused = (status: number, line: string, code: ExitCode): Said => ({
  status,
  answer: { accepted: false, line: clip(line), code },
});
const send = ({ status, answer }: Said) => reply(status, answer);
const refusal = (status: number, line: string, code: ExitCode) => send(refused(status, line, code));
const codeOf = (error: unknown) => (error instanceof HostError ? error.code : exits.internal);
const described = (error: unknown) => (error instanceof Error ? error.message : String(error));
const crashed = (error: unknown) => {
  console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  return refusal(500, `daemon: ${described(error)}`, exits.internal);
};

function routeOutput(frames: AsyncLocalStorage<Frame>): void {
  const decoder = new TextDecoder();
  const tagged = (text: string) => {
    const frame = frames.getStore();
    const tag = `${new Date().toISOString()} ${frame ? frame.tag : 'daemon'}`;
    const lines = (text.endsWith('\n') ? text.slice(0, -1) : text).split('\n');
    for (const line of lines) if (frame && line.startsWith('daemon: ')) frame.last = line;
    return lines.map((line) => `${tag} ${line}`).join('\n');
  };
  const sink = (stream: 'out' | 'err', bytes: string | Uint8Array) => {
    if (bytes.length)
      frames.getStore()?.sink?.(stream, Buffer.from(bytes).toString('latin1'), typeof bytes === 'string');
  };
  const log = console.log;
  const error = console.error;
  console.log = (...args: unknown[]) => {
    const text = format(...args);
    sink('out', `${text}\n`);
    return Reflect.apply(log, console, [tagged(text)]);
  };
  console.error = (...args: unknown[]) => {
    const text = format(...args);
    sink('err', `${text}\n`);
    return Reflect.apply(error, console, [tagged(text)]);
  };
  const wrap = (stream: NodeJS.WriteStream, name: 'out' | 'err') => {
    const write = stream.write;
    stream.write = function (this: unknown, chunk: unknown, ...rest: unknown[]): boolean {
      const text = typeof chunk === 'string' ? chunk : chunk instanceof Uint8Array ? decoder.decode(chunk) : '';
      if (typeof chunk === 'string' || chunk instanceof Uint8Array) sink(name, chunk);
      return Reflect.apply(write, this, [text ? `${tagged(text)}\n` : chunk, ...rest]);
    };
  };
  wrap(process.stdout, 'out');
  wrap(process.stderr, 'err');
}

async function bodyText(request: Request): Promise<string | null> {
  if (Number(request.headers.get('content-length') ?? 0) > bodyLimit) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (request.body)
    for await (const chunk of request.body) {
      size += chunk.byteLength;
      if (size > bodyLimit) return null;
      chunks.push(chunk);
    }
  return Buffer.concat(chunks).toString('utf8');
}

function handoverOf(argv: readonly string[]): Handover | null {
  if (!argv.length) return { after: null, auto: null };
  const [flag, pid, start, option, value, ...rest] = argv;
  if (
    flag !== '--after' ||
    !/^[1-9][0-9]*$/.test(pid ?? '') ||
    !Number.isSafeInteger(Number(pid)) ||
    !start ||
    rest.length
  )
    return null;
  const after = { pid: Number(pid), start };
  if (option === undefined) return { after, auto: null };
  if (option !== '--auto' || value === undefined) return null;
  return { after, auto: carriedAuto(value) };
}

function carriedAuto(value: string): Carried {
  let carried: unknown = null;
  try {
    carried = JSON.parse(value);
  } catch {}
  if (carried !== null && typeof carried === 'object' && !Array.isArray(carried)) {
    const request = parseRequest('POST', '/auto', { on: true, ...carried });
    if (!('status' in request) && request.kind === 'auto' && request.on) return request;
  }
  return { refused: value };
}

async function outlived({ pid, start }: Identity): Promise<boolean> {
  const deadline = Date.now() + 60_000;
  while ((await processState(pid, start)) !== 'gone') {
    if (Date.now() >= deadline) {
      console.error(`daemon: the daemon PID ${pid} did not exit within 60 seconds; this successor stops`);
      return false;
    }
    await Bun.sleep(250);
  }
  return true;
}

async function inVersionFolder(revision: string): Promise<boolean> {
  try {
    return (await realpath(root)) === (await realpath(join(enginePaths().versions, revision)));
  } catch {
    return false;
  }
}

async function startSuccessor({ engine, auto, common, port, start, main, layout }: Spawn): Promise<ExitCode> {
  const end = async (line: string, code: ExitCode) => {
    console.error(line);
    await endHandover(layout);
    return code;
  };
  if (existsSync(layout.successorClaim)) return end(cancelLine, exits.done);
  const env = childEnv({ ...process.env, PORT: String(port) });
  delete env.HC_SCOPE;
  const [file, ...args] = daemonArgv(engine.root, [
    '--daemon',
    '--after',
    String(process.pid),
    start,
    ...(auto ? ['--auto', JSON.stringify(auto)] : []),
  ]);
  if (common)
    try {
      await moveTrunkCopy(common, engine.revision);
    } catch (error) {
      return end(
        `daemon: cannot move the trunk copy to ${shortRevision(engine.revision)}: ${described(error)}; run celetis daemon start`,
        exits.blocked,
      );
    }
  let pid: number;
  try {
    ({ pid } = await startDetached(file, args, { cwd: main, env, log: layout.daemonLog }));
  } catch (error) {
    return end(`daemon: cannot start the successor: ${described(error)}; run celetis daemon start`, exits.blocked);
  }
  try {
    await nameSuccessor(layout, pid);
    return exits.done;
  } catch (error) {
    return end(`daemon: cannot record the successor: ${described(error)}`, exits.blocked);
  }
}

export async function runDaemon(argv: readonly string[]): Promise<ExitCode> {
  installRecorder('daemon');
  readAsDaemon();
  const frames = new AsyncLocalStorage<Frame>();
  routeOutput(frames);
  const handover = handoverOf(argv);
  if (handover === null) {
    console.error('daemon: invalid internal request');
    return exits.usage;
  }
  try {
    if (handover.after && !(await outlived(handover.after))) return exits.prerequisite;
    const { code, successor } = await serve(frames, handover);
    return successor ? await startSuccessor(successor) : code;
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
    if (error.message) console.error(error.message);
    return error.code;
  }
}

async function serve(
  frames: AsyncLocalStorage<Frame>,
  handover: Handover,
): Promise<{ code: ExitCode; successor: Spawn | null }> {
  const checkout = await locateCheckouts(process.cwd());
  if (checkout.main === null || checkout.common === null)
    throw new HostError('celetis: need a Git checkout', exits.usage);
  const { main, common } = checkout;
  const top = checkout.mainTop as string;
  const paths = await daemonPaths(common);
  const { layout } = paths;
  const place: Place = { main, top, common, state: layout, root };
  ensureFolder(layout.root);
  for (const folder of [layout.daemon, layout.runs, privateState, daemonSockets]) ensureFolder(folder);
  if (process.platform === 'win32') {
    // Held until the process exits: a handle without FILE_SHARE_DELETE stops a rename of the folder.
    const refusal = socketFolderRefusal(
      holdFolder(daemonSockets.path) ??
        makePrivateFolder(daemonSockets.path) ??
        privateFolderProblem(daemonSockets.path),
    );
    if (refusal) throw refusal;
  }
  const start = await processStart(process.pid);
  if (!start)
    throw new HostError(
      'daemon: cannot read the process start of the daemon; allow process access and start the daemon again',
      exits.blocked,
    );
  const identity: DaemonIdentity = {
    schema: 1,
    pid: process.pid,
    start,
    revision: await engineRevision(root),
    main,
    common,
    socket: paths.socket,
  };
  if (handover.after && existsSync(layout.daemonSuccessor) && !(await claimHandover(layout))) {
    await cancelHandover(layout, common);
    console.error(cancelLine);
    return { code: exits.done, successor: null };
  }
  const owner = createLockOwner(main, start);
  const holder = await owner.take('daemon');
  if (holder !== null) {
    console.error(`daemon: another daemon of this repository has PID ${holder}; this one stops`);
    return { code: exits.prerequisite, successor: null };
  }
  const lifecycle = createLifecycle(layout.lifecycleLog, { pid: process.pid, revision: identity.revision }, (line) =>
    frames.exit(() => console.error(line)),
  );
  const daemonSite = { run: null, issue: null };
  lifecycle.record(daemonSite, () => [{ type: 'daemon.started', data: { successor: handover.after !== null } }]);

  const entries = new Map<string, Entry>();
  const slots = createSlots({
    main,
    runs: () =>
      [...entries.values()].map(({ handle }) => {
        const view = handle.view();
        return { id: handle.id, hold: view.hold, state: view.state };
      }),
    read: (terminal, signal) => readTerminal(terminal, { signal }),
    now: Date.now,
    closed: () => taking,
  });
  const runLifecycle: Lifecycle = {
    record(at, notes) {
      lifecycle.record(at, notes);
      slots.nudge();
      queue.moved();
    },
  };
  const kinds = sessionKinds(layout);
  const coordinatorSession = createSession(kinds.coordinator, place, checkout);
  const chiefSession = createSession(kinds.chief, place, checkout);
  const decisions = createDecisions(layout.decisions);
  const runFacts = (): RunFacts[] =>
    [...entries.values()].map(({ handle, outcome, answer }) => ({
      id: handle.id,
      kind: handle.input.kind,
      refused: answer === 'refused',
      view: handle.view(),
      outcome,
    }));
  const desk = createDesk({
    store: createQuestions(layout.questions),
    session: chiefSession,
    runs: runFacts,
    channels: async () => (await createOperation(checkout, {}, 'main')).mainConfig?.channels,
    read: async (issue) => {
      const { mainConfig } = await createOperation(checkout, {}, 'main');
      return (await services(mainConfig as Config, main).tracker.read(issue)).data;
    },
    key: process.env.AZURE_DEVOPS_EXT_PAT,
    transport: { fetch: (url, init) => fetch(url, init), now: Date.now },
  });
  const coordinator = createCoordinator({
    session: coordinatorSession,
    runs: runFacts,
    chief: chiefSession,
    decisions,
    desk,
  });
  const chief = createChief({
    sessions: { chief: chiefSession, coordinator: coordinatorSession },
    runs: runFacts,
    decisions,
    duty: createDuty(layout.duty),
    desk,
    // A restart that will turn auto mode on again is no end of auto mode.
    auto: () => (due === null ? autoNow() : 'on'),
    turnOn: (selection) => auto({ kind: 'auto', on: true, selection }),
  });
  const messageRouter = createMessageRouter({ main, common });
  const loops = new Set<Loop>();
  let staged: Engine | null = null;
  const landings = createLandings({
    main,
    top,
    common,
    kept: () => staged?.revision ?? identity.revision,
    start,
    pid: process.pid,
    lifecycle,
    enter: (target, sink, work) => frames.run({ tag: targetTag(target), last: null, sink }, work),
    installed: (engine) => {
      staged = engine;
    },
    idle: () => settle(),
  });
  const settle = () => {
    const stage = nextStage({
      waiting: landings.rows().length,
      staged: staged?.revision ?? null,
      own: identity.revision,
    });
    if (staged && stage === 'restarting.handover') restart(staged, common);
  };
  const trunkMove: TrunkMove | null = (await runsTrunkCopy(root, top, common))
    ? createTrunkMove({
        main: top,
        own: identity.revision,
        install: async (revision) =>
          installTrunkCopy({ main: top, common, branch: (await engineBranch(top)).name, revision }),
        staged: () => staged,
        landing: () => landings.rows().length > 0,
        stage: (engine) => {
          staged = engine;
          settle();
        },
      })
    : null;
  const opened = Promise.withResolvers<BoardHandle>();
  let board: BoardHandle | undefined;
  let taking = true;
  let stopping = false;
  let code: ExitCode = exits.done;
  const claim: { successor: Successor | null } = { successor: null };
  let wake: () => void = () => {};
  const asked = new Promise<void>((done) => {
    wake = done;
  });
  const stop = (status: ExitCode, line?: string) => {
    if (stopping && claim.successor === null) {
      if (status === exits.blocked || status === exits.prerequisite) code = status;
      return;
    }
    code = status;
    if (line) frames.exit(() => console.error(line));
    if (stopping) {
      claim.successor = null;
      frames.exit(() => console.error(cancelLine));
      return;
    }
    stopping = true;
    wake();
  };
  const restart = (engine: Engine, common: string | null) => {
    if (stopping) return;
    frames.exit(() => console.log(`daemon: restarts on the engine at ${shortRevision(engine.revision)}`));
    const kept = [...loops].find(({ control }) => control.active && !control.leaving) ?? null;
    claim.successor = { engine, auto: carriedOf(kept, due), common };
    stop(exits.done);
  };
  const autoNow = (): DaemonStatus['auto'] =>
    [...loops].some(({ control }) => control.active && !control.leaving) ? 'on' : loops.size ? 'stopping' : 'off';
  let autoWritten: DaemonStatus['auto'] = 'off';
  const noteAuto = (code: ExitCode | null) => {
    const from = autoWritten;
    const to = autoNow();
    if (to === from) return;
    autoWritten = to;
    lifecycle.record(daemonSite, () => [{ type: 'auto.status', data: { from, to, code: to === 'off' ? code : null } }]);
  };
  let due: AutoRequest | null = null;
  const fatal = () => stop(exits.blocked);
  const removed = () => stop(exits.prerequisite, removedLine);
  const hooksOf = (gh: boolean): RunHooks => ({
    ready: () => requireSetup(gh, main),
    removed,
    fatal,
    chief: chief.wanted,
  });

  const tellDesk = ({ handle }: Entry) => {
    const { issue } = handle.view();
    if (issue !== null) desk.ended(issue, handle.id);
  };
  const ended = (entry: Entry, end: RunEnd) => {
    if (end.kind === 'detached') return;
    entry.outcome = { kind: end.kind, reason: clip(end.reason), code: end.code };
    tellDesk(entry);
    if (end.code !== exits.done)
      recordEvent({
        name: 'run-exit',
        message: entry.frame.last ?? end.reason,
        issue: entry.handle.view().issue,
        code: end.code,
      });
    const { input } = entry.handle;
    const counts = due !== null || [...loops].some(({ control }) => control.active && control.ending !== 'error');
    if (input.kind !== 'auto' || end.code === exits.done || !counts) return;
    const { step } = entry.handle.view();
    void chief
      .apply({
        type: 'RUN_FAILED',
        failure: {
          issue: input.number,
          step: slotWorks.find((work) => work === step) ?? null,
          cause: end.failure?.cause ?? null,
          error: end.failure?.error ?? null,
          detail: end.failure?.detail ?? clip(end.reason),
          at: Date.now(),
        },
      })
      .catch(() => {});
  };
  const failed = (entry: Entry, error: unknown) => {
    const message = described(error);
    frames.run(entry.frame, () => console.error(error instanceof Error ? (error.stack ?? message) : message));
    entry.outcome = { kind: 'stopped', reason: clip(message), code: exits.internal };
    tellDesk(entry);
    recordEvent({ name: 'run-defect', message, issue: entry.handle.view().issue, error });
  };
  const journal = (record: RunRecord) =>
    writeRunRecord(layout.runs.path, record).catch((error: unknown) => {
      throw new HostError(
        `daemon: cannot write the run record ${layout.runRecord(record.id)}: ${described(error)}`,
        exits.blocked,
      );
    });
  const forget = async (entry: Entry, end: RunEnd | null) => {
    if (end?.kind === 'detached' && (entry.answer === 'none' || entry.answer === 'sent')) return;
    await removeRunRecord(layout.runs.path, entry.handle.id).catch((error: unknown) =>
      frames.run(entry.frame, () => console.error(`daemon: cannot remove the run record: ${described(error)}`)),
    );
  };
  const launch = <T extends Readonly<{ handle: RunHandle }>>(start: () => T, answer: Answer = 'none'): T => {
    const frame: Frame = { tag: '', last: null, sink: null };
    const run = frames.run(frame, start);
    const { handle } = run;
    frame.tag = handle.id.slice(0, 8);
    const entry: Entry = { handle, frame, outcome: null, settled: Promise.resolve(), answer };
    entry.settled = handle.done.then(
      async (end) => {
        slots.leave(handle.id);
        ended(entry, end);
        await forget(entry, end);
      },
      async (error: unknown) => {
        slots.leave(handle.id);
        failed(entry, error);
        await forget(entry, null);
      },
    );
    entries.set(handle.id, entry);
    if (stopping) handle.detach();
    return run;
  };
  const begin = (input: RunInput, gh: boolean) =>
    launch(
      () => ({ handle: createRun(place, input, { hooks: hooksOf(gh), journal, lifecycle: runLifecycle, slots }) }),
      'pending',
    ).handle;
  const takenOver = new Set<Entry>();
  const endCodeOf = ({ outcome }: Entry): ExitCode => outcome?.code ?? exits.done;
  const failedTakenOver = () => [...takenOver].map(endCodeOf).find((code) => code !== exits.done);
  const takeOver = (entry: Entry) => {
    takenOver.add(entry);
    const endOnFailure = () => {
      if (endCodeOf(entry) === exits.done) return;
      for (const { adopts, control } of loops) if (adopts) control.ending ??= 'run';
    };
    entry.handle.done.then(endOnFailure, endOnFailure);
  };
  const openLoop = (selection: Selection, adopted?: Promise<ExitCode>): Loop => {
    const control: Control = {
      active: true,
      leaving: false,
      ending: adopted && failedTakenOver() !== undefined ? 'run' : null,
    };
    const abort = new AbortController();
    const started = autoLoop(
      place,
      { selection },
      {
        hooks: hooksOf(true),
        active: () => control.active,
        signal: abort.signal,
        launch,
        ending: (why) => {
          if (!control.leaving) control.ending = endingAfter(control.ending, why);
        },
        leaving: () => {
          control.leaving = true;
          noteAuto(null);
        },
        journal,
        lifecycle: runLifecycle,
        slots,
        adopted,
      },
    );
    let exit: ExitCode = exits.internal;
    let began = false;
    void started.admitted.then(({ ok }) => {
      began = ok;
    });
    const loop: Loop = {
      control,
      abort,
      admitted: started.admitted,
      done: started.done
        .then(
          (code) => {
            exit = code;
          },
          (error: unknown) => {
            console.error(error instanceof Error ? (error.stack ?? described(error)) : described(error));
            recordEvent({ name: 'run-defect', message: described(error), error });
          },
        )
        .finally(() => {
          loops.delete(loop);
          noteAuto(exit);
          if (began && control.active && control.ending !== null) chief.autoEnded(control.ending);
        }),
      selection,
      adopts: adopted !== undefined,
    };
    loops.add(loop);
    noteAuto(null);
    return loop;
  };

  const row = async ({ handle, frame, outcome }: Entry): Promise<RunRow> => {
    const view = handle.view();
    return {
      id: handle.id,
      kind: handle.input.kind,
      issue: view.issue,
      numbers: view.numbers === null ? null : [...view.numbers],
      step: view.step,
      host: view.host,
      tab: view.tab,
      terminal: view.terminal,
      state: view.state,
      line: frame.last === null ? null : clip(frame.last),
      changedMs: view.changedMs,
      session: view.barrier === null ? null : await processState(view.barrier.pid, view.barrier.start),
      attention: coordinator.attention(handle.id),
      outcome,
      failure: view.failure && { ...view.failure, detail: clip(view.failure.detail) },
      revision: view.revision ?? undefined,
    };
  };
  const status = async (): Promise<DaemonStatus> => {
    const coordinatorRevision = coordinator.startRevision();
    return {
      schema: 1,
      daemon: identity,
      board: (await opened.promise).url,
      auto: autoNow(),
      runs: await Promise.all([...entries.values()].map(row)),
      landings: landings.rows(),
      coordinator: coordinator.live(),
      coordinatorRevision,
      chief: chief.live(),
      chiefStopped: chief.stopped(),
      chiefRevision: chief.startRevision(),
      errand: chief.errand(),
      slots: await slots.fresh(),
    };
  };
  const verdict = (admission: Admission, run: string | null): Said => {
    if (stopping) return refused(503, stopLine, exits.prerequisite);
    if (admission.ok) {
      const { waits } = admission;
      if (waits === undefined) return { status: 200, answer: { accepted: true, run } };
      return {
        status: 200,
        answer: { accepted: true, run, waits: `waits for a free slot (${waits.working} of ${waits.max ?? '?'} work)` },
      };
    }
    return refused(409, admission.line, admission.code);
  };
  const runVerdict = async (handle: RunHandle): Promise<Said> => {
    const said = verdict(await handle.admitted, handle.id);
    const entry = entries.get(handle.id);
    if (entry) entry.answer = said.status === 200 ? 'sent' : 'refused';
    return said;
  };
  const answerRun = async (handle: RunHandle) => send(await runVerdict(handle));
  const accepted: Said = { status: 200, answer: { accepted: true, run: null } };
  const waiting: AutoRequest[] = [];
  const loopsDone = () => Promise.all([...loops].map((each) => each.done));
  const auto = async (request: AutoRequest, adopted?: Promise<ExitCode>): Promise<Said> => {
    const { on, selection } = request;
    if (!on) {
      waiting.length = 0;
      due = null;
      for (const { control } of loops) control.active = false;
      noteAuto(null);
      return accepted;
    }
    waiting.push(request);
    for (;;) {
      if (stopping) return refused(503, stopLine, exits.prerequisite);
      const turn = turnOf(waiting, request);
      if (turn === 'replaced') return accepted;
      if (turn === 'wait') {
        await loopsDone();
        continue;
      }
      const kept = [...loops].find((each) => !each.control.leaving);
      const line = endLine(kept?.control ?? null);
      if (line !== null) {
        waiting.pop();
        console.error(line);
        return refused(409, line, exits.prerequisite);
      }
      if (kept) {
        waiting.length = 0;
        due = null;
        kept.control.active = true;
        noteAuto(null);
        return verdict(await kept.admitted, null);
      }
      if (!loops.size) {
        waiting.length = 0;
        due = null;
        return verdict(await openLoop(selection, adopted).admitted, null);
      }
      await loopsDone();
    }
  };
  const switchAuto = async (request: AutoRequest): Promise<Said> => {
    const said = await auto(request);
    // The chief logs its own fault, and a fault of its record never refuses auto mode.
    if (said.answer.accepted)
      await chief.apply({ type: request.on ? 'YOU_TURNED_AUTO_ON' : 'YOU_TURNED_AUTO_OFF' }).catch(() => {});
    return said;
  };
  const queue = createQueueStarter({
    scan: (options) => startQueue(main, common, options),
    launch: (found, token, line) => {
      const host = explicitHost(found.choice);
      const selection: HostSelection = host === null ? {} : { saved: host };
      const { handle } = launch(() => ({
        handle: createRun(
          place,
          { kind: 'queue', id: found.id, token, selection },
          { hooks: hooksOf(true), journal, lifecycle: runLifecycle, slots: line },
        ),
      }));
      const entry = entries.get(handle.id) as Entry;
      return { handle, settled: entry.settled, reason: () => entry.outcome?.reason ?? null };
    },
    fail: (start, reason) => failQueueLaunch(main, common, start, reason),
    runs: () => [...entries.values()].map(({ handle }) => handle),
    slots,
    stopping: () => stopping,
    error: (line) => console.error(line),
  });
  const wakeQueue = async ({ id, choice }: Wake): Promise<Said> => {
    try {
      const record = await readQueue(main, common, createLockOwner(main));
      if (record?.id !== id || !record.choice || !sameChoice(record.choice, choice))
        return refused(409, 'queue: the queue changed; refresh the queue', exits.prerequisite);
    } catch (error) {
      console.error(described(error));
      return refused(409, described(error), codeOf(error));
    }
    const known = new Set(entries.keys());
    await queue.work();
    await Promise.all(
      [...entries]
        .filter(([key, { handle }]) => !known.has(key) && handle.input.kind === 'queue')
        .map(([, { handle, settled }]) => Promise.race([handle.admitted, settled])),
    );
    const { working, max, line } = await slots.fresh();
    return line.some((waiter) => waiter.why === 'queue')
      ? verdict({ ok: true, waits: { working, max } }, null)
      : accepted;
  };
  const changeQueue = async (
    use: 'add' | 'act' | 'read',
    selection: Selection,
    change: (operation: Operation) => Promise<QueueReceipt>,
  ) => {
    let operation: Operation;
    let receipt: QueueReceipt;
    try {
      const queue = await readQueue(main, common, createLockOwner(main));
      operation = await createOperation(checkout, queueSelection(queue, use, selection), 'main');
      receipt = await change(operation);
    } catch (error) {
      return refusal(409, described(error), codeOf(error));
    }
    const { view, wake } = receipt;
    if (wake) await queue.work();
    return reply(200, { accepted: true, run: null, view });
  };
  const pressing = new Set<IssueKey>();
  const pressOnce = async (number: IssueKey, act: () => Promise<Response>) => {
    if (pressing.has(number))
      return refusal(409, `daemon: a press of #${number} runs; wait for its answer`, exits.prerequisite);
    pressing.add(number);
    try {
      return await act();
    } finally {
      pressing.delete(number);
    }
  };
  const liveEntry = (number: IssueKey) =>
    [...entries.values()].find(({ handle }) => {
      const view = handle.view();
      return view.issue === number && view.state !== 'ending' && view.state !== 'finished';
    });
  const releaseIssue = async (owner: LockOwner, number: IssueKey) => {
    const name = issueLock(number);
    const cause = (await owner.release(name)) === null ? null : await owner.release(name);
    if (cause !== null)
      console.error(
        `daemon: cannot release the lock ${name}: ${cause}; restart the daemon: celetis daemon stop, then celetis daemon start`,
      );
  };
  const refused409 = (error: unknown) => {
    if (!(error instanceof HostError)) throw error;
    return refusal(409, error.message, error.code);
  };
  const sessionReply = async (
    work: () => Promise<{
      status: number;
      answer: DaemonAnswer | CoordinatorAnswer | ChiefStatusAnswer | ChiefCommentAnswer | ChiefCommentsAnswer;
    }>,
  ) => {
    try {
      const { status, answer } = await work();
      return reply(status, answer);
    } catch (error) {
      return refused409(error);
    }
  };
  const resumeRun = async (number: IssueKey, terminal: string | null) => {
    const entry = liveEntry(number);
    if (entry) {
      try {
        await entry.handle.resume(terminal);
      } catch (error) {
        return refused409(error);
      }
      return reply(200, { accepted: true, run: null });
    }
    const failed = terminal === null ? await readFailedAttempt(common, number) : null;
    if (failed === null || !actionsOf(failed.cause, failed.attempt.host).includes('resume'))
      return refusal(409, staleLine(number), exits.prerequisite);
    return answerRun(begin({ kind: 'resume', number, selection: {} }, false));
  };
  const freshRun = async (number: IssueKey, terminal: string | null) => {
    if (landingOf(landings.rows(), number))
      return refusal(
        409,
        `daemon: a landing of #${number} runs. Wait for the landing to end, then press again.`,
        exits.prerequisite,
      );
    const entry = liveEntry(number);
    if (!entry && terminal !== null) return refusal(409, staleLine(number), exits.prerequisite);
    try {
      await entry?.handle.fresh(terminal);
    } catch (error) {
      return refused409(error);
    }
    const failed = await readFailedAttempt(common, number);
    if (failed === null)
      return refusal(409, `daemon: #${number} has no failed attempt now; read the board again`, exits.prerequisite);
    const { host, work } = failed.attempt;
    if (host === 'codex') return refusal(409, `daemon: ${codexStopLine}`, exits.prerequisite);
    const step = steps.find((each) => each === work);
    if (step === undefined || !actionsOf(failed.cause, host).includes('fresh'))
      return refusal(
        409,
        `daemon: #${number}: ${causeLabels[failed.cause]} has no Start fresh; read the board again`,
        exits.prerequisite,
      );
    const owner = createLockOwner(main, start);
    const holder = await owner.take(issueLock(number));
    try {
      if (holder !== null || liveEntry(number))
        return refusal(409, `daemon: #${number} runs now; read the board again`, exits.prerequisite);
      await archiveSession(main, number, failed.attempt.id, owner);
    } catch (error) {
      return refused409(error);
    } finally {
      await releaseIssue(owner, number);
    }
    return answerRun(
      begin({ kind: 'number', number, selection: { explicit: host }, effort: null, model: null, step }, true),
    );
  };
  const acceptRun = async (number: IssueKey, selection: Selection) => {
    try {
      const { readDecision } = await import('../resolver/resolver.ts');
      const { lineOf } = await import('../resolver/lines.ts');
      const { next, stderr } = await readDecision(number, await createOperation(checkout, selection, 'main'));
      process.stderr.write(stderr);
      if (next.kind === 'observed') return refusal(409, lineOf(number, next), exits.blocked);
      if (next.kind !== 'stop' || next.reason !== 'epic-waits')
        return refusal(409, `run: #${number} is no epic that waits for its acceptance`, exits.prerequisite);
      const { why, closed, total } = next;
      const wait = { why, closed, total };
      const aside = await readSetAside(common).catch((error: Error) => error);
      if (aside instanceof Error) return refusal(409, `run: ${aside.message}; nothing started`, exits.blocked);
      if (aside.has(number))
        return refusal(
          409,
          `run: #${number} is set aside, so nothing started; only the maintainer starts its acceptance: celetis accept-epic ${number}`,
          exits.prerequisite,
        );
      if (await isRecorded(common, number, acceptanceLine(number, wait)))
        return refusal(
          409,
          `run: an earlier acceptance of #${number} changed nothing (${why}); for a second attempt, run celetis accept-epic ${number}`,
          exits.prerequisite,
        );
      return answerRun(begin({ kind: 'accept', number, selection, wait }, true));
    } catch (error) {
      return refused409(error);
    }
  };
  const pressIo = (config: Config): PressIo => ({
    main,
    top,
    config,
    owner: createLockOwner(main, start),
    busy: (number) =>
      landingOf(landings.rows(), number) ||
      [...entries.values()].some(({ handle, outcome }) => outcome === null && handle.view().issue === number)
        ? `daemon: #${number} has a landing or a run now; wait for its end, then press again`
        : null,
    land: async ({ number, subject }) =>
      stopping
        ? { code: exits.prerequisite, line: stopLine }
        : landingResult(
            landings.answer({ kind: 'land', number, subject, selection: {}, from: main }, new AbortController().signal),
          ),
  });
  const press = (number: IssueKey, act: (io: PressIo) => Promise<PressAnswer>) =>
    pressOnce(number, async () => {
      try {
        const { mainConfig } = await createOperation(checkout, {}, 'main');
        if (!mainConfig) return refusal(409, 'daemon: the main checkout has no configuration', exits.prerequisite);
        const answer = await act(pressIo(mainConfig));
        return answer.ok ? reply(200, { accepted: true, run: null }) : refusal(409, answer.line, answer.code);
      } catch (error) {
        return refused409(error);
      }
    });
  const respond = async (request: Request): Promise<Response> => {
    if (stopping && claim.successor === null) return refusal(503, stopLine, exits.prerequisite);
    let body: unknown = null;
    if (request.method === 'POST') {
      const text = await bodyText(request);
      if (text === null) return refusal(413, `daemon: a request body has at most ${bodyLimit} bytes`, exits.usage);
      try {
        body = JSON.parse(text);
      } catch {
        return refusal(400, requestUsage, exits.usage);
      }
    }
    const parsed = parseRequest(request.method, new URL(request.url).pathname, body);
    if ('status' in parsed) return refusal(parsed.status, parsed.line, exits.usage);
    if (stopping && (parsed.kind !== 'stop' || claim.successor === null))
      return refusal(503, stopLine, exits.prerequisite);
    if (taking && boardRequests.has(parsed.kind)) return refusal(503, takeoverLine, exits.prerequisite);
    switch (parsed.kind) {
      case 'status':
        return reply(200, await status());
      case 'stop':
        if (stopping) {
          stop(exits.done);
          return refusal(200, cancelLine, exits.done);
        }
        stop(exits.done);
        return reply(200, { accepted: true, run: null });
      case 'auto':
        return send(await switchAuto(parsed));
      case 'queue':
        return send(await wakeQueue(parsed));
      case 'queue-action': {
        const { action, selection } = parsed;
        return changeQueue(action.kind === 'add' ? 'add' : 'act', selection, (operation) =>
          admitQueue(operation, action),
        );
      }
      case 'queue-reconcile':
        return changeQueue('read', {}, (operation) => reconcileQueue(operation));
      case 'land': {
        if (!('number' in parsed)) {
          const target = targetOf(parsed);
          return landings.rows().some((row) => targetTag(row) === targetTag(target))
            ? refusal(
                409,
                `daemon: the landing of ${shownTarget(target)} runs or waits; wait for its end`,
                exits.prerequisite,
              )
            : landings.answer(parsed, request.signal);
        }
        const line = landingStopRefusal(
          parsed.number,
          [...entries.values()].map(({ handle }) => handle.view()),
        );
        if (line !== null) return refusal(409, `daemon: ${line}`, exits.prerequisite);
        return landings.answer(parsed, request.signal);
      }
      case 'held-land':
        return press(parsed.number, (io) => pressLand(parsed, io));
      case 'held-discard':
        return press(parsed.number, (io) => pressDiscard(parsed.number, io));
      case 'trunk-move': {
        if (trunkMove === null)
          return refusal(409, 'daemon: this daemon runs no trunk copy of a Celetis source', exits.prerequisite);
        const answer = await trunkMove.request(parsed.target);
        return answer.accepted ? reply(200, { accepted: true, run: null }) : refusal(409, answer.line, answer.code);
      }
      case 'coordinator-open': {
        const { status, answer } = await coordinator.open(parsed.selection);
        return reply(status, answer);
      }
      case 'coordinator-read': {
        const { status, answer } = await coordinator.read(parsed.number);
        return reply(status, answer);
      }
      case 'coordinator-send':
        return sessionReply(() => coordinator.send(parsed));
      case 'coordinator-deliver':
        return sessionReply(() => coordinator.deliver(parsed));
      case 'coordinator-pass':
        return sessionReply(() => coordinator.pass(parsed));
      case 'coordinator-end-assist': {
        const { status, answer } = await coordinator.end(parsed);
        return reply(status, answer);
      }
      case 'chief-open':
        return sessionReply(() => (parsed.auto ? chief.leave(parsed.selection) : chief.open(parsed.selection, 'user')));
      case 'chief-end':
        return sessionReply(() => chief.end(parsed));
      case 'chief-status':
        return sessionReply(() => chief.status());
      case 'chief-answer':
        return sessionReply(() => chief.answer(parsed));
      case 'chief-order':
        return sessionReply(() => chief.order(parsed));
      case 'chief-told':
        return sessionReply(() => chief.told(parsed));
      case 'chief-coordinator':
        return sessionReply(() => chief.openCoordinator(parsed));
      case 'chief-resume':
        return sessionReply(() => chief.resume(parsed));
      case 'chief-comment':
        return sessionReply(() => chief.comment(parsed));
      case 'chief-comments':
        return sessionReply(() => chief.comments(parsed));
      case 'run': {
        const { number, selection, effort, model } = parsed;
        return answerRun(begin({ kind: 'number', number: number, selection, effort, model }, true));
      }
      case 'resume':
        return answerRun(begin({ kind: 'resume', number: parsed.number, selection: parsed.selection }, false));
      case 'assist':
        return answerRun(begin({ kind: 'assist', number: parsed.number, selection: parsed.selection }, true));
      case 'run-accept':
        return acceptRun(parsed.number, parsed.selection);
      case 'aside': {
        const { number } = parsed;
        const asideOwner = createLockOwner(main, start);
        const holder = await asideOwner.take(issueLock(number));
        try {
          if (
            holder !== null ||
            [...entries.values()].some(({ handle }) => {
              const view = handle.view();
              return view.issue === number && view.state !== 'finished';
            })
          )
            return refusal(409, `daemon: #${number} runs now; use Stop`, exits.prerequisite);
          await setAside(common, number);
        } finally {
          await releaseIssue(asideOwner, number);
        }
        return reply(200, { accepted: true, run: null });
      }
      case 'halt': {
        const { number, terminal } = parsed;
        const entry = liveEntry(number);
        const line = stopRefusal(
          number,
          entry?.handle.view() ?? null,
          entry?.handle.input.kind ?? null,
          landingOf(landings.rows(), number) !== undefined,
          terminal,
        );
        if (line !== null) return refusal(409, `daemon: ${line}`, exits.prerequisite);
        try {
          await entry?.handle.halt(terminal);
        } catch (error) {
          return refused409(error);
        }
        return reply(200, { accepted: true, run: null });
      }
      case 'continue':
        return pressOnce(parsed.number, () => resumeRun(parsed.number, parsed.terminal));
      case 'fresh':
        return pressOnce(parsed.number, () => freshRun(parsed.number, parsed.terminal));
      case 'retry': {
        const { number, waitId } = parsed;
        const waiting = async (record: QuotaRecovery): Promise<ProcessState> => {
          if (record.daemon.pid !== identity.pid || !sameStart(record.daemon.start, identity.start))
            return daemonState(record.daemon);
          return retryOwner(
            number,
            [...entries.values()].map(({ handle }) => handle.view()),
          );
        };
        try {
          await retryQuota(main, number, waitId, waiting);
        } catch (error) {
          if (!(error instanceof HostError)) throw error;
          return refusal(409, error.message, error.code);
        }
        return reply(200, { accepted: true, run: null });
      }
    }
  };

  const answering = new Set<Promise<Response>>();
  const answered = async (answer: Promise<Response>) => {
    answering.add(answer);
    try {
      return await (await answer).json();
    } finally {
      answering.delete(answer);
    }
  };
  const inProcess = async (work: () => Promise<{ status: number; answer: DaemonAnswer | CoordinatorAnswer }>) => {
    if (stopping) return refusal(503, stopLine, exits.prerequisite);
    if (taking) return refusal(503, takeoverLine, exits.prerequisite);
    const { status, answer } = await work();
    return reply(status, answer);
  };
  const dispatcher: BoardDaemon = {
    send: ({ kind, ...fields }) => {
      const request = new Request(`http://daemon${requestPaths[kind]}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(fields),
      });
      return answered(respond(request).catch(crashed));
    },
    status,
    coordinator: {
      facts: () => coordinator.facts(),
      open: () => answered(inProcess(() => coordinator.open({}, true)).catch(crashed)),
      act: (request) => answered(inProcess(() => coordinator.act(request)).catch(crashed)),
    },
  };

  const handlers = new Map<NodeJS.Signals, () => void>();
  let closing: LifecycleData['daemon.ended'] = { code: exits.internal, restart: false };
  try {
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
      const handler = () => stop(signalExit(constants.signals[signal]));
      handlers.set(signal, handler);
      process.on(signal, handler);
    }
    const { mainConfig } = await createOperation(checkout, {}, 'main');
    const port = mainConfig?.board?.port ?? 4403;
    due = autoAtStart(handover.auto);
    const env = { ...process.env };
    // PORT is the port of the board only, so runs and landings never get it.
    delete process.env.PORT;
    // The record is read before the board opens, so no read of the board sees a live session with no record.
    await chief.adopt(handover.after === null);
    await coordinator.adopt();
    await desk.adopt();
    board = await startBoard(main, top, port, await celetisAdapter(main, dispatcher), {
      env,
      revision: identity.revision,
      handover: handover.after !== null,
      versioned: await inVersionFolder(identity.revision),
      trunk: trunkMove,
      successor: () => claim.successor?.engine.revision ?? null,
      restarting: () => stopping,
      restart: (engine) => restart(engine, null),
    });
    opened.resolve(board);
    for (const read of sessionsFirst(await readRunRecords(layout.runs.path))) {
      if (read.kind === 'unread') {
        console.error(
          `daemon: cannot take over ${read.path}: ${read.reason}; the next start reads it again; its session stays in its tab`,
        );
        lifecycle.record({ run: read.id, issue: null }, () => [
          { type: 'run.refused', data: { reason: read.reason, moved: null, session: null } },
        ]);
        continue;
      }
      if (read.kind === 'refused') {
        const session = await refusalSession(read.barrier);
        const disposal = await disposeRunRecord(read.path, layout.refused, read.id, new Date());
        console.error(refusalLine(read, session, disposal));
        lifecycle.record({ run: read.id, issue: read.issue }, () => [
          {
            type: 'run.refused',
            data: { reason: read.reason, moved: disposal.moved ? disposal.target : null, session },
          },
        ]);
        continue;
      }
      const { record } = read;
      const run = launch(() => ({
        handle: createRun(place, record.input, {
          hooks: hooksOf(!unwatched(record.input.kind)),
          locks: createLockOwner(main),
          journal,
          lifecycle: runLifecycle,
          slots: record.input.kind === 'queue' ? queue.line : slots,
          from: record,
        }),
      }));
      if (record.input.kind === 'auto') takeOver(entries.get(run.handle.id) as Entry);
      await run.handle.admitted;
    }
    await queue.work(true);
    coordinator.watch();
    chief.watch();
    desk.watch();
    messageRouter.watch();
    taking = false;
    slots.nudge();
    rmSync(paths.socket, { force: true });
    const server = Bun.serve({ unix: paths.socket, fetch: respond, error: crashed });
    await writeAtomic(paths.identity, `${JSON.stringify(identity)}\n`);
    console.log(`daemon: PID ${process.pid} serves ${paths.socket}`);
    if (handover.after) await endHandover(layout);
    const poll = setInterval(() => {
      void versionFolderGone(root).then((missing) => {
        if (missing) removed();
      });
    }, 5000);
    if (handover.auto && 'refused' in handover.auto)
      console.error(
        `daemon: this engine refuses the carried auto mode ${clip(printable(handover.auto.refused))}; auto mode stays off`,
      );
    if (due) {
      const endCode = Promise.all([...takenOver].map(({ settled }) => settled)).then(
        () => failedTakenOver() ?? exits.done,
      );
      const said = await auto(due, endCode);
      due = null;
      // The loop prints the line of its own refusal; only the stop refusal is not in the log yet.
      if (said.status === 503 && !said.answer.accepted) console.error(said.answer.line);
    }
    await asked;
    if (claim.successor)
      await beginHandover(layout, start, claim.successor.common).catch((error) =>
        console.error(`daemon: cannot record the restart: ${described(error)}`),
      );
    await Promise.all([coordinator.close(), chief.close(), desk.close()]);
    await messageRouter.close();
    clearInterval(poll);
    for (const { handle } of entries.values()) handle.detach();
    for (const loop of loops) {
      loop.control.active = false;
      loop.abort.abort();
    }
    noteAuto(null);
    const landed = landings.stop();
    const settle = async () => {
      let waited = -1;
      while (waited < entries.size || loops.size) {
        waited = entries.size;
        await Promise.all([
          ...[...entries.values()].map((each) => each.settled),
          ...[...loops].map((each) => each.done),
        ]);
      }
    };
    await settle();
    await Promise.race([Promise.all(answering), Bun.sleep(5000)]);
    await settle();
    await landed;
    await board.close();
    const closed = await Promise.race([server.stop().then(() => true), Bun.sleep(5000).then(() => false)]);
    if (!closed) await server.stop(true);
    await rm(paths.identity, { force: true });
    const { successor } = claim;
    if (!successor) await endHandover(layout);
    closing = { code, restart: successor !== null };
    return { code, successor: successor && { ...successor, port: board.port, start, main, layout } };
  } catch (error) {
    closing = { code: codeOf(error), restart: false };
    throw error;
  } finally {
    for (const [signal, handler] of handlers) process.off(signal, handler);
    await board?.close();
    lifecycle.record(daemonSite, () => [{ type: 'daemon.ended', data: closing }]);
    await owner.releaseAll();
  }
}
