import { describe, expect, test } from 'bun:test';
import { guideWarnings, majorNotice, majorStop } from './majors.ts';
import type { Part } from './offer.ts';

const installed = (part: 'engine' | 'claude' | 'codex', ref: string, to = ref): Part => {
  const offered = {
    root: '/r',
    source: 's',
    ref: `refs/${ref}`,
    to: `refs/${to}`,
    installed: 'a'.repeat(40),
    target: 'b'.repeat(40),
  };
  return part === 'engine' ? { part, ...offered } : { part, home: '/h', ...offered };
};
const guide = (major: number) =>
  `https://github.com/ddinkov10/celetis/blob/v${major}.0.0/plugins/celetis/docs/upgrade-to-v${major}.md`;

describe('majorStop', () => {
  test('names each release part, the engine last, and the highest installed release', () =>
    expect(majorStop([installed('engine', 'tags/v4.1.0'), installed('claude', 'tags/v5.0.0')])).toBe(
      'update: the parts follow different major versions (claude v5.0.0, engine v4.1.0); run celetis update --to v5.0.0',
    ));
  test('stops for two plugins on two majors', () =>
    expect(
      majorStop([
        installed('engine', 'tags/v5.1.0'),
        installed('claude', 'tags/v5.0.0'),
        installed('codex', 'tags/v4.0.0'),
      ]),
    ).toBe(
      'update: the parts follow different major versions (claude v5.0.0, codex v4.0.0, engine v5.1.0); run celetis update --to v5.1.0',
    ));
  test('ignores a branch, a skipped part, and an error part', () =>
    expect(
      majorStop([
        installed('engine', 'heads/main'),
        installed('claude', 'tags/v5.0.0'),
        { part: 'codex', skipped: 'no codex command on PATH' },
      ]),
    ).toBeNull());
  test('gives null inside one major', () =>
    expect(majorStop([installed('engine', 'tags/v4.0.0'), installed('claude', 'tags/v4.1.0')])).toBeNull());
});

describe('guideWarnings', () => {
  const warning = (major: number) => `v${major} is a new major version. Read its upgrade guide first: ${guide(major)}`;
  const move = (from: string, to: string, plugin = from) =>
    guideWarnings([installed('engine', from, to), installed('claude', plugin, to)]);
  test('names each crossed major', () => expect(move('tags/v4.0.0', 'tags/v6.1.0')).toEqual([warning(5), warning(6)]));
  test('names the major of the target above 100 crossed majors', () => {
    const lines = move('tags/v4.0.0', 'tags/v105.0.0');
    expect(lines).toHaveLength(101);
    expect(lines.at(-1)).toBe(warning(105));
  });
  test('counts from the lowest installed major', () =>
    expect(move('tags/v5.0.0', 'tags/v5.0.0', 'tags/v4.0.0')).toEqual([warning(5)]));
  test('names nothing in one major, to an older major, to a branch, and from a branch', () => {
    expect(move('tags/v4.0.0', 'tags/v4.1.0')).toEqual([]);
    expect(move('tags/v5.0.0', 'tags/v4.0.0')).toEqual([]);
    expect(move('tags/v4.0.0', 'heads/main')).toEqual([]);
    expect(move('heads/main', 'tags/v5.0.0')).toEqual([]);
  });
});

describe('majorNotice', () => {
  const parts = [installed('engine', 'tags/v4.1.0'), installed('claude', 'tags/v4.1.0')];
  test('names the new release, its command, and each guide', () =>
    expect(majorNotice(parts, '6.2.0')).toEqual([
      'v6.2.0 is a new major version: celetis update --to v6.2.0',
      `Upgrade guide: ${guide(5)}`,
      `Upgrade guide: ${guide(6)}`,
    ]));
  test('names nothing with no new major', () => expect(majorNotice(parts, null)).toEqual([]));
  test('keeps the guides of a far major to the last 100', () => {
    const lines = majorNotice(parts, '9007199254740991.0.0');
    expect(lines).toHaveLength(101);
    expect(lines.at(-1)).toBe(`Upgrade guide: ${guide(9007199254740991)}`);
  });
});
