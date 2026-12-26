import { expect, test } from 'bun:test';
import { readPaths } from './git.ts';

const flags = ['--show-toplevel', '--git-common-dir'];

const reader = (paths: Record<string, string>) => {
  const calls: (readonly string[])[] = [];
  const read = async (asked: readonly string[]) => {
    calls.push(asked);
    return asked.map((flag) => paths[flag]).join('\n');
  };
  return { calls, read };
};

test('one call reads each path', async () => {
  const { calls, read } = reader({ '--show-toplevel': '/a b', '--git-common-dir': '/a b/.git' });
  expect(await readPaths(flags, read)).toEqual(['/a b', '/a b/.git']);
  expect(calls).toEqual([flags]);
});

test('a path with a newline is read alone', async () => {
  const { calls, read } = reader({ '--show-toplevel': '/a\n/b', '--git-common-dir': '/a\n/b/.git' });
  expect(await readPaths(flags, read)).toEqual(['/a\n/b', '/a\n/b/.git']);
  expect(calls).toEqual([flags, ['--show-toplevel'], ['--git-common-dir']]);
});

test('a failed read rejects', async () => {
  const read = () => Promise.reject(new Error('fatal'));
  await expect(readPaths(flags, read)).rejects.toThrow('fatal');
});
