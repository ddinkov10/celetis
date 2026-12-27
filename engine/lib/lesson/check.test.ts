import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import {
  type CheckIssue,
  checkBody,
  checkTitle,
  type LessonSet,
  proposals,
  readCheckTitle,
  recordState,
  selectCheck,
} from './check.ts';

type Row = LessonSet['active'][number];
type Options = {
  dates?: string[];
  state?: 'proposed' | 'verified' | 'not-needed';
  reference?: string;
  detail?: string;
  status?: 'active' | 'superseded';
  replacement?: string | null;
};
const review = (state: string, detail: string, reference?: string) => ({
  followUp: { state, detail, ...(reference === undefined ? {} : { reference }) },
});
function lesson(name: string, options: Options = {}): Row {
  const { dates = ['2026-01-01', '2026-01-02'], state = 'proposed', detail = 'the check' } = options;
  return {
    name,
    status: options.status ?? 'active',
    incidents: dates.map((date) => ({ date })),
    reviews: [review(state, detail, options.reference)],
    ...(options.replacement ? { replacement: options.replacement } : {}),
  } as unknown as Row;
}
const set = (...rows: Row[]): LessonSet => ({
  active: rows.filter((row) => row.status === 'active'),
  history: rows.filter((row) => row.status !== 'active'),
});
const open = (name: string, incidents: number): CheckIssue => ({
  title: checkTitle({ lesson: name, incidents }),
  state: 'open',
});
const closed = (name: string, incidents: number): CheckIssue => ({ ...open(name, incidents), state: 'closed' });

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

test('a proposal needs an active lesson, two incidents, and a newest review that proposes', () => {
  expect(proposals(set(lesson('a')))).toEqual([{ lesson: 'a', incidents: 2, detail: 'the check' }]);
  expect(proposals(set(lesson('a', { dates: ['2026-01-01'] })))).toEqual([]);
  expect(proposals(set(lesson('a', { state: 'verified' })))).toEqual([]);
  expect(proposals(set(lesson('a', { state: 'not-needed' })))).toEqual([]);
  expect(proposals(set(lesson('a', { status: 'superseded', replacement: null })))).toEqual([]);
  const row = lesson('a');
  const checked = { ...row, reviews: [...row.reviews, review('verified', 'the check')] } as unknown as Row;
  expect(proposals(set(checked))).toEqual([]);
});

test('an open issue covers its lesson, and a closed one covers it up to its count', () => {
  expect(selectCheck(set(lesson('a')), [open('a', 1)])).toBeNull();
  expect(selectCheck(set(lesson('a')), [closed('a', 2)])).toBeNull();
  expect(selectCheck(set(lesson('a')), [closed('a', 1)])?.lesson).toBe('a');
  expect(selectCheck(set(lesson('a')), [closed('a', 1), closed('a', 2)])).toBeNull();
});

test('three open check issues leave no place, also with a title that names no lesson', () => {
  const two = [open('x', 2), { title: 'renamed', state: 'open' as const }];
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
  const most = lesson('z', { dates: ['2026-01-01', '2026-01-02', '2026-01-09'] });
  const late = lesson('b', { dates: ['2026-01-01', '2026-01-05'] });
  const early = lesson('c', { dates: ['2026-01-04', '2026-01-03'] });
  const same = lesson('a-b', { dates: ['2026-01-03', '2026-01-04'] });
  expect(proposals(set(late, early, same, most)).map((due) => due.lesson)).toEqual(['z', 'a-b', 'c', 'b']);
});

test('the fence is longer than each run of backticks in the detail', () => {
  const body = checkBody({ lesson: 'a', incidents: 2, detail: 'use ````sh here' }, '7' as IssueKey);
  expect(body).toContain('\n`````text\nuse ````sh here\n`````\n');
  expect(
    body.startsWith(
      '# Intent: A check in code enforces the lesson a (2 incidents)\n\nThe landing of #7 opened this issue,',
    ),
  ).toBe(true);
  expect(checkBody({ lesson: 'a', incidents: 2, detail: 'x' }, '7' as IssueKey)).toContain('\n```text\nx\n```\n');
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
