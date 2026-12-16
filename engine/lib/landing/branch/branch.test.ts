import { expect, test } from 'bun:test';
import { trunkRefusal } from './branch.ts';

test.each([
  ['develop', 'main', 'main', null],
  ['main', 'main', 'main', 'main is the default branch; name another branch'],
  ['celetis-trial', 'celetis-trial', 'main', 'celetis-trial is the trunk; set the trunk to main first'],
  ['main', 'celetis-trial', 'main', null],
  ['develop', 'celetis-trial', 'main', null],
])('the landing of %s with the trunk %s and the default branch %s', (branch, trunk, defaultBranch, line) =>
  expect(trunkRefusal(branch, trunk, defaultBranch)).toBe(line),
);
