import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import type { Change, Hunk } from './change.ts';
import { entryOf, newFacts, observe, type RecordRow } from './compare.ts';

const OLD = 'const oldValue = readTheOldThing(input);';
const NEW = 'const newValue = readTheNewThing(input);';
const main = '/work/project';
const lane = `${main}/.claude/worktrees/a`;

const hunk = (path = 'src/a.ts', old = [OLD], added = [NEW], line = 4): Hunk => ({ path, line, old, new: added });

const change = (hunks = [hunk()], files = [...new Set(hunks.map(({ path }) => path))]): Change => ({
  commit: 'a'.repeat(40),
  subject: 'fix: a (#12)',
  issue: '12' as IssueKey,
  files,
  hunks,
});

function entry(landed: Change, ...rows: RecordRow[]) {
  const facts = newFacts(landed);
  for (const row of rows) observe(landed, facts, row, [main, lane]);
  return entryOf(landed, facts);
}

const input = (value: unknown, tool = 'Read'): RecordRow => ({ kind: 'input', tool, input: value });
const result = (text: string): RecordRow => ({ kind: 'result', text });
const opened = input({ file_path: `${lane}/src/a.ts` });

test('a replaced line that the session read gives a full entry', () => {
  expect(entry(change(), opened, result(`4\t${OLD}`))?.places).toEqual([
    { path: 'src/a.ts', line: 4, old: [OLD], new: [NEW] },
  ]);
});

test('another part of a used file gives one line', () => {
  expect(entry(change(), opened)).toMatchObject({ places: [], files: ['src/a.ts'], viewed: false });
});

test('a landed issue that the session viewed gives one line', () => {
  const viewed = [
    input({ command: 'celetis --agent claude issue 12 view' }, 'Bash'),
    input({ command: 'gh issue view 12' }, 'Bash'),
    input({ n: '12' }, 'mcp__plugin_celetis_celetis__issue_view'),
    input({ code: "await issue_view({checkout, n: '12'})" }, 'REPL'),
  ];
  for (const row of viewed) expect(entry(change(), row)).toMatchObject({ places: [], files: [], viewed: true });
  for (const command of ['celetis issue 123 view', 'gh issue view 123', 'celetis issue 12 comment'])
    expect(entry(change(), input({ command }, 'Bash'))).toBeNull();
});

test('no link is silent', () => {
  expect(entry(change(), input({ file_path: `${lane}/src/b.ts` }), result('other text'))).toBeNull();
});

test('a read line with no path is not full', () => {
  expect(entry(change(), result(OLD))).toBeNull();
});

test('a path in a result names the file, but does not use it', () => {
  expect(entry(change(), result(`src/a.ts:12 ${OLD}`))).toMatchObject({ places: [{ line: 4 }], files: [] });
  expect(entry(change(), result('src/a.ts'))).toBeNull();
});

test('a short line does not count', () => {
  for (const [length, places] of [
    [29, 0],
    [30, 1],
  ] as const) {
    const old = 'x'.repeat(length);
    expect(entry(change([hunk('src/a.ts', [old])]), opened, result(old))?.places).toHaveLength(places);
  }
});

test('a moved line is not replaced', () => {
  const moved = change([hunk('src/a.ts', [OLD], []), hunk('src/b.ts', [], [OLD])]);
  expect(entry(moved, opened, result(OLD))?.places).toEqual([]);
});

test('white space, quotes, backslashes, and backticks do not count', () => {
  const old = 'const label = \'a "quoted" label\' + `and a template`;';
  const shown = 'const  label\t= \\\'a \\"quoted\\" label\\\' +   and a template;';
  expect(entry(change([hunk('src/a.ts', [old])]), opened, result(shown))?.places).toHaveLength(1);
});

test('an escaped result still matches', () => {
  const old = 'const pick = <T>(list: T[]) => list.length && list[0];';
  const shown = 'const pick = &lt;T&gt;(list: T[]) =&gt; list.length &amp;&amp; list[0];';
  expect(entry(change([hunk('src/a.ts', [old])]), opened, result(shown))?.places).toHaveLength(1);
});

test('a path needs its borders', () => {
  const readme = change([hunk('README.md')]);
  for (const path of ['engine/README.md', 'README.mdx', '/other/README.md'])
    expect(entry(readme, input({ command: `cat ${path}` }, 'Bash'))).toBeNull();
  for (const command of [`cat ${lane}/README.md`, `cat ${main}/README.md`, 'cat ./README.md', 'cat "README.md"'])
    expect(entry(readme, input({ command }, 'Bash'))?.files).toEqual(['README.md']);
  expect(entry(readme, input({ command: 'Read README.md.' }, 'Bash'))?.files).toEqual(['README.md']);
});

test('a session that read the old name of a renamed file gets the full entry', () => {
  const renamed = change([{ ...hunk('src/b.ts'), from: 'src/a.ts' }], ['src/a.ts', 'src/b.ts']);
  expect(entry(renamed, opened, result(OLD))?.places).toMatchObject([{ path: 'src/b.ts' }]);
});

test('AGENTS.md and CLAUDE.md at the root count as read and used', () => {
  for (const path of ['AGENTS.md', 'CLAUDE.md'])
    expect(entry(change([hunk(path)]))).toMatchObject({ places: [{ path }], files: [path] });
  expect(entry(change([hunk('engine/AGENTS.md')]))).toBeNull();
});

test('the limits of an entry', () => {
  const lines = (tag: string) => [1, 2, 3, 4].map((n) => `${tag}${n}`.padEnd(300, '.'));
  const hunks = [1, 2, 3, 4, 5].map((n) => hunk(`src/${n}.ts`, lines(`old${n}`), lines(`new${n}`)));
  const rows = hunks.flatMap(({ path, old }) => [input({ file_path: path }), result(old.join('\n'))]);
  const found = entry(change(hunks), ...rows);
  expect(found).toMatchObject({ morePlaces: 2, moreIn: ['src/4.ts', 'src/5.ts'] });
  expect(found?.places).toHaveLength(3);
  for (const place of found?.places ?? []) {
    expect([place.old.length, place.new.length]).toEqual([3, 3]);
    for (const line of [...place.old, ...place.new]) expect(line).toHaveLength(200);
  }
});

test('a result names a file by its whole path or by the path of a diff', () => {
  const results = [`${main}/src/a.ts:4:${OLD}`, `${lane}/src/a.ts:4:${OLD}`, `--- a/src/a.ts\n+++ b/src/a.ts\n-${OLD}`];
  for (const text of results)
    expect(entry(change(), input({ command: `grep -rn x ${main}/src` }, 'Bash'), result(text))).toMatchObject({
      places: [{ path: 'src/a.ts' }],
      files: [],
    });
  expect(entry(change(), input({ command: 'cat a/src/a.ts b/src/a.ts' }, 'Bash'))).toBeNull();
});

test('quotes count for the length of a line', () => {
  const old = "import { a } from '../a/bbbbb';";
  expect(entry(change([hunk('src/a.ts', [old])]), opened, result(old))?.places).toHaveLength(1);
});

test('the new lines of a place start where its old lines start', () => {
  const old = [1, 2, 3, 4, 5, 6].map((n) => `old line ${n} of a hunk that a session reads`);
  const added = [1, 2, 3, 4, 5, 6].map((n) => `new line ${n}`);
  const places = (next: string[]) =>
    entry(change([hunk('src/a.ts', old, next, 10)]), opened, result(old[4] ?? ''))?.places;
  expect(places(added)).toEqual([{ path: 'src/a.ts', line: 14, old: old.slice(4), new: added.slice(4) }]);
  expect(places(added.slice(0, 4))).toMatchObject([{ new: added.slice(1, 4) }]);
  expect(places([])).toMatchObject([{ new: [] }]);
});
