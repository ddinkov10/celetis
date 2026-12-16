import { describe, expect, test } from 'bun:test';
import { type ExitCode, exits } from '../../contract/contract.ts';
import { finalStop, leftOf, type Mark, type MarkedIssue, type Outcome } from './left.ts';

const mark = (branch: string, change: Partial<Mark> = {}): Mark => ({
  branch,
  valid: true,
  onOrigin: true,
  hasChange: false,
  ...change,
});
const issue = (change: Partial<MarkedIssue>): MarkedIssue => ({
  state: 'open',
  landed: null,
  laneBase: 'main',
  trunk: 'main',
  defaultBranch: 'main',
  mergeCommits: null,
  marks: [],
  ...change,
});
const landed = (change: Partial<MarkedIssue>) => issue({ landed: 'abc', ...change });
const refusal = (change: Partial<MarkedIssue>) => {
  const left = leftOf(issue(change));
  if (left.kind !== 'refused') throw new Error(`not refused: ${left.kind}`);
  return left.lines;
};

describe('an issue that is not landed', () => {
  test('with no mark lands as today', () => expect(leftOf(issue({}))).toEqual({ kind: 'land', waiting: [] }));

  test('with valid marks lands and waits for each branch', () =>
    expect(leftOf(issue({ marks: [mark('brand-1'), mark('develop')] }))).toEqual({
      kind: 'land',
      waiting: ['brand-1', 'develop'],
    }));

  test.each([
    ['a lane base that is not the trunk', { laneBase: 'develop', marks: [mark('brand-1')] }, 'lane base'],
    ['a mark of the trunk', { marks: [mark('main')] }, 'names the default branch'],
    ['an invalid name', { marks: [mark('a..b', { valid: false, onOrigin: false })] }, 'not a valid'],
    ['a branch not on origin', { marks: [mark('develop', { onOrigin: false })] }, 'not on origin'],
    ['a refused merge commit', { mergeCommits: false, marks: [mark('develop')] }, 'merge commits'],
  ])('refuses %s with one line', (_name, change, text) => {
    const lines = refusal(change);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain(text);
  });

  describe('on a trunk that is not the default branch', () => {
    const trial = { trunk: 'celetis-trial' };

    test('a lane base that is the trunk lands', () =>
      expect(leftOf(issue({ ...trial, laneBase: 'celetis-trial', marks: [mark('develop')] }))).toEqual({
        kind: 'land',
        waiting: ['develop'],
      }));

    test('a lane base of the default branch names the trunk', () =>
      expect(refusal({ ...trial, laneBase: 'main', marks: [mark('develop')] })).toEqual([
        'the lane base main is not the trunk celetis-trial; a marked issue lands on the trunk',
      ]));

    test('a mark of the trunk is refused', () =>
      expect(refusal({ ...trial, laneBase: 'celetis-trial', marks: [mark('celetis-trial')] })).toEqual([
        'the mark also:celetis-trial names the trunk; remove the mark',
      ]));
  });

  describe('on the default branch as the trunk', () => {
    test('a lane base of another branch names the default branch', () =>
      expect(refusal({ laneBase: 'develop', marks: [mark('brand-1')] })).toEqual([
        'the lane base develop is not the default branch main; a marked issue lands on the default branch',
      ]));

    test('a mark of the default branch is refused', () =>
      expect(refusal({ marks: [mark('main')] })).toEqual([
        'the mark also:main names the default branch; remove the mark',
      ]));
  });

  test('refuses two causes with two lines', () =>
    expect(refusal({ laneBase: 'develop', marks: [mark('brand-1', { onOrigin: false })] })).toHaveLength(2));

  test('a merge commit setting that is true or unread does not refuse', () => {
    expect(leftOf(issue({ mergeCommits: true, marks: [mark('develop')] })).kind).toBe('land');
    expect(leftOf(issue({ mergeCommits: null, marks: [mark('develop')] })).kind).toBe('land');
  });
});

describe('an issue that is landed', () => {
  test('and closed lists each branch that lacks the change', () =>
    expect(leftOf(landed({ state: 'closed', marks: [mark('brand-1', { hasChange: true }), mark('develop')] }))).toEqual(
      { kind: 'closed', update: ['develop'] },
    ));

  test('and closed with all changes lists nothing', () =>
    expect(leftOf(landed({ state: 'closed', marks: [mark('develop', { hasChange: true })] }))).toEqual({
      kind: 'closed',
      update: [],
    }));

  test('and open with a branch gone refuses it', () => {
    const left = leftOf(landed({ marks: [mark('brand-1'), mark('develop', { onOrigin: false })] }));
    expect(left).toEqual({ kind: 'refused', lines: [expect.stringContaining('develop')] });
  });

  test('and open with an invalid mark names the mark', () => {
    const left = leftOf(landed({ marks: [mark('a..b', { valid: false, onOrigin: false })] }));
    expect(left).toEqual({
      kind: 'refused',
      lines: [expect.stringContaining('not a valid branch name; remove the mark')],
    });
  });

  test('and open with each change in place closes', () =>
    expect(leftOf(landed({ marks: [mark('develop', { hasChange: true })] }))).toEqual({ kind: 'close' }));

  test('and open with one change missing back-merges that branch', () =>
    expect(leftOf(landed({ marks: [mark('brand-1', { hasChange: true }), mark('develop')] }))).toEqual({
      kind: 'backMerge',
      waiting: ['develop'],
    }));

  test('with no mark closes', () => expect(leftOf(landed({}))).toEqual({ kind: 'close' }));

  test('a settings change after the landing does not refuse', () =>
    expect(leftOf(landed({ laneBase: 'develop', mergeCommits: false, marks: [mark('develop')] })).kind).toBe(
      'backMerge',
    ));
});

describe('the final stop', () => {
  const stopped = (branch: string, code: ExitCode, repair: string | null): Outcome => ({
    branch,
    kind: 'stopped',
    code,
    repair,
    line: branch,
  });

  test('a repair worktree comes before a repair with none', () =>
    expect(finalStop([stopped('develop', exits.blocked, null), stopped('brand-1', exits.repair, '/r')])?.branch).toBe(
      'brand-1',
    ));

  test('a repair with no worktree comes before another class', () =>
    expect(
      finalStop([stopped('brand-1', exits.prerequisite, null), stopped('develop', exits.repair, null)])?.branch,
    ).toBe('develop'));

  test('no stop gives null', () =>
    expect(
      finalStop([
        { branch: 'a', kind: 'done', commit: null },
        { branch: 'b', kind: 'dropped' },
      ]),
    ).toBeNull());

  test('equal groups give the first in name order', () =>
    expect(finalStop([stopped('develop', exits.checks, '/d'), stopped('brand-1', exits.repair, '/b')])?.branch).toBe(
      'brand-1',
    ));
});
