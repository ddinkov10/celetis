import { expect, test } from 'bun:test';
import { pullBody } from './pr.ts';

test.each([
  ['develop', 'the branch `develop` on `main`'],
  ['team/a`b', 'the branch `` team/a`b `` on `main`'],
  ['``x', 'the branch ``` ``x ``` on `main`'],
])('the body of the PR names %s in a code span', (branch, text) => {
  const body = pullBody(branch, 'main');
  expect(body).toContain(text);
  expect(body).not.toMatch(/\b(?:close|fix|resolve)/i);
});
