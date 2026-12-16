import { expect, test } from 'bun:test';
import { parseSetupLock, placedRecord, type SetupRecord, setupLockText } from './record.ts';
import { topIgnore } from './wiring.ts';

const today = `# Written by /celetis:setup. Do not edit by hand.
schema: 2
files: []
owns:
  .gitignore:
    lines: [.celetis/scratch/, .claude/worktrees/]
  AGENTS.md:
    block: {start: <!-- CELETIS:START -->, end: <!-- CELETIS:END -->}
`;

test('a lock of today parses and writes back unchanged', () => {
  const record = parseSetupLock(today, '.celetis-lock.yaml');
  expect(record.entries['.gitignore']).toEqual(['.celetis/scratch/', '.claude/worktrees/']);
  expect(setupLockText(record)).toBe(today);
});

test('a lock of a subfolder project records the line of the Git top level', () => {
  const text = setupLockText({
    files: [],
    entries: { '.gitignore': ['.celetis/scratch/'], [topIgnore]: ['.claude/worktrees/'] },
  });
  const record = parseSetupLock(text, '.celetis-lock.yaml');
  expect(record.entries[topIgnore]).toEqual(['.claude/worktrees/']);
  expect(setupLockText(record)).toBe(text);
});

test('the line of the Git top level holds only the lane folder', () => {
  const text = setupLockText({ files: [], entries: { [topIgnore]: ['.celetis/scratch/'] } });
  expect(() => parseSetupLock(text, '.celetis-lock.yaml')).toThrow('unsupported part');
});

test.each([
  ['', { [topIgnore]: ['.claude/worktrees/'] }],
  ['android', { '../.gitignore': ['.claude/worktrees/'] }],
  ['apps/android', { '../../.gitignore': ['.claude/worktrees/'] }],
])('the line of the Git top level of folder %p is placed at its relative path', (folder, entries) => {
  expect(placedRecord({ files: [], entries: { [topIgnore]: ['.claude/worktrees/'] } }, folder).entries).toEqual(
    entries,
  );
});

test('the lock records and reads back the owned trunk key of .celetis.yaml', () => {
  const record: SetupRecord = { files: [], entries: { '.celetis.yaml': [{ path: ['trunk'] }] } };
  expect(parseSetupLock(setupLockText(record), '.celetis-lock.yaml')).toEqual(record);
});
