import { effectiveOrder } from '../agent/order.ts';
import { selectAgent, type UsageState, type UsageTicket } from '../agent/usage.ts';
import type { AttemptFinish, AttemptOpen } from '../attempt/attempt.ts';
import { HostError } from '../command/errors.ts';
import type { Operation } from '../command/operation.ts';
import type { AgentChoice, Config, Host } from '../config/core.ts';
import { type ExitCode, exits } from '../contract/contract.ts';
import { unprovedStopAct } from '../daemon/types.ts';
import { causeLabels, type EndCause, type EndFacts, endCause, fixOf } from '../failure/failure.ts';
import { capableOrder, startChoice } from '../host/hosts.ts';
import type { SessionInput } from '../host/types.ts';
import type { UsageAttempt } from '../host/usage.ts';
import type { QueueEntry } from '../queue/types.ts';
import { describe, lineOf, type Next } from '../resolver/lines.ts';
import { isNextStep } from '../slot/slot.ts';
import { type Identity, issueLock } from '../state/locks.ts';
import type { IssueKey } from '../tracker/key.ts';
import { type EffortDecision, noOverride, type Override } from '../workflow/effort.ts';
import {
  acceptanceLine,
  autoTakes,
  gateOf,
  invocation,
  type Lane,
  lanes,
  personOnly,
  type Run,
  type SessionWork,
  type SlotWork,
  type Step as StepName,
  sameResult,
  skipped,
} from '../workflow/workflow.ts';
import type { AttemptEnd, Signalled } from './attempt-end.ts';
import type { Admission, RunEnd, RunInput, RunState } from './engine.ts';
import type { QuotaBlock, QuotaRecovery, RecoveryAttempt, RecoveryAuthority } from './quota-recovery.ts';
import type { RunRecord } from './record.ts';
import type { SessionRecord } from './session.ts';

export type RunFacts = Readonly<{ input: RunInput; shared: boolean }>;
export const unwatched = (kind: RunInput['kind']): boolean =>
  kind === 'resume' || kind === 'assist' || kind === 'accept';

export type Request = NonNullable<RunRecord['request']>;
export type Loop = Readonly<{
  first: 'any' | 'gated';
  last: Run | null;
  lastHost: Host;
  exitCode: number | null;
  started: boolean;
  attempted: readonly Host[];
  retrying: boolean;
  retryBlocked: boolean;
}>;
export type IssueFacts = Readonly<{
  number: IssueKey;
  loop: Loop;
  request: Request | null;
  override: Override;
  resolved: Next | null;
  pending: Readonly<{ attempt: string; facts: EndFacts }> | null;
  line: Line | null;
}>;
export type Line = Omit<NonNullable<RunRecord['line']>, 'step'>;
export type Basis = Readonly<{ lastHost: Host; last: Run | null }>;

export type Facts = NonNullable<RunRecord['session']>;
export type Released = Facts & Readonly<{ barrier: NonNullable<Facts['barrier']> }>;
export type Steered = Readonly<{
  step: StepName;
  host: Host;
  next: Run;
  authority: RecoveryAuthority;
  choice: AgentChoice;
  record: SessionRecord;
  announced: string;
  ticket: UsageTicket;
  capture: string;
  owned: RecoveryAttempt;
}>;
export type StepFacts = Omit<Steered, 'ticket'> & Readonly<{ ticket: null }>;
export type KeptWait = NonNullable<RunRecord['wait']>;
export type Recorded = Readonly<{ facts: Facts; live: boolean }>;
export type Resolution = Readonly<{
  operation: Operation;
  config: Config;
  next: Run;
  authority: RecoveryAuthority;
  decided: EffortDecision | null;
  prompt: string;
  linked: boolean;
}>;
export type QuotaWait = Readonly<
  | {
      kind: 'new';
      authority: RecoveryAuthority;
      choice: AgentChoice;
      blocked: readonly QuotaBlock[];
      nextResetAt: number | null;
    }
  | { kind: 'kept'; wait: KeptWait }
>;
export type StepStart = Readonly<{
  scope: 'issue';
  args: string[];
  facts: StepFacts;
  attempt: UsageAttempt;
  entry: AttemptOpen;
  session: SessionInput;
}>;
export type UnwatchedStart = Readonly<{
  scope: 'unwatched';
  work: SessionWork;
  host: Host;
  args: string[];
  record: SessionRecord | null;
  sessionId: string | null;
  attempt: string;
  entry: AttemptOpen;
  session: SessionInput;
  usage: Readonly<{ attempt: UsageAttempt; capture: string }> | null;
  press: string | null;
}>;
export type Start = StepStart | UnwatchedStart;
export type SessionUsage = Readonly<{ ticket: UsageTicket; capture: string }>;
export type Outcome = Readonly<{
  kind: 'closed' | 'gate' | 'stopped';
  started: boolean;
  next: Next | null;
  last: Run | null;
  exitCode: number | null;
  reason: string;
  act: string | null;
}>;
export type Cause = Readonly<{ kind: 'outcome'; outcome: Outcome } | { kind: 'failure'; error: unknown }>;
export type Result = Readonly<{ ok: true; end: RunEnd; started: boolean } | { ok: false; error: unknown }>;

type IssueSession = Readonly<{
  scope: 'issue';
  issue: IssueFacts;
  terminal: string;
  tab: string;
  wait: KeptWait | null;
}>;
type UnwatchedSession = Readonly<{ scope: 'unwatched'; number: IssueKey; terminal: string }>;
type Press = Readonly<{ tab: string; prompt: string; sessionId: string; startedAt: number }>;
type Opened = Readonly<{ barrier: Identity; exit: Promise<number | null> }>;

export type State =
  | Readonly<{ kind: 'starting' }>
  | Readonly<{ kind: 'admitting'; scope: 'issue'; issue: IssueFacts }>
  | Readonly<{ kind: 'admitting'; scope: 'unwatched'; number: IssueKey }>
  | Readonly<{
      kind: 'binding';
      issue: IssueFacts;
      adopt: boolean;
      keepRow: boolean;
      session: Recorded | null;
      wait: KeptWait | null;
    }>
  | Readonly<{ kind: 'resolving'; issue: IssueFacts }>
  | Readonly<{ kind: 'selecting'; issue: IssueFacts; resolution: Resolution }>
  | Readonly<{ kind: 'quota-wait'; issue: IssueFacts; wait: QuotaWait }>
  | Readonly<{ kind: 'slot-wait'; scope: 'issue'; issue: IssueFacts; resolution: Resolution; host: Host; line: Line }>
  | Readonly<{ kind: 'slot-wait'; scope: 'unwatched'; number: IssueKey; step: SlotWork; line: Line }>
  | Readonly<{ kind: 'preparing'; scope: 'issue'; issue: IssueFacts; resolution: Resolution; host: Host }>
  | Readonly<{ kind: 'preparing'; scope: 'unwatched'; number: IssueKey; ready: boolean }>
  | Readonly<{ kind: 'opening'; scope: 'issue'; issue: IssueFacts; start: StepStart }>
  | Readonly<{ kind: 'opening'; scope: 'unwatched'; number: IssueKey; start: UnwatchedStart }>
  | (Readonly<{ kind: 'live' }> &
      IssueSession &
      ((Opened & Readonly<{ fresh: true; session: Steered }>) | Readonly<{ fresh: false; session: Facts }>))
  | (Readonly<{ kind: 'live' }> &
      UnwatchedSession &
      (
        | (Opened &
            Readonly<{ fresh: true; work: SessionWork; host: Host; usage: SessionUsage | null; press: Press | null }>)
        | Readonly<{ fresh: false; session: Released }>
      ))
  | Readonly<{ kind: 'closing'; number: IssueKey; cause: Cause }>
  | Readonly<{ kind: 'advancing'; number: IssueKey }>
  | Readonly<{ kind: 'reporting'; error: unknown }>
  | Readonly<{ kind: 'adopting'; record: RunRecord }>
  | Readonly<{ kind: 'observing'; record: RunRecord; claimed: Identity | null; lock: string | null }>
  | (Readonly<{ kind: 'ended'; session: Facts }> & IssueSession)
  | (Readonly<{ kind: 'ended'; session: Released }> & UnwatchedSession)
  | Readonly<{ kind: 'ending'; result: Result }>
  | Readonly<{ kind: 'finished'; result: Result }>;

export type Flags = Readonly<{ detached: boolean; queueWritable: boolean; storageFailed: boolean }>;
export type Failure = Flags & Readonly<{ error: unknown }>;
export type Seen = Readonly<
  | { kind: 'queue-changed' }
  | { kind: 'no-session' }
  | { kind: 'not-started'; session: Facts; neverReleased: boolean }
  | { kind: 'live'; session: Facts }
  | { kind: 'ended'; session: Facts }
>;
export type SessionEnd = Readonly<
  | { scope: 'issue'; session: Steered; saved: boolean; reported: boolean; facts: EndFacts; at: number }
  | {
      scope: 'unwatched';
      passed: ExitCode;
      attempt: string | null;
      failed: (EndCause & Readonly<{ line: string }>) | null;
      unmoved: boolean;
    }
>;

type Halted = Readonly<{ ownership: AttemptEnd; host: Host; tab: string; resume: string; attempt: string | null }>;
export type Event =
  | Readonly<{ kind: 'started'; issue: IssueKey; request: Request | null; basis: Basis }>
  | Readonly<{ kind: 'admitted'; step: SlotWork | null; now: number }>
  | Readonly<{ kind: 'slot-taken' }>
  | Readonly<{ kind: 'lock-held'; holder: string; flags: Flags }>
  | Readonly<{ kind: 'aside'; reason: string }>
  | Readonly<{ kind: 'bound' }>
  | Readonly<{
      kind: 'resolved';
      operation: Operation;
      config: Config;
      next: Next;
      decided: EffortDecision | null;
      authority: RecoveryAuthority | null;
      linked: boolean;
      line: string;
      recovery: QuotaRecovery | null;
    }>
  | Readonly<{ kind: 'selected'; order: readonly Host[]; wired: readonly Host[]; usage: UsageState; now: number }>
  | Readonly<{ kind: 'woke'; woke: 'retry' | 'timer' | 'available' }>
  | Readonly<{ kind: 'prepared'; start: Start }>
  | Readonly<{
      kind: 'barrier-reported';
      terminal: string;
      tab: string;
      barrier: Identity;
      exit: Promise<number | null>;
      ticket: UsageTicket | null;
    }>
  | Readonly<{ kind: 'session-ended'; code: number | null; end: SessionEnd }>
  | Readonly<{
      kind: 'usage-blocked';
      session: Steered;
      reason: string;
      ownership: AttemptEnd;
      detached: boolean;
      resume: string;
      ended: Readonly<{ code: number | null }> | null;
    }>
  | (Readonly<{ kind: 'halted' }> & Halted)
  | (Readonly<{ kind: 'freshened'; failed: EndCause }> & Halted)
  | Readonly<{ kind: 'closed'; flags: Flags }>
  | Readonly<{ kind: 'advanced' }>
  | Readonly<{ kind: 'reported'; issue: IssueKey | null }>
  | Readonly<{ kind: 'unsaved'; line: string }>
  | Readonly<{ kind: 'adopted'; claimed: Identity | null; lock: string | null }>
  | Readonly<{ kind: 'observed'; seen: Seen; basis: Basis }>
  | Readonly<{ kind: 'cleaned' }>
  | Readonly<{ kind: 'failed'; failure: Failure; dropped: Event | null }>;

export type Effect =
  | Readonly<{ kind: 'say'; line: string; record: Readonly<{ name: string; issue: IssueKey }> | null }>
  | Readonly<{ kind: 'event'; name: string; message: string; issue: IssueKey | null; error: unknown }>
  | Readonly<{ kind: 'admit'; admission: Admission }>
  | Readonly<{ kind: 'note'; change: Partial<RunRecord> }>
  | Readonly<{ kind: 'note-loop'; loop: Loop; change: Partial<RunRecord> }>
  | Readonly<{ kind: 'mark'; label: RunState }>
  | Readonly<{ kind: 'no-progress'; issue: IssueKey; line: string }>
  | Readonly<{ kind: 'set-aside'; issue: IssueKey }>
  | Readonly<{ kind: 'clear-aside'; issue: IssueKey }>
  | Readonly<{ kind: 'keep-lock' }>
  | Readonly<{ kind: 'end-recovery'; issue: IssueKey }>
  | Readonly<{
      kind: 'archive';
      issue: IssueKey;
      attemptId: string;
      terminal: string;
      loop: Loop;
      authority: RecoveryAuthority;
      choice: AgentChoice;
    }>
  | Readonly<{ kind: 'archive-session'; issue: IssueKey; attemptId: string }>
  | Readonly<{ kind: 'attempt-end'; issue: IssueKey; attempt: string; finish: AttemptFinish }>
  | Readonly<{ kind: 'save-queue'; change: Partial<QueueEntry> }>
  | Readonly<{ kind: 'startup-error'; issue: IssueKey; host: Host; terminal: string; tab: string }>
  | Readonly<{ kind: 'finish-tab'; terminal: string }>
  | Readonly<{ kind: 'remove-start' }>
  | Readonly<{ kind: 'close-tab'; terminal: string }>
  | Readonly<{ kind: 'error-line'; line: string }>
  | Readonly<{ kind: 'daemon' }>
  | Readonly<{ kind: 'enter-line'; issue: IssueKey; line: Line }>;

export type Kind = State['kind'];
export type Working = Exclude<Kind, 'finished'>;
export type StateOf<K extends Kind> = Extract<State, { kind: K }>;
export type EventOf<K extends Event['kind']> = Extract<Event, { kind: K }>;

export type Own = {
  starting: 'started';
  admitting: 'admitted' | 'lock-held' | 'aside';
  binding: 'bound';
  resolving: 'resolved';
  selecting: 'selected';
  'quota-wait': 'woke';
  'slot-wait': 'slot-taken';
  preparing: 'prepared';
  opening: 'barrier-reported';
  live: 'session-ended' | 'usage-blocked' | 'halted' | 'freshened';
  closing: 'closed';
  advancing: 'advanced';
  reporting: 'reported' | 'unsaved';
  adopting: 'adopted' | 'lock-held';
  observing: 'observed';
  ended: 'session-ended' | 'usage-blocked' | 'halted' | 'freshened';
  ending: 'cleaned';
};
export type Accepts = { [S in Working]: Own[S] | 'failed' };
export type Targets = {
  starting: 'admitting' | 'reporting' | 'ending';
  admitting: 'binding' | 'preparing' | 'slot-wait' | 'reporting' | 'ending';
  binding: 'resolving' | 'quota-wait' | 'live' | 'ended' | 'closing';
  resolving: 'resolving' | 'selecting' | 'closing';
  selecting: 'quota-wait' | 'slot-wait' | 'closing';
  'quota-wait': 'resolving' | 'closing';
  'slot-wait': 'preparing' | 'closing' | 'reporting' | 'ending';
  preparing: 'opening' | 'closing' | 'reporting' | 'ending';
  opening: 'live' | 'closing' | 'reporting' | 'ending';
  live: 'resolving' | 'quota-wait' | 'closing' | 'reporting' | 'ending';
  closing: 'advancing' | 'reporting' | 'ending';
  advancing: 'reporting' | 'ending';
  reporting: 'ending';
  adopting: 'observing' | 'reporting' | 'ending';
  observing: 'binding' | 'preparing' | 'slot-wait' | 'live' | 'ended' | 'reporting' | 'ending';
  ended: 'resolving' | 'quota-wait' | 'closing' | 'reporting' | 'ending';
  ending: 'finished';
};
export type Step<K extends Kind> = K extends Kind ? Readonly<{ state: StateOf<K>; effects: readonly Effect[] }> : never;
export type Table = {
  [S in Working]: { [E in Accepts[S]]: (state: StateOf<S>, event: EventOf<E>, run: RunFacts) => Step<Targets[S]> };
};

const say = (line: string, record: Readonly<{ name: string; issue: IssueKey }> | null = null): Effect => ({
  kind: 'say',
  line,
  record,
});
const errorLine = (line: string): Effect => ({ kind: 'error-line', line });
class SaidError extends HostError {
  constructor(
    message: string,
    code: ExitCode,
    readonly failed: EndCause,
  ) {
    super(message, code);
  }
}
const errorLines = (error: unknown, line: string): Effect[] =>
  line && !(error instanceof SaidError) ? [errorLine(line)] : [];
const logged = (name: string, message: string, issue: IssueKey | null, error: unknown = undefined): Effect => ({
  kind: 'event',
  name,
  message,
  issue,
  error,
});
const endRecovery = (issue: IssueKey): Effect => ({ kind: 'end-recovery', issue });
const finishTab = (terminal: string): Effect => ({ kind: 'finish-tab', terminal });
const noteLoop = (loop: Loop, change: Partial<RunRecord>): Effect => ({ kind: 'note-loop', loop, change });
const attemptEnd = (issue: IssueKey, attempt: string | null, finish: AttemptFinish): Effect[] =>
  attempt === null ? [] : [{ kind: 'attempt-end', issue, attempt, finish }];
const provedOr = (ownership: AttemptEnd, proved: AttemptFinish): AttemptFinish =>
  ownership.kind === 'unverified' ? { outcome: 'unverified', code: proved.code, reason: ownership.reason } : proved;
const pendingEnd = (issue: IssueFacts): Effect[] =>
  issue.pending === null
    ? []
    : attemptEnd(issue.number, issue.pending.attempt, {
        outcome: 'exited',
        code: issue.pending.facts.code,
        reason: null,
      });
const failedLine = (number: IssueKey, failed: EndCause) =>
  `#${number}: the session failed: ${causeLabels[failed.cause]}: ${failed.detail}`;
const failedEnd = (
  number: IssueKey,
  attempt: string | null,
  code: number | null,
  failed: EndCause,
  line: string,
): Effect[] => [
  ...attemptEnd(number, attempt, {
    outcome: 'failed',
    code,
    reason: null,
    cause: failed.cause,
    detail: failed.detail,
    error: failed.error,
  }),
  say(failedLine(number, failed), { name: 'run-failed', issue: number }),
  { kind: 'no-progress', issue: number, line },
];
const noProgressAct = 'Open the saved session, or use Try again for this step.';
const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const ending = (result: Result, effects: readonly Effect[] = []): Step<'ending'> => ({
  state: { kind: 'ending', result },
  effects,
});
const stopped = (code: ExitCode, reason: string, effects: readonly Effect[] = [], failure?: EndCause): Step<'ending'> =>
  ending({ ok: true, end: { kind: 'stopped', code, reason, ...(failure && { failure }) }, started: false }, effects);
const fail = (number: IssueKey, error: unknown, effects: readonly Effect[] = []): Step<'closing'> => ({
  state: { kind: 'closing', number, cause: { kind: 'failure', error } },
  effects,
});
const outcomeOf = (issue: IssueFacts, kind: Outcome['kind'], reason: string, act: string | null): Outcome => ({
  kind,
  started: issue.loop.started,
  next: issue.resolved,
  last: issue.loop.last,
  exitCode: issue.loop.exitCode,
  reason,
  act,
});
const close = (
  issue: IssueFacts,
  kind: Outcome['kind'],
  reason: string,
  act: string | null,
  effects: readonly Effect[],
): Step<'closing'> => ({
  state: {
    kind: 'closing',
    number: issue.number,
    cause: { kind: 'outcome', outcome: outcomeOf(issue, kind, reason, act) },
  },
  effects,
});
const proceed = (
  issue: IssueFacts,
  wait: KeptWait | null,
  effects: readonly Effect[],
): Step<'resolving' | 'quota-wait'> =>
  wait
    ? { state: { kind: 'quota-wait', issue, wait: { kind: 'kept', wait } }, effects }
    : { state: { kind: 'resolving', issue }, effects };

function newIssue(number: IssueKey, first: Loop['first'], basis: Basis, request: Request | null, override: Override) {
  const loop: Loop = {
    first,
    last: basis.last,
    lastHost: basis.lastHost,
    exitCode: 0,
    started: false,
    attempted: [],
    retrying: false,
    retryBlocked: false,
  };
  return { number, loop, request, override, resolved: null, pending: null, line: null };
}

const nextAnywhere = (step: SlotWork) =>
  step !== 'accept-epic' &&
  (Object.keys(lanes) as Lane[]).some(
    (lane) => (lanes[lane].steps as readonly StepName[]).includes(step) && isNextStep(lane, step),
  );

const cleared = (loop: Loop): Loop => ({ ...loop, attempted: [], retrying: false, retryBlocked: false });

const detachedFailure = (failed: Failure): boolean => failed.detached && failed.error instanceof HostError;

export const detaches = (event: Event): boolean =>
  (event.kind === 'failed' && detachedFailure(event.failure)) || (event.kind === 'usage-blocked' && event.detached);

function failure(failed: Failure, run: RunFacts, number: IssueKey | null = null): Step<'reporting' | 'ending'> {
  const { error } = failed;
  if (detachedFailure(failed))
    return ending({ ok: true, end: { kind: 'detached', code: exits.done, reason: '' }, started: false });
  if (run.input.kind === 'queue') {
    if (failed.queueWritable && !failed.storageFailed) return { state: { kind: 'reporting', error }, effects: [] };
    const reason = messageOf(error);
    const code = error instanceof HostError ? error.code : exits.internal;
    return stopped(code, reason, [
      ...errorLines(error, reason),
      ...(error instanceof HostError ? [] : [logged('run-defect', reason, number, error)]),
    ]);
  }
  if (error instanceof HostError)
    return stopped(
      error.code,
      error.message,
      errorLines(error, error.message),
      error instanceof SaidError ? error.failed : undefined,
    );
  return ending({ ok: false, error });
}

const outside = (
  state: Readonly<{ kind: string; number?: IssueKey | null }>,
  event: EventOf<'failed'>,
  run: RunFacts,
) => failure(event.failure, run, state.number ?? null);
const inside = (state: Readonly<{ issue: IssueFacts }>, event: EventOf<'failed'>) =>
  fail(state.issue.number, event.failure.error, pendingEnd(state.issue));
const scoped = (
  state: Readonly<{ scope: 'issue'; issue: IssueFacts }> | Readonly<{ scope: 'unwatched' }>,
  event: EventOf<'failed'>,
  run: RunFacts,
) => (state.scope === 'issue' ? fail(state.issue.number, event.failure.error) : failure(event.failure, run));
function sessionFailed(
  state: IssueSession | UnwatchedSession,
  event: EventOf<'failed'>,
  run: RunFacts,
): Step<'closing' | 'reporting' | 'ending'> {
  if (state.scope === 'unwatched') return failure(event.failure, run);
  const { dropped } = event;
  const kept =
    dropped?.kind === 'session-ended' && dropped.end.scope === 'issue' && dropped.end.saved
      ? attemptEnd(state.issue.number, dropped.end.session.owned.id, {
          outcome: 'exited',
          code: dropped.code,
          reason: null,
        })
      : [];
  return fail(state.issue.number, event.failure.error, kept);
}
function astray(
  state: Readonly<{ scope: 'issue'; issue: IssueFacts }> | Readonly<{ scope: 'unwatched' }>,
  event: Event['kind'],
): Step<'closing' | 'ending'> {
  if (state.scope === 'issue')
    return fail(
      state.issue.number,
      new Error(`run machine: an issue run cannot take the ${event} of an unwatched run`),
    );
  return ending({
    ok: false,
    error: new Error(`run machine: an unwatched run cannot take the ${event} of an issue run`),
  });
}

function endIssue(outcome: Outcome, number: IssueKey, run: RunFacts, effects: readonly Effect[]): Step<'ending'> {
  const end: RunEnd = { kind: outcome.kind, code: exits.done, reason: outcome.reason };
  if (run.input.kind !== 'queue')
    return ending(
      { ok: true, end, started: (run.input.kind === 'number' || run.input.kind === 'auto') && outcome.started },
      effects,
    );
  return ending({ ok: true, end, started: false }, [
    ...effects,
    {
      kind: 'save-queue',
      change: {
        activeHost: null,
        waitId: null,
        state: outcome.kind === 'gate' ? 'me-gate' : 'error',
        current: outcome.next?.kind === 'run' ? outcome.next : null,
        last: outcome.last,
        reason: outcome.reason,
        act: outcome.act,
      },
    },
    ...(outcome.kind === 'gate' ? [] : [logged('queue-error', outcome.reason, number)]),
  ]);
}

const left = (number: IssueKey): Step<'ending'> => {
  const reason = `queue: #${number} is done and leaves the queue`;
  return ending({ ok: true, end: { kind: 'closed', code: exits.done, reason }, started: false }, [say(reason)]);
};

function closeAtGate(
  issue: IssueFacts,
  config: Pick<Config, 'gates'>,
  next: Run,
  finished: readonly Effect[],
): Step<'closing'> | null {
  const { number, loop } = issue;
  if (loop.first === 'any' || gateOf(config, next) === 'auto') return null;
  const lane = next.lane === null ? '' : ` in the lane ${next.lane}`;
  const reason = `the gate of ${next.step}${lane} is manual: celetis --agent <host> run ${number} starts ${invocation(next.step, number)}`;
  return close(issue, 'gate', reason, 'Use Continue queue to start this displayed step.', [...finished, say(reason)]);
}

function resolve(state: StateOf<'resolving'>, event: EventOf<'resolved'>, run: RunFacts): Step<Targets['resolving']> {
  const before = state.issue;
  const { next, authority, line, config, recovery } = event;
  const issue: IssueFacts = { ...before, resolved: next, pending: null };
  const { number, loop, request } = issue;
  const finished = pendingEnd(before);
  const closeWith = (kind: Outcome['kind'], reason: string, act: string | null, effects: readonly Effect[]) =>
    close(issue, kind, reason, act, [...finished, ...effects]);
  const unreadable = next.kind === 'observed' && (next.reason === 'unreadable' || next.reason === 'unread-tree');
  const refuse = (text: string): Effect[] =>
    unreadable ? [{ kind: 'admit', admission: { ok: false, line: `daemon: ${text}`, code: exits.blocked } }] : [];
  if (request && (next.kind === 'run' ? next.step : null) !== request.step) {
    const reason = `#${number}: the displayed decision changed: ${line}; no step was started`;
    return closeWith('stopped', reason, 'Refresh the queue, then use its displayed action.', [
      say(reason),
      ...refuse(reason),
    ]);
  }
  if (next.kind !== 'run' || authority === null) {
    const closed = next.kind === 'stop' && (next.reason === 'finished' || next.reason === 'wontfix');
    return closeWith(
      closed ? 'closed' : 'stopped',
      line,
      describe(number, next).row?.act ?? 'Fix the cause, then use Try again.',
      [say(line), ...refuse(line), ...(closed ? [endRecovery(number)] : [])],
    );
  }
  const { step } = next;
  const prompt = invocation(step, number);
  if (loop.retrying && recovery) {
    const same =
      step === recovery.authority.step &&
      authority.spec === recovery.authority.spec &&
      authority.plan === recovery.authority.plan;
    if (!same && step === recovery.authority.step) {
      const reason = `#${number}: the spec or plan changed during the quota recovery of ${step}; no step was started`;
      return closeWith('stopped', reason, 'Read the issue, then start the step again.', [say(reason)]);
    }
    if (!same)
      return {
        state: { kind: 'resolving', issue: { ...issue, loop: cleared(loop) } },
        effects: [...finished, endRecovery(number)],
      };
  } else {
    if (run.input.kind === 'auto' && !autoTakes(config.autoLanes, next)) {
      const why = personOnly(next.lane)
        ? `only a person starts ${next.lane}`
        : `autoLanes does not name ${next.lane ?? 'triage'}`;
      const reason = `#${number}: ${why}: celetis --agent <host> run ${number} starts ${prompt}`;
      return closeWith('gate', reason, null, [say(reason)]);
    }
    if (loop.last && !request?.retry && sameResult(next, loop.last)) {
      const facts = before.pending?.facts ?? {
        host: loop.lastHost,
        saved: true,
        code: loop.exitCode,
        open: null,
        lastLine: null,
      };
      const failed = endCause(facts);
      if (failed)
        return close(
          issue,
          'stopped',
          failedLine(number, failed),
          fixOf(failed.cause, failed.error) ?? noProgressAct,
          failedEnd(number, before.pending?.attempt ?? null, loop.exitCode, failed, line),
        );
      const reason = `no progress: ${prompt}`;
      return closeWith('stopped', reason, noProgressAct, [
        say(reason, { name: 'no-progress', issue: number }),
        { kind: 'no-progress', issue: number, line },
      ]);
    }
    const skips = loop.last ? skipped(loop.last.step, step, next.lane) : [];
    if (loop.last && !request?.retry && skips.length > 0) {
      const reason = `#${number}: ${step} skips ${skips.join(', ')} after ${loop.last.step}; fix the issue, or start ${step} by hand: celetis --agent <host> run ${number}`;
      return closeWith('stopped', reason, 'Fix the issue, or use Try again for this displayed step.', [
        say(reason, { name: 'step-skip', issue: number }),
        { kind: 'no-progress', issue: number, line },
      ]);
    }
    const gated = closeAtGate(issue, config, next, finished);
    if (gated) return gated;
  }
  return {
    state: {
      kind: 'selecting',
      issue,
      resolution: {
        operation: event.operation,
        config,
        next,
        authority,
        decided: event.decided,
        prompt,
        linked: event.linked,
      },
    },
    effects: finished,
  };
}

function played(issue: IssueFacts, fresh: boolean, session: Steered, exitCode: number | null): IssueFacts {
  const loop: Loop = { ...issue.loop, last: session.next, lastHost: session.host, started: true, exitCode };
  return fresh ? { ...issue, loop, request: null, override: noOverride } : { ...issue, loop };
}

function sessionDone(
  state: IssueSession,
  fresh: boolean,
  code: number | null,
  end: Extract<SessionEnd, { scope: 'issue' }>,
): Step<'resolving' | 'quota-wait' | 'closing'> {
  const { session, facts } = end;
  const issue = played(state.issue, fresh, session, code);
  const { number } = issue;
  if (!end.saved) {
    const failed = endCause({ ...facts, saved: false });
    return fail(number, new SaidError(failedLine(number, failed), exits.blocked, failed), [
      ...failedEnd(number, session.owned.id, code, failed, lineOf(number, session.next)),
      ...(end.reported
        ? []
        : [
            {
              kind: 'startup-error',
              issue: number,
              host: session.host,
              terminal: state.terminal,
              tab: state.tab,
            } as const,
          ]),
    ]);
  }
  const loop = cleared(issue.loop);
  const line: Line = { at: end.at, next: true };
  return proceed({ ...issue, loop, pending: { attempt: session.owned.id, facts }, line }, state.wait, [
    ...(code === exits.done ? [finishTab(state.terminal)] : []),
    noteLoop(issue.loop, { session: null, line }),
    { kind: 'enter-line', issue: number, line },
    { kind: 'remove-start' },
    endRecovery(number),
    noteLoop(loop, {}),
    { kind: 'mark', label: 'starting' },
  ]);
}

function unproved(
  number: IssueKey,
  reason: string,
  host: Host,
  ownership: Extract<AttemptEnd, { kind: 'unverified' }>,
): string {
  const running = ownership.running.length ? ` (running PIDs: ${ownership.running.join(', ')})` : '';
  return `#${number}: ${reason} The daemon cannot prove that the ${host} session and its delegated work stopped: ${ownership.reason}${running}. No other agent starts.`;
}
const unprovedAct = 'Stop the session and its tasks in its tab, then use Try again.';

export function signalledLine(number: IssueKey, signalled: readonly Signalled[]): string | null {
  if (signalled.length === 0) return null;
  const k = new Set(signalled.map((each) => each.pid)).size;
  const noun = k === 1 ? 'process' : 'processes';
  if (signalled.some((each) => each.signal === 'job'))
    return `#${number}: the daemon ended ${k} ${noun} of the attempt in its job (PIDs: ${signalled.map((each) => each.pid).join(', ')})`;
  const list = (signal: Signalled['signal']) =>
    signalled
      .filter((each) => each.signal === signal)
      .map((each) => (each.name === null ? `${each.pid}` : `${each.pid} ${each.name}`))
      .join(', ') || 'none';
  return `#${number}: the daemon signalled ${k} ${noun} of the attempt (SIGTERM: ${list('SIGTERM')}; SIGKILL: ${list('SIGKILL')})`;
}
const signalledSay = (number: IssueKey, ownership: AttemptEnd): Effect[] => {
  const line = signalledLine(number, ownership.signalled);
  return line ? [say(line, { name: 'attempt-signalled', issue: number })] : [];
};

function settle(
  state: IssueSession,
  fresh: boolean,
  event: EventOf<'usage-blocked'>,
): Step<'resolving' | 'quota-wait' | 'closing'> {
  const { session, reason, ownership, resume } = event;
  const issue = played(state.issue, fresh, session, event.ended ? event.ended.code : state.issue.loop.exitCode);
  const { number } = issue;
  const signalled = signalledSay(number, ownership);
  if (event.detached) return fail(number, new HostError('', exits.prerequisite), signalled);
  const finished = attemptEnd(
    number,
    session.owned.id,
    provedOr(ownership, { outcome: 'usage-limit', code: event.ended?.code ?? null, reason }),
  );
  if (ownership.kind === 'unverified') {
    const line = `${unproved(number, reason, session.host, ownership)} The session stays in the tab ${state.tab}; its native resume from the main checkout: ${resume}`;
    return close(issue, 'stopped', line, unprovedAct, [
      ...finished,
      ...signalled,
      say(line),
      logged('quota-unverified', `daemon: ${line}`, number),
    ]);
  }
  const { attempted } = issue.loop;
  const loop: Loop = {
    ...issue.loop,
    attempted: attempted.includes(session.host) ? attempted : [...attempted, session.host],
    retrying: true,
  };
  return proceed({ ...issue, loop }, state.wait, [
    ...finished,
    ...signalled,
    {
      kind: 'archive',
      issue: number,
      attemptId: session.owned.id,
      terminal: state.terminal,
      loop,
      authority: session.authority,
      choice: session.choice,
    },
    say(
      `#${number}: ${reason} Its session ended, and ${process.platform === 'win32' ? 'its job holds no other process' : 'no process of its tree or with its attempt marker runs'}; native resume from the main checkout: ${resume}. The same step continues with the next eligible agent.`,
    ),
    { kind: 'mark', label: 'starting' },
  ]);
}

const stoppedLine = (number: IssueKey) => `#${number}: stopped by the maintainer; set aside`;
const freshLine = (number: IssueKey) => `#${number}: the failed session ended for Start fresh`;

function unprovedStop(
  state: IssueSession | UnwatchedSession,
  number: IssueKey,
  event: Halted & Readonly<{ ownership: Extract<AttemptEnd, { kind: 'unverified' }> }>,
  ended: readonly Effect[],
): Step<'closing' | 'ending'> {
  const line = `${unproved(number, 'stopped by the maintainer.', event.host, event.ownership)} Its native resume from the main checkout: ${event.resume}. ${unprovedStopAct}`;
  const effects: Effect[] = [
    ...ended,
    { kind: 'keep-lock' },
    say(line),
    logged('stop-unverified', `daemon: ${line}`, number),
  ];
  return state.scope === 'issue'
    ? close(state.issue, 'stopped', line, unprovedStopAct, effects)
    : stopped(exits.done, line, effects);
}

function halt(state: IssueSession | UnwatchedSession, event: EventOf<'halted'>): Step<'closing' | 'ending'> {
  const { ownership } = event;
  const number = state.scope === 'issue' ? state.issue.number : state.number;
  const signalled = signalledSay(number, ownership);
  const finished = attemptEnd(
    number,
    event.attempt,
    provedOr(ownership, { outcome: 'stopped', code: null, reason: null }),
  );
  if (ownership.kind === 'unverified')
    return unprovedStop(state, number, { ...event, ownership }, [...finished, ...signalled]);
  const reason = stoppedLine(number);
  const effects: Effect[] = [...finished, ...signalled, { kind: 'set-aside', issue: number }, say(reason)];
  if (state.scope === 'unwatched') return stopped(exits.done, reason, effects);
  return close(state.issue, 'stopped', reason, null, [
    ...effects,
    noteLoop(state.issue.loop, { session: null }),
    { kind: 'remove-start' },
    endRecovery(number),
  ]);
}

function freshen(state: IssueSession | UnwatchedSession, event: EventOf<'freshened'>): Step<'closing' | 'ending'> {
  const { ownership, attempt, failed } = event;
  const number = state.scope === 'issue' ? state.issue.number : state.number;
  const signalled = signalledSay(number, ownership);
  const finished = attemptEnd(
    number,
    attempt,
    provedOr(ownership, { outcome: 'failed', code: null, reason: null, ...failed }),
  );
  if (ownership.kind === 'unverified')
    return unprovedStop(state, number, { ...event, ownership }, [...finished, ...signalled]);
  const reason = freshLine(number);
  const effects: Effect[] = [
    ...finished,
    ...signalled,
    ...(attempt === null ? [] : [{ kind: 'archive-session', issue: number, attemptId: attempt } as const]),
    say(reason),
  ];
  if (state.scope === 'unwatched') return stopped(exits.done, reason, effects);
  return close(state.issue, 'stopped', reason, null, [
    ...effects,
    noteLoop(state.issue.loop, { session: null }),
    { kind: 'remove-start' },
    endRecovery(number),
  ]);
}

function unwatchedDone(
  state: UnwatchedSession,
  code: number | null,
  end: Extract<SessionEnd, { scope: 'unwatched' }>,
  { input }: RunFacts,
): Step<'ending'> {
  const { failed } = end;
  const effects = [
    ...(failed
      ? failedEnd(state.number, end.attempt, code, failed, failed.line)
      : attemptEnd(state.number, end.attempt, { outcome: 'exited', code, reason: null })),
    ...(code === exits.done ? [finishTab(state.terminal)] : []),
  ];
  if (input.kind !== 'accept') return stopped(end.passed, '', effects);
  const line = acceptanceLine(state.number, input.wait);
  return ending({ ok: true, end: { kind: 'stopped', code: exits.done, reason: '' }, started: true }, [
    ...effects,
    ...(end.unmoved ? [{ kind: 'no-progress', issue: state.number, line } as const] : []),
  ]);
}

function observe(record: RunRecord, event: EventOf<'observed'>, run: RunFacts): Step<Targets['observing']> {
  const { seen } = event;
  const number = record.issue;
  if (seen.kind === 'queue-changed' || number === null)
    return stopped(exits.done, 'queue: the queue changed while no daemon ran; this run ends', [
      say('queue: the queue changed while no daemon ran; this run ends'),
    ]);
  const neverReleased =
    seen.kind === 'not-started' && seen.neverReleased
      ? attemptEnd(number, seen.session.owned?.id ?? null, { outcome: 'not-started', code: null, reason: null })
      : [];
  if (record.stop && (seen.kind === 'no-session' || seen.kind === 'not-started')) {
    const { fresh } = record.stop;
    const reason = fresh ? freshLine(number) : stoppedLine(number);
    const outcome: Outcome = {
      kind: 'stopped',
      started: record.loop.started,
      next: seen.kind === 'not-started' ? seen.session.next : null,
      last: record.loop.last,
      exitCode: record.loop.exitCode,
      reason,
      act: null,
    };
    return endIssue(outcome, number, run, [
      ...neverReleased,
      ...(seen.kind === 'not-started' ? [{ kind: 'close-tab', terminal: seen.session.terminal ?? '' } as const] : []),
      ...(fresh ? [] : [{ kind: 'set-aside', issue: number } as const]),
      say(reason),
    ]);
  }
  if (seen.kind === 'not-started') {
    const { session } = seen;
    const reason = `#${number}: the daemon stopped before the step ${session.step} started; no step was started`;
    const outcome: Outcome = {
      kind: 'stopped',
      started: false,
      next: session.next,
      last: record.loop.last,
      exitCode: record.loop.exitCode,
      reason,
      act: 'Fix the cause, then use Try again for the displayed step.',
    };
    return endIssue(outcome, number, run, [
      ...neverReleased,
      { kind: 'close-tab', terminal: session.terminal ?? '' },
      say(reason),
    ]);
  }
  const session = seen.kind === 'no-session' ? null : seen.session;
  const { input } = record;
  if (unwatched(input.kind)) {
    const barrier = session?.barrier;
    if (session && barrier) {
      const released: Released = { ...session, barrier };
      const terminal = session.terminal ?? '';
      return seen.kind === 'live'
        ? {
            state: { kind: 'live', scope: 'unwatched', number, terminal, fresh: false, session: released },
            effects: [],
          }
        : { state: { kind: 'ended', scope: 'unwatched', number, terminal, session: released }, effects: [] };
    }
    const line = session === null ? record.line : undefined;
    if (line?.step)
      return {
        state: {
          kind: 'slot-wait',
          scope: 'unwatched',
          number,
          step: line.step,
          line: { at: line.at, next: line.next },
        },
        effects: [],
      };
    return { state: { kind: 'preparing', scope: 'unwatched', number, ready: false }, effects: [] };
  }
  const before = session === null && !record.loop.started;
  const kept = record.loop;
  const request = before ? record.request : null;
  const first = !before ? 'gated' : input.kind === 'queue' ? (request ? 'any' : 'gated') : kept.first;
  const override = before && input.kind === 'number' ? { model: input.model, level: input.effort } : noOverride;
  const issue: IssueFacts = before
    ? { ...newIssue(number, first, event.basis, request, override), line: record.line ?? null }
    : {
        number,
        loop: {
          first,
          last: kept.last,
          lastHost: kept.lastHost,
          exitCode: kept.exitCode,
          started: kept.started,
          attempted: [...kept.attempted],
          retrying: kept.retrying,
          retryBlocked: kept.retryBlocked,
        },
        request,
        override,
        resolved: null,
        pending: null,
        line: record.line ?? null,
      };
  return {
    state: {
      kind: 'binding',
      issue,
      adopt: !(before && record.wait === null),
      keepRow: seen.kind === 'live',
      session: session && { facts: session, live: seen.kind === 'live' },
      wait: record.wait,
    },
    effects: [],
  };
}

export const on: Table = {
  starting: {
    started: (_state, event, run) => {
      const { input } = run;
      const first = input.kind === 'number' || (input.kind === 'queue' && event.request) ? 'any' : 'gated';
      const override = input.kind === 'number' ? { model: input.model, level: input.effort } : noOverride;
      return {
        state: {
          kind: 'admitting',
          scope: 'issue',
          issue: newIssue(event.issue, first, event.basis, event.request, override),
        },
        effects: [],
      };
    },
    failed: outside,
  },
  admitting: {
    admitted: (state, event, run) => {
      const issue = state.scope === 'unwatched' ? state.number : state.issue.number;
      const { kind } = run.input;
      const clears = kind === 'number' || kind === 'queue' || kind === 'resume';
      const clear: Effect[] = clears ? [{ kind: 'clear-aside', issue }] : [];
      const noted: Effect = { kind: 'note', change: { issue: issue, lock: issueLock(issue) } };
      if (state.scope === 'unwatched' && event.step !== null) {
        const line: Line = { at: event.now, next: nextAnywhere(event.step) };
        return {
          state: { kind: 'slot-wait', scope: 'unwatched', number: state.number, step: event.step, line },
          effects: [noted, ...clear],
        };
      }
      return state.scope === 'unwatched'
        ? {
            state: { kind: 'preparing', scope: 'unwatched', number: state.number, ready: true },
            effects: [noted, ...clear],
          }
        : {
            state: { kind: 'binding', issue: state.issue, adopt: false, keepRow: false, session: null, wait: null },
            effects: [
              noteLoop(state.issue.loop, {
                issue: issue,
                lock: issueLock(issue),
                request: state.issue.request,
              }),
              ...clear,
              { kind: 'daemon' },
            ],
          };
    },
    'lock-held': (state, event, run) => {
      if (state.scope === 'unwatched')
        return failure(
          {
            ...event.flags,
            error: new HostError(
              `daemon: another run or its session (PID ${event.holder}) works on #${state.number}`,
              exits.prerequisite,
            ),
          },
          run,
        );
      const reason = `another run or its session (PID ${event.holder}) works on #${state.issue.number}`;
      return endIssue(
        outcomeOf(state.issue, 'stopped', reason, 'Wait for that session to exit, then use Try again.'),
        state.issue.number,
        run,
        [say(reason), { kind: 'admit', admission: { ok: false, line: `daemon: ${reason}`, code: exits.prerequisite } }],
      );
    },
    aside: (state, event, run) =>
      state.scope === 'unwatched'
        ? stopped(exits.done, event.reason, [say(event.reason)])
        : endIssue(outcomeOf(state.issue, 'stopped', event.reason, null), state.issue.number, run, [say(event.reason)]),
    failed: outside,
  },
  binding: {
    bound: (state) => {
      const { issue, session, wait } = state;
      if (session) {
        const terminal = session.facts.terminal ?? '';
        const { tab } = session.facts;
        return session.live
          ? {
              state: { kind: 'live', scope: 'issue', issue, terminal, tab, wait, fresh: false, session: session.facts },
              effects: [],
            }
          : {
              state: { kind: 'ended', scope: 'issue', issue, terminal, tab, wait, session: session.facts },
              effects: [],
            };
      }
      return proceed(issue, wait, []);
    },
    failed: inside,
  },
  resolving: {
    resolved: resolve,
    failed: inside,
  },
  selecting: {
    selected: (state, event) => {
      const { issue, resolution } = state;
      const { choice } = resolution.operation;
      const preferred = resolution.config.agents.steps?.[resolution.next.step];
      const order = effectiveOrder(event.order, preferred);
      const need = { kind: 'step', step: resolution.next.step } as const;
      const decision = selectAgent(
        startChoice(choice, order, need, event.wired, preferred),
        capableOrder(order, need, event.wired, preferred),
        event.usage,
        event.now,
        new Set(issue.loop.attempted),
        issue.loop.retryBlocked,
      );
      if (decision.kind === 'wait')
        return {
          state: {
            kind: 'quota-wait',
            issue,
            wait: {
              kind: 'new',
              authority: resolution.authority,
              choice,
              blocked: decision.blocked,
              nextResetAt: decision.nextResetAt,
            },
          },
          effects: [],
        };
      const line = issue.line ?? { at: event.now, next: isNextStep(resolution.next.lane, resolution.next.step) };
      return {
        state: { kind: 'slot-wait', scope: 'issue', issue: { ...issue, line }, resolution, host: decision.host, line },
        effects: [{ kind: 'note', change: { line } }],
      };
    },
    failed: inside,
  },
  'quota-wait': {
    woke: (state, event) => {
      const loop: Loop = { ...state.issue.loop, attempted: [], retryBlocked: event.woke === 'retry' };
      return {
        state: { kind: 'resolving', issue: { ...state.issue, loop } },
        effects: [noteLoop(loop, { wait: null })],
      };
    },
    failed: inside,
  },
  'slot-wait': {
    'slot-taken': (state) => {
      const effects: Effect[] = [{ kind: 'note', change: { line: undefined } }];
      if (state.scope === 'unwatched')
        return { state: { kind: 'preparing', scope: 'unwatched', number: state.number, ready: true }, effects };
      const { issue, resolution, host } = state;
      return {
        state: { kind: 'preparing', scope: 'issue', issue: { ...issue, line: null }, resolution, host },
        effects,
      };
    },
    failed: (state, event, run) => (state.scope === 'issue' ? inside(state, event) : failure(event.failure, run)),
  },
  preparing: {
    prepared: (state, event) => {
      const { start } = event;
      if (state.scope === 'issue' && start.scope === 'issue')
        return {
          state: {
            kind: 'opening',
            scope: 'issue',
            issue: { ...state.issue, loop: { ...state.issue.loop, first: 'gated' } },
            start,
          },
          effects: [],
        };
      if (state.scope === 'unwatched' && start.scope === 'unwatched')
        return { state: { kind: 'opening', scope: 'unwatched', number: state.number, start }, effects: [] };
      return astray(state, event.kind);
    },
    failed: scoped,
  },
  opening: {
    'barrier-reported': (state, event) => {
      const { terminal, tab, barrier, exit, ticket } = event;
      if (state.scope === 'unwatched') {
        const { usage, press, sessionId, entry } = state.start;
        if (usage !== null && ticket === null)
          return ending({ ok: false, error: new Error('usage: a resumed session started with no usage attempt') });
        return {
          state: {
            kind: 'live',
            scope: 'unwatched',
            number: state.number,
            terminal,
            fresh: true,
            barrier,
            exit,
            work: state.start.work,
            host: state.start.host,
            usage: usage === null || ticket === null ? null : { ticket, capture: usage.capture },
            press:
              press === null || sessionId === null
                ? null
                : { tab, prompt: press, sessionId, startedAt: entry.startedAt },
          },
          effects: [],
        };
      }
      if (ticket === null) return fail(state.issue.number, new Error('usage: a session started with no usage attempt'));
      return {
        state: {
          kind: 'live',
          scope: 'issue',
          issue: state.issue,
          terminal,
          tab,
          wait: null,
          fresh: true,
          session: { ...state.start.facts, ticket },
          barrier,
          exit,
        },
        effects: [],
      };
    },
    failed: scoped,
  },
  live: {
    'session-ended': (state, event, run) => {
      const { end } = event;
      if (state.scope === 'unwatched')
        return end.scope === 'unwatched' ? unwatchedDone(state, event.code, end, run) : astray(state, event.kind);
      if (end.scope === 'unwatched') return astray(state, event.kind);
      return sessionDone(state, state.fresh, event.code, end);
    },
    'usage-blocked': (state, event) =>
      state.scope === 'unwatched' ? astray(state, event.kind) : settle(state, state.fresh, event),
    halted: halt,
    freshened: freshen,
    failed: sessionFailed,
  },
  closing: {
    closed: (state, event, run) => {
      const { cause } = state;
      if (cause.kind === 'failure') return failure({ ...event.flags, error: cause.error }, run, state.number);
      const { outcome } = cause;
      if (run.input.kind === 'queue' && outcome.kind === 'closed')
        return { state: { kind: 'advancing', number: state.number }, effects: [] };
      return endIssue(outcome, state.number, run, []);
    },
    failed: outside,
  },
  advancing: {
    advanced: (state) => left(state.number),
    failed: outside,
  },
  reporting: {
    reported: (state, event) => {
      const reason = messageOf(state.error);
      return stopped(exits.done, reason, [
        ...errorLines(state.error, reason),
        logged('queue-error', reason, event.issue, state.error instanceof HostError ? undefined : state.error),
      ]);
    },
    unsaved: (_state, event) => stopped(exits.blocked, event.line, [errorLine(event.line)]),
    failed: (_state, event) => ending({ ok: false, error: event.failure.error }),
  },
  adopting: {
    adopted: (state, event) => ({
      state: { kind: 'observing', record: state.record, claimed: event.claimed, lock: event.lock },
      effects: [{ kind: 'admit', admission: { ok: true } }],
    }),
    'lock-held': (state, event) => {
      const number = state.record.issue ?? 0;
      const reason = `#${number}: another run or its session (PID ${event.holder}) took #${number} while no daemon ran; this run ends`;
      return stopped(exits.done, reason, [
        say(reason),
        { kind: 'admit', admission: { ok: false, line: `daemon: ${reason}`, code: exits.done } },
      ]);
    },
    failed: outside,
  },
  observing: {
    observed: (state, event, run) => observe(state.record, event, run),
    failed: outside,
  },
  ended: {
    'session-ended': (state, event, run) => {
      const { end } = event;
      if (state.scope === 'unwatched')
        return end.scope === 'unwatched' ? unwatchedDone(state, event.code, end, run) : astray(state, event.kind);
      if (end.scope === 'unwatched') return astray(state, event.kind);
      return sessionDone(state, false, event.code, end);
    },
    'usage-blocked': (state, event) =>
      state.scope === 'unwatched' ? astray(state, event.kind) : settle(state, false, event),
    halted: halt,
    freshened: freshen,
    failed: sessionFailed,
  },
  ending: {
    cleaned: (state) => ({ state: { kind: 'finished', result: state.result }, effects: [] }),
    failed: (_state, event) => ({
      state: { kind: 'finished', result: { ok: false, error: event.failure.error } },
      effects: [],
    }),
  },
};

export function initial(input: RunInput, record: RunRecord | undefined): State {
  if (record) return { kind: 'adopting', record };
  if (input.kind === 'queue' || !unwatched(input.kind)) return { kind: 'starting' };
  return { kind: 'admitting', scope: 'unwatched', number: input.number };
}
