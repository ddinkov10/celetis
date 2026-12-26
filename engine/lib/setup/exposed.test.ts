import { expect, test } from 'bun:test';
import { exposedFiles, exposedRefusal, folderExclude, parentFolders, retiredIgnores, withoutLines } from './exposed.ts';
import { ignores } from './wiring.ts';

const record = (...lines: string[]) => ({ files: [], entries: { '.gitignore': lines } });

test('a recorded line that setup no longer needs and that .gitignore holds is retired', () => {
  const gitignore = '.claude/worktrees/\ndocs/superpowers/\nmine/\n';
  expect(
    retiredIgnores(record('.claude/worktrees/', '.superpowers/', 'docs/superpowers/'), gitignore, ignores),
  ).toEqual(['docs/superpowers/']);
  expect(retiredIgnores(record('.claude/worktrees/'), gitignore, ignores)).toEqual([]);
  expect(retiredIgnores({ files: [], entries: {} }, gitignore, ignores)).toEqual([]);
});

test('an exposed file is in the second listing only', () => {
  expect(exposedFiles('seen.txt\0', 'docs/superpowers/a b.md\0seen.txt\0')).toEqual(['docs/superpowers/a b.md']);
  expect(exposedFiles('seen.txt\0', 'seen.txt\0')).toEqual([]);
  expect(exposedFiles('', '')).toEqual([]);
});

test('the refusal lists each file on one line and names the move', () => {
  const text = exposedRefusal(['.superpowers/', 'docs/superpowers/'], ['docs/superpowers/a b.md', 'x\ny']).split('\n');
  expect(text).toHaveLength(4);
  expect(text[0]).toContain('.superpowers/ docs/superpowers/');
  expect(text[1]).toBe('  docs/superpowers/a b.md');
  expect(text[2]).toBe('  x\\u000ay');
  expect(text[3]).toContain(
    'https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/docs/setup.md#move-the-old-working-files',
  );
});

test('the mirror reads the ignore files above each path, and the root file has no retired line', () => {
  expect(parentFolders(['a/b/c.md', 'a/n/'])).toEqual(['', 'a', 'a/b']);
  expect(withoutLines('keep/\ndocs/superpowers/\r\n/docs/superpowers\n', ['docs/superpowers/'])).toBe(
    'keep/\n/docs/superpowers\n',
  );
});

test.each([
  ['', 'docs/superpowers/', 'docs/superpowers/'],
  ['android', 'docs/superpowers/', 'android/docs/superpowers/'],
  ['android', '/build/', 'android/build/'],
  ['android', '.superpowers/', '.superpowers/'],
  ['android', '*.log', '*.log'],
  ['app/[x]', 'docs/superpowers/', 'app/\\[x]/docs/superpowers/'],
  ['a*b?c\\d', '/build/', 'a\\*b\\?c\\\\d/build/'],
  ['app/[x]', '*.log', '*.log'],
])('a line of the project folder %p excludes %p as %p from the Git top level', (folder, line, exclude) => {
  expect(folderExclude(folder, line)).toBe(exclude);
});
