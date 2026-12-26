import { describe, expect, test } from 'bun:test';
import { HostError } from '../../command/errors.ts';
import { exits, signalExit } from '../../contract/contract.ts';
import type { IssueKey } from '../../tracker/key.ts';
import type { LandingTools } from '../frame.ts';
import { contains, type RemovalState, removalStops, sha, stopText } from './removal.ts';

const key = (value: string) => value as IssueKey;
const empty: RemovalState = {
  branch: 'develop',
  main: '/r',
  from: '/r',
  unpushed: 0,
  issues: [],
  parents: new Map(),
  lanes: [],
  checkouts: [],
};
const stops = (change: Partial<RemovalState>) => removalStops({ ...empty, ...change });
const open = (n: string, labels: readonly string[], parent: string | null = null) => ({
  key: key(n),
  labels,
  parent: parent === null ? null : key(parent),
});
const act = 'celetis issue 8 base <branch>';

describe('what keeps a branch', () => {
  test.each([
    ['nothing', {}],
    ['another letter case of the branch', { issues: [open('8', ['base:Develop'])] }],
    ['another branch with the same start', { issues: [open('8', ['base:develop-2'])] }],
    [
      'the own label that leaves the base of the epic',
      { issues: [open('8', ['base:main'], '3')], parents: new Map([[key('3'), ['base:develop']]]) },
    ],
    ['a lane with no work', { lanes: [{ branch: 'feat/9-x', base: 'develop', work: false }] }],
    ['a lane of another base', { lanes: [{ branch: 'feat/9-x', base: 'main', work: true }] }],
  ])('%s: no line', (_name, change) => expect(stops(change)).toEqual([]));

  test.each([
    ['the label', ['base:develop']],
    ['another letter case of the prefix', ['Base:develop']],
    ['a label of the default branch next to it', ['base:main', 'base:develop']],
  ])('an open issue with %s', (_name, labels) => {
    const [line, ...rest] = stops({ issues: [open('8', labels)] });
    expect(rest).toEqual([]);
    expect(line).toContain('#8');
    expect(line).toContain(act);
  });

  test('an open issue under an epic that names the branch', () => {
    const [line, ...rest] = stops({
      issues: [open('8', [], '3')],
      parents: new Map([[key('3'), ['epic', 'base:develop']]]),
    });
    expect(rest).toEqual([]);
    expect(line).toContain('#8');
    expect(line).toContain(act);
  });

  test('an open epic that names the branch', () => {
    const [line] = stops({ issues: [open('3', ['epic', 'base:develop'])] });
    expect(line).toContain('#3');
    expect(line).toContain('celetis issue 3 base <branch>');
  });

  test.each([
    ['another letter case of the branch', ['also:Develop']],
    ['another branch with the same start', ['also:develop-2']],
  ])('the mark with %s: no line', (_name, labels) => expect(stops({ issues: [open('8', labels)] })).toEqual([]));

  test.each([
    ['the mark', ['also:develop']],
    ['another letter case of the prefix', ['Also:develop']],
  ])('an open issue with %s', (_name, labels) => {
    const [line, ...rest] = stops({ issues: [open('8', labels)] });
    expect(rest).toEqual([]);
    expect(line).toContain('#8');
    expect(line).toContain('also:develop');
  });

  test('an open issue under an epic with the mark', () =>
    expect(stops({ issues: [open('8', [], '3')], parents: new Map([[key('3'), ['epic', 'also:develop']]]) })).toEqual(
      [],
    ));

  test('a lane with work', () =>
    expect(stops({ lanes: [{ branch: 'feat/9-x', base: 'develop', work: true }] })).toEqual([
      expect.stringContaining('feat/9-x'),
    ]));

  test('a dirty checkout', () => {
    const [line] = stops({ checkouts: [{ path: '/r/w', dirty: true }] });
    expect(line).toContain('/r/w');
    expect(line).toContain('uncommitted changes');
  });

  test('a clean checkout away from the start folder', () =>
    expect(stops({ checkouts: [{ path: '/r/w', dirty: false }] })).toEqual([]));

  test('commits that origin lacks', () =>
    expect(stops({ unpushed: 2 })).toEqual([expect.stringContaining('2 commit(s)')]));

  test('the main checkout', () => {
    const [line, ...rest] = stops({ checkouts: [{ path: '/r', dirty: false }] });
    expect(rest).toEqual([]);
    expect(line).toContain('the main checkout');
  });

  test('the start folder', () => {
    const [line] = stops({ from: '/r/w/src', checkouts: [{ path: '/r/w', dirty: false }] });
    expect(line).toContain('the start folder');
    expect(line).toContain('/r/w');
  });

  test('a start folder whose name starts with two dots', () => {
    const [line] = stops({ from: '/r/w/..cache', checkouts: [{ path: '/r/w', dirty: false }] });
    expect(line).toContain('the start folder');
  });

  test('a folder beside the checkout is not the start folder', () =>
    expect(stops({ from: '/r/..cache', checkouts: [{ path: '/r/w', dirty: false }] })).toEqual([]));

  test('a folder with the same start is not the start folder', () =>
    expect(stops({ from: '/r/w2', checkouts: [{ path: '/r/w', dirty: false }] })).toEqual([]));

  test('each cause in its order', () => {
    const lines = stops({
      issues: [open('8', ['base:develop'])],
      lanes: [{ branch: 'feat/9-x', base: 'develop', work: true }],
      unpushed: 1,
    });
    expect(lines).toEqual([
      expect.stringContaining('#8'),
      expect.stringContaining('feat/9-x'),
      expect.stringContaining('1 commit(s)'),
    ]);
  });
});

describe('the text of a stop', () => {
  test.each([false, true])('one line with each cause and the command, landed %s', (landed) => {
    const text = stopText('develop', ['#8 names develop', '2 commit(s) of develop are not on origin'], landed);
    expect(text).not.toContain('\n');
    expect(text).toContain('#8 names develop; 2 commit(s) of develop');
    expect(text).toContain('celetis land --branch develop --remove');
    expect(text.includes('after the landing')).toBe(landed);
  });
});

describe('a Git read that ends with code 1', () => {
  const tools = (stderr: string, interrupted = () => {}) =>
    ({ main: '/r', interrupted, gitRaw: async () => ({ code: 1, stdout: '', stderr }) }) as unknown as LandingTools;

  test('with no error text is an absent ref and a commit that is not contained', async () => {
    expect(await sha(tools(''), 'refs/heads/x')).toBeNull();
    expect(await contains(tools(''), 'a', 'b')).toBe(false);
  });

  test.each([
    ['sha', (t: LandingTools) => sha(t, 'refs/heads/x')],
    ['contains', (t: LandingTools) => contains(t, 'a', 'b')],
  ])('%s: with an error text is a failed read', async (_name, call) => {
    await expect(call(tools('spawn git ENOENT'))).rejects.toMatchObject({
      message: 'spawn git ENOENT',
      code: exits.blocked,
    });
  });

  test.each([
    ['sha', (t: LandingTools) => sha(t, 'refs/heads/x')],
    ['contains', (t: LandingTools) => contains(t, 'a', 'b')],
  ])('%s: of a stopped call throws the stop', async (_name, call) => {
    const stop = new HostError('', signalExit(15));
    const stopped = tools('', () => {
      throw stop;
    });
    await expect(call(stopped)).rejects.toBe(stop);
  });
});
