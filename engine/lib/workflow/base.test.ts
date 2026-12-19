import { describe, expect, test } from 'bun:test';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import type { IssueKey } from '../tracker/key.ts';
import { type Issue, TrackerError } from '../tracker/tracker.ts';
import {
  baseLabel,
  branchOfLabel,
  differsLine,
  folderBase,
  missingLine,
  moving,
  namedBase,
  namedBranches,
  parentLabels,
  readBase,
  unfinishedLine,
  validBranch,
  verdictOf,
} from './base.ts';

const key = (value: string) => value as IssueKey;
const issue = (n: string, labels: readonly string[], parent: string | null = null): Issue => ({
  key: key(n),
  title: '',
  url: '',
  parent: parent === null ? null : key(parent),
  state: 'open',
  labels,
  body: null,
  comments: null,
  createdAt: '',
  updatedAt: '',
  closedAt: null,
  pull: false,
  blockerCount: null,
  openBlockerCount: null,
  priority: null,
});
const failed = (notFound: boolean, untrusted?: boolean) =>
  new TrackerError('no read', {
    text: 'no read',
    stderr: null,
    notFound,
    refused: false,
    uncertain: false,
    missing: null,
    untrusted,
  });

function named(labels: readonly string[], parent: Issue | TrackerError | null) {
  const reads: string[] = [];
  const tracker = {
    async issue(n: IssueKey) {
      reads.push(n);
      if (parent === null || parent instanceof TrackerError) throw parent ?? new Error('unexpected read');
      return parent;
    },
  };
  const valid = async (branch: string) => branch !== '' && !branch.includes('..');
  const result = namedBase(tracker, issue('7', labels, parent === null ? null : '3'), 'main', valid);
  return { result, reads };
}

describe('the label', () => {
  test('a branch and its label', () => {
    expect(baseLabel('feature/next')).toBe('base:feature/next');
    expect(branchOfLabel('base:feature/next')).toBe('feature/next');
    expect(branchOfLabel('Base:Develop')).toBe('Develop');
  });

  test.each(['bug', 'base', 'database:x'])('%s names no base', (label) => expect(branchOfLabel(label)).toBeNull());
});

describe('the named base', () => {
  const branch = (name: string) => ({ kind: 'branch', branch: name }) as const;

  test('the issue names the base, and the parent is not read', async () => {
    const { result, reads } = named(['bug', 'base:develop'], issue('3', ['base:other']));
    expect(await result).toEqual(branch('develop'));
    expect(reads).toEqual([]);
  });

  test('the parent names the base', async () => {
    const { result, reads } = named(['bug'], issue('3', ['epic', 'base:develop']));
    expect(await result).toEqual(branch('develop'));
    expect(reads).toEqual(['3']);
  });

  test('the issue names the default branch to leave the base of its parent', async () =>
    expect(await named(['base:main'], issue('3', ['base:develop'])).result).toEqual(branch('main')));

  test('another letter case of the prefix', async () =>
    expect(await named(['Base:develop'], null).result).toEqual(branch('develop')));

  test.each([
    ['no parent', null],
    ['a parent with no base label', issue('3', ['epic'])],
    ['a missing parent', failed(true)],
  ])('the default branch: %s', async (_name, parent) => expect(await named([], parent).result).toEqual(branch('main')));

  test.each([
    ['an untrusted parent', failed(true, true)],
    ['a failed read', failed(false)],
  ])('%s is never the default branch', async (_name, error) => {
    expect(await named([], error).result.catch((caught: unknown) => caught)).toBe(error);
  });

  test.each<[string[], string[] | null, string]>([
    [['base:a', 'base:b'], null, '#7 has several base labels (base:a base:b); keep one'],
    [[], ['base:a', 'base:b'], '#3 has several base labels (base:a base:b); keep one'],
    [['base:a..b'], null, '#7 has the label base:a..b, which names no valid branch; correct it'],
    [['base:'], null, '#7 has the label base:, which names no valid branch; correct it'],
    [['base:a..\x1b'], null, '#7 has the label base:a..\\u001b, which names no valid branch; correct it'],
    [['base:feat/7-x'], null, '#7 names its own lane branch feat/7-x as its base; name another branch'],
    [[], ['base:feat/7-x'], '#3 names the lane branch of #7 feat/7-x as its base; name another branch'],
  ])('refused: %j, parent %j', async (labels, parent, reason) => {
    const { result } = named(labels, parent && issue('3', parent));
    expect(await result).toEqual({ kind: 'refused', reason });
  });
});

describe('the branches of the labels', () => {
  test('each base label gives its branch', () =>
    expect(namedBranches(['bug', 'base:develop', 'Base:next', 'database:x'])).toEqual(['develop', 'next']));

  test('the labels of a parent', async () =>
    expect(await parentLabels({ issue: async () => issue('3', ['epic', 'base:develop']) }, key('3'))).toEqual([
      'epic',
      'base:develop',
    ]));

  test('a missing parent has no labels', async () =>
    expect(
      await parentLabels(
        {
          issue: async () => {
            throw failed(true);
          },
        },
        key('3'),
      ),
    ).toEqual([]));

  test.each([
    ['an untrusted parent', failed(true, true)],
    ['a failed read', failed(false)],
  ])('%s is rejected', async (_name, error) => {
    const caught = await parentLabels(
      {
        issue: async () => {
          throw error;
        },
      },
      key('3'),
    ).catch((rejected: unknown) => rejected);
    expect(caught).toBe(error);
  });
});

test.each(['HEAD', '-x'])('%s is no valid branch', async (name) => expect(await validBranch(name)).toBe(false));

describe('the record', () => {
  const read = (code: number, stdout: string, stderr = '') =>
    readBase('feat/7-x', '/', { execute: async () => ({ code, stdout, stderr }) });

  test('the recorded base', async () => expect(await read(0, 'develop\n')).toBe('develop'));
  test('no record', async () => expect(await read(1, '')).toBeNull());

  test.each([
    ['a git failure', 128, 'fatal: not in a git directory\n'],
    ['a git that did not start', 1, 'spawn git ENOENT'],
    ['a git that a signal ended', 143, ''],
  ])('%s is exit 6, not a lane with no record', async (_name, code, stderr) => {
    const error = await read(code, '', stderr).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(HostError);
    expect(error).toMatchObject({ code: exits.blocked });
  });

  test('an aborted read is not a lane with no record', async () => {
    const control = new AbortController();
    const stopped = new Error('stopped');
    const execute = async () => {
      control.abort(stopped);
      return { code: 1, stdout: '', stderr: '' };
    };
    const options = { signal: control.signal, execute };
    expect(await readBase('feat/7-x', '/', options).catch((caught: unknown) => caught)).toBe(stopped);
  });
});

describe('the comparison', () => {
  test.each([
    [{ named: 'develop', lane: null, onOrigin: true, ownCommits: false }, 'same'],
    [{ named: 'develop', lane: 'develop', onOrigin: true, ownCommits: true }, 'same'],
    [{ named: 'develop', lane: 'main', onOrigin: true, ownCommits: false }, 'move'],
    [{ named: 'develop', lane: moving, onOrigin: true, ownCommits: false }, 'move'],
    [{ named: 'develop', lane: 'main', onOrigin: true, ownCommits: true }, 'differs'],
    [{ named: 'develop', lane: moving, onOrigin: true, ownCommits: true }, 'differs'],
    [{ named: 'develop', lane: 'develop', onOrigin: false, ownCommits: true }, 'missing'],
    [{ named: 'develop', lane: null, onOrigin: false, ownCommits: false }, 'missing'],
  ] as const)('%o gives %s', (state, verdict) => expect(verdictOf(state)).toBe(verdict));
});

describe('the lines of a refusal', () => {
  test('the line of another base names both bases and the acts', () =>
    expect(differsLine(key('7'), 'develop', 'main', 'feat/7-x', '/lane')).toBe(
      'the base of #7 is now develop, but feat/7-x has work from main; name main again, or delete the lane (git worktree remove /lane, then git branch -D feat/7-x) and start again',
    ));

  test('the line of a lane with no worktree gives no worktree command', () =>
    expect(differsLine(key('7'), 'develop', 'main', 'feat/7-x', '')).toBe(
      'the base of #7 is now develop, but feat/7-x has work from main; name main again, or delete the lane (git branch -D feat/7-x) and start again',
    ));

  test('the line of a move that did not end names no base of the lane', () =>
    expect(differsLine(key('7'), 'develop', moving, 'feat/7-x', '/lane')).toBe(
      'the base of #7 is now develop, but feat/7-x has its own work and its last move did not end; delete the lane (git worktree remove /lane, then git branch -D feat/7-x) and start again',
    ));

  test('the line of changed files after a move that did not end gives the two commands', () =>
    expect(unfinishedLine('feat/7-x', '/lane')).toBe(
      'the last move of feat/7-x did not end and /lane has changed files; save each file of your own, then delete the lane (git worktree remove --force /lane, then git branch -D feat/7-x) and start again',
    ));

  test('each line shows a bidirectional mark as its code', () => {
    expect(differsLine(key('7'), 'a\u{202e}b', 'c\u{202e}d', 'feat/7-x', '/lane')).toContain(
      'is now a\\u202eb, but feat/7-x has work from c\\u202ed; name c\\u202ed again',
    );
    expect(missingLine(key('7'), 'a\u{202e}b')).toBe(
      'the base a\\u202eb of #7 is not on origin; push that branch, or name another base',
    );
    expect(unfinishedLine('feat/7-x', '/a\u{202e}b')).toContain('git worktree remove --force /a\\u202eb,');
  });
});

describe('folderBase', () => {
  test.each([
    ['main', null, 'main'],
    ['', null, 'main'],
    ['feat/7-export', 'develop', 'develop'],
    ['feat/7-Export', 'develop', 'develop'],
    ['feat/7-export', null, 'main'],
    ['prototype/7-export', null, 'main'],
    ['develop', null, 'develop'],
    ['release/1.0', null, 'release/1.0'],
    ['feat/export', null, 'feat/export'],
  ])('the folder on %p with the record %p gives %p', (branch, record, base) => {
    expect(folderBase(branch, record, 'main')).toBe(base);
  });

  test.each([
    ['celetis-trial', null, 'celetis-trial'],
    ['feat/7-export', null, 'celetis-trial'],
    ['main', null, 'main'],
    ['prototype/7-export', null, 'celetis-trial'],
    ['feat/7-export', 'develop', 'develop'],
  ])('the folder on %p with the record %p gives %p on the trunk celetis-trial', (branch, record, base) => {
    expect(folderBase(branch, record, 'celetis-trial')).toBe(base);
  });
});
