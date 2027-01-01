import { randomUUID } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import type { CheckoutIdentity, HostSelection, Operation } from '../../command/operation.ts';
import type { Lifecycle } from '../../daemon/lifecycle.ts';
import type { Slots } from '../../daemon/slots.ts';
import type { QueueRecord } from '../../queue/types.ts';
import type { Identity, LockOwner } from '../../state/locks.ts';
import type { IssueKey } from '../../tracker/key.ts';
import type { Admission, Place, RunHooks, RunInput, RunView } from '../engine.ts';
import type { Event, EventOf, Flags } from '../machine/types.ts';
import type { QuotaRecovery } from '../quota-recovery.ts';
import type { RunRecord } from '../record.ts';
import type { StepEndRecord } from '../step-end.ts';
import { createOperations } from './operation.ts';
import { createQueue } from './queue.ts';
import { createRecovery } from './recovery.ts';
import { createRetry } from './retry.ts';
import { createSession } from './session.ts';
import { createStatus } from './status.ts';
import { createUsage, type Sessions } from './usage.ts';
import { createWatch } from './watch.ts';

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

type SessionTab = { terminal: string; tab: string; unreleased: string; watchDir: string; exitBegun: boolean };

export type Scope = Readonly<{
  id: string;
  place: Place;
  input: RunInput;
  options: Options;
  tabs: { finished: string };
  detach: AbortController;
  halt: AbortController;
  quit: AbortController;
  halted: Promise<null>;
  rest: (ms: number) => Promise<void>;
  sessions: Sessions;
  tab: SessionTab;
}>;

export function createIo(place: Place, input: RunInput, options: Options, from: RunRecord | undefined) {
  const { hooks, locks } = options;
  const id = from?.id ?? randomUUID();
  let admit: (admission: Admission) => void = () => {};
  const admitted = new Promise<Admission>((done) => {
    admit = done;
  });
  const tabs = options.tabs ?? { finished: '' };
  const detach = new AbortController();
  const halt = new AbortController();
  const quit = new AbortController();
  const halted = new Promise<null>((done) => halt.signal.addEventListener('abort', () => done(null), { once: true }));
  const rest = (ms: number) => pause(ms, undefined, { signal: halt.signal }).catch(() => {});
  const sessions: Sessions = new Map();
  let keepsLock = false;
  let daemon: Identity;
  const tab: SessionTab = { terminal: '', tab: '', unreleased: '', watchDir: '', exitBegun: false };
  const scope: Scope = { id, place, input, options, tabs, detach, halt, quit, halted, rest, sessions, tab };
  const status = createStatus(scope, from);
  const operations = createOperations(scope, status);
  const queue = createQueue(scope, status);
  const usage = createUsage(scope);
  const retry = createRetry(scope, status);
  const watch = createWatch(scope, status, operations);
  const recovery = createRecovery(scope, status, queue.issueHooks, admit, () => daemon);
  const session = createSession(scope, status);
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
      return operations.checkout;
    },
    set checkout(value: CheckoutIdentity) {
      operations.checkout = value;
    },
    get operation() {
      return operations.operation;
    },
    set operation(value: Operation) {
      operations.operation = value;
    },
    get initial() {
      return operations.initial;
    },
    set initial(value: Operation | undefined) {
      operations.initial = value;
    },
    get selection() {
      return operations.selection;
    },
    set selection(value: HostSelection) {
      operations.selection = value;
    },
    get queue() {
      return queue.queue;
    },
    set queue(value: QueueRecord | null) {
      queue.queue = value;
    },
    get queueIssue() {
      return queue.queueIssue;
    },
    set queueIssue(value: IssueKey | null) {
      queue.queueIssue = value;
    },
    get queueWritable() {
      return queue.queueWritable;
    },
    set queueWritable(value: boolean) {
      queue.queueWritable = value;
    },
    get storageFailed() {
      return queue.storageFailed;
    },
    set storageFailed(value: boolean) {
      queue.storageFailed = value;
    },
    get recovery() {
      return recovery.recovery;
    },
    set recovery(value: QuotaRecovery | null) {
      recovery.recovery = value;
    },
    get daemon() {
      return daemon;
    },
    set daemon(value: Identity) {
      daemon = value;
    },
    get terminal() {
      return tab.terminal;
    },
    set terminal(value: string) {
      tab.terminal = value;
    },
    get tab() {
      return tab.tab;
    },
    set tab(value: string) {
      tab.tab = value;
    },
    get shown() {
      return status.shown;
    },
    set shown(value: RunView) {
      status.shown = value;
    },
    get told() {
      return status.told;
    },
    set told(value: string | null) {
      status.told = value;
    },
    get stopping() {
      return status.stop !== null;
    },
    flagCleared: status.flagCleared,
    get keepsLock() {
      return keepsLock;
    },
    set keepsLock(value: boolean) {
      keepsLock = value;
    },
    get recorded() {
      return status.fact;
    },
    ledger: {
      sessions,
      get watchDir() {
        return tab.watchDir;
      },
      set watchDir(value: string) {
        tab.watchDir = value;
      },
      get unreleased() {
        return tab.unreleased;
      },
      stepEnd: {
        get issue() {
          return watch.stepEndIssue;
        },
        set issue(value: IssueKey | undefined) {
          watch.stepEndIssue = value;
        },
        get owner() {
          return watch.stepEndOwner;
        },
        set owner(value: StepEndRecord['daemon']) {
          watch.stepEndOwner = value;
        },
        get unremovable() {
          return watch.unremovable;
        },
      },
      watch: {
        get watcher() {
          return watch.watcher;
        },
        set watcher(value: AbortController | undefined) {
          watch.watcher = value;
        },
        get watching() {
          return watch.watching;
        },
        set watching(value: Promise<void> | undefined) {
          watch.watching = value;
        },
      },
    },
    issueHooks: queue.issueHooks,
    issueOf: recovery.issueOf,
    mark: status.mark,
    openStop: status.openStop,
    claimStop: status.claimStop,
    requestStop: status.requestStop,
    takeEvidence: status.takeEvidence,
    ownedOf: status.ownedOf,
    say: status.say,
    stopped: status.stopped,
    handOff: status.handOff,
    note: status.note,
    noteBarrier: status.noteBarrier,
    removal: operations.removal,
    saveQueue: queue.saveQueue,
    fresh: operations.fresh,
    nextOperation: operations.nextOperation,
    requireStart: operations.requireStart,
    nextOf: operations.nextOf,
    usageWarning: usage.usageWarning,
    observeUsage: usage.observeUsage,
    watchUsage: usage.watchUsage,
    continueSession: retry.continueSession,
    watchFailure: retry.watchFailure,
    clearStepEnd: watch.clearStepEnd,
    publish: watch.publish,
    endWhenDone: (...args: Parameters<typeof watch.endWhenDone>) =>
      watch.endWhenDone(...args).catch(watch.stepEndStopped(args[0], args[7])),
    endAtNewResult: (...args: Parameters<typeof watch.endAtNewResult>) =>
      watch.endAtNewResult(...args).catch(watch.stepEndStopped(args[0], args[7])),
    closeUnreleased: session.closeUnreleased,
    closeTabs: session.closeTabs,
    sessionExit: session.sessionExit,
    startSession: session.startSession,
    releaseBarrier: session.releaseBarrier,
    sessionEnd: session.sessionEnd,
    sessionPhase: session.sessionPhase,
  };
}

export type Io = ReturnType<typeof createIo>;

export const flagsOf = (io: Io): Flags => ({
  detached: io.detach.signal.aborted,
  queueWritable: io.queueWritable,
  storageFailed: io.storageFailed,
});

export function failedOf(io: Io, error: unknown, dropped: Event | null = null): EventOf<'failed'> {
  return { kind: 'failed', failure: { ...flagsOf(io), error }, dropped };
}

export function detachRun(io: Io): void {
  const { detach, halt } = io;
  detach.abort();
  io.ledger.watch.watcher?.abort();
  halt.abort();
}
