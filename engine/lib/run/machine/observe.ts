import { exits } from '../../contract/contract.ts';
import { noOverride } from '../../workflow/effort.ts';
import type { RunRecord } from '../record.ts';
import { freshLine, stoppedLine } from './session.ts';
import { attemptEnd, endIssue, newIssue, say, stopped } from './steps.ts';
import {
  type EventOf,
  type IssueFacts,
  type Outcome,
  type Released,
  type RunFacts,
  type Step,
  type Targets,
  unwatched,
} from './types.ts';

export function observe(record: RunRecord, event: EventOf<'observed'>, run: RunFacts): Step<Targets['observing']> {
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
