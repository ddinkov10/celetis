import { z } from 'zod';
import { cleanDetail } from '../../failure/failure.ts';
import { isSessionId } from '../../state/fields.ts';
import { code, count, filledWithin } from '../../state/schemas.ts';
import { type ObservedUsage, type UsageAttempt, type UsageObservation, unknownUsage, usageAttempt } from '../usage.ts';
import { exportedSession } from './session.ts';

const quotaTypes = new Set([
  'provider.quota',
  'provider.go-limit',
  'provider.free-limit',
  'provider.budget-limit',
  'provider.model-budget-limit',
  'provider.chatgpt-limit',
  'provider.chatgpt-workspace-limit',
]);
const idleTurn = z.looseObject({
  type: z.literal('idle'),
  id: z.string(),
  time: z.looseObject({ created: z.number() }),
  outcome: z.enum(['succeeded', 'failed', 'interrupted']),
  error: z.unknown().optional(),
});
const turnError = z.looseObject({
  type: z.string(),
  message: z.unknown().optional(),
  retryAfterMs: z.unknown().optional(),
});
type IdleTurn = z.infer<typeof idleTurn>;

function observation(turn: IdleTurn): UsageObservation {
  if (turn.outcome === 'succeeded') return { kind: 'available' };
  const error = turnError.safeParse(turn.error).data;
  if (turn.outcome !== 'failed' || !error || !quotaTypes.has(error.type)) return { kind: 'unknown' };
  const reason = filledWithin(4096).safeParse(
    typeof error.message === 'string' ? cleanDetail(error.message) : undefined,
  );
  const delay = code.safeParse(error.retryAfterMs);
  const reset = delay.success ? count.safeParse(turn.time.created + delay.data) : null;
  return {
    kind: 'blocked',
    reason: reason.success ? reason.data : `OpenCode reported ${error.type}.`,
    resetAt: reset?.success ? reset.data : null,
  };
}

export async function readOpenCodeUsage(attempt: UsageAttempt): Promise<ObservedUsage> {
  const unknown = unknownUsage(attempt);
  if (
    !usageAttempt(attempt) ||
    attempt.host !== 'opencode' ||
    !isSessionId('opencode', attempt.sessionId) ||
    attempt.startedAt > Date.now()
  )
    return unknown;
  const messages = await exportedSession(attempt.main, attempt.sessionId).catch(() => null);
  const turns = (messages ?? []).flatMap((message) => {
    const turn = idleTurn.safeParse(message);
    return turn.success && turn.data.time.created >= attempt.startedAt ? [turn.data] : [];
  });
  const last = turns.at(-1);
  if (!last) return unknown;
  return {
    attemptId: attempt.id,
    sessionId: attempt.sessionId,
    sequence: turns.length,
    observation: observation(last),
  };
}
