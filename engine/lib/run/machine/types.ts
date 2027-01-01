import type { UsageState, UsageTicket } from '../../agent/usage.ts';
import type { AttemptFinish, AttemptOpen } from '../../attempt/attempt.ts';
import type { Operation } from '../../command/operation.ts';
import type { AgentChoice, Config, Host } from '../../config/core.ts';
import type { ExitCode } from '../../contract/contract.ts';
import type { EndCause, EndFacts } from '../../failure/failure.ts';
import type { SessionInput } from '../../host/types.ts';
import type { UsageAttempt } from '../../host/usage.ts';
import type { QueueEntry } from '../../queue/types.ts';
import type { Next } from '../../resolver/lines.ts';
import type { Identity } from '../../state/locks.ts';
import type { IssueKey } from '../../tracker/key.ts';
import type { EffortDecision, Override } from '../../workflow/effort.ts';
import type { Run, SessionWork, SlotWork, Step as StepName } from '../../workflow/workflow.ts';
import type { AttemptEnd } from '../attempt-end.ts';
import type { Admission, RunEnd, RunInput, RunState } from '../engine.ts';
import type { QuotaBlock, QuotaRecovery, RecoveryAttempt, RecoveryAuthority } from '../quota-recovery.ts';
import type { RunRecord } from '../record.ts';
import type { SessionRecord } from '../session.ts';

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

type StepFacts = Omit<Steered, 'ticket'> & Readonly<{ ticket: null }>;

export type KeptWait = NonNullable<RunRecord['wait']>;

type Recorded = Readonly<{ facts: Facts; live: boolean }>;

type Resolution = Readonly<{
  operation: Operation;
  config: Config;
  next: Run;
  authority: RecoveryAuthority;
  decided: EffortDecision | null;
  prompt: string;
  linked: boolean;
}>;

type QuotaWait = Readonly<
  | {
      kind: 'new';
      authority: RecoveryAuthority;
      choice: AgentChoice;
      blocked: readonly QuotaBlock[];
      nextResetAt: number | null;
    }
  | { kind: 'kept'; wait: KeptWait }
>;

type StepStart = Readonly<{
  scope: 'issue';
  args: string[];
  facts: StepFacts;
  attempt: UsageAttempt;
  entry: AttemptOpen;
  session: SessionInput;
}>;

type UnwatchedStart = Readonly<{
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

type Start = StepStart | UnwatchedStart;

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

type Cause = Readonly<{ kind: 'outcome'; outcome: Outcome } | { kind: 'failure'; error: unknown }>;

export type Result = Readonly<{ ok: true; end: RunEnd; started: boolean } | { ok: false; error: unknown }>;

export type IssueSession = Readonly<{
  scope: 'issue';
  issue: IssueFacts;
  terminal: string;
  tab: string;
  wait: KeptWait | null;
}>;

export type UnwatchedSession = Readonly<{ scope: 'unwatched'; number: IssueKey; terminal: string }>;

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

export type Halted = Readonly<{
  ownership: AttemptEnd;
  host: Host;
  tab: string;
  resume: string;
  attempt: string | null;
}>;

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

type Accepts = { [S in Working]: Own[S] | 'failed' };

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
