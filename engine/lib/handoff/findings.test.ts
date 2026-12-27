import { describe, expect, test } from 'bun:test';
import { findingIds, lineFaults, roundFaults } from './findings.ts';

const board = 'engine/board/README.md';
const hunk = (at: string, ...body: string[]) => [`@@ ${at} @@ ## A section`, ...body];
const edited = (path: string, ...hunks: string[][]) =>
  [
    `diff --git a/${path} b/${path}`,
    'index 2f0b8ee..970562f 100644',
    `--- a/${path}`,
    `+++ b/${path}`,
    ...hunks.flat(),
    '',
  ].join('\n');
const near = (line: number) =>
  hunk(`-${line - 3},7 +${line - 3},7`, ' a', ' b', ' c', '-old', '+new', ' d', ' e', ' f');
const elsewhere = edited(board, near(75), near(592));
const k3k4 = ['K3', 'K4'];
const claimed = `Finding K3: fixed at ${board}:1217\nFinding K4: fixed at ${board}:1248, and line 1251\n`;

describe('lineFaults', () => {
  test('refuses findings that the fix diff has no hunk for, as in c41ba953', () => {
    const faults = lineFaults(k3k4, claimed, elsewhere);
    expect(faults).toHaveLength(2);
    expect(faults[0]).toContain(`${board}:1217`);
    expect(faults[1]).toContain(`${board}:1248`);
  });

  test('passes the same report when the diff has the hunks', () => {
    expect(lineFaults(k3k4, claimed, edited(board, near(75), near(1217), near(1248)))).toEqual([]);
  });

  const at = (place: string, diff: string) => lineFaults(['2.1'], `Finding 2.1: fixed at ${place}`, diff).length;

  test('takes the new range of a hunk, with its context lines and its two ends', () => {
    const diff = edited('a.md', hunk('-10,7 +20,6', ' a', ' b', ' c', '-gone', ' d', ' e', ' f'));
    expect([19, 20, 25, 26, 12].map((line) => at(`a.md:${line}`, diff))).toEqual([1, 0, 0, 1, 1]);
    expect(at('b.md:22', diff)).toBe(1);
    expect(at('a.md:1', edited('a.md', hunk('-0,0 +1', '+x')))).toBe(0);
  });

  test('takes the old range of a deleted file only', () => {
    const gone = `diff --git a/old.md b/old.md\ndeleted file mode 100644\nindex 2f0b8ee..0000000\n--- a/old.md\n+++ /dev/null\n@@ -1,3 +0,0 @@\n-a\n-b\n-c\n`;
    expect([1, 3, 4].map((line) => at(`old.md:${line}`, gone + elsewhere))).toEqual([0, 0, 1]);
  });

  test('gives a pure rename no place', () => {
    const renamed = 'diff --git a/x.md b/y.md\nsimilarity index 100%\nrename from x.md\nrename to y.md\n';
    expect(at('y.md:1', renamed + elsewhere)).toBe(1);
  });

  test('reads a changed line that looks like a file header as content', () => {
    const diff = edited('q.sql', hunk('-1,2 +1,2', '--- a/other.sql', '+++ b/other.sql', ' x'), near(40));
    expect(at('q.sql:40', diff)).toBe(0);
    expect(at('other.sql:40', diff)).toBe(1);
  });

  test('takes a path with a space or with Cyrillic letters', () => {
    const spaced = edited('my file.md', near(9)).replace(/^((?:---|\+\+\+) .*)$/gm, '$1\t');
    expect(at('my file.md:9', spaced)).toBe(0);
    expect(at('док.md:9', edited('док.md', near(9)))).toBe(0);
  });

  const with1 = (report: string) => lineFaults(['2.1'], report, edited('a.md', near(9)));

  test('takes a list mark, backticks, end spaces, CRLF, a fence, and text after the line', () => {
    for (const line of [
      '- Finding 2.1: fixed at a.md:9',
      '1. Finding 2.1: fixed at a.md:9',
      '`Finding 2.1: fixed at a.md:9`',
      'Finding 2.1: fixed at `a.md:9`  ',
      'Finding 2.1: fixed at a.md:9-12',
      'Finding 2.1: fixed at a.md:9 (see b.md:40)',
      '```text\r\nFinding 2.1: fixed at a.md:9\r\n```',
    ])
      expect({ line, faults: with1(`# Report\r\n${line}\r\n`) }).toEqual({ line, faults: [] });
  });

  test('takes a reason in place of a hunk, and asks for the reason', () => {
    expect(with1('Finding 2.1: no hunk, because the text is right')).toEqual([]);
    for (const text of ['no hunk', 'no hunk, because', 'no hunk, because  ', 'fixed', 'fixed at a.md', 'done'])
      expect({ text, count: with1(`Finding 2.1: ${text}`).length }).toEqual({ text, count: 1 });
  });

  test('counts the last line of an ID', () => {
    const good = 'Finding 2.1: fixed at a.md:9';
    const bad = 'Finding 2.1: fixed at a.md:90';
    expect(with1(`${bad}\n${good}`)).toEqual([]);
    expect(with1(`${good}\n${bad}`)).toHaveLength(1);
  });

  test('names each ID with a fault, and ignores a line of another ID', () => {
    const faults = lineFaults(
      ['2.1', '2.2', '2.10'],
      'Finding 2.10: no hunk, because x\nFinding 9.9: fixed',
      elsewhere,
    );
    expect(faults.map((fault) => fault.split(' ')[0])).toEqual(['2.1', '2.2']);
  });

  test('has no fault for a findings file with no heading', () => {
    expect(lineFaults(findingIds('Fix the first line.\n'), '', '')).toEqual([]);
  });
});

describe('roundFaults', () => {
  const file =
    '# Round 2\r\n\r\n## Finding 2.1: one  \r\ntext\r\n### Finding 2.2: two\r\n\r\n## Findings that are not to fix\r\n';

  test('accepts headings of each level with their own IDs', () => {
    expect(findingIds(file)).toEqual(['2.1', '2.2']);
    expect(roundFaults(file, 'Finding 1.1: fixed at a.md:9\n')).toEqual([]);
  });

  test('refuses a file with no heading, also when a fence holds one', () => {
    for (const text of ['Fix the first line.', '```md\n## Finding 2.1: one\n```\n'])
      expect(roundFaults(text, '')).toHaveLength(1);
  });

  test('refuses an ID that two headings have', () => {
    expect(roundFaults(`${file}\n## Finding 2.1: again`, '').join()).toContain('2.1');
  });

  test('refuses an ID that the report has a line for, in each form', () => {
    for (const line of ['- `Finding 2.2: fixed at a.md:9`', 'Finding 2.2: open'])
      expect(roundFaults(file, line).join()).toContain('2.2');
  });

  test('refuses a finding heading of another form beside a right one', () => {
    for (const line of ['## Finding 2.3 - three', '## Finding: three', '## Finding 2.3:'])
      expect(roundFaults(`${file}\n${line}`, '').join()).toContain(line);
  });
});
