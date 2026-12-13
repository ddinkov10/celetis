import { describe, expect, test } from 'bun:test';
import { crossedMajors, followedVersion, majorRefusal, newestRelease, splitRelease } from './release.ts';

const other = (tag: string, declared: number) =>
  `${tag} is not a release of major ${declared}, the declaredMajor of engine/lib/release/release.ts`;

test('refuses a version of another major, also with a guide', () => {
  expect(majorRefusal('4.0.0', 3, true)).toBe(other('v4.0.0', 3));
  expect(majorRefusal('2.9.9', 3, true)).toBe(other('v2.9.9', 3));
  expect(majorRefusal('3.1.0', 4, true)).toBe(other('v3.1.0', 4));
  expect(majorRefusal('40.0.0', 4, true)).toBe(other('v40.0.0', 4));
});

test('refuses the first release of a major with no upgrade guide', () => {
  expect(majorRefusal('4.0.0', 4, false)).toBe(
    'v4.0.0 needs its upgrade guide plugins/celetis/docs/upgrade-to-v4.md, and the commit of main has none',
  );
});

test('accepts the first release of a major with its upgrade guide', () => {
  expect(majorRefusal('4.0.0', 4, true)).toBeNull();
});

test('needs no guide for a minor and a patch release', () => {
  expect(majorRefusal('4.1.0', 4, false)).toBeNull();
  expect(majorRefusal('4.0.1', 4, false)).toBeNull();
});

describe('newestRelease', () => {
  const tags = ['v4.9.0', 'v5.0.0', 'v4.10.0', 'v3.0.0', 'v4', 'v4.11.0-rc1', 'v04.12.0'];
  test('takes the newest release of one major', () => expect(newestRelease(tags, 4)).toBe('v4.10.0'));
  test('gives null when the major has no release', () => expect(newestRelease(tags, 2)).toBeNull());
  test('takes the newest of all with no major', () => expect(newestRelease(tags)).toBe('v5.0.0'));
  test('reads major 0 as a major', () => expect(newestRelease(['v0.0.2', 'v1.0.0'], 0)).toBe('v0.0.2'));
});

describe('followedVersion', () => {
  const versions = ['4.0.0', '4.1.0', '4.2.0', '5.0.0'];
  test('latest wins inside the major, also when it is not the newest', () =>
    expect(followedVersion('4.1.0', versions, 4)).toBe('4.1.0'));
  test('the newest of the major wins when latest is a higher major', () =>
    expect(followedVersion('5.0.0', versions, 4)).toBe('4.2.0'));
  test('the newest of the major wins when latest is a lower major', () =>
    expect(followedVersion('4.2.0', versions, 5)).toBe('5.0.0'));
  test('gives null when the major has no version', () => expect(followedVersion('5.0.0', versions, 3)).toBeNull());
});

describe('splitRelease', () => {
  test('names the highest release of two majors', () =>
    expect(splitRelease(['v4.1.0', 'v5.0.0', 'v4.9.0'])).toBe('v5.0.0'));
  test('gives null for one major', () => expect(splitRelease(['v4.0.0', 'v4.1.0'])).toBeNull());
  test('gives null for no release', () => expect(splitRelease([])).toBeNull());
});

test('crossedMajors lists each major above the first, up to the second', () => {
  expect(crossedMajors(4, 5)).toEqual([5]);
  expect(crossedMajors(4, 6)).toEqual([5, 6]);
  expect(crossedMajors(5, 4)).toEqual([]);
  expect(crossedMajors(4, 4)).toEqual([]);
});
