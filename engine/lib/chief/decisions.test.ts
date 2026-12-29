import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import {
  addEntry,
  answerFor,
  type Decisions,
  decisionsShape,
  dropAnswer,
  dropEntry,
  saveAnswer,
  told,
  writtenShape,
} from './decisions.ts';

const issue = '7' as IssueKey;
const empty: Decisions = { schema: 1, next: 1, entries: [], answers: [] };
const entry = { at: '2026-01-01T00:00:00.000Z', sender: 'chief', issue, text: 'go' } as const;
const coordinator = { pid: 10, start: 'a' };
const answer = { issue, authority: 'chief', text: 'first', terminal: 't1', coordinator } as const;

test('an ID is never used again', () => {
  const d = addEntry(told(addEntry(empty, entry), 1) as Decisions, entry);
  expect(d.entries.map(({ id }) => id)).toEqual([2]);
});

test('dropEntry removes only that entry', () => {
  const d = dropEntry(addEntry(addEntry(empty, entry), entry), 1);
  expect(d.entries.map(({ id }) => id)).toEqual([2]);
});

test('told closes each entry up to the ID', () => {
  const d = addEntry(addEntry(addEntry(empty, entry), entry), entry);
  expect(told(d, 2)?.entries.map(({ id }) => id)).toEqual([3]);
});

test('the input cannot replace the new ID', () => {
  expect(addEntry(empty, { ...entry, id: 9 } as typeof entry).entries[0]?.id).toBe(1);
});

test('an answer of another issue stays', () => {
  const other = { ...answer, issue: '8' as IssueKey };
  const both = saveAnswer(saveAnswer(empty, other), answer);
  expect(saveAnswer(both, { ...answer, text: 'second' }).answers).toContainEqual(other);
  expect(dropAnswer(both, issue).answers).toEqual([other]);
});

test('told is idempotent', () => {
  const d = addEntry(addEntry(empty, entry), entry);
  const once = told(d, 2) as Decisions;
  expect(told(once, 2)).toEqual(once);
  expect(told(d, d.next)).toBeNull();
  expect(told(d, 0)).toBeNull();
});

test('a newer answer replaces the saved one', () => {
  const d = saveAnswer(saveAnswer(empty, answer), { ...answer, text: 'second' });
  expect(d.answers).toEqual([{ ...answer, text: 'second' }]);
  expect(answerFor(d, issue, 't1', coordinator)?.text).toBe('second');
  expect(dropAnswer(d, issue).answers).toEqual([]);
});

test('an answer ends with the session of its run', () => {
  expect(answerFor(saveAnswer(empty, answer), issue, 't2', coordinator)).toBeNull();
});

test('an answer ends with the coordinator session', () => {
  const d = saveAnswer(empty, answer);
  expect(answerFor(d, issue, 't1', { pid: 11, start: 'a' })).toBeNull();
  expect(answerFor(d, issue, 't1', { pid: 10, start: 'b' })).toBeNull();
});

test.each([null, coordinator])(
  'a record of an earlier engine is accepted, and no write keeps its timeNote: %j',
  (timeNote) => {
    const read = decisionsShape.parse({ ...empty, timeNote });
    expect(writtenShape.parse(addEntry(read, entry))).toEqual(addEntry(empty, entry));
  },
);
