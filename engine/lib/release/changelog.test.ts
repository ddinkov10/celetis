import { describe, expect, test } from 'bun:test';
import { addRelease, plainTitle, printable, releaseNotes } from './changelog.ts';

const subjects = [
  'feat(update): an update names what the project needs (#480)',
  'fix(board): keep the Fold mark whole (#529)',
];
const first = `# Changelog

## v4.1.0

- update: an update names what the project needs (#480)
- board: keep the Fold mark whole (#529)
`;

describe('plainTitle', () => {
  test('drops the type and keeps the scope', () => {
    expect(plainTitle(subjects[0] as string)).toBe('update: an update names what the project needs (#480)');
    expect(plainTitle('fix(board)!: x')).toBe('board: x');
  });
  test('drops the type when there is no scope', () => {
    expect(plainTitle('release: v1.1.0')).toBe('v1.1.0');
  });
  test('keeps a subject that is not a conventional title', () => {
    expect(plainTitle('Merge origin/main into lane')).toBe('Merge origin/main into lane');
  });
  test('removes control characters', () => {
    expect(plainTitle('feat(a): b\x1b[31mc')).toBe('a: b[31mc');
  });
});

describe('printable', () => {
  test('removes control, bidirectional, and line separator characters and keeps other text', () => {
    for (const bad of ['\x1b', '\r', '\x00', '\x7f', '\x9b']) expect(printable(`a${bad}b`)).toBe('ab');
    for (const code of [0x202e, 0x2066, 0x2028, 0x2029])
      expect(printable(`a${String.fromCodePoint(code)}b`)).toBe('ab');
    expect(printable('é→')).toBe('é→');
  });
});

describe('addRelease', () => {
  test('writes the first section', () => {
    expect(addRelease(null, 'v4.1.0', subjects)).toBe(first);
  });
  test('puts the new section first and keeps the old text', () => {
    const next = addRelease(first, 'v4.2.0', subjects);
    expect(next.startsWith('# Changelog\n\n## v4.2.0\n\n- update:')).toBe(true);
    expect(next.endsWith(first.slice('# Changelog\n\n'.length))).toBe(true);
  });
  test('writes a heading and no entry for a release with no change', () => {
    expect(addRelease(null, 'v4.1.0', [])).toBe('# Changelog\n\n## v4.1.0\n');
  });
});

describe('releaseNotes', () => {
  test('reads the sections newest first', () => {
    const text = addRelease(first, 'v4.2.0', ['feat(a): b']);
    expect(releaseNotes(text)).toEqual([
      { tag: 'v4.2.0', entries: ['a: b'] },
      {
        tag: 'v4.1.0',
        entries: ['update: an update names what the project needs (#480)', 'board: keep the Fold mark whole (#529)'],
      },
    ]);
  });
  test('ignores other headings and paragraphs', () => {
    const text = '# Changelog\n\n## Notes\n\n- hidden\n\n## v1.0.0\n\nparagraph\n\n- one\n';
    expect(releaseNotes(text)).toEqual([{ tag: 'v1.0.0', entries: ['one'] }]);
  });
});
