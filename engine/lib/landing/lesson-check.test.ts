import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import type { LandingTools } from './frame.ts';
import { requireRecord } from './lesson-check.ts';

const read = new Error('the store is read');
const check = (tracker: 'GitHub' | 'Plane', labels: string[], branch = 'chore/7-x', tools = {}) =>
  requireRecord(
    { git: () => Promise.reject(read), ...tools } as unknown as LandingTools,
    { name: tracker },
    { key: '7' as IssueKey, title: 'renamed', labels },
    branch,
  );

test('GitHub gives the label in each letter case, and an issue with no such label reads no store', async () => {
  await expect(check('GitHub', ['chore', 'Lesson-Check'])).rejects.toBe(read);
  await expect(check('Plane', ['lesson-check'])).rejects.toBe(read);
  expect(await check('Plane', ['Lesson-Check'])).toBeUndefined();
  expect(await check('GitHub', ['chore', 'lesson-checks'])).toBeUndefined();
});

test('a store that git cannot read blocks the landing', async () => {
  const die = (outcome: string, message: string) => {
    throw new Error(`${outcome}: ${message}`);
  };
  const tools = { main: '/nonexistent', git: () => Promise.resolve('tip'), die };
  await expect(check('Plane', ['lesson-check'], 'chore/7-\u{2028}', tools)).rejects.toThrow(
    'blocked: cannot read the lessons of chore/7-\\u2028: ',
  );
});

test('the cause of an unreadable store prints no control character', async () => {
  const lines: string[] = [];
  const die = (outcome: string, message: string) => {
    lines.push(`${outcome}: ${message}`);
    throw new Error(outcome);
  };
  const tip = {
    toString() {
      throw new Error('fatal: \x1b[2K\u{202e}remote');
    },
  };
  const tools = { main: '/nonexistent', git: () => Promise.resolve(tip), die };
  await expect(check('Plane', ['lesson-check'], 'chore/7-x', tools)).rejects.toThrow('blocked');
  expect(lines).toHaveLength(1);
  expect(lines[0]).toStartWith('blocked: cannot read the lessons of chore/7-x: fatal: ');
  expect(lines[0]).not.toMatch(/[\p{Cc}\p{Bidi_C}]/u);
});
