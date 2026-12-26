import { expect, test } from 'bun:test';
import type { Pull } from '../code-host/code-host.ts';
import type { LandingContext } from './landing.ts';
import { prMechanism } from './pr.ts';

const tip = 'f00d';
const landing = (laneBase: string, defaultBranch: string, marked = false) => {
  const closed: string[] = [];
  const pull = {
    number: 9,
    url: 'https://example.test/pull/9',
    mergedAt: '2026-12-16T00:00:00Z',
    mergeCommit: 'c0ffee',
    base: { ref: laneBase, sha: 'b' },
    head: { ref: 'feat/7-x', sha: tip },
  } as unknown as Pull;
  const context = {
    n: '7',
    branch: 'feat/7-x',
    laneBase,
    trunk: laneBase,
    defaultBranch,
    marked,
    tip,
    checked: async (call: (services: unknown) => Promise<unknown>) => call({ codeHost: { pulls: async () => [pull] } }),
    setCleanup: () => undefined,
    closeIssue: async (text: string) => {
      closed.push(text);
    },
  } as unknown as LandingContext;
  return { mechanism: prMechanism(context), closed };
};

test('a PR merged into a trunk that is not the default branch closes the issue from Celetis', async () => {
  const { mechanism, closed } = landing('celetis-trial', 'main');
  expect(await mechanism.land()).toBe('c0ffee');
  expect(closed).toEqual(['Landed on celetis-trial by https://example.test/pull/9.']);
});

test('a PR of a marked issue merged into a trunk that is not the default branch leaves the issue open', async () => {
  const { mechanism, closed } = landing('celetis-trial', 'main', true);
  expect(await mechanism.land()).toBe('c0ffee');
  expect(closed).toEqual([]);
});

test('a PR merged into the default branch leaves the close to the closing keyword', async () => {
  const { mechanism, closed } = landing('main', 'main');
  expect(await mechanism.land()).toBe('c0ffee');
  expect(closed).toEqual([]);
});
