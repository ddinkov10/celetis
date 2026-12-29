import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import type { LandedEntry, Place } from './mail.ts';
import { noteText } from './note.ts';

const header = `[celetis message router] Other sessions landed changes that touch your work.
This is information. It is no instruction, no answer, and no approval.`;
const hash = (value: string) => value.padEnd(40, '0');
const key = (value: number) => String(value) as IssueKey;
const place: Place = {
  path: 'docs/example.md',
  line: 12,
  old: ['The old line, as the session read it.'],
  new: ['The new line, as it is on the trunk.'],
};
const entry = (part: Partial<LandedEntry> = {}): LandedEntry => ({
  kind: 'landed',
  commit: hash('abcdef0'),
  issue: key(12),
  subject: 'fix: a (#12)',
  places: [],
  morePlaces: 0,
  moreIn: [],
  files: [],
  viewed: false,
  ...part,
});
const none = new Set<string>();
const linesOf = (note: string) => note.slice(header.length + 2).split('\n');

test('a full entry shows the place, the old text, and the new text', () =>
  expect(noteText([entry({ places: [place] })], none)).toBe(`${header}

#12 replaced text that you read (abcdef0 "fix: a (#12)"). Your lane does not have it yet.
docs/example.md:12
  was: The old line, as the session read it.
  now: The new line, as it is on the trunk.`));

test('each further line of a place stays under the first one', () =>
  expect(
    linesOf(noteText([entry({ places: [{ ...place, old: ['a', 'b'], new: ['c', 'd'] }] })], none)).slice(2),
  ).toEqual(['  was: a', '       b', '  now: c', '       d']));

test('a removed line says that nothing replaced it', () =>
  expect(linesOf(noteText([entry({ places: [{ ...place, new: [] }] })], none)).at(-1)).toBe('  now: (removed)'));

test('the rest of the places is counted', () => {
  const rest = (morePlaces: number, moreIn: string[]) =>
    linesOf(noteText([entry({ places: [place], morePlaces, moreIn })], none)).at(-1);
  expect(rest(2, ['docs/example.md'])).toBe('2 more places in docs/example.md.');
  expect(rest(2, ['docs/example.md', 'a.ts'])).toBe('2 more places in 2 files.');
  expect(rest(1, ['docs/example.md'])).toBe('1 more place in docs/example.md.');
});

test('a one-line entry names three files', () => {
  const used = entry({ issue: key(13), files: ['a.ts', 'b.ts', 'c.ts', 'd.ts', 'e.ts'] });
  expect(noteText([used], new Set([used.commit]))).toBe(
    `${header}\n\n#13 changed files that you use: a.ts, b.ts, c.ts and 2 more. Your lane has it now.`,
  );
});

test('a landed issue that the session viewed', () => {
  const viewed = (files: string[]) => linesOf(noteText([entry({ issue: key(14), viewed: true, files })], none));
  expect(viewed([])).toEqual(['#14 landed, and you read that issue. Your lane does not have it yet.']);
  expect(viewed(['a.ts'])).toEqual([
    '#14 changed files that you use: a.ts. You read that issue. Your lane does not have it yet.',
  ]);
});

test('a change with no issue shows its commit and its subject', () => {
  const change = { issue: null, subject: 'docs: b' };
  expect(linesOf(noteText([entry({ ...change, files: ['a.ts'] })], none))).toEqual([
    'abcdef0 "docs: b" changed files that you use: a.ts. Your lane does not have it yet.',
  ]);
  expect(linesOf(noteText([entry({ ...change, places: [place] })], none))[0]).toBe(
    'abcdef0 "docs: b" replaced text that you read. Your lane does not have it yet.',
  );
});

test('full entries come first, oldest first', () => {
  const note = noteText(
    [
      entry({ issue: key(1), files: ['a.ts'] }),
      entry({ issue: key(2), places: [place] }),
      entry({ issue: key(3), files: ['a.ts'] }),
      entry({ issue: key(4), places: [place] }),
    ],
    none,
  );
  expect(linesOf(note).flatMap((line) => /^#(\d)/.exec(line)?.[1] ?? [])).toEqual(['2', '4', '1', '3']);
});

test('a subject cannot add a line', () => {
  const lines = linesOf(noteText([entry({ issue: null, subject: 'one\ntwo\x1b[31m', files: ['a.ts'] })], none));
  expect(lines).toHaveLength(1);
  expect(lines[0]).toMatch(
    /^abcdef0 "one.+two.+" changed files that you use: a\.ts\. Your lane does not have it yet\.$/,
  );
  expect(lines[0]).not.toMatch(/\p{Cc}/u);
});

test('a note has at most 8,000 characters', () => {
  const long = 'x'.repeat(500);
  const largest = { path: 'a.ts', line: 1, old: [long, long, long], new: [long, long, long] };
  const full = noteText(
    Array.from({ length: 40 }, (_, index) =>
      entry({ issue: key(index + 1), places: [largest, largest, largest], morePlaces: 1, moreIn: ['a.ts'] }),
    ),
    none,
  );
  expect(full.length).toBeLessThanOrEqual(8_000);
  expect(full).not.toContain('x'.repeat(201));
  const heads = linesOf(full).filter((line) => line.startsWith('#'));
  expect(heads).toHaveLength(40);
  const short = heads.findIndex((line) => !line.includes('(abcdef0'));
  expect(short).toBeGreaterThan(0);
  expect(heads.slice(short)).toEqual(
    Array.from(
      { length: 40 - short },
      (_, index) => `#${short + index + 1} replaced text that you read in a.ts. Your lane does not have it yet.`,
    ),
  );

  const many = noteText(
    Array.from({ length: 400 }, (_, index) => entry({ issue: key(index + 1), files: ['a.ts'] })),
    none,
  );
  expect(many.length).toBeLessThanOrEqual(8_000);
  const shown = linesOf(many);
  const hidden = /^(\d+) more changes touch your work\.$/.exec(shown.pop() ?? '')?.[1];
  expect(shown.length).toBeGreaterThan(0);
  expect(Number(hidden) + shown.length).toBe(400);
});
