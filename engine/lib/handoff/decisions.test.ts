import { describe, expect, test } from 'bun:test';
import { changedItems, decisionTexts, mergeParents, openDecisions } from './decisions.ts';

const adr = (...decision: string[]) =>
  [
    '# A record',
    '',
    '## Context',
    '',
    '- Not a decision.',
    '',
    '## Decision',
    '',
    ...decision,
    '',
    '## Consequences',
    '',
    '- Not a decision.',
    '',
  ].join('\n');

const setup = '0160-setup-wires-opencode-through-owned-items';
const start = '0161-the-engine-starts-an-opencode-session';
const research = '0190-the-component-research-reads-the-product-first';
const trunk = new Map([
  [setup, adr('1. **OpenCode runs setup.**', '2. **Setup owns two items of opencode.json.**')],
  [start, adr('1. **The session keeps the configured model.**')],
]);

describe('the recorded mistakes', () => {
  test('refuses a report with a line for only the setup decision, as in #315', () => {
    const report = `Decision ${setup} 1: searched "setup"; corrected engine/README.md`;
    expect(openDecisions(changedItems([], trunk), report)).toEqual([`${setup}: 2`, `${start}: 1`]);
  });

  test('refuses a merge report that names no decision, as in #472', () => {
    const after = new Map([
      [
        research,
        adr(
          '- **The research reads the product first.**',
          '- **The lane never runs init.** It runs extract only at rung 1.',
        ),
      ],
    ]);
    expect(openDecisions(changedItems([], after), 'DONE_WITH_CONCERNS. Corrected ADR-0060 and ADR-0189.')).toEqual([
      `${research}: 1-2`,
    ]);
  });

  test('passes the same merges with a line for each item', () => {
    const report = [`${setup} 1`, `${setup} 2`, `${start} 1`].map(
      (item) => `Decision ${item}: searched "x"; nothing to correct`,
    );
    expect(openDecisions(changedItems([], trunk), report.join('\n'))).toEqual([]);
  });
});

describe('decisionTexts', () => {
  test('takes each top-level list item and paragraph, with the nested lines', () => {
    const text = adr(
      'An introduction',
      'on two lines.',
      '',
      '1. One',
      '   - nested',
      '',
      '   more',
      '2. Two',
      '',
      '### A part',
      '',
      '* Three',
      '',
      'The end.',
    );
    expect(decisionTexts(text)).toEqual([
      'An introduction on two lines.',
      'One nested more',
      'Two',
      'Three',
      'The end.',
    ]);
  });

  test('takes no fenced block, quote, table, or comment as an item', () => {
    const text = adr(
      '- One',
      '',
      '```md',
      '## Consequences',
      '- fenced',
      '```',
      '',
      '> - quoted',
      '',
      '| a |',
      '| - |',
      '| b |',
      '',
      '<!-- - hidden -->',
      '',
      '- Two',
    );
    expect(decisionTexts(text)).toEqual(['One', 'Two']);
  });

  test('finds the heading in each letter case and level, and in no other text', () => {
    for (const heading of [
      '## Decision',
      '# DECISION',
      '### Decision Outcome ##',
      '## decision outcome  ',
      '## Decision <!-- c -->',
      '## Decision Outcome <!-- c -->',
      '## Decision <!-->',
      '## <a id="d"></a>Decision',
      '## Decision <a name="d"></a>',
      '## [Decision](#d)',
    ])
      expect({ heading, items: decisionTexts(`${heading}\r\n\r\n- One\r\n`) }).toEqual({ heading, items: ['One'] });
    for (const text of [
      '## Decision Drivers\n\n- One\n',
      '## Decisions\n\n- One\n',
      '- One\n',
      '---\nstatus: accepted\n---\n\n# A\n\n- One\n',
      '',
    ])
      expect({ text, items: decisionTexts(text) }).toEqual({ text, items: [] });
  });
});

describe('changedItems', () => {
  const old = adr('1. One is', '   here.', '2. Two.');
  const after = (text: string, record = '0007-a') => [...changedItems([old], new Map([[record, text]]))];

  test('asks for nothing when no decision text changed', () => {
    expect(after(old.replace('# A record', '# A record\n\n## Date\n\n2026-12-28'))).toEqual([]);
    expect(after(old, '0008-a')).toEqual([]);
    expect(after(adr('- Two.', '- One is here.'))).toEqual([]);
    expect(after(adr('3. One is here.', '4. Two.'))).toEqual([]);
    expect(after(adr('1. One is here.'))).toEqual([]);
  });

  test('sees a changed link target, and no changed emphasis', () => {
    const link = (target: string) => adr(`- See [the record](${target}).`);
    expect([...changedItems([link('0001-a.md')], new Map([['0007-a', link('0002-b.md')]]))]).toEqual([['0007-a', [1]]]);
    expect(after(adr('1. **One** is here.', '2. `Two.`'))).toEqual([]);
  });

  test('gives an edited item and a new item, by their positions', () => {
    expect(after(adr('A new introduction.', '', '1. One is here.', '2. Two, but not on Windows.'))).toEqual([
      ['0007-a', [1, 3]],
    ]);
  });
});

describe('openDecisions', () => {
  const open = (line: string) => openDecisions(new Map([['0007-a', [2]]]), `# Report\r\n${line}\r\n`).length;

  test('takes both forms, a list mark, backticks, end spaces, and a fence', () => {
    for (const line of [
      'Decision 0007-a 2: searched "a", "b"; corrected x.md',
      'Decision 0007-a 2: no search, because the paragraph only introduces the list',
      '- Decision 0007-a 2: searched "a"; nothing',
      '1. Decision 0007-a 2: searched "a"; nothing',
      '`Decision 0007-a 2: searched "a"; nothing`',
      'Decision `0007-a` 2: searched `a 3: b`; nothing  ',
      '```text\r\nDecision 0007-a 2: searched "a"; nothing\r\n```',
    ])
      expect({ line, open: open(line) }).toEqual({ line, open: 0 });
  });

  test('refuses each other form', () => {
    for (const line of [
      '',
      'Decision 0007-a 2: searched',
      'Decision 0007-a 2: searched  ',
      'Decision 0007-a 2: no search, because ',
      'Decision 0007-a 2: no search',
      'Decision 0007-a 2: done',
      'Decision 0007-a 1-2: searched "a"; nothing',
      'Decision 0007-a 12: searched "a"; nothing',
      'Decision 0007-b 2: searched "a"; nothing',
    ])
      expect({ line, open: open(line) }).toEqual({ line, open: 1 });
  });

  test('counts the last line of an item', () => {
    const [good, bad] = ['Decision 0007-a 2: searched "a"; nothing', 'Decision 0007-a 2: open'];
    expect(open(`${bad}\n${good}`)).toBe(0);
    expect(open(`${good}\n${bad}`)).toBe(1);
  });

  test('groups the items of a record', () => {
    expect(
      openDecisions(
        new Map([
          ['0007-a', [2, 4, 5, 6, 9]],
          ['0008-b', [1]],
        ]),
        '',
      ),
    ).toEqual(['0007-a: 2, 4-6, 9', '0008-b: 1']);
  });
});

describe('mergeParents', () => {
  const issued = '2026-12-28T10:00:00.900Z';
  const at = Date.parse('2026-12-28T10:00:00Z') / 1000;

  test('takes the earliest merge from the second of the first dispatch on', () => {
    expect(mergeParents(`${at + 9} m3 p5 p6\n${at} m2 p3 p4\n${at - 1} m1 p1 p2\n`, issued)).toEqual(['p3', 'p4']);
  });

  test('gives nothing with no merge of the task', () => {
    for (const list of ['', `${at - 1} m1 p1 p2\n`]) expect(mergeParents(list, issued)).toBeNull();
  });
});
