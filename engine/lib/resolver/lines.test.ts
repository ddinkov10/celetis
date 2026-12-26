import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import { describe } from './lines.ts';

const n = '11' as IssueKey;

test('an epic that waits for its acceptance has a line and an Accept row', () => {
  expect(
    describe(n, {
      kind: 'stop',
      reason: 'epic-waits',
      why: 'combined acceptance requires a current submission',
      closed: 4,
      total: 4,
    }),
  ).toEqual({
    line: 'stop #11 waits for its acceptance: combined acceptance requires a current submission; run /celetis:accept-epic #11',
    row: { state: 'blocked', reason: 'waits for its acceptance', act: 'Accept' },
  });
});

test('an epic with children in progress keeps its line and has no row', () => {
  expect(describe(n, { kind: 'stop', reason: 'epic' })).toEqual({
    line: 'stop #11 is an epic. Each child runs its own flow.',
    row: null,
  });
});

test('a tree that Git cannot read has a line and a blocked row', () => {
  expect(describe(n, { kind: 'observed', reason: 'unread-tree', path: '/w', cause: 'fatal: x' })).toEqual({
    line: 'stop cannot read the working tree: /w: fatal: x; repair or remove it first',
    row: {
      state: 'blocked',
      reason: 'cannot read the working tree',
      act: 'Repair or remove the worktree /w: fatal: x',
    },
  });
});
