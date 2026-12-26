import { expect, test } from 'bun:test';
import { bodyWithoutTitle, withoutIntent } from './heading.ts';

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
  ['Fix the Intent: menu', 'Fix the Intent: menu'],
])('withoutIntent %j', (title, expected) => expect(withoutIntent(title)).toBe(expected));
