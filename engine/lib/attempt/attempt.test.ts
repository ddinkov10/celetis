import { describe, expect, test } from 'bun:test';
import { type AttemptUse, attemptEntry } from './attempt.ts';

const at = (second: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, second)).toISOString();
const old = {
  schema: 1,
  id: '00000000-0000-4000-8000-000000000001',
  issue: '1',
  work: 'implement',
  start: 'new',
  host: 'claude',
  model: 'sonnet',
  effort: 'high',
  startedAt: at(0),
  end: { at: at(60), outcome: 'exited', code: 0, reason: null },
};
const child = { name: 'review', model: null, startedAt: at(4), endedAt: at(5), tokens: 10 };
const use: AttemptUse = {
  sessionId: 'session',
  costUsd: 0.25,
  tokens: { input: 1, output: 2, cacheRead: 3, cacheWrite: 0 },
  waits: [
    { from: at(1), to: at(2) },
    { from: at(2), to: at(3) },
  ],
  children: [child],
};
const none: AttemptUse = { sessionId: 'session', costUsd: null, tokens: null, waits: null, children: null };
const wait = (from: number, to: number) => ({ from: at(from), to: at(to) });
const valid = (value: unknown) => attemptEntry.safeParse({ ...old, use: value }).success;

describe('the use of an attempt record', () => {
  test('a record with no use is valid', () => {
    expect(attemptEntry.safeParse(old).success).toBe(true);
  });

  test('a use with each value is valid', () => {
    expect(valid(use)).toBe(true);
  });

  test('a use with cost, tokens, waits, and children null is valid', () => {
    expect(valid(none)).toBe(true);
  });

  test('an empty children list is valid and differs from null', () => {
    const parsed = attemptEntry.parse({ ...old, use: { ...none, children: [] } });
    expect(parsed.use?.children).toEqual([]);
  });

  test.each([
    ['a cost of -1', { costUsd: -1 }],
    ['a cost of Infinity', { costUsd: Number.POSITIVE_INFINITY }],
    ['a token count of 1.5', { tokens: { input: 1.5, output: 0, cacheRead: 0, cacheWrite: 0 } }],
    ['a wait that ends before it starts', { waits: [wait(2, 1)] }],
    ['two waits that overlap', { waits: [wait(1, 3), wait(2, 4)] }],
    ['waits out of order', { waits: [wait(3, 4), wait(1, 2)] }],
    ['a child that ends before it starts', { children: [{ ...child, startedAt: at(5), endedAt: at(4) }] }],
    ['an empty child name', { children: [{ ...child, name: '' }] }],
    ['an unknown key', { extra: 1 }],
  ])('a use is refused: %s', (_, part) => {
    expect(valid({ ...use, ...part })).toBe(false);
  });
});
