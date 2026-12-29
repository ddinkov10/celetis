import { beforeAll, expect, test } from 'bun:test';
import { useGrammar } from '../lib/tracker/grammar.ts';
import type { IssueKey } from '../lib/tracker/key.ts';
import type { Card } from './types.ts';
import { exactNumber, failedRead, filterItems, notice, readingOf, type SearchItem } from './view.ts';

beforeAll(() => useGrammar('github'));

const key = (n: number | null) => (n === null ? null : (String(n) as IssueKey));
const row = (group: string, n: number | null, label: string, extra: Partial<SearchItem> = {}): SearchItem => ({
  group,
  number: key(n),
  label,
  context: n === null ? '' : `title ${n}`,
  ...extra,
});
const goTo = (n: number) => row('Go to', n, `Go to #${n}`, { isGoTo: true });
const items: SearchItem[] = [
  goTo(12),
  goTo(120),
  goTo(121),
  row('Go to', 30, 'Go to epic #30', { isGoTo: true }),
  row('Run the next step', 12, 'Run'),
  row('Run the next step', 12, 'Run with Claude', { isAlternate: true }),
  row('Run the next step', 12, 'Run with Codex', { isAlternate: true }),
  row('Waiting', 120, 'Show the details'),
  row('Waiting', 121, 'Show the details'),
  row('History', 7, 'Open the issue'),
  row('Board', null, 'Show the issue queue'),
  row('Board', null, 'Theme: System'),
];
const shown = (query: string) => filterItems(items, query).map((item) => `${item.label}|${item.number ?? ''}`);

test('empty query: one row for each issue, no Go to, no alternate', () => {
  expect(shown('')).toEqual([
    'Run|12',
    'Show the details|120',
    'Show the details|121',
    'Open the issue|7',
    'Show the issue queue|',
    'Theme: System|',
  ]);
});

test('run: the main action holds the word, so no alternate shows', () => {
  expect(shown('run')).toEqual(['Run|12']);
});

test('an issue in two groups: the main action of its own group decides', () => {
  const rows = [
    row('Waiting', 12, 'Show the details'),
    row('Run the next step', 12, 'Run'),
    row('Run the next step', 12, 'Run with Codex', { isAlternate: true }),
    row('Waiting', 12, 'Run in the terminal', { isAlternate: true }),
  ];
  expect(filterItems(rows, 'run').map((item) => item.label)).toEqual(['Run', 'Run in the terminal']);
});

test('codex: only the alternate that the word names', () => {
  expect(shown('codex')).toEqual(['Run with Codex|12']);
});

test.each(['#12', '12'])('%s: Go to first, the rows of 12, then the Go to row of each longer number', (query) => {
  expect(shown(query)).toEqual([
    'Go to #12|12',
    'Run|12',
    'Run with Claude|12',
    'Run with Codex|12',
    'Go to #120|120',
    'Go to #121|121',
  ]);
});

test('landed only: the History row', () => {
  expect(shown('#7')).toEqual(['Open the issue|7']);
});

test('a partial number: one row for each issue, and a landed issue keeps its row', () => {
  const rows = [
    goTo(70),
    row('Go to', 70, 'Go to epic #70', { isGoTo: true }),
    row('Run the next step', 70, 'Run'),
    row('Run the next step', 70, 'Run with Codex', { isAlternate: true }),
    row('History', 71, 'Open the issue'),
  ];
  expect(filterItems(rows, '#7').map((item) => item.label)).toEqual(['Go to #70', 'Open the issue']);
});

test('epic: Go to epic first', () => {
  expect(shown('#30')).toEqual(['Go to epic #30|30']);
});

test('no issue, and a short prefix', () => {
  expect(shown('#99')).toEqual([]);
  expect(shown('#1')).toEqual(['Go to #12|12', 'Go to #120|120', 'Go to #121|121']);
});

test('group order: a word query keeps the order of the input', () => {
  expect(shown('the')).toEqual([
    'Show the details|120',
    'Show the details|121',
    'Open the issue|7',
    'Show the issue queue|',
    'Theme: System|',
  ]);
});

test('the local tracker: an upper-case key is the same number', () => {
  useGrammar('local');
  try {
    const abc = 'abc' as IssueKey;
    expect(exactNumber('#ABC')).toBe(abc);
    const rows = [row('Go to', null, 'Go to #abc', { isGoTo: true, number: abc })];
    expect(filterItems(rows, '#ABC')).toHaveLength(1);
  } finally {
    useGrammar('github');
  }
});

const labels = (rows: SearchItem[]) => rows.map((item) => item.label);

test('a notice names the held and the paused card', () => {
  const card = (state: string) => ({ number: '5' as IssueKey, title: 'title', state }) as Card;
  expect(notice(card('held')).title).toBe('#5 is held for landing');
  expect(notice(card('quota-wait')).title).toBe('#5 waits for a usage limit');
});

test('a word that looks like a key: the key rows first, then the word rows', () => {
  useGrammar('local');
  try {
    const add = 'add' as IssueKey;
    const rows = [
      { group: 'Run the next step', number: add, label: 'Run', context: 'title add' },
      { group: 'Board', number: null, label: 'Add an issue', context: '' },
    ];
    expect(labels(filterItems(rows, 'add'))).toEqual(['Run', 'Add an issue']);
    expect(labels(filterItems(rows, '#add'))).toEqual(['Run']);
  } finally {
    useGrammar('github');
  }
});

test('a word that is also a key: the row occurs once, at its key position', () => {
  useGrammar('local');
  try {
    const add = 'add' as IssueKey;
    const rows = [
      { group: 'Board', number: null, label: 'Add an issue', context: '' },
      { group: 'Run the next step', number: add, label: 'Add run', context: '' },
    ];
    expect(labels(filterItems(rows, 'add'))).toEqual(['Add run', 'Add an issue']);
  } finally {
    useGrammar('github');
  }
});

test('digits only: the key rows, also when a label holds the number', () => {
  const rows = [row('Run the next step', 12, 'Run'), row('Board', null, 'Run 12 times')];
  expect(labels(filterItems(rows, '12'))).toEqual(['Run']);
});

test('the words of a read', () => {
  expect(failedRead('history', 'no answer')).toBe('Cannot read the history: no answer');
  expect(failedRead('history', 'No answer.')).toBe('Cannot read the history: No answer');
  expect(failedRead('history', 'no answer', true)).toBe(
    'Cannot read the history: no answer. This is the last good read.',
  );
  expect(failedRead('conversation', 'no answer', '19:25')).toBe(
    'Cannot read the conversation: no answer. This is the last good read, from 19:25.',
  );
  expect(readingOf('board')).toBe('Reading the board');
});
