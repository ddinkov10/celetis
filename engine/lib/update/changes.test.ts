import { describe, expect, test } from 'bun:test';
import { ranges, refLabel, releaseChanges } from './changes.ts';
import type { Part } from './offer.ts';

const a = 'a'.repeat(40);
const b = 'b'.repeat(40);
const c = 'c'.repeat(40);
const source = 'https://github.com/o/celetis.git';
const main = { source, ref: 'refs/heads/main', to: 'refs/heads/main' };
const engine = (installed: string, target: string): Part => ({
  part: 'engine',
  root: '/e',
  installed,
  target,
  ...main,
});
const plugin = (part: 'claude' | 'codex', installed: string, target: string, clone?: string): Part => ({
  part,
  home: '/h',
  root: '/r',
  installed,
  target,
  ...main,
  ...(clone ? { clone } : {}),
});
const claude = (installed: string, target: string, clone?: string) => plugin('claude', installed, target, clone);
const codex = (installed: string, target: string) => plugin('codex', installed, target);

describe('ranges', () => {
  test('parts with the same range share it', () => {
    expect(ranges([engine(a, b), claude(a, b)])).toEqual([
      { parts: ['engine', 'claude'], installed: a, target: b, ...main },
    ]);
  });

  test('a part with no commit change has no range', () => {
    expect(
      ranges([
        engine(b, b),
        claude(b, b, a),
        { part: 'codex', skipped: 'Celetis is not installed in codex' },
        { part: 'claude', error: 'update: x' },
      ]),
    ).toEqual([]);
  });

  test('different installed commits give one range each, in part order', () => {
    expect(ranges([engine(a, c), claude(b, c), codex(a, c)])).toEqual([
      { parts: ['engine', 'codex'], installed: a, target: c, ...main },
      { parts: ['claude'], installed: b, target: c, ...main },
    ]);
  });
});

const changelog = `# Changelog

## v4.2.0

- update: one
- board: two

## v4.1.0

${Array.from({ length: 10 }, (_, index) => `- entry ${index + 1}`).join('\n')}
`;
const release = (ref: string, to: string) => ({ parts: ['engine' as const], source, installed: a, target: b, ref, to });

describe('releaseChanges', () => {
  test('from the release before, the section of the target', () => {
    expect(releaseChanges(release('refs/tags/v4.1.0', 'refs/tags/v4.2.0'), changelog)).toEqual({
      kind: 'changelog',
      parts: ['engine'],
      source,
      to: 'v4.2.0',
      releases: ['v4.2.0'],
      count: 2,
      titles: ['update: one', 'board: two'],
    });
  });

  test('from an older release, each section after it, at most 5 titles', () => {
    expect(releaseChanges(release('refs/tags/v4.0.0', 'refs/tags/v4.2.0'), changelog)).toEqual({
      kind: 'changelog',
      parts: ['engine'],
      source,
      to: 'v4.2.0',
      releases: ['v4.2.0', 'v4.1.0'],
      count: 12,
      titles: ['update: one', 'board: two', 'entry 1', 'entry 2', 'entry 3'],
    });
  });

  test('from a branch, only the section of the target', () => {
    const changes = releaseChanges(release('refs/heads/main', 'refs/tags/v4.2.0'), changelog);
    expect(changes).toMatchObject({ kind: 'changelog', releases: ['v4.2.0'], count: 2 });
  });

  test('a target below the release of the part is older', () => {
    expect(releaseChanges(release('refs/tags/v4.2.0', 'refs/tags/v4.1.0'), changelog)).toEqual({
      kind: 'older',
      parts: ['engine'],
    });
  });

  test('a release with no changelog', () => {
    expect(releaseChanges(release('refs/tags/v4.1.0', 'refs/tags/v4.2.0'), null)).toEqual({
      kind: 'unavailable',
      parts: ['engine'],
      what: 'changelog',
      to: 'v4.2.0',
      cause: 'the release has no changelog',
    });
  });

  test('a changelog with no section of the target', () => {
    const text = changelog.slice(0, changelog.indexOf('## v4.2.0')) + changelog.slice(changelog.indexOf('## v4.1.0'));
    expect(releaseChanges(release('refs/tags/v4.1.0', 'refs/tags/v4.2.0'), text)).toMatchObject({
      kind: 'unavailable',
      cause: 'the changelog has no section for v4.2.0',
    });
  });
});

test('refLabel drops the ref prefix and the control characters', () => {
  expect(refLabel('refs/heads/ma\x1bin')).toBe('main');
  expect(refLabel('refs/tags/v4.2.0')).toBe('v4.2.0');
});
