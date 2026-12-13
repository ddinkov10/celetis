import { expect, test } from 'bun:test';
import { majorRefusal } from './release.ts';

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
