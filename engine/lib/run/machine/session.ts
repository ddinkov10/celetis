import { HostError } from '../../command/errors.ts';
import type { Host } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { unprovedStopAct } from '../../daemon/types.ts';
import { endCause } from '../../failure/failure.ts';
import { lineOf } from '../../resolver/lines.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { noOverride } from '../../workflow/effort.ts';
import { acceptanceLine } from '../../workflow/workflow.ts';
import type { AttemptEnd, Signalled } from '../attempt-end.ts';
import {
  attemptEnd,
  cleared,
  close,
  ending,
  endRecovery,
  fail,
  failedEnd,
  failedLine,
  finishTab,
  logged,
  noteLoop,
  proceed,
  provedOr,
  SaidError,
  say,
  stopped,
} from './steps.ts';
import type {
  Effect,
  EventOf,
  Halted,
  IssueFacts,
  IssueSession,
  Line,
  Loop,
  RunFacts,
  SessionEnd,
  Steered,
  Step,
  UnwatchedSession,
} from './types.ts';

function played(issue: IssueFacts, fresh: boolean, session: Steered, exitCode: number | null): IssueFacts {
  const loop: Loop = { ...issue.loop, last: session.next, lastHost: session.host, started: true, exitCode };
  return fresh ? { ...issue, loop, request: null, override: noOverride } : { ...issue, loop };
}

export function sessionDone(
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

export function settle(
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

export const stoppedLine = (number: IssueKey) => `#${number}: stopped by the maintainer; set aside`;

export const freshLine = (number: IssueKey) => `#${number}: the failed session ended for Start fresh`;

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

export function halt(state: IssueSession | UnwatchedSession, event: EventOf<'halted'>): Step<'closing' | 'ending'> {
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

export function freshen(
  state: IssueSession | UnwatchedSession,
  event: EventOf<'freshened'>,
): Step<'closing' | 'ending'> {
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

export function unwatchedDone(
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
