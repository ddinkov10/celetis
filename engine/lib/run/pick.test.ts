import { afterEach, describe, expect, test } from 'bun:test';
import { useGrammar } from '../tracker/grammar.ts';
import type { IssueKey } from '../tracker/key.ts';
import type { Priority } from '../tracker/priority.ts';
import type { Blocker } from '../tracker/tracker.ts';
import type { Lane } from '../workflow/workflow.ts';
import { type Candidate, isQuiet, noQuiet, pickIssue, pickOrder, type Quiet, quietAfter, skipText } from './pick.ts';

afterEach(() => useGrammar('github'));

const key = (value: string) => value as IssueKey;

type Counts = Readonly<{ total: number | null; open: number | null }>;

function row(
  number: string,
  fields: Readonly<{ lane?: Lane | null; priority?: Priority; createdAt?: string; counts?: Counts }> = {},
): Candidate {
  const { lane = 'feature', priority = null, createdAt = '2026-12-01T00:00:00Z', counts } = fields;
  return {
    number: key(number),
    next:
      lane === null
        ? { kind: 'run', step: 'triage', lane, state: 'unrouted' }
        : { kind: 'run', step: 'implement', lane, state: 'planned' },
    issue: { createdAt, priority, blockerCount: counts?.total ?? null, openBlockerCount: counts?.open ?? null },
  };
}

const numbers = (rows: readonly Candidate[]) => rows.map(({ number }) => String(number));

describe('pickOrder', () => {
  test('a Low hotfix comes before an Urgent issue of another lane', () => {
    const rows = [row('1', { priority: 'urgent' }), row('2', { lane: 'hotfix', priority: 'low' })];
    expect(numbers(pickOrder(rows))).toEqual(['2', '1']);
  });

  test('two hotfixes go by priority', () => {
    const rows = [
      row('10', { lane: 'hotfix', priority: 'low' }),
      row('15', { lane: 'hotfix' }),
      row('20', { lane: 'hotfix', priority: 'urgent' }),
    ];
    expect(numbers(pickOrder(rows))).toEqual(['20', '15', '10']);
  });

  test('two hotfixes of equal priority go by number', () => {
    const rows = [row('20', { lane: 'hotfix', priority: 'high' }), row('10', { lane: 'hotfix', priority: 'high' })];
    expect(numbers(pickOrder(rows))).toEqual(['10', '20']);
  });

  test('a stop of a hotfix is no hotfix step', () => {
    const stop: Candidate = { ...row('2'), next: { kind: 'stop', reason: 'deferred' } };
    expect(numbers(pickOrder([stop, row('1')]))).toEqual(['1', '2']);
  });

  test('the order is Urgent, High, no priority with Medium, Low', () => {
    const rows = [
      row('1', { priority: 'low' }),
      row('2', { priority: 'medium' }),
      row('3'),
      row('4', { priority: 'medium' }),
      row('5', { priority: 'high' }),
      row('6', { priority: 'urgent' }),
    ];
    expect(numbers(pickOrder(rows))).toEqual(['6', '5', '2', '3', '4', '1']);
  });

  test('equal issues go by number', () => {
    expect(numbers(pickOrder([row('10'), row('9')]))).toEqual(['9', '10']);
  });

  test('equal local issues go by creation time', () => {
    useGrammar('local');
    const rows = [
      row('aaaaaaa', { createdAt: '2026-12-02T00:00:00Z' }),
      row('bbbbbbb', { createdAt: '2026-12-01T00:00:00Z' }),
    ];
    expect(numbers(pickOrder(rows))).toEqual(['bbbbbbb', 'aaaaaaa']);
  });

  test('an issue with no lane follows its priority', () => {
    const rows = [row('1'), row('2', { lane: null, priority: 'high' }), row('3', { lane: null, priority: 'low' })];
    expect(numbers(pickOrder(rows))).toEqual(['2', '1', '3']);
  });

  test('the input does not change', () => {
    const rows = [row('2'), row('1')];
    pickOrder(rows);
    expect(numbers(rows)).toEqual(['2', '1']);
  });
});

type State = Blocker['state'];

function walk(
  rows: readonly Candidate[],
  answers: Readonly<Record<string, readonly State[] | Error>>,
  options: Readonly<{ fails?: readonly string[]; running?: () => boolean }> = {},
) {
  const reads: string[] = [];
  const result = pickIssue(rows, {
    passes: async ({ number }) => !options.fails?.includes(number),
    async blockers(n) {
      reads.push(n);
      const answer = answers[n];
      if (answer === undefined) throw new Error(`no answer for #${n}`);
      if (answer instanceof Error) throw answer;
      return answer.map((state) => ({ state }));
    },
    fresh: async (n) => (rows.find(({ number }) => number === n) as Candidate).next,
    running: options.running ?? (() => true),
  });
  return { result, reads };
}

describe('pickIssue', () => {
  type Result = Awaited<ReturnType<typeof pickIssue>>;
  const starts: Result = { pick: key('1'), skipped: [] };
  const skips = (cause: 'open' | 'unread'): Result => ({ pick: null, skipped: [{ number: key('1'), cause }] });

  test.each<[number | null, number | null, string, readonly State[] | Error, Result]>([
    [2, 0, 'two closed', ['closed', 'closed'], starts],
    [null, null, 'none', [], starts],
    [null, null, 'one open', ['open'], skips('open')],
    [2, 1, 'one closed and one open', ['closed', 'open'], skips('open')],
    [1, 1, 'a failure', new Error('HTTP 502'), skips('unread')],
    [1, 1, 'none, as the open blocker is hidden', [], skips('unread')],
    [2, 1, 'one closed, as the open blocker is hidden', ['closed'], skips('unread')],
    [1, null, 'none, with no open count', [], skips('unread')],
    [1, 0, 'none, as the closed blocker is hidden', [], starts],
    [1, 1, 'one that closed after the list', ['closed'], starts],
  ])('count %p, open %p, and a read of %s', async (total, open, _read, answer, expected) => {
    const { result, reads } = walk([row('1', { counts: { total, open } })], { 1: answer });
    expect(await result).toEqual(expected);
    expect(reads).toEqual(['1']);
  });

  test('a count of 0 sends no read', async () => {
    const { result, reads } = walk([row('1', { counts: { total: 0, open: 0 } })], {});
    expect(await result).toEqual(starts);
    expect(reads).toEqual([]);
  });

  test('it reads only a candidate that passes, and none after the pick', async () => {
    const { result, reads } = walk(
      [row('1'), row('2'), row('3'), row('4')],
      { 1: [], 2: ['open'], 3: [], 4: [] },
      { fails: ['1'] },
    );
    expect(await result).toEqual({ pick: key('3'), skipped: [{ number: key('2'), cause: 'open' }] });
    expect(reads).toEqual(['2', '3']);
  });

  test('an issue whose fresh decision fails a test does not stop the next issue', async () => {
    const recorded = row('1', { lane: null }).next;
    const reads: string[] = [];
    const result = await pickIssue([row('1'), row('2'), row('3')], {
      passes: async ({ next }) => next !== recorded,
      blockers: async () => [],
      async fresh(n) {
        reads.push(n);
        return n === '1' ? recorded : row(n).next;
      },
      running: () => true,
    });
    expect(result).toEqual({ pick: key('2'), skipped: [] });
    expect(reads).toEqual(['1', '2']);
  });

  test('two issues that block each other give no pick', async () => {
    const { result } = walk([row('1'), row('2')], { 1: ['open'], 2: ['open'] });
    expect(await result).toEqual({
      pick: null,
      skipped: [
        { number: key('1'), cause: 'open' },
        { number: key('2'), cause: 'open' },
      ],
    });
  });

  test('a stop of auto mode during a read gives no pick and no more reads', async () => {
    let running = true;
    const reads: string[] = [];
    const result = await pickIssue([row('1'), row('2')], {
      passes: async () => true,
      async blockers(n) {
        reads.push(n);
        running = false;
        return [];
      },
      fresh: async () => row('1').next,
      running: () => running,
    });
    expect(result.pick).toBeNull();
    expect(reads).toEqual(['1']);
  });
});

describe('a refused start', () => {
  const epic: Candidate = {
    ...row('1'),
    next: { kind: 'stop', reason: 'epic-waits', why: 'each child is closed', closed: 1, total: 1 },
  };
  const pickAt = async (quiet: Quiet, now: number) => {
    const { pick } = await pickIssue(pickOrder([epic, row('2')]), {
      passes: async ({ number }) => !isQuiet(quiet, number, now),
      blockers: async () => [],
      fresh: async (n) => (n === epic.number ? epic : row('2')).next,
      running: () => true,
    });
    return pick;
  };
  const refusedEpic = quietAfter(noQuiet, { kind: 'accept', number: key('1') }, 1_000);

  test('of an acceptance leaves the next issue to auto mode', async () => {
    expect(await pickAt(noQuiet, 1_000)).toBe(key('1'));
    expect(await pickAt(refusedEpic, 1_000)).toBe(key('2'));
  });

  test('of an acceptance keeps that epic quiet for 60 seconds', async () => {
    expect(await pickAt(refusedEpic, 60_999)).toBe(key('2'));
    expect(await pickAt(refusedEpic, 61_000)).toBe(key('1'));
  });

  test('of a second epic keeps the first epic quiet', async () => {
    const both = quietAfter(refusedEpic, { kind: 'accept', number: key('2') }, 31_000);
    expect(await pickAt(both, 31_000)).toBeNull();
    expect(await pickAt(both, 61_000)).toBe(key('1'));
  });

  test('of a step keeps each issue quiet for 60 seconds', async () => {
    const quiet = quietAfter(noQuiet, { kind: 'auto', number: key('2') }, 1_000);
    expect(await pickAt(quiet, 60_999)).toBeNull();
    expect(await pickAt(quiet, 61_000)).toBe(key('1'));
  });
});

test('skipText names each skipped issue and its cause', () => {
  expect(
    skipText([
      { number: key('10'), cause: 'open' },
      { number: key('12'), cause: 'unread' },
    ]),
  ).toBe('auto mode skips #10 (open blocker), #12 (blockers not readable)');
});
