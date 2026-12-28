import { afterEach, expect, test } from 'bun:test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { printable } from '../../engine/lib/config/core.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import { archivePrototypes, archiveRef } from '../../engine/lib/workflow/prototype.ts';
import { removeFixtures, setup } from '../fake-github.ts';

const celetisEntry = resolve(import.meta.dir, '../../engine/celetis');
const notFound = 'gh: Not Found (HTTP 404)';

afterEach(removeFixtures, 120_000);

const open = async (issues: NonNullable<Parameters<typeof setup>[3]>['issues'] = {}) => {
  const fixture = await setup('ok', ['chore'], 'A change.', { issues });
  const { project, git, celetis, run, reopen } = fixture;
  const folder = join(project, '..');
  const origin = join(folder, 'origin.git');
  const other = join(folder, 'other');
  await git('clone', '-q', origin, other);
  await git('-C', other, 'config', 'user.name', 'test');
  await git('-C', other, 'config', 'user.email', 'test@example.com');
  const commit = (parent: string, text: string) =>
    git('-C', other, 'commit-tree', '-p', parent, '-m', text, 'origin/main^{tree}');
  const prototype = async (branch: string) => {
    const below = await commit('origin/main', branch);
    const tip = await commit(below, branch);
    await git('-C', other, 'push', '-q', 'origin', `${tip}:refs/heads/${branch}`);
    return { branch, below, tip, ref: `refs/celetis/${branch}/${tip}` };
  };
  const refs = async (pattern: string) =>
    (await git('-C', origin, 'for-each-ref', '--format=%(refname) %(objectname)', pattern)).split('\n').filter(Boolean);
  let changes = 0;
  const land = async (...before: string[]) => {
    reopen();
    const lane = await celetis('worktree', '1');
    writeFileSync(join(lane, 'change.txt'), String(changes++));
    await git('-C', lane, 'add', 'change.txt');
    await git('-C', lane, 'commit', '-m', 'test: add the change');
    const landing = [process.execPath, ...bunArgs(celetisEntry, ['--agent', 'claude', 'land', '1', 'test: change'])];
    return run('sh', '-c', 'exec "$@" 2>&1', 'sh', ...before, ...landing);
  };
  const hook = (text: string) => {
    const hooks = join(project, '.git/hooks');
    mkdirSync(hooks, { recursive: true });
    writeFileSync(join(hooks, 'pre-push'), `#!/bin/sh\n${text}`, { mode: 0o755 });
  };
  const beforeArchive = (act: string) => {
    const bin = join(folder, 'wrapper');
    mkdirSync(bin);
    writeFileSync(
      join(bin, 'git'),
      `#!/bin/sh
PATH="\${PATH#*:}"
export PATH
case " $* " in
  *" push "*" --atomic "*) ${act} ;;
esac
exec git "$@"
`,
      { mode: 0o755 },
    );
    return ['sh', '-c', 'PATH="$0:$PATH" exec "$@"', bin];
  };
  return { ...fixture, origin, other, commit, prototype, refs, land, hook, beforeArchive };
};

const heads = 'refs/heads/prototype';
const archive = 'refs/celetis';
const kept = ({ branch, tip }: { branch: string; tip: string }) => `refs/heads/${branch} ${tip}`;
const moved = ({ ref, tip }: { ref: string; tip: string }) => `${ref} ${tip}`;
const line = ({ branch, ref }: { branch: string; ref: string }) => `land: origin/${branch} is now ${ref}`;
const warnings = (text: string) =>
  text.split('\n').filter((each) => each.includes('warning:') && !each.includes('the parent of #1'));
const lines = (text: string) => [...text.split('\n').filter((each) => each.includes(' is now ')), ...warnings(text)];

test('one landing archives the branches of the closed issues only', async () => {
  const { prototype, refs, land, update } = await open({
    2: { state: 'closed' },
    3: { state: 'open' },
    4: { state: 'closed', pull: true },
    5: { answer: notFound },
    6: { answer: 'gh: no\x1b answer (HTTP 500)' },
    8: { state: 'closed' },
    9: { state: 'closed' },
  });
  const own = await prototype('prototype/1-own');
  const closed = await prototype('prototype/2-closed');
  const staying = [
    await prototype('prototype/3-open'),
    await prototype('prototype/4-pull'),
    await prototype('prototype/5-missing'),
    await prototype('prototype/6-a'),
    await prototype('prototype/6-b'),
    await prototype('prototype/8-head'),
    await prototype('prototype/9-base'),
    await prototype('prototype/look'),
  ];
  const pull = { html_url: 'https://github.com/example/project/pull/20', state: 'open', merged_at: null };
  const main = { ref: 'main', sha: own.below };
  update({
    pulls: [
      { ...pull, number: 20, head: { ref: 'prototype/8-head', sha: own.tip }, base: main },
      {
        ...pull,
        number: 21,
        head: { ref: 'feat/21-x', sha: own.tip },
        base: { ref: 'prototype/9-base', sha: own.tip },
      },
    ],
  });

  const first = await land();
  expect(await refs(archive)).toEqual([own, closed].map(moved));
  expect(await refs(heads)).toEqual(staying.map(kept));
  expect(lines(first)).toEqual([line(own), line(closed), expect.stringContaining('land: warning: ')]);
  expect(first).toContain('#6');
  expect(first).toContain(printable('no\x1b answer'));
  expect(first).not.toContain('\x1b');

  const second = await land();
  expect(await refs(archive)).toEqual([own, closed].map(moved));
  expect(await refs(heads)).toEqual(staying.map(kept));
  expect(lines(second)).toEqual([expect.stringContaining('land: warning: ')]);
}, 120_000);

test('each branch stays when the list of pull requests fails', async () => {
  const { prototype, refs, land, update } = await open();
  const own = await prototype('prototype/1-own');
  update({ pullsAnswer: 'gh: no\x1b list (HTTP 500)' });
  const text = await land();
  expect(await refs(heads)).toEqual([kept(own)]);
  expect(await refs(archive)).toEqual([]);
  expect(lines(text)).toEqual([expect.stringContaining('land: warning: ')]);
  expect(text).toContain(printable('no\x1b list'));
  expect(text).not.toContain('\x1b');
}, 120_000);

test('a branch that moves after the read stays until the next landing', async () => {
  const { prototype, refs, land, commit, other, beforeArchive } = await open();
  const own = await prototype('prototype/1-own');
  const tip = await commit(own.tip, 'newer');
  const newer = { ...own, tip, ref: `refs/celetis/prototype/1-own/${tip}` };
  const push = `git -C '${other}' push -q origin ${tip}:refs/heads/prototype/1-own`;
  const text = await land(...beforeArchive(push));
  expect(await refs(heads)).toEqual([kept(newer)]);
  expect(await refs(archive)).toEqual([]);
  expect(lines(text)).toEqual([expect.stringContaining('land: warning: ')]);

  expect(lines(await land())).toEqual([line(newer)]);
  expect(await refs(heads)).toEqual([]);
  expect(await refs(archive)).toEqual([moved(newer)]);
}, 120_000);

test('a branch that another landing took leaves no line', async () => {
  const { prototype, refs, land, other, beforeArchive } = await open();
  const own = await prototype('prototype/1-own');
  const push = `git -C '${other}' push -q --atomic origin ${own.tip}:${own.ref} :${own.branch}`;
  expect(lines(await land(...beforeArchive(push)))).toEqual([]);
  expect(await refs(heads)).toEqual([]);
  expect(await refs(archive)).toEqual([moved(own)]);
}, 120_000);

test('a branch goes to the archive again at the same commit', async () => {
  const { git, prototype, refs, land, other } = await open();
  const own = await prototype('prototype/1-own');
  await git('-C', other, 'push', '-q', 'origin', `${own.tip}:${own.ref}`);
  expect(lines(await land())).toEqual([line(own)]);
  expect(await refs(heads)).toEqual([]);
  expect(await refs(archive)).toEqual([moved(own)]);
}, 120_000);

test('a name with a second slash and a control character is escaped in the line', async () => {
  const { prototype, refs, land } = await open();
  const own = await prototype('prototype/1-a/b\u{202e}');
  const text = await land();
  expect(await refs(archive)).toEqual([moved(own)]);
  expect(lines(text)).toEqual([printable(line(own))]);
  expect(text).not.toContain('\u{202e}');
}, 120_000);

test('a hook that refuses the archive leaves one warning', async () => {
  const { prototype, refs, land, hook } = await open();
  const own = await prototype('prototype/1-a\u{202e}');
  hook(
    'while read -r from new to old; do\n  case "$to" in refs/celetis/*) printf \'no-\\033archive\\n\' >&2; exit 1 ;; esac\ndone\n',
  );
  const text = await land();
  expect(await refs(heads)).toEqual([kept(own)]);
  expect(await refs(archive)).toEqual([]);
  expect(lines(text)).toEqual([expect.stringContaining(printable(`origin/${own.branch}`))]);
  expect(text).toContain(printable('no-\x1barchive'));
  expect(text).not.toContain('\x1b');
  expect(text).not.toContain('\u{202e}');
}, 120_000);

test('a hook that does not end leaves one warning', async () => {
  const { project, prototype, refs, hook } = await open();
  const own = [await prototype('prototype/1-a'), await prototype('prototype/1-b')];
  const pids = join(project, '../pids');
  hook(`echo $$ >> '${pids}'\nexec sleep 300\n`);
  const said: string[] = [];
  const warned: string[] = [];
  const io = {
    standing: async () => 'open' as const,
    openPulls: async () => [],
    log: (text: string) => said.push(text),
    warn: (text: string) => warned.push(text),
  };
  try {
    await archivePrototypes('1' as IssueKey, io, project, AbortSignal.timeout(1_000));
    expect(said).toEqual([]);
    expect(warned).toHaveLength(1);
    expect(await refs(heads)).toEqual(own.map(kept));
    expect(readFileSync(pids, 'utf8').trim().split('\n')).toHaveLength(1);
  } finally {
    for (const pid of existsSync(pids) ? readFileSync(pids, 'utf8').split('\n').filter(Boolean) : [])
      try {
        process.kill(Number(pid));
      } catch {}
  }
}, 60_000);

test('another clone reads the archive after a gc on origin', async () => {
  const { git, prototype, land, origin, project } = await open();
  const own = await prototype('prototype/1-own');
  await land();
  expect(archiveRef(own.branch, own.tip)).toBe(own.ref);
  await git('-C', origin, 'gc', '-q', '--prune=now');
  const clone = join(project, '../fresh');
  await git('clone', '-q', origin, clone);
  await git('-C', clone, 'fetch', '-q', 'origin', 'refs/celetis/prototype/1-own/*:refs/celetis/prototype/1-own/*');
  expect(await git('-C', clone, 'rev-parse', own.ref)).toBe(own.tip);
  await git('-C', clone, 'cat-file', '-e', own.tip);
  await git('-C', clone, 'cat-file', '-e', own.below);
}, 120_000);

test('a cloud landing archives nothing', async () => {
  const { prototype, refs, land } = await open();
  const own = await prototype('prototype/1-own');
  expect(lines(await land('env', 'CLAUDE_CODE_REMOTE=true'))).toEqual([]);
  expect(await refs(heads)).toEqual([kept(own)]);
  expect(await refs(archive)).toEqual([]);
}, 120_000);
