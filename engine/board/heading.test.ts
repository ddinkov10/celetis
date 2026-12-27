import { expect, test } from 'bun:test';
import { boardWithoutIntent, bodyWithoutTitle, withoutIntent } from './heading.ts';
import type { Board } from './types.ts';

test.each([
  ['# Fix the menu\n\nText.', 'Fix the menu', 'Text.'],
  ['# Fix the menu\n\nText.', 'Intent: Fix the menu', 'Text.'],
  ['Spec: 2026-12-20\n\n# Fix the menu\n\nText.', 'Intent: Fix the menu', 'Spec: 2026-12-20\n\nText.'],
  ['# Fix the menu  \r\n\r\nText.', 'Fix the menu', 'Text.'],
  ['## Fix the menu\nText.', 'Fix the menu', 'Text.'],
  ['# Fix the menu', 'Fix the menu', ''],
  ['# Another title\n\nText.', 'Fix the menu', '# Another title\n\nText.'],
  ['Text.\n\n# Fix the menu', 'Fix the menu', 'Text.\n\n# Fix the menu'],
  ['# Plan\n\n# Fix the menu', 'Fix the menu', '# Plan\n\n# Fix the menu'],
  ['    # Fix the menu', 'Fix the menu', '    # Fix the menu'],
  ['# Fix the menu #\n\nText.', 'Fix the menu', 'Text.'],
  ['## Fix the menu ##  \r\n\r\nText.', 'Fix the menu', 'Text.'],
  ['  # Fix the menu\n\nText.', 'Fix the menu', 'Text.'],
  ['   # Fix the menu #', 'Fix the menu', ''],
  ['# About C#\n\nText.', 'About C#', 'Text.'],
])('bodyWithoutTitle %j %j', (body, title, expected) => expect(bodyWithoutTitle(body, title)).toBe(expected));

test.each([
  ['Intent: Fix the menu', 'Fix the menu'],
  ['Intent:  two spaces', 'two spaces'],
  ['Intent:   ', 'Intent:   '],
  ['Fix the Intent: menu', 'Fix the Intent: menu'],
])('withoutIntent %j', (title, expected) => expect(withoutIntent(title)).toBe(expected));

test('withoutIntent keeps a title that is only the prefix', () => expect(withoutIntent('Intent: ')).toBe('Intent: '));
test('boardWithoutIntent cuts each title of the board', () => {
  const blocker = { ref: '#3', title: 'Intent: c' };
  const card = {
    title: 'Intent: a',
    epic: { number: '2', title: 'Intent: b' },
    rowHold: { open: [blocker], closed: [blocker] },
  };
  const board = {
    columns: { needs: [card], waiting: [] },
    history: { entries: [{ title: 'Intent: d' }] },
  } as unknown as Board;
  const cut = { ref: '#3', title: 'c' };
  expect(boardWithoutIntent(board)).toEqual({
    columns: {
      needs: [{ title: 'a', epic: { number: '2', title: 'b' }, rowHold: { open: [cut], closed: [cut] } }],
      waiting: [],
    },
    history: { entries: [{ title: 'd' }] },
  } as unknown as Board);
});
test('boardWithoutIntent keeps an absent epic, row hold, and history', () => {
  const board = { columns: { needs: [{ title: 'a', epic: null, rowHold: null }] }, history: null } as unknown as Board;
  expect(boardWithoutIntent(board)).toEqual(board);
});
