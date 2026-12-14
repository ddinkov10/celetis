import { describe, expect, test } from 'bun:test';
import { resolve } from 'node:path';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { pullLine, type Tree } from './worktree.ts';

const main = resolve('/main');
const dev = resolve('/dev');
const listOf = (trees: Tree[]) => async () => trees;

describe('the pull line', () => {
  test('names the worktree of the base', async () => {
    const trees = [
      { path: main, branch: 'main', prunable: false },
      { path: dev, branch: 'develop', prunable: false },
    ];
    expect(await pullLine('develop', main, undefined, listOf(trees))).toBe(
      `land: the worktree ${dev} is on develop and did not move; run git pull there`,
    );
  });

  test('no worktree of the base', async () => {
    const trees = [
      { path: main, branch: 'main', prunable: false },
      { path: resolve('/x'), prunable: false },
    ];
    expect(await pullLine('develop', main, undefined, listOf(trees))).toBeNull();
  });

  test('only the main checkout is on the base', async () => {
    const trees = [{ path: main, branch: 'develop', prunable: false }];
    expect(await pullLine('develop', main, undefined, listOf(trees))).toBeNull();
  });

  test('the folder is gone', async () => {
    const trees = [
      { path: main, branch: 'main', prunable: false },
      { path: dev, branch: 'develop', prunable: true },
    ];
    expect(await pullLine('develop', main, undefined, listOf(trees))).toBeNull();
  });

  test('the list fails', async () => {
    const list = async () => {
      throw new HostError('fatal: not a git repository', exits.blocked);
    };
    expect(await pullLine('develop', main, undefined, list)).toBeNull();
  });

  test('a control character in the base is printed as text', async () => {
    const trees = [{ path: dev, branch: 'develop\x1b[2J', prunable: false }];
    const line = await pullLine('develop\x1b[2J', main, undefined, listOf(trees));
    expect(line).not.toBeNull();
    expect(line).not.toContain('\x1b');
  });

  test('a control character in the folder is printed as text', async () => {
    const trees = [{ path: `${dev}\x1b[2J`, branch: 'develop', prunable: false }];
    const line = await pullLine('develop', main, undefined, listOf(trees));
    expect(line).not.toBeNull();
    expect(line).not.toContain('\x1b');
  });
});
