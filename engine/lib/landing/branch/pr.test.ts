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

test('the body of the PR of an update names both branches', () => {
  const body = pullBody('main', 'develop');
  expect(body).toContain('`main`');
  expect(body).toContain('`develop`');
  expect(body.indexOf('`main`')).toBeLessThan(body.indexOf('`develop`'));
});
