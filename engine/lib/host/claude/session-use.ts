import { z } from 'zod';
import type { AttemptUse } from '../../attempt/attempt.ts';
import { HOLD_MS } from '../../slot/slot.ts';
import type { UseWindow } from '../types.ts';

const lenient = <S extends z.ZodType>(schema: S) => schema.optional().catch(undefined);
const tokenCount = z.int().nonnegative();
const answerCount = tokenCount.catch(0);
const stamp = { sessionId: lenient(z.string()), timestamp: lenient(z.iso.datetime()) };
const part = z.union([
  z.object({ type: z.literal('tool_use'), id: z.string(), name: z.literal('AskUserQuestion') }),
  z.object({ type: z.literal('tool_result'), tool_use_id: z.string() }),
]);
const content = z.array(part.nullable().catch(null)).catch([]);
const costRow = z.object({
  ...stamp,
  type: z.literal('cost-state'),
  startTime: z.number(),
  totalCostUSD: z.number().nonnegative(),
  hasUnknownModelCost: z.boolean(),
  modelUsage: z.record(
    z.string(),
    z.object({
      inputTokens: tokenCount,
      outputTokens: tokenCount,
      cacheReadInputTokens: tokenCount,
      cacheCreationInputTokens: tokenCount,
    }),
  ),
});
const assistantRow = z.object({
  ...stamp,
  type: z.literal('assistant'),
  isSidechain: lenient(z.boolean()),
  isApiErrorMessage: lenient(z.boolean()),
  message: z
    .object({
      id: lenient(z.string()),
      stop_reason: lenient(z.string()),
      content,
      usage: lenient(
        z.object({
          input_tokens: answerCount,
          output_tokens: answerCount,
          cache_read_input_tokens: answerCount,
          cache_creation_input_tokens: answerCount,
        }),
      ),
    })
    .catch({ content: [] }),
});
const userRow = z.object({
  ...stamp,
  type: z.literal('user'),
  isSidechain: lenient(z.boolean()),
  origin: lenient(z.object({ kind: z.string() })),
  message: z.object({ content }).catch({ content: [] }),
});
const otherRow = z.object(stamp).transform((row) => ({ ...row, type: 'other' as const }));
export const sessionRow = z.union([costRow, assistantRow, userRow, otherRow]);
export type SessionRow = z.output<typeof sessionRow>;
type CostRow = z.output<typeof costRow>;
type Timed = Readonly<{ at: number; row: SessionRow }>;
type Tokens = NonNullable<AttemptUse['tokens']>;

export type ChildRows = Readonly<{ name: string; model: string | null; rows: readonly unknown[] }>;

const iso = (at: number) => new Date(at).toISOString();
const within =
  ({ startedMs, endedMs }: UseWindow) =>
  ({ at }: Timed) =>
    at >= startedMs && at <= endedMs;

function timed(rows: readonly unknown[]): Timed[] {
  let at = Number.NEGATIVE_INFINITY;
  return rows.flatMap((value) => {
    const row = sessionRow.safeParse(value).data;
    if (row === undefined) return [];
    if (row.timestamp !== undefined) at = Date.parse(row.timestamp);
    return [{ at, row }];
  });
}

function costTokens(row: CostRow | undefined): Tokens {
  const models = Object.values(row?.modelUsage ?? {});
  const sum = (key: keyof (typeof models)[number]) => models.reduce((total, model) => total + model[key], 0);
  return {
    input: sum('inputTokens'),
    output: sum('outputTokens'),
    cacheRead: sum('cacheReadInputTokens'),
    cacheWrite: sum('cacheCreationInputTokens'),
  };
}

function spent(rows: readonly Timed[], window: UseWindow): Pick<AttemptUse, 'costUsd' | 'tokens'> {
  const unknown = { costUsd: null, tokens: null };
  const inside = rows.filter(within(window)).map(({ row }) => row);
  const lastAnswer = inside.findLastIndex((row) => row.type === 'assistant');
  if (!inside.slice(lastAnswer + 1).some((row) => row.type === 'cost-state')) return unknown;
  const before = new Map<number, CostRow>();
  for (const { at, row } of rows)
    if (row.type === 'cost-state' && at < window.startedMs) before.set(row.startTime, row);
  const last = new Map<number, CostRow>();
  for (const row of inside) if (row.type === 'cost-state') last.set(row.startTime, row);
  let costUsd = 0;
  let unknownModel = false;
  const tokens = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  for (const [startTime, end] of last) {
    const from = startTime >= window.startedMs ? undefined : before.get(startTime);
    if (startTime < window.startedMs && from === undefined) return unknown;
    const cost = end.totalCostUSD - (from?.totalCostUSD ?? 0);
    const [ended, started] = [costTokens(end), costTokens(from)];
    const used = {
      input: ended.input - started.input,
      output: ended.output - started.output,
      cacheRead: ended.cacheRead - started.cacheRead,
      cacheWrite: ended.cacheWrite - started.cacheWrite,
    };
    if ([cost, ...Object.values(used)].some((value) => value < 0)) return unknown;
    costUsd += cost;
    unknownModel ||= end.hasUnknownModelCost || from?.hasUnknownModelCost === true;
    tokens.input += used.input;
    tokens.output += used.output;
    tokens.cacheRead += used.cacheRead;
    tokens.cacheWrite += used.cacheWrite;
  }
  return { costUsd: unknownModel ? null : costUsd, tokens };
}

type Pending = Readonly<{ from: number; message: string | undefined; questions: ReadonlySet<string> }>;

function waitsOf(rows: readonly Timed[], window: UseWindow): NonNullable<AttemptUse['waits']> {
  const waits: { from: string; to: string }[] = [];
  let pending = null as Pending | null;
  let lastEnd = window.startedMs;
  const close = (wait: Pending, to: number) => {
    // The rows of a file are not always in the order of their times, and two waits of a record cannot overlap.
    const from = Math.max(wait.from, lastEnd);
    if (to - from < HOLD_MS) return;
    waits.push({ from: iso(from), to: iso(to) });
    lastEnd = to;
  };
  for (const { at, row } of rows.filter(within(window))) {
    if (row.type === 'assistant' && !row.isSidechain) {
      const { id, stop_reason, content } = row.message;
      const asked = content.flatMap((each) => (each?.type === 'tool_use' ? [each.id] : []));
      if (row.isApiErrorMessage) pending = null;
      else if (pending !== null && pending.questions.size > 0 && pending.message === id)
        pending = { ...pending, questions: new Set([...pending.questions, ...asked]) };
      else if (asked.length > 0 || stop_reason === 'end_turn')
        pending = { from: at, message: id, questions: new Set(asked) };
      else pending = null;
    } else if (row.type === 'user' && !row.isSidechain && pending !== null) {
      const answered = new Set(
        row.message.content.flatMap((each) => (each?.type === 'tool_result' ? [each.tool_use_id] : [])),
      );
      const wait = pending;
      const left = new Set([...wait.questions].filter((id) => !answered.has(id)));
      if (row.origin?.kind === 'human' || (wait.questions.size > 0 && left.size === 0)) {
        close(wait, at);
        pending = null;
      } else pending = wait.questions.size > 0 ? { ...wait, questions: left } : null;
    }
  }
  if (pending !== null) close(pending, window.endedMs);
  return waits;
}

function childUse({ name, model, rows }: ChildRows, window: UseWindow) {
  const inside = timed(rows)
    .filter(within(window))
    .filter(({ row }) => row.type === 'user' || row.type === 'assistant');
  if (inside.length === 0) return [];
  const answers = new Map<string, number>();
  let [first, last] = [window.endedMs, window.startedMs];
  for (const { at, row } of inside) {
    first = Math.min(first, at);
    last = Math.max(last, at);
    if (row.type === 'assistant' && row.message.id !== undefined && row.message.usage !== undefined)
      answers.set(
        row.message.id,
        Object.values(row.message.usage).reduce((total, value) => total + value, 0),
      );
  }
  const tokens = [...answers.values()].reduce((total, value) => total + value, 0);
  return [{ name, model, startedAt: iso(first), endedAt: iso(last), tokens }];
}

export function claudeUse(
  rows: readonly unknown[],
  children: readonly ChildRows[] | null,
  window: UseWindow,
): AttemptUse | null {
  const own = timed(rows).filter(({ row }) => row.sessionId === window.sessionId);
  if (!own.some(within(window))) return null;
  return {
    sessionId: window.sessionId,
    ...spent(own, window),
    waits: waitsOf(own, window),
    children:
      children
        ?.flatMap((child) => childUse(child, window))
        .sort((a, b) => a.startedAt.localeCompare(b.startedAt) || a.name.localeCompare(b.name)) ?? null,
  };
}
