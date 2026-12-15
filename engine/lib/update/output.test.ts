import { describe, expect, test } from 'bun:test';
import type { Changes } from './changes.ts';
import type { Part } from './offer.ts';
import { failureLines, offerLines, partRow, question, safeText, updated, upToDate } from './output.ts';

const plain = (_: string, text: string) => text;
const a = 'a'.repeat(40);
const b = 'b'.repeat(40);
const source = 'https://github.com/ddinkov10/celetis.git';
const tag = (name: string) => `refs/tags/${name}`;
const head = (name: string) => `refs/heads/${name}`;
const engine = (ref: string, to: string, installed = a, target = b): Part => ({
  part: 'engine',
  root: '/e',
  source,
  ref,
  to,
  installed,
  target,
});
const claude = (ref: string, to: string, installed = a, target = b, clone?: string): Part => ({
  part: 'claude',
  home: '/h',
  root: '/r',
  source,
  ref,
  to,
  installed,
  target,
  ...(clone ? { clone } : {}),
});
const release = [engine(tag('v4.0.0'), tag('v4.1.0')), claude(tag('v4.0.0'), tag('v4.1.0'))];
const entries = Array.from({ length: 5 }, (_, index) => `entry ${index + 1}`);
const changelog: Changes = {
  kind: 'changelog',
  parts: ['engine', 'claude'],
  source,
  to: 'v4.1.0',
  releases: ['v4.1.0'],
  count: 12,
  titles: entries,
};
const commits = (
  count: number,
  titles: string[],
  over: Partial<Extract<Changes, { kind: 'commits' }>> = {},
): Changes => ({
  kind: 'commits',
  parts: ['engine', 'claude'],
  source,
  from: null,
  to: 'main',
  count,
  titles,
  ...over,
});
const branch = [engine(head('main'), head('main')), claude(head('main'), head('main'))];
const noControl = (lines: string[]) => lines.every((text) => !/\p{Cc}/u.test(text));

describe('offerLines', () => {
  test('a release offer shows rows, the changelog, and the link', () => {
    expect(offerLines(release, [changelog], plain)).toEqual([
      'An update of Celetis is available:',
      '  engine              v4.0.0 → v4.1.0',
      '  Claude Code plugin  v4.0.0 → v4.1.0',
      '',
      'Changelog of v4.1.0, 12 changes:',
      ...entries.map((entry) => `  • ${entry}`),
      '  and 7 more: https://github.com/ddinkov10/celetis/blob/v4.1.0/plugins/celetis/CHANGELOG.md',
      '',
    ]);
    expect(question(release, [changelog], plain)).toBe('Update Celetis to v4.1.0? Sessions keep running. [Y/n] ');
  });

  test('a branch offer counts the new changes and has no link without a release', () => {
    const changes = [commits(7, ['feat(x): one', 'two', 'three', 'four', 'five'])];
    expect(offerLines(branch, changes, plain)).toEqual([
      'An update of Celetis is available:',
      '  engine              main, 7 new changes',
      '  Claude Code plugin  main, 7 new changes',
      '',
      '7 changes, the newest first:',
      '  • x: one',
      '  • two',
      '  • three',
      '  • four',
      '  • five',
      '  and 2 more.',
      '',
    ]);
    expect(question(branch, changes, plain)).toBe(
      'Update Celetis to main with these 7 changes? Sessions keep running. [Y/n] ',
    );
    expect(updated(branch, changes, plain)).toBe(
      'Updated to main with these 7 changes. Open a fresh session to use the new skills.',
    );
  });

  test('a branch with a release start links to the compare view', () => {
    const changes = [commits(6, ['a', 'b', 'c', 'd', 'e'], { from: 'v4.0.0' })];
    expect(offerLines(branch, changes, plain)).toContain(
      '  and 1 more: https://github.com/ddinkov10/celetis/compare/v4.0.0...main',
    );
    const one = [commits(1, ['only'])];
    expect(offerLines(branch, one, plain)).toContain('1 change:');
    expect(partRow(branch[0] as Part, one)).toBe('  engine              main, 1 new change');
    expect(question(branch, one, plain)).toContain('main with this change?');
  });

  test('a branch with no commit list names the checked commit', () => {
    const changes: Changes[] = [
      { kind: 'unavailable', parts: ['engine', 'claude'], what: 'commits', to: 'main', cause: 'it failed' },
    ];
    expect(offerLines(branch, changes, plain)).toContain('The list of changes is not available: it failed.');
    expect(partRow(branch[0] as Part, changes)).toBe('  engine              main, another commit');
    expect(question(branch, changes, plain)).toContain('Update Celetis to the checked commit of main?');
  });

  test('two ranges with two targets get part names and a question about the parts', () => {
    const parts = [engine(head('main'), head('main')), claude(tag('v4.0.0'), tag('v4.1.0'))];
    const changes: Changes[] = [
      commits(2, ['x', 'y'], { parts: ['engine'] }),
      { ...changelog, parts: ['claude'], count: 1, titles: ['z'] },
    ];
    const lines = offerLines(parts, changes, plain);
    expect(lines).toContain('engine, 2 changes, the newest first:');
    expect(lines).toContain('Claude Code plugin, changelog of v4.1.0, 1 change:');
    expect(question(parts, changes, plain)).toBe('Update the parts above? Sessions keep running. [Y/n] ');
    expect(updated(parts, changes, plain)).toStartWith('Updated the parts above.');
    const missing: Changes[] = [
      { kind: 'unavailable', parts: ['engine'], what: 'commits', to: 'main', cause: 'it failed' },
      { ...changelog, parts: ['claude'] },
    ];
    expect(offerLines(parts, missing, plain)).toContain('engine, the list of changes is not available: it failed.');
  });

  test('a changelog over many releases names the oldest and the newest', () => {
    const changes: Changes[] = [{ ...changelog, releases: ['v4.2.0', 'v4.1.0'], count: 3, titles: ['a', 'b', 'c'] }];
    expect(offerLines(release, changes, plain)).toContain(
      'Changelog of v4.1.0 to v4.2.0, 3 changes, the newest first:',
    );
  });

  test('a missing changelog gives one line', () => {
    const changes: Changes[] = [
      {
        kind: 'unavailable',
        parts: ['engine', 'claude'],
        what: 'changelog',
        to: 'v4.1.0',
        cause: 'the release has no changelog',
      },
    ];
    expect(offerLines(release, changes, plain)).toContain(
      'The changelog of v4.1.0 is not available: the release has no changelog.',
    );
  });

  test('an older target has no list', () => {
    const parts = [engine(tag('v4.2.0'), tag('v4.1.0'))];
    const changes: Changes[] = [{ kind: 'older', parts: ['engine'] }];
    expect(offerLines(parts, changes, plain)).toEqual([
      'An update of Celetis is available:',
      '  engine              v4.2.0 → v4.1.0, an older version',
      '',
    ]);
    expect(partRow(branch[0] as Part, [{ kind: 'older', parts: ['engine'] }])).toBe(
      '  engine              main, an older version',
    );
  });
});

describe('partRow', () => {
  test('each state of a row', () => {
    expect(partRow({ part: 'engine', error: 'bad\nmore' }, [])).toBe('  engine              error: bad');
    expect(partRow({ part: 'codex', skipped: 'not installed' }, [])).toBe(
      '  Codex plugin        skipped: not installed',
    );
    expect(partRow(engine(head('main'), head('main'), a, a), [])).toBe('  engine              up to date: main');
    expect(partRow(claude(tag('v4.1.0'), tag('v4.1.0'), a, a, b), [])).toBe(
      '  Claude Code plugin  v4.1.0, the marketplace copy is refreshed',
    );
    expect(partRow(engine(head('main'), tag('v4.1.0')), [])).toBe('  engine              main → v4.1.0');
    expect(partRow(engine(head('main'), head('main')), [])).toBe('  engine              main, another commit');
  });
});

describe('upToDate', () => {
  test('one label and two labels', () => {
    const same = [engine(tag('v4.1.0'), tag('v4.1.0'), a, a), claude(tag('v4.1.0'), tag('v4.1.0'), a, a)];
    expect(upToDate(same, plain)).toBe('✓ Celetis is up to date: v4.1.0.');
    const mixed = [engine(tag('v4.1.0'), tag('v4.1.0'), a, a), claude(head('main'), head('main'), a, a)];
    expect(upToDate(mixed, plain)).toBe('✓ Celetis is up to date: engine v4.1.0, Claude Code plugin main.');
  });
});

describe('failureLines', () => {
  const failure = {
    parts: release,
    error: 'celetis: npm install failed (exit 1)\nrepair: x',
    open: 'engine' as const,
    now: undefined,
    completed: ['claude' as const],
    incomplete: ['engine' as const],
  };

  test('names the failed part and each state', () => {
    expect(failureLines(failure, plain)).toEqual([
      'update: the engine did not update: npm install failed (exit 1)',
      'repair: x',
      '  Claude Code plugin  v4.1.0 updated',
      '  engine              v4.0.0 not updated',
      'Run celetis update again. A part that is already updated is skipped.',
    ]);
  });

  test('a failure with no open part names no part', () => {
    const lines = failureLines({ ...failure, open: null, completed: ['engine', 'claude'], incomplete: [] }, plain);
    expect(lines[0]).toBe('update: the update stopped: npm install failed (exit 1)');
    expect(lines).toContain('  engine              v4.1.0 updated');
  });

  test('a part in an error state gives the error', () => {
    const lines = failureLines({ ...failure, now: { part: 'engine', error: 'broken\nmore' } }, plain);
    expect(lines).toContain('  engine              error: broken');
  });
});

describe('external text', () => {
  test('no output line holds a control character', () => {
    const esc = String.fromCharCode(27);
    const csi = String.fromCharCode(0x9b);
    const hostile = [engine(head(`m${esc}ain`), head(`m${esc}ain`)), claude(head(`m${esc}ain`), head(`m${esc}ain`))];
    const changes: Changes[] = [
      commits(1, [`feat(x): a${esc}]8;;http://e\x07b`], { parts: ['engine'], to: 'main' }),
      { ...changelog, parts: ['engine'], titles: [`entry ${csi}here`] },
      { kind: 'unavailable', parts: ['claude'], what: 'commits', to: 'main', cause: 'a\rb' },
    ];
    const lines = [
      ...offerLines(hostile, changes, plain),
      ...partRow(hostile[0] as Part, []).split('\n'),
      partRow({ part: 'codex', skipped: `no${esc}ne` }, []),
      partRow({ part: 'codex', error: `bad${esc}x\nmore` }, []),
      ...safeText(`cannot read x of s${esc}: fa${csi}il\nrepair: y\x07`).split('\n'),
      ...failureLines(
        {
          parts: hostile,
          error: `update: x${esc}y\nz${csi}`,
          open: null,
          now: undefined,
          completed: [],
          incomplete: ['engine'],
        },
        plain,
      ),
    ];
    expect(noControl(lines)).toBe(true);
    const text = lines.join('\n');
    expect(text).toContain('x: a]8;;http://eb');
    expect(text).toContain('  • entry here');
    expect(text).toContain('ab.');
    expect(text).toContain('main, another commit');
    expect(text).toContain('skipped: none');
    expect(text).toContain('error: badx');
    expect(text).toContain('cannot read x of s: fail');
    expect(text).toContain('repair: y');
  });

  test('no output holds a revision or an integrity value', () => {
    const lines = [
      ...offerLines(release, [changelog], plain),
      question(release, [changelog], plain),
      updated(release, [changelog], plain),
      upToDate(release, plain),
      ...failureLines(
        { parts: release, error: 'update: x', open: 'engine', now: undefined, completed: [], incomplete: ['engine'] },
        plain,
      ),
      ...release.map((part) => partRow(part, [])),
    ].join('\n');
    expect(lines).not.toMatch(/\b[0-9a-f]{12,}\b/);
    expect(lines).not.toContain('sha512-');
  });
});
