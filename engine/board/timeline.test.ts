import { beforeAll, expect, test } from 'bun:test';
import { useGrammar } from '../lib/tracker/grammar.ts';
import type { IssueKey } from '../lib/tracker/key.ts';
import { type SessionWork, sessionWorks } from '../lib/workflow/workflow.ts';
import {
  endOf,
  factsOf,
  foldedAxis,
  HOUR,
  hoursOf,
  inView,
  longestOf,
  moneyText,
  type Phase,
  phaseOf,
  piecesOf,
  rangeOf,
  rowsOf,
  spanText,
  sumOf,
  sumText,
  ticksOf,
  tokenText,
  waitedText,
  waitOf,
  workOf,
} from './timeline.ts';
import type { TimelineAttempt, TimelineIssue } from './types.ts';

beforeAll(() => useGrammar('github'));

const at = (hour: number, minute = 0, second = 0) => new Date(2026, 5, 10, hour, minute, second).getTime();
const iso = (ms: number) => new Date(ms).toISOString();
const MINUTE = 60_000;
const NOW = at(14);

type Options = Partial<Omit<TimelineAttempt, 'startedAt' | 'endedAt' | 'waits'>> & {
  waits?: [number, number][] | null;
};
const step = (
  from: number,
  to: number | 'running' | 'unknown',
  { waits = null, ...rest }: Options = {},
): TimelineAttempt => ({
  id: 'a',
  work: 'implement',
  start: 'new',
  host: 'claude',
  model: null,
  effort: null,
  startedAt: iso(from),
  endedAt: typeof to === 'number' ? iso(to) : null,
  state: typeof to === 'number' ? 'ended' : to,
  failure: null,
  costUsd: null,
  tokens: null,
  waits: waits?.map(([a, b]) => ({ from: iso(a), to: iso(b) })) ?? null,
  children: null,
  ...rest,
});
const issue = (number: string, ...attempts: TimelineAttempt[]): TimelineIssue => ({
  number: number as IssueKey,
  title: null,
  attempts,
});

test('phaseOf gives the color group of each session work', () => {
  const expected: Record<SessionWork, Phase> = {
    triage: 'define',
    specify: 'define',
    bug: 'define',
    plan: 'plan',
    implement: 'build',
    chore: 'build',
    hotfix: 'build',
    quick: 'build',
    verify: 'verify',
    assist: 'other',
    'accept-epic': 'other',
  };
  expect(sessionWorks.map((work) => [work, phaseOf(work)])).toEqual(sessionWorks.map((work) => [work, expected[work]]));
});

test('piecesOf splits work at each wait', () => {
  expect(piecesOf(step(at(10), at(11), { waits: [[at(10, 20), at(10, 30)]] }), NOW)).toEqual([
    { from: at(10), to: at(10, 20), kind: 'work' },
    { from: at(10, 20), to: at(10, 30), kind: 'wait' },
    { from: at(10, 30), to: at(11), kind: 'work' },
  ]);
  expect(piecesOf(step(at(10), at(11)), NOW)).toEqual([{ from: at(10), to: at(11), kind: 'work' }]);
});

test('piecesOf gives no empty piece for a wait at the start or the end', () => {
  const waits: [number, number][] = [
    [at(10), at(10, 10)],
    [at(10, 50), at(11)],
  ];
  expect(piecesOf(step(at(10), at(11), { waits }), NOW).map((piece) => piece.kind)).toEqual(['wait', 'work', 'wait']);
});

test('a running step ends at now', () => {
  expect(endOf(step(at(13), 'running'), NOW)).toBe(NOW);
  expect(piecesOf(step(at(13), 'running'), NOW)).toEqual([{ from: at(13), to: NOW, kind: 'work' }]);
});

test('unknown adds no time and is in view only when its start is in view', () => {
  const unknown = step(at(10), 'unknown');
  expect(endOf(unknown, NOW)).toBe(at(10));
  expect(piecesOf(unknown, NOW)).toEqual([]);
  expect(workOf(unknown, NOW)).toBe(0);
  const row = issue('1', unknown);
  expect(inView(row, at(10), at(11), NOW)).toEqual([unknown]);
  expect(inView(row, at(10, 1), at(11), NOW)).toEqual([]);
  expect(inView(row, at(9), at(10), NOW)).toEqual([]);
});

test('workOf and waitOf split the time of a step', () => {
  const attempt = step(at(10), at(11), { waits: [[at(10, 20), at(10, 30)]] });
  expect(workOf(attempt, NOW)).toBe(50 * MINUTE);
  expect(waitOf(attempt)).toBe(10 * MINUTE);
  expect(waitOf(step(at(10), at(11)))).toBe(0);
});

test.each([
  [null, '–'],
  [0, '$0.00'],
  [0.004, '<$0.01'],
  [4.5, '$4.50'],
  [1234.5, '$1234.50'],
])('moneyText %p', (usd, text) => expect(moneyText(usd)).toBe(text));

test.each([
  [29_000, '<1m'],
  [59 * MINUTE + 40_000, '1h 00m'],
  [125 * MINUTE, '2h 05m'],
  [45 * MINUTE, '45m'],
])('spanText %p', (ms, text) => expect(spanText(ms)).toBe(text));

test.each([
  [999, '999'],
  [1000, '1k'],
  [999_600, '1.0M'],
  [1_500_000, '1.5M'],
])('tokenText %p', (count, text) => expect(tokenText(count)).toBe(text));

test('sumText says what the sum holds', () => {
  const two = step(at(10), at(11), { costUsd: 2 });
  const none = step(at(11), at(12));
  const running = step(at(13), 'running');
  const text = (...attempts: TimelineAttempt[]) => sumText(sumOf(attempts));
  expect(text(none)).toBe('–');
  expect(text()).toBe('–');
  expect(text(two)).toBe('$2.00');
  expect(text(two, none)).toBe('$2.00 in part');
  expect(text(two, step(at(12), 'unknown'))).toBe('$2.00 in part');
  expect(text(two, running)).toBe('$2.00 so far');
  expect(text(two, none, running)).toBe('$2.00 in part, so far');
  expect(text(running)).toBe('runs now');
  expect(text(none, running)).toBe('runs now');
});

test('waitedText says what the recorded waits hold', () => {
  const waited = step(at(9), at(10), { waits: [[at(9, 10), at(9, 15)]] });
  const calm = step(at(10), at(11), { waits: [] });
  const none = step(at(11), at(12));
  const running = step(at(13), 'running');
  const unknown = step(at(12), 'unknown');
  expect(waitedText([])).toBe('–');
  expect(waitedText([none])).toBe('–');
  expect(waitedText([unknown])).toBe('–');
  expect(waitedText([running])).toBe('–');
  expect(waitedText([none, running])).toBe('–');
  expect(waitedText([calm])).toBe('none');
  expect(waitedText([waited, calm])).toBe('5m');
  expect(waitedText([waited, none])).toBe('5m in part');
  expect(waitedText([calm, none])).toBe('none in part');
  expect(waitedText([calm, running])).toBe('none');
  expect(waitedText([waited, running])).toBe('5m');
  expect(waitedText([calm, unknown])).toBe('none');
});

test('a step partly in view counts whole, for the row and for all rows', () => {
  const rows = rowsOf(
    [issue('1', step(at(9), at(10, 30), { costUsd: 2 })), issue('2', step(at(11, 30), at(13), { costUsd: 3 }))],
    at(10),
    at(12),
    NOW,
  );
  expect(sumOf(inView(rows[0] as TimelineIssue, at(10), at(12), NOW)).known).toBe(2);
  expect(sumOf(rows.flatMap((row) => inView(row, at(10), at(12), NOW))).known).toBe(5);
});

test('rowsOf orders by the start of the first step in view', () => {
  const late = issue('1', step(at(12), at(13)));
  const early = issue('2', step(at(8), at(9)), step(at(11), at(11, 30)));
  const outside = issue('3', step(at(8), at(9)));
  expect(rowsOf([late, early, outside], at(10), NOW, NOW).map((row) => row.number)).toEqual(['2', '1'] as IssueKey[]);
});

test('rowsOf orders rows with one first start by the issue key', () => {
  const rows = [issue('10', step(at(11), at(12))), issue('9', step(at(11), at(13)))];
  expect(rowsOf(rows, at(10), NOW, NOW).map((row) => row.number)).toEqual(['9', '10'] as IssueKey[]);
});

test('rangeOf follows now with free time at the right', () => {
  expect(rangeOf(null, 6, NOW)).toEqual({
    from: NOW + 0.24 * HOUR - 6 * HOUR,
    to: NOW + 0.24 * HOUR,
    isFollowing: true,
  });
});

test('rangeOf follows again after a move past the end, and stops at the start of the week', () => {
  expect(rangeOf(NOW + 5 * HOUR, 6, NOW)).toEqual(rangeOf(null, 6, NOW));
  expect(rangeOf(at(12), 6, NOW)).toEqual({ from: at(6), to: at(12), isFollowing: false });
  const start = NOW - 168 * HOUR;
  expect(rangeOf(start, 3, NOW)).toEqual({ from: start, to: start + 3 * HOUR, isFollowing: false });
});

test('hoursOf adds the work of each hour of the week, with no waiting time', () => {
  const slots = hoursOf(
    [
      issue('1', step(at(10, 30), at(12, 15))),
      issue('2', step(at(9), at(10), { work: 'plan', waits: [[at(9), at(9, 45)]] })),
    ],
    NOW,
  );
  expect(slots).toHaveLength(168);
  const hour = (h: number) => slots[168 - (14 - h)] as Record<Phase, number>;
  expect([hour(10).build, hour(11).build, hour(12).build]).toEqual([30 * MINUTE, 60 * MINUTE, 15 * MINUTE]);
  expect(hour(9).plan).toBe(15 * MINUTE);
  const total = slots.reduce((sum, parts) => sum + Object.values(parts).reduce((a, b) => a + b, 0), 0);
  expect(total).toBe(120 * MINUTE);
});

test('ticksOf gives a tick on each full hour of 6 hours', () => {
  expect(ticksOf(at(10), at(16), 6)).toEqual([10, 11, 12, 13, 14, 15].map((hour) => at(hour)));
});

test('ticksOf gives no tick twice over a change to summer time', () => {
  // Bun keeps the last zone after a delete of TZ, so the restore names the zone.
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  process.env.TZ = 'Europe/Sofia';
  try {
    const ticks = ticksOf(new Date(2027, 2, 28, 0).getTime(), new Date(2027, 2, 28, 7).getTime(), 6);
    const labels = ticks.map((tick) => new Date(tick).getHours());
    expect(labels).toEqual([0, 1, 2, 4, 5, 6]);
  } finally {
    process.env.TZ = zone;
  }
});

test('foldedAxis cuts a pause of 10 minutes and keeps a shorter one', () => {
  const kept = foldedAxis([step(at(10), at(11)), step(at(11, 9, 59), at(12))], NOW);
  expect(kept.pauses).toEqual([]);
  const cut = foldedAxis([step(at(10), at(11)), step(at(11, 10), at(12))], NOW);
  expect(cut.pauses.map((pause) => pause.ms)).toEqual([10 * MINUTE]);
});

test('foldedAxis makes one part of two steps at the same time', () => {
  const { x, pauses } = foldedAxis([step(at(10, 30), at(11)), step(at(10), at(12))], NOW);
  expect(pauses).toEqual([]);
  expect([x(at(10)), x(at(11)), x(at(12))]).toEqual([0, 50, 100]);
});

test('foldedAxis cuts a wait of 10 minutes inside a step', () => {
  const { pauses } = foldedAxis([step(at(10), at(12), { waits: [[at(10, 30), at(11)]] })], NOW);
  expect(pauses.map((pause) => pause.ms)).toEqual([30 * MINUTE]);
});

test('foldedAxis cuts a wait of 10 minutes or more at an edge of the axis', () => {
  const trailing = foldedAxis([step(at(10), at(13), { waits: [[at(11), at(13)]] })], NOW);
  expect(trailing.pauses.map((pause) => pause.ms)).toEqual([120 * MINUTE]);
  expect(trailing.x(at(13)) - trailing.x(at(11))).toBeGreaterThan(0);
  const leading = foldedAxis([step(at(10), at(13), { waits: [[at(10), at(12)]] })], NOW);
  expect(leading.pauses.map((pause) => pause.ms)).toEqual([120 * MINUTE]);
  expect(leading.x(at(12)) - leading.x(at(10))).toBeGreaterThan(0);
});

test('foldedAxis gives a width to a shorter wait at an edge of the axis', () => {
  const waits: [number, number][] = [
    [at(10), at(10, 5)],
    [at(11), at(11, 5)],
  ];
  const { x, pauses } = foldedAxis([step(at(10), at(11, 5), { waits })], NOW);
  expect(pauses).toEqual([]);
  expect(x(at(10, 5))).toBeGreaterThan(x(at(10)));
  expect(x(at(11, 5))).toBeGreaterThan(x(at(11)));
});

test('foldedAxis counts a gap and the wait that touches it as one pause', () => {
  const { pauses } = foldedAxis(
    [step(at(10), at(11), { waits: [[at(10, 55), at(11)]] }), step(at(11, 6), at(12))],
    NOW,
  );
  expect(pauses.map((pause) => pause.ms)).toEqual([11 * MINUTE]);
});

test('foldedAxis puts each unknown start on the axis with no length', () => {
  const alone = foldedAxis([step(at(10), 'unknown'), step(at(10, 5), 'unknown')], NOW);
  expect(alone.x(at(10, 5))).toBeGreaterThan(alone.x(at(10)));
  expect(alone.pauses).toEqual([]);
  const apart = foldedAxis([step(at(9), 'unknown'), step(at(10), at(11)), step(at(13), 'unknown')], NOW);
  expect(apart.pauses.map((pause) => pause.ms)).toEqual([60 * MINUTE, 120 * MINUTE]);
  expect(apart.x(at(9))).toBeLessThan(apart.x(at(10)));
  expect(apart.x(at(13))).toBeGreaterThan(apart.x(at(11)));
});

test('foldedAxis never decreases', () => {
  const { x } = foldedAxis([step(at(10), at(11)), step(at(12), at(13), { waits: [[at(12, 40), at(13)]] })], NOW);
  const values = Array.from({ length: 49 }, (_, i) => x(at(9, i * 5)));
  expect(values).toEqual([...values].sort((a, b) => a - b));
  expect(foldedAxis([step(at(10), at(11))], NOW).pauses).toEqual([]);
});

test('longestOf takes the most agent work, then the oldest', () => {
  const short = step(at(8), at(9), { id: 'short' });
  const waited = step(at(9), at(12), { id: 'waited', waits: [[at(9, 30), at(12)]] });
  const long = step(at(12), at(13, 30), { id: 'long' });
  expect(longestOf([short, waited, long], NOW)?.id).toBe('long');
  const older = step(at(7), at(8), { id: 'older' });
  expect(longestOf([short, older], NOW)?.id).toBe('older');
  expect(longestOf([short], NOW)?.id).toBe('short');
  expect(longestOf([step(at(7), 'unknown')], NOW)).toBeUndefined();
  expect(longestOf([], NOW)).toBeUndefined();
});

test('factsOf gives the facts of a step', () => {
  const full = step(at(10), at(11), {
    start: 'resume',
    costUsd: 1.5,
    failure: 'usage limit',
    waits: [[at(10, 20), at(10, 30)]],
  });
  expect(factsOf(full, NOW)).toEqual(['resumed', '50m of work', '10m waited for you', '$1.50', 'failed: usage limit']);
  expect(factsOf(step(at(10), at(11)), NOW)).toEqual(['1h 00m of work', '–']);
  expect(factsOf(step(at(13), 'running'), NOW)).toEqual(['1h 00m of work', 'runs now']);
  expect(factsOf(step(at(10), 'unknown'), NOW)).toEqual(['end not recorded', '–']);
});
