import { beforeAll, expect, test } from 'bun:test';
import type { DeliveryWindow } from '../lib/board-read/types.ts';
import { useGrammar } from '../lib/tracker/grammar.ts';
import { type Kind, tileOf } from './tiles.ts';
import { clock } from './view.ts';

beforeAll(() => useGrammar('github'));

const week = (landed: number, medianDays: number | null): DeliveryWindow => ({ landed, medianDays });
const older = [1, 2, 3, 4, 5, 6];
const landed = (before: number, now: number) => [...older.map(() => week(10, 3)), week(before, 3), week(now, 3)];
const median = (before: number | null, now: number | null, rest: number | null = 3) => [
  ...older.map(() => week(31, rest)),
  week(31, before),
  week(31, now),
];
const read = (
  kind: Kind,
  windows: DeliveryWindow[] | null,
  error: string | null = null,
  readAt: string | null = null,
) =>
  tileOf(kind, {
    trends: { live: { needs: [], working: [], readAt: null, error: null }, delivery: { windows, error, readAt } },
  });

const GOOD = 'Trend over the last 8 weeks, from the issues and the trunk history.';
const HEAD = 'Intent to landing: median';

test.each([
  [
    'landed',
    landed(55, 31),
    null,
    'down',
    '24 fewer',
    ['than the 7 days before'],
    ['31', '55'],
    'Landed per week: 31 issues in 7 days, 24 fewer than the 7 days before. Trend over the last 8 weeks, from the trunk history.',
  ],
  [
    'landed',
    landed(12, 12),
    null,
    null,
    'Same',
    ['as the 7 days before'],
    ['12', '12'],
    'Landed per week: 12 issues in 7 days, same as the 7 days before. Trend over the last 8 weeks, from the trunk history.',
  ],
  [
    'median',
    median(3.4, 2.1),
    null,
    'down',
    '1.3 d faster',
    ['than the 7 days before'],
    ['2.1 d', '3.4 d'],
    `${HEAD} 2.1 days of 31 landings in the last 7 days, 1.3 days faster than the 7 days before. Down is good. ${GOOD}`,
  ],
  [
    'median',
    median(null, 2.1),
    null,
    null,
    '2.1 d',
    ['no landing in the 7 days before'],
    ['2.1 d', '–'],
    `${HEAD} 2.1 days of 31 landings in the last 7 days, no landing in the 7 days before. Down is good. ${GOOD}`,
  ],
  [
    'median',
    median(3.4, null),
    null,
    null,
    '–',
    ['No landing in the last 7 days'],
    ['–', '3.4 d'],
    `${HEAD} of 31 landings, no landing in the last 7 days. Down is good. ${GOOD}`,
  ],
  [
    'median',
    median(null, 2.1, null),
    null,
    null,
    '2.1 d',
    ['no landing in the 7 days before', 'too few landings yet'],
    ['2.1 d', '–'],
    `${HEAD} 2.1 days of 31 landings in the last 7 days, no landing in the 7 days before. Down is good. Too few landings yet.`,
  ],
  [
    'median',
    null,
    null,
    null,
    '–',
    ['Reading the history'],
    ['–', '–'],
    'Intent to landing. Down is good. Reading the history.',
  ],
  ['median', null, 'boom', null, '–', [], ['–', '–'], 'Intent to landing. Down is good. Cannot read the history.'],
  ['landed', null, null, null, '–', ['Reading the history'], ['–', '–'], 'Landed per week. Reading the history.'],
] as const)('%s tile of %o with error %s', (kind, windows, error, dir, lead, under, weeks, name) => {
  const tile = read(kind, windows as DeliveryWindow[] | null, error);
  expect({ dir: tile.dir, lead: tile.lead, under: tile.under, weeks: tile.weeks, name: tile.name }).toEqual({
    dir,
    lead,
    under,
    weeks,
    name,
  });
  expect(tile.bars?.length ?? null).toBe(windows ? 8 : null);
});

test.each([
  [2.16, 2.34, '0.1 d slower', ['2.3 d', '2.2 d']],
  [1.06, 1.04, '0.1 d faster', ['1.0 d', '1.1 d']],
] as const)('the change agrees with the two weeks of %f and %f', (before, now, lead, weeks) => {
  const tile = read('median', median(before, now));
  expect({ lead: tile.lead, weeks: tile.weeks }).toEqual({ lead, weeks });
});

test('each bar has its value and text', () => {
  expect(read('landed', landed(55, 31)).bars?.[7]).toEqual({ value: 31, text: '31 landed' });
  expect(read('median', median(3.4, null)).bars?.slice(6)).toEqual([
    { value: 3.4, text: '3.4 days' },
    { value: null, text: 'no landing' },
  ]);
  expect(read('median', median(3.4, 2.1)).bars?.[7]?.text).toBe('2.1 days');
});

test('the foot names the sample, the span, and the source', () => {
  expect(read('landed', landed(55, 31)).foot).toBe('last 8 weeks · from the trunk history');
  expect(read('median', median(3.4, 2.1)).foot).toBe(
    'median of 31 landings · last 8 weeks · from the issues and the trunk history',
  );
  expect(read('median', null).foot).toBe('last 8 weeks · from the issues and the trunk history');
  const stale = read('landed', landed(55, 31), 'boom', '2026-12-24T10:00:00Z');
  const at = clock('2026-12-24T10:00:00Z');
  expect(stale.foot).toBe(`last read ${at} · from the trunk history`);
  expect(stale.name.endsWith(`from the trunk history. Last read ${at}.`)).toBe(true);
});

test('the local tracker lists no landings', () => {
  useGrammar('local');
  try {
    const tile = read('median', median(null, 2.1, null));
    expect(tile.under).toEqual(['no landing in the 7 days before', 'no landings listed']);
    expect(tile.name.endsWith('Down is good. No landings listed.')).toBe(true);
  } finally {
    useGrammar('github');
  }
});
