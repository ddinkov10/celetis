import type { Config } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { endCause, fixOf } from '../../failure/failure.ts';
import { describe } from '../../resolver/lines.ts';
import { autoTakes, gateOf, invocation, personOnly, type Run, sameResult, skipped } from '../../workflow/workflow.ts';
import { cleared, close, endRecovery, failedEnd, failedLine, noProgressAct, pendingEnd, say } from './steps.ts';
import type { Effect, EventOf, IssueFacts, Outcome, RunFacts, StateOf, Step, Targets } from './types.ts';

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

export function resolve(
  state: StateOf<'resolving'>,
  event: EventOf<'resolved'>,
  run: RunFacts,
): Step<Targets['resolving']> {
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
