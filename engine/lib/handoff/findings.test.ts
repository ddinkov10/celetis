import { describe, expect, test } from 'bun:test';
import { closesByOutput, findingsOf, lineFaults, roundFaults } from './findings.ts';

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
const unmarked = (...ids: string[]) => ids.map((id) => ({ id, byOutput: false }));
const k3k4 = unmarked('K3', 'K4');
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

  const at = (place: string, diff: string) =>
    lineFaults(unmarked('2.1'), `Finding 2.1: fixed at ${place}`, diff).length;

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

  const with1 = (report: string) => lineFaults(unmarked('2.1'), report, edited('a.md', near(9)));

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
      unmarked('2.1', '2.2', '2.10'),
      'Finding 2.10: no hunk, because x\nFinding 9.9: fixed',
      elsewhere,
    );
    expect(faults.map((fault) => fault.split(' ')[0])).toEqual(['2.1', '2.2']);
  });

  test('has no fault for a findings file with no heading', () => {
    expect(lineFaults(findingsOf('Fix the first line.\n'), '', '')).toEqual([]);
  });
});

describe('roundFaults', () => {
  const file =
    '# Round 2\r\n\r\n## Finding 2.1: one  \r\ntext\r\n### Finding 2.2: two\r\n\r\n## Findings that are not to fix\r\n';

  test('accepts headings of each level with their own IDs', () => {
    expect(findingsOf(file)).toEqual(unmarked('2.1', '2.2'));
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

const design = edited('DESIGN.md', near(186));
const claim = 'Finding 8.3: fixed at DESIGN.md:186';
const head = '## Finding 8.3: The cause for the hand-written path is not valid';
const marked = `${head}\n\n${closesByOutput}\n`;

describe('a finding that closes by output', () => {
  test('refuses a hunk for a finding that closes by output, as in 85da7163', () => {
    const faults = lineFaults(findingsOf(marked), claim, design);
    expect(faults).toHaveLength(1);
    expect(faults[0]).toContain('8.3');
    expect(faults[0]).toContain('Finding 8.3: no hunk, because <reason>');
    expect(faults[0]).not.toContain('<path>:<line>');
  });

  test('passes the same report with no mark', () => {
    expect(lineFaults(findingsOf(head), claim, design)).toEqual([]);
  });

  test('takes a reason for a marked finding, and refuses an empty one, no line, and another form', () => {
    const count = (report: string) => lineFaults(findingsOf(marked), report, design).length;
    expect(count('Finding 8.3: no hunk, because the command stopped')).toBe(0);
    for (const report of ['Finding 8.3: no hunk, because', 'Finding 8.3: done', '']) expect(count(report)).toBe(1);
  });
});

describe('findingsOf', () => {
  test('gives each finding its kind', () => {
    expect(findingsOf(`## Finding 2.1: one\ntext\n## Finding 2.2: two\n${closesByOutput}\n`)).toEqual([
      { id: '2.1', byOutput: false },
      { id: '2.2', byOutput: true },
    ]);
  });

  test('takes each variant of the mark', () => {
    for (const body of [
      '- Closes by: output',
      '1. Closes by: output',
      '**Closes by:** output',
      '`Closes by: output`',
      'CLOSES BY: OUTPUT',
      'Closes by: output   ',
      '\r\n\r\nCloses by: output\r\n',
    ]) {
      const file = `${head}\n${body}`;
      expect({ body, found: findingsOf(file), faults: roundFaults(file, '') }).toEqual({
        body,
        found: [{ id: '8.3', byOutput: true }],
        faults: [],
      });
    }
  });

  test('takes no mark from a fence or from a heading with no text below it', () => {
    for (const file of [`${head}\n\`\`\`\n${closesByOutput}\n\`\`\`\n`, head, `${head}\n\n\n`]) {
      expect(findingsOf(file)).toEqual(unmarked('8.3'));
      expect(roundFaults(file, '')).toEqual([]);
    }
  });

  test('takes no near miss from a line that holds no mark', () => {
    for (const line of [
      '186 Closes by hand',
      '"Closes by" starts the line of a mark',
      'The log discloses by output the failed file.',
      'This finding closes by output.',
      'The log discloses by: output.',
    ])
      expect({ line, faults: roundFaults(`${head}\n${line}`, '') }).toEqual({ line, faults: [] });
  });

  test('refuses each other line that starts with "Closes by" or holds the mark, and quotes it', () => {
    for (const [file, line] of [
      [`${head}\nCloses by: outputs`, 'Closes by: outputs'],
      [`${head}\nCloses by output`, 'Closes by output'],
      [`${head}\nCloses  by: output`, 'Closes  by: output'],
      [`${head}\nCloses by a hunk in the README`, 'Closes by a hunk in the README'],
      [`${head}\ntext\n${closesByOutput}`, closesByOutput],
      [`${head}\n\`\`\`\nx\n\`\`\`\n${closesByOutput}`, closesByOutput],
      [`${head}\n${closesByOutput}\ncloses by: output`, 'closes by: output'],
      [`${head}\n## Findings that are not to fix\n${closesByOutput}`, closesByOutput],
      ...[
        `<!-- from the review --> ${closesByOutput}`,
        'Closes <!-- by hand --> by: output',
        `<b>${closesByOutput}</b>`,
        `> ${closesByOutput}`,
        `## ${closesByOutput}`,
        `- [ ] ${closesByOutput}`,
        `- [x] ${closesByOutput}`,
        `Mark: ${closesByOutput}`,
        '<b>Closes by:</b> output',
        `<!-- ${closesByOutput} -->`,
        `Note <!-- ${closesByOutput} -->`,
        'Mark:   Closes  by  :   output',
      ].map((line) => [`${head}\n${line}`, line] as const),
      [`${head}\n<!-- from\nthe review --> ${closesByOutput}`, `the review --> ${closesByOutput}`],
      [`${head} ${closesByOutput}`, `${head} ${closesByOutput}`],
    ] as const) {
      const faults = roundFaults(file, '');
      expect({ file, count: faults.length }).toEqual({ file, count: 1 });
      expect(faults[0]).toContain(`"${line}"`);
      expect(faults[0]).toContain(closesByOutput);
      expect(faults[0]).toContain('Put a quote of the mark into a fenced block');
    }
  });
});
