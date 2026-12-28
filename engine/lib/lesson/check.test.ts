import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import {
  type CheckIssue,
  checkBody,
  checkTitle,
  type LessonSet,
  readCheckTitle,
  recordState,
  repeatedMistakes,
  selectCheck,
} from './check.ts';

type Row = LessonSet['active'][number];
type Options = {
  dates?: string[];
  named?: string[] | null;
  earlier?: ReturnType<typeof review>[];
  state?: 'proposed' | 'verified' | 'not-needed';
  reference?: string;
  detail?: string;
  status?: 'active' | 'superseded';
  replacement?: string | null;
};
const review = (state: string, detail: string, reference?: string, incidents?: string[]) => ({
  followUp: {
    state,
    detail,
    ...(reference === undefined ? {} : { reference }),
    ...(incidents === undefined ? {} : { incidents }),
  },
});
const days = (count: number) => Array.from({ length: count }, (_, index) => `2026-01-0${index + 1}`);
function lesson(name: string, options: Options = {}): Row {
  const { dates = days(3), state = 'proposed', detail = 'the check', earlier = [] } = options;
  const incidents = dates.map((date, index) => ({ id: `i${index + 1}`, date }));
  const { named = state === 'proposed' ? incidents.map(({ id }) => id) : null } = options;
  return {
    name,
    status: options.status ?? 'active',
    incidents,
    reviews: [...earlier, review(state, detail, options.reference, named ?? undefined)],
    ...(options.replacement ? { replacement: options.replacement } : {}),
  } as unknown as Row;
}
const set = (...rows: Row[]): LessonSet => ({
  active: rows.filter((row) => row.status === 'active'),
  history: rows.filter((row) => row.status !== 'active'),
});
const open = (name: string, incidents: number, key = '7'): CheckIssue => ({
  key: key as IssueKey,
  title: checkTitle({ lesson: name, incidents }),
  state: 'open',
});
const closed = (name: string, incidents: number, key = '7'): CheckIssue => ({
  ...open(name, incidents, key),
  state: 'closed',
});

const title = 'Intent: A check in code enforces the lesson quote-the-path (2 incidents)';

test('the title reads back, and another title names no lesson', () => {
  expect(checkTitle({ lesson: 'quote-the-path', incidents: 2 })).toBe(title);
  expect(readCheckTitle(title)).toEqual({ lesson: 'quote-the-path', incidents: 2 });
  for (const other of [
    '',
    'Quote the path',
    title.replace('(2', '(0'),
    title.replace('quote', 'Quote'),
    `${title} now`,
  ])
    expect(readCheckTitle(other)).toBeNull();
});

test('a repeated mistake needs an active lesson, three named incidents, and a newest review that proposes', () => {
  expect(repeatedMistakes(set(lesson('a'))).map((due) => due.lesson)).toEqual(['a']);
  expect(repeatedMistakes(set(lesson('a', { dates: days(2) })))).toEqual([]);
  expect(repeatedMistakes(set(lesson('a', { state: 'verified' })))).toEqual([]);
  expect(repeatedMistakes(set(lesson('a', { state: 'not-needed' })))).toEqual([]);
  expect(repeatedMistakes(set(lesson('a', { status: 'superseded', replacement: null })))).toEqual([]);
  const row = lesson('a');
  const checked = { ...row, reviews: [...row.reviews, review('verified', 'the check')] } as unknown as Row;
  expect(repeatedMistakes(set(checked))).toEqual([]);
});

test('an open issue covers its lesson, and a closed one covers it up to its count', () => {
  expect(selectCheck(set(lesson('a')), [open('a', 1)])).toBeNull();
  expect(selectCheck(set(lesson('a')), [closed('a', 3)])).toBeNull();
  expect(selectCheck(set(lesson('a')), [closed('a', 2)])?.lesson).toBe('a');
  expect(selectCheck(set(lesson('a')), [closed('a', 2), closed('a', 3)])).toBeNull();
});

test('three open check issues leave no place, also with a title that names no lesson', () => {
  const two = [open('x', 2), { key: '8' as IssueKey, title: 'renamed', state: 'open' as const }];
  expect(selectCheck(set(lesson('a')), two)?.lesson).toBe('a');
  expect(selectCheck(set(lesson('a')), [...two, open('y', 2)])).toBeNull();
  expect(selectCheck(set(lesson('a')), [...two, closed('y', 2)])?.lesson).toBe('a');
});

test('a superseded name counts for the lesson at the end of its replacements', () => {
  const old = lesson('old', { status: 'superseded', replacement: 'mid' });
  const mid = lesson('mid', { status: 'superseded', replacement: 'a' });
  expect(selectCheck(set(old, mid, lesson('a')), [open('old', 2)])).toBeNull();
  const loop = [
    lesson('p', { status: 'superseded', replacement: 'q' }),
    lesson('q', { status: 'superseded', replacement: 'p' }),
  ];
  expect(selectCheck(set(...loop, lesson('a')), [open('p', 2)])?.lesson).toBe('a');
});

test('the most incidents win, then the earliest newest incident, then the name in code units', () => {
  const most = lesson('z', { dates: [...days(3), '2026-01-09'] });
  const late = lesson('b', { dates: ['2026-01-01', '2026-01-02', '2026-01-05'] });
  const early = lesson('c', { dates: ['2026-01-04', '2026-01-03', '2026-01-01'] });
  const same = lesson('a-b', { dates: ['2026-01-02', '2026-01-03', '2026-01-04'] });
  expect(repeatedMistakes(set(late, early, same, most)).map((due) => due.lesson)).toEqual(['z', 'a-b', 'c', 'b']);
});

test('the count is of the named incidents that the lesson holds', () => {
  const count = (options: Options) => repeatedMistakes(set(lesson('a', options)))[0]?.incidents ?? 0;
  expect(repeatedMistakes(set(lesson('a')))).toEqual([
    { lesson: 'a', incidents: 3, detail: 'the check', ids: ['i1', 'i2', 'i3'] },
  ]);
  expect(count({ dates: days(9), named: ['i4'] })).toBe(0);
  expect(count({ dates: days(9), named: ['i9', 'i2', 'i5'] })).toBe(3);
  expect(count({ dates: days(2) })).toBe(0);
  expect(count({ dates: days(4), named: null })).toBe(0);
  expect(count({ dates: days(2), named: ['i1', 'i2', 'gone'] })).toBe(0);
  expect(count({ named: ['i1', 'i2', 'i3', 'gone'] })).toBe(3);
});

test('a closed issue covers up to its title, but not after its check landed', () => {
  const recorded = (state: string, reference = '#7') => [review(state, 'the result', reference)];
  const picked = (options: Options, ...issues: CheckIssue[]) =>
    selectCheck(set(lesson('a', options)), issues)?.incidents ?? null;
  expect(picked({}, closed('a', 3))).toBeNull();
  expect(picked({ dates: days(4) }, closed('a', 3))).toBe(4);
  expect(picked({ dates: days(9), named: ['i1', 'i2', 'i3'] }, closed('a', 3))).toBeNull();
  expect(picked({ earlier: recorded('not-needed') }, closed('a', 3))).toBeNull();
  expect(picked({ earlier: recorded('verified') }, closed('a', 8))).toBe(3);
  expect(picked({ earlier: recorded('verified', '#71') }, closed('a', 8))).toBeNull();
  expect(picked({ earlier: recorded('verified') }, closed('a', 8), closed('a', 3, '9'))).toBeNull();
  expect(picked({ earlier: recorded('verified') }, open('a', 3))).toBeNull();
  expect(picked({}, open('a', 1))).toBeNull();
  const old = lesson('old', { status: 'superseded', replacement: 'a' });
  expect(selectCheck(set(old, lesson('a', { earlier: recorded('verified') })), [closed('old', 8)])?.lesson).toBe('a');
});

test('an incident that the review does not name does not change the order', () => {
  const early = lesson('b', { dates: [...days(3), '2026-02-01'], named: ['i1', 'i2', 'i3'] });
  const late = lesson('a', { dates: ['2026-01-01', '2026-01-02', '2026-01-04'] });
  expect(repeatedMistakes(set(late, early)).map((due) => due.lesson)).toEqual(['b', 'a']);
});

test('each block of the body has a fence longer than its backticks', () => {
  const due = { lesson: 'a', incidents: 3, detail: 'use ````sh here', ids: ['i1', 'x`````y', 'i3'] };
  const body = checkBody(due, '7' as IssueKey);
  expect(body).toContain('\n`````text\nuse ````sh here\n`````\n');
  expect(body).toContain('\n``````text\ni1\nx`````y\ni3\n``````\n');
  expect(
    body.startsWith(
      '# Intent: A check in code enforces the lesson a (3 incidents)\n\nOne mistake of the lesson `a` is on record 3 times, and the newest review of the lesson proposes a check for it. The landing of #7 opened this issue.\n',
    ),
  ).toBe(true);
  expect(checkBody({ ...due, detail: 'x' }, '7' as IssueKey)).toContain('\n```text\nx\n```\n');
});

test('a record is the newest review that names the issue with a result', () => {
  const issue = { key: '1' as IssueKey, title: checkTitle({ lesson: 'a', incidents: 2 }) };
  const at = (options: Options) => recordState(set(lesson('a', options)), issue);
  expect(at({ state: 'verified', reference: '#1' })).toBe('recorded');
  expect(at({ state: 'not-needed', reference: '#1' })).toBe('recorded');
  expect(at({ state: 'proposed', reference: '#1' })).toBe('missing');
  expect(at({ state: 'verified', reference: '#12' })).toBe('missing');
  expect(at({ status: 'superseded', replacement: null })).toBe('retired');
  expect(recordState(set(lesson('b', { state: 'verified', reference: '#1' })), { ...issue, title: 'renamed' })).toBe(
    'recorded',
  );
  expect(recordState(set(), issue)).toBe('missing');
  const old = lesson('old', { status: 'superseded', replacement: 'a' });
  const oldIssue = { ...issue, title: checkTitle({ lesson: 'old', incidents: 2 }) };
  expect(recordState(set(old, lesson('a')), oldIssue)).toBe('missing');
  const kept = lesson('old', { status: 'superseded', replacement: 'a', state: 'verified', reference: '#1' });
  expect(recordState(set(kept, lesson('a')), issue)).toBe('recorded');
});

test('an older record under a newer proposal is no record', () => {
  const row = lesson('a', { state: 'proposed', reference: '#1' });
  const older = { ...row, reviews: [review('verified', 'the check', '#1'), ...row.reviews] } as unknown as Row;
  const issue = { key: '1' as IssueKey, title: checkTitle({ lesson: 'a', incidents: 2 }) };
  expect(recordState(set(older), issue)).toBe('missing');
});
