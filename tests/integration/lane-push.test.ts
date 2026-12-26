import { afterEach, expect, test } from 'bun:test';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Pull } from '../../engine/lib/code-host/code-host.ts';
import { gitCodeHost } from '../../engine/lib/git-host/git-host.ts';
import { ownWork } from '../../engine/lib/workflow/origin.ts';
import { removeFixtures, setup } from '../fake-github.ts';
import { openLab } from '../lab.ts';

let lab: ReturnType<typeof openLab> | undefined;

afterEach(async () => {
  removeFixtures();
  await lab?.close();
  lab = undefined;
}, 120_000);

const change = async (git: (...args: string[]) => Promise<string>, lane: string, file: string, text = 'change\n') => {
  writeFileSync(join(lane, file), text);
  await git('-C', lane, 'add', file);
  await git('-C', lane, 'commit', '-m', `test: add ${file}`);
};

const openChore = async () => {
  lab = openLab();
  const opened = lab;
  const { fixture, origin, project, celetis, cloud } = opened;
  await opened.createProject('');
  const key = await opened.createIssue('push the lane');
  await celetis(project, 'issue', key, 'route', 'chore');
  const note = join(fixture, 'note.md');
  writeFileSync(note, 'The step stopped.\n');
  const git = (...args: string[]) => opened.git(project, ...args);
  return {
    ...opened,
    git,
    key,
    note,
    branch: `chore/${key}-intent-push-the-lane`,
    stop: (cwd = project) => cloud(cwd, 'issue', key, 'stopped', note),
    view: () => celetis(project, 'issue', key, 'view'),
    remote: (branch: string) => opened.git(origin, 'for-each-ref', '--format=%(objectname)', `refs/heads/${branch}`),
  };
};

const openLane = async () => {
  const chore = await openChore();
  const lane = await chore.celetis(chore.project, 'worktree', chore.key);
  await change(chore.git, lane, 'change.txt');
  return { ...chore, lane, tip: () => chore.git('-C', lane, 'rev-parse', 'HEAD') };
};

const pushFromSecond = async ({ clone, git, branch }: Awaited<ReturnType<typeof openLane>>) => {
  const second = await clone('second');
  await git('-C', second, 'checkout', branch);
  await change(git, second, 'second.txt');
  await git('-C', second, 'push', 'origin', branch);
  return git('-C', second, 'rev-parse', 'HEAD');
};

test('a cloud act pushes the lane before its record', async () => {
  const { stop, remote, branch, tip } = await openLane();

  const first = await stop();
  expect(first.code, first.stderr).toBe(0);
  expect(await remote(branch)).toBe(await tip());

  const again = await stop();
  expect(again.code, again.stderr).toBe(0);
  expect(await remote(branch)).toBe(await tip());
});

test('an act on a computer pushes nothing', async () => {
  const { celetis, project, key, note, remote, branch } = await openLane();
  await celetis(project, 'issue', key, 'stopped', note);
  expect(await remote(branch)).toBe('');
});

test('a lane with no commit reads no network for the push', async () => {
  const { celetis, cloud, project, key, stop, remote, branch } = await openChore();
  await celetis(project, 'worktree', key);

  expect((await cloud(project, 'issue', key, 'state')).code).toBe(0);
  const done = await stop();
  expect(done.code, done.stderr).toBe(0);
  expect(await remote(branch)).toBe('');
});

test('own work on origin stops the act', async () => {
  const opened = await openLane();
  const { stop, view, remote, branch, key } = opened;
  expect((await stop()).code).toBe(0);
  const newer = await pushFromSecond(opened);
  const before = await view();

  const refused = await stop();
  expect(refused.code).toBe(6);
  expect(refused.stderr).toContain(`worktree ${key}`);
  expect(refused.stderr).toContain(newer);
  expect(await view()).toBe(before);
  expect(await remote(branch)).toBe(newer);
});

test('a landed branch that stayed on origin is replaced', async () => {
  const { project, act, celetis, git, note, reopen } = await setup('ok', ['chore'], 'A change.', { cloud: true });
  writeFileSync(note, 'The step stopped.\n');
  const branch = 'chore/1-change';
  const landed = await celetis('worktree', '1');
  await change(git, landed, 'change.txt');
  const old = await git('rev-parse', branch);
  await celetis('land', '1', 'test: add the change');
  await git('push', 'origin', `${old}:refs/heads/${branch}`);

  reopen();
  const lane = await celetis('worktree', '1');
  await change(git, lane, 'next.txt');
  const done = await act('stopped', note);
  expect(done.code, done.stderr).toBe(0);
  expect(await git('-C', join(project, '../origin.git'), 'rev-parse', branch)).toBe(await git('rev-parse', branch));
});

test('a merged pull request of the tip leaves no own work', async () => {
  const { project, git } = await setup('ok', []);
  await git('checkout', '-q', '-b', 'chore/1-change');
  await change(git, project, 'suite.ts', 'lane\n');
  const tip = await git('rev-parse', 'HEAD');
  await git('checkout', '-q', 'main');
  await change(git, project, 'suite.ts', 'main\n');
  await git('push', 'origin', 'main');
  const pull = (sha: string, mergedAt: string | null) => ({ head: { ref: 'chore/1-change', sha }, mergedAt }) as Pull;
  const judged = (...pulls: Pull[]) =>
    ownWork(
      { branch: 'chore/1-change', tip, base: 'main' },
      { ...gitCodeHost(project), pulls: async () => pulls },
      project,
    );

  expect(await judged()).toBe(true);
  expect(await judged(pull(tip, null), pull(await git('rev-parse', 'main'), '2026-01-01T00:00:00Z'))).toBe(true);
  expect(await judged(pull(tip, '2026-01-01T00:00:00Z'))).toBe(false);
});

test('a failed push writes nothing', async () => {
  const { origin, stop, view, remote, branch, tip } = await openLane();
  const hook = join(origin, 'hooks/pre-receive');
  writeFileSync(
    hook,
    `#!/bin/sh\nwhile read -r old new ref; do\n  if [ "$ref" = 'refs/heads/${branch}' ]; then echo no-lane >&2; exit 1; fi\ndone\n`,
    { mode: 0o755 },
  );
  const before = await view();

  const refused = await stop();
  expect(refused.code).toBe(6);
  expect(refused.stderr).toContain('no-lane');
  expect(await view()).toBe(before);

  rmSync(hook);
  const done = await stop();
  expect(done.code, done.stderr).toBe(0);
  expect(await remote(branch)).toBe(await tip());
});

test('a dirty lane warns and goes on', async () => {
  const { lane, stop } = await openLane();
  writeFileSync(join(lane, 'left.txt'), 'left\n');

  const done = await stop();
  expect(done.code, done.stderr).toBe(0);
  expect(done.stderr).toContain(`issue: warning: ${lane} has uncommitted changes; they stay in this container`);
});

test('a single-branch shallow clone keeps a remote-tracking ref', async () => {
  const { clone, celetis, git, key, branch, stop, remote, project } = await openChore();
  const second = await clone('second', '--depth', '1', '--single-branch');
  const config = () => git('-C', second, 'config', '--get-all', 'remote.origin.fetch');
  const mapped = await config();
  const lane = await celetis(second, 'worktree', key);
  await change(git, lane, 'change.txt');

  const done = await stop(second);
  expect(done.code, done.stderr).toBe(0);
  expect(await git('-C', second, 'rev-parse', `refs/remotes/origin/${branch}`)).toBe(
    await git('-C', second, 'rev-parse', `refs/heads/${branch}`),
  );
  expect(await config()).toBe(mapped);

  await git('fetch', 'origin', branch);
  await git('checkout', '-b', branch, 'FETCH_HEAD');
  await change(git, project, 'newer.txt');
  await git('push', 'origin', branch);
  const newer = await remote(branch);
  await change(git, lane, 'later.txt');
  const refused = await stop(second);
  expect(refused.code).toBe(6);
  expect(refused.stderr).toContain(newer);
  expect(await remote(branch)).toBe(newer);
});

test('a cloud landing pushes before a held record', async () => {
  lab = openLab();
  const opened = lab;
  const { fixture, origin, project, celetis, cloud } = opened;
  await opened.createProject('');
  const git = (...args: string[]) => opened.git(project, ...args);
  const config = join(project, '.celetis.yaml');
  writeFileSync(config, `${await Bun.file(config).text()}holdLanding: true\n`);
  await git('commit', '-am', 'hold each landing');
  await git('push', 'origin', 'main');
  const key = await opened.createIssue('hold the lane');
  const text = join(fixture, 'text.md');
  writeFileSync(text, 'The text.\n');
  await celetis(project, 'issue', key, 'route', 'feature');
  await celetis(project, 'issue', key, 'spec', text);
  await celetis(project, 'issue', key, 'plan', text);
  const lane = await celetis(project, 'worktree', key);
  await change(git, lane, 'change.txt');
  await celetis(project, 'issue', key, 'built');

  const held = await cloud(project, 'land', key, 'test: add the change');
  expect(held.code, held.stderr).toBe(9);
  const tip = await opened.git(origin, 'rev-parse', `feat/${key}-intent-hold-the-lane`);
  expect(await celetis(project, 'issue', key, 'view', '--latest', '## Held')).toContain(tip);
});

test('a cloud landing that lacks work of origin stops', async () => {
  const opened = await openLane();
  const { cloud, project, key, stop, view, remote, branch } = opened;
  expect((await stop()).code).toBe(0);
  await opened.celetis(project, 'issue', key, 'assisted', opened.note);
  const newer = await pushFromSecond(opened);
  const before = await view();
  const base = await remote('main');

  const refused = await cloud(project, 'land', key, 'test: add the change');
  expect(refused.code).toBe(6);
  expect(refused.stderr).toContain(newer);
  expect(await remote('main')).toBe(base);
  expect(await remote(branch)).toBe(newer);
  expect(await view()).toBe(before);
});
