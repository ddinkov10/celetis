import type { AttemptFinish } from '../../attempt/attempt.ts';
import { HostError } from '../../command/errors.ts';
import { type ExitCode, exits } from '../../contract/contract.ts';
import { causeLabels, type EndCause } from '../../failure/failure.ts';
import { isNextStep } from '../../slot/slot.ts';
import type { IssueKey } from '../../tracker/key.ts';
import type { Override } from '../../workflow/effort.ts';
import { type Lane, lanes, type SlotWork, type Step as StepName } from '../../workflow/workflow.ts';
import type { AttemptEnd } from '../attempt-end.ts';
import type { RunEnd } from '../engine.ts';
import type { RunRecord } from '../record.ts';
import type {
  Basis,
  Effect,
  Event,
  EventOf,
  Failure,
  IssueFacts,
  IssueSession,
  KeptWait,
  Loop,
  Outcome,
  Request,
  Result,
  RunFacts,
  Step,
  UnwatchedSession,
} from './types.ts';

export const say = (line: string, record: Readonly<{ name: string; issue: IssueKey }> | null = null): Effect => ({
  kind: 'say',
  line,
  record,
});

export const errorLine = (line: string): Effect => ({ kind: 'error-line', line });

export class SaidError extends HostError {
  constructor(
    message: string,
    code: ExitCode,
    readonly failed: EndCause,
  ) {
    super(message, code);
  }
}

export const errorLines = (error: unknown, line: string): Effect[] =>
  line && !(error instanceof SaidError) ? [errorLine(line)] : [];

export const logged = (name: string, message: string, issue: IssueKey | null, error: unknown = undefined): Effect => ({
  kind: 'event',
  name,
  message,
  issue,
  error,
});

export const endRecovery = (issue: IssueKey): Effect => ({ kind: 'end-recovery', issue });

export const finishTab = (terminal: string): Effect => ({ kind: 'finish-tab', terminal });

export const noteLoop = (loop: Loop, change: Partial<RunRecord>): Effect => ({ kind: 'note-loop', loop, change });

export const attemptEnd = (issue: IssueKey, attempt: string | null, finish: AttemptFinish): Effect[] =>
  attempt === null ? [] : [{ kind: 'attempt-end', issue, attempt, finish }];

export const provedOr = (ownership: AttemptEnd, proved: AttemptFinish): AttemptFinish =>
  ownership.kind === 'unverified' ? { outcome: 'unverified', code: proved.code, reason: ownership.reason } : proved;

export const pendingEnd = (issue: IssueFacts): Effect[] =>
  issue.pending === null
    ? []
    : attemptEnd(issue.number, issue.pending.attempt, {
        outcome: 'exited',
        code: issue.pending.facts.code,
        reason: null,
      });

export const failedLine = (number: IssueKey, failed: EndCause) =>
  `#${number}: the session failed: ${causeLabels[failed.cause]}: ${failed.detail}`;

export const failedEnd = (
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

export const noProgressAct = 'Open the saved session, or use Try again for this step.';

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const ending = (result: Result, effects: readonly Effect[] = []): Step<'ending'> => ({
  state: { kind: 'ending', result },
  effects,
});

export const stopped = (
  code: ExitCode,
  reason: string,
  effects: readonly Effect[] = [],
  failure?: EndCause,
): Step<'ending'> =>
  ending({ ok: true, end: { kind: 'stopped', code, reason, ...(failure && { failure }) }, started: false }, effects);

export const fail = (number: IssueKey, error: unknown, effects: readonly Effect[] = []): Step<'closing'> => ({
  state: { kind: 'closing', number, cause: { kind: 'failure', error } },
  effects,
});

export const outcomeOf = (issue: IssueFacts, kind: Outcome['kind'], reason: string, act: string | null): Outcome => ({
  kind,
  started: issue.loop.started,
  next: issue.resolved,
  last: issue.loop.last,
  exitCode: issue.loop.exitCode,
  reason,
  act,
});

export const close = (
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

export const proceed = (
  issue: IssueFacts,
  wait: KeptWait | null,
  effects: readonly Effect[],
): Step<'resolving' | 'quota-wait'> =>
  wait
    ? { state: { kind: 'quota-wait', issue, wait: { kind: 'kept', wait } }, effects }
    : { state: { kind: 'resolving', issue }, effects };

export function newIssue(
  number: IssueKey,
  first: Loop['first'],
  basis: Basis,
  request: Request | null,
  override: Override,
) {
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

export const nextAnywhere = (step: SlotWork) =>
  step !== 'accept-epic' &&
  (Object.keys(lanes) as Lane[]).some(
    (lane) => (lanes[lane].steps as readonly StepName[]).includes(step) && isNextStep(lane, step),
  );

export const cleared = (loop: Loop): Loop => ({ ...loop, attempted: [], retrying: false, retryBlocked: false });

const detachedFailure = (failed: Failure): boolean => failed.detached && failed.error instanceof HostError;

export const detaches = (event: Event): boolean =>
  (event.kind === 'failed' && detachedFailure(event.failure)) || (event.kind === 'usage-blocked' && event.detached);

export function failure(failed: Failure, run: RunFacts, number: IssueKey | null = null): Step<'reporting' | 'ending'> {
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

export const outside = (
  state: Readonly<{ kind: string; number?: IssueKey | null }>,
  event: EventOf<'failed'>,
  run: RunFacts,
) => failure(event.failure, run, state.number ?? null);

export const inside = (state: Readonly<{ issue: IssueFacts }>, event: EventOf<'failed'>) =>
  fail(state.issue.number, event.failure.error, pendingEnd(state.issue));

export const scoped = (
  state: Readonly<{ scope: 'issue'; issue: IssueFacts }> | Readonly<{ scope: 'unwatched' }>,
  event: EventOf<'failed'>,
  run: RunFacts,
) => (state.scope === 'issue' ? fail(state.issue.number, event.failure.error) : failure(event.failure, run));

export function sessionFailed(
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

export function astray(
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

export function endIssue(
  outcome: Outcome,
  number: IssueKey,
  run: RunFacts,
  effects: readonly Effect[],
): Step<'ending'> {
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

export const left = (number: IssueKey): Step<'ending'> => {
  const reason = `queue: #${number} is done and leaves the queue`;
  return ending({ ok: true, end: { kind: 'closed', code: exits.done, reason }, started: false }, [say(reason)]);
};
