import { expect, test } from 'bun:test';
import { alsoLabel, branchOfMark, markedBranches } from './also.ts';

test.each([
  [[], []],
  [['base:develop'], []],
  [['also'], []],
  [['also:'], []],
  [['also:develop'], ['develop']],
  [['Also:develop'], ['develop']],
  [
    ['also:release/2', 'also:brand-1', 'also:release/2'],
    ['brand-1', 'release/2'],
  ],
  [['also: develop'], [' develop']],
])('marks of %j are %j', (labels, branches) => expect(markedBranches(labels)).toEqual(branches));

test('makes and reads a mark', () => {
  expect(alsoLabel('develop')).toBe('also:develop');
  expect(branchOfMark('also:release/2')).toBe('release/2');
  expect(branchOfMark('base:develop')).toBeNull();
});
