import { expect, test } from 'bun:test';
import type { ChatEntry } from '../types.ts';
import { mergeTail, nextStarts, type Starts } from './tail.ts';

const you = (id: string, text = id): ChatEntry => ({ kind: 'you', id, at: null, text });

test('a tail from each kept revision gives the full list, and an old revision has no start', () => {
  const lists = [
    [],
    [you('a')],
    [you('a'), you('b')],
    [you('a'), you('b', 'new')],
    [you('a'), you('b', 'new'), you('c')],
  ];
  let starts: Starts = new Map();
  for (const [at, from] of [0, 1, 1, 2].entries()) starts = nextStarts(starts, `r${at}`, from);
  expect([...starts]).toEqual([
    ['r0', 0],
    ['r1', 1],
    ['r2', 1],
    ['r3', 2],
  ]);
  const last = lists[4] as ChatEntry[];
  for (const [revision, from] of starts) {
    const held = { entries: lists[Number(revision.slice(1))] as ChatEntry[], revision };
    const chat = { revision: 'r4', from, entries: last.slice(from) };
    expect(mergeTail(held, revision, chat)).toEqual({ entries: last, revision: 'r4' });
  }
  for (let at = 0; at < 32; at += 1) starts = nextStarts(starts, `s${at}`, 5);
  expect(starts.size).toBe(32);
  expect(starts.has('r3')).toBe(false);
});

test('a page that lost its revision takes a full list and refuses a tail', () => {
  const empty = { entries: [], revision: null };
  expect(mergeTail(empty, 'r1', { revision: 'r2', from: 1, entries: [you('b')] })).toBe(empty);
  expect(mergeTail(empty, 'r1', { revision: 'r2', entries: [you('b')] })).toEqual({
    entries: [you('b')],
    revision: 'r2',
  });
  expect(mergeTail(empty, null, { revision: 'r2', entries: null })).toBe(empty);
});
