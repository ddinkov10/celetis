import { z } from 'zod';
import type { AttemptUse } from '../../attempt/attempt.ts';
import { HOLD_MS } from '../../slot/slot.ts';
import type { UseWindow } from '../types.ts';

const count = z.int().nonnegative();
const exportedMessage = z.object({
  type: z.string(),
  time: z.object({ created: z.number() }),
  outcome: z.string().optional().catch(undefined),
  cost: z.number().nonnegative().optional().catch(undefined),
  tokens: z
    .object({
      input: count,
      output: count,
      reasoning: count,
      cache: z.object({ read: count, write: count }),
    })
    .optional()
    .catch(undefined),
});
type Message = z.output<typeof exportedMessage>;

function spent(messages: readonly Message[]): Pick<AttemptUse, 'costUsd' | 'tokens'> {
  let costUsd = 0;
  let answers = 0;
  const tokens = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  for (const { type, cost, tokens: used } of messages) {
    if (type !== 'assistant' || cost === undefined || used === undefined) continue;
    answers += 1;
    costUsd += cost;
    tokens.input += used.input;
    tokens.output += used.output + used.reasoning;
    tokens.cacheRead += used.cache.read;
    tokens.cacheWrite += used.cache.write;
  }
  if (answers === 0) return { costUsd: null, tokens: null };
  // A free or subscription provider reports 0, which is not the price of the tokens.
  const unpriced = costUsd === 0 && Object.values(tokens).some((value) => value > 0);
  return { costUsd: unpriced ? null : costUsd, tokens };
}

function waitsOf(messages: readonly Message[], endedAt: number): AttemptUse['waits'] {
  if (!messages.some(({ type }) => type === 'idle')) return null;
  const waits: { from: string; to: string }[] = [];
  let from: number | null = null;
  const close = (to: number) => {
    if (from !== null && to - from >= HOLD_MS)
      waits.push({ from: new Date(from).toISOString(), to: new Date(to).toISOString() });
    from = null;
  };
  for (const { type, time, outcome } of messages) {
    if (type === 'idle') from = outcome === 'succeeded' ? time.created : null;
    else if (type === 'user') close(time.created);
    else if (type === 'assistant' || type === 'synthetic') from = null;
  }
  close(endedAt);
  return waits;
}

export function openCodeUse(messages: readonly unknown[], window: UseWindow): AttemptUse | null {
  const inside = messages
    .flatMap((value) => exportedMessage.safeParse(value).data ?? [])
    .filter(({ time }) => time.created >= window.startedMs && time.created <= window.endedMs)
    .sort((a, b) => a.time.created - b.time.created);
  if (inside.length === 0) return null;
  return { sessionId: window.sessionId, ...spent(inside), waits: waitsOf(inside, window.endedMs), children: null };
}
