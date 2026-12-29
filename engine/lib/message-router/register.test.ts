import { expect, test } from 'bun:test';
import { firstTime, refMoves, tipAt } from './register.ts';

const moves = refMoves(
  [300, 200, 100].map((at) => `${String(at / 100).repeat(40)}\trefs/remotes/origin/main@{${at}}`).join('\n'),
);

test('the tip at a time is the newest move at or before it', () => {
  expect(tipAt(moves, 250)).toBe('2'.repeat(40));
  expect(tipAt(moves, 200)).toBe('2'.repeat(40));
});

test('a time before the log has no tip', () => {
  expect(tipAt(moves, 50)).toBeNull();
  expect(tipAt(refMoves(''), 50)).toBeNull();
});

test('the first time skips rows with none', () => {
  const rows = [
    '{"type":"last-prompt"}',
    '{"type":"worktree-state"}',
    '{"type":"cost-state"}',
    '{"type":',
    '{"type":"user","timestamp":"2026-12-28T21:14:38.537Z"}',
  ].join('\n');
  expect(firstTime(rows)).toBe(Date.UTC(2026, 11, 28, 21, 14, 38, 537));
});
