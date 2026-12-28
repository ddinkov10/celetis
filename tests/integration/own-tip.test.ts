import { afterEach, expect, test } from 'bun:test';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gitCodeHost } from '../../engine/lib/git-host/git-host.ts';
import { ownPushedTip, pushLane } from '../../engine/lib/workflow/origin.ts';
import { removeFixtures, setup } from '../fake-github.ts';

afterEach(removeFixtures);

const branch = 'chore/1-change';
const tracking = `refs/remotes/origin/${branch}`;

const openClones = async () => {
  const { project, run } = await setup('ok', []);
  const fixture = join(project, '..');
  const origin = join(fixture, 'origin.git');
  const remote = () => run('git', '-C', origin, 'for-each-ref', '--format=%(objectname)', `refs/heads/${branch}`);
  const at = (path: string) => {
    const git = (...args: string[]) => run('git', '-C', path, ...args);
    const commit = async (file: string, ...flags: string[]) => {
      writeFileSync(join(path, file), `${file}\n`);
      await git('add', file);
      await git('commit', '-q', ...flags, '-m', `test: add ${file}`);
      return git('rev-parse', 'HEAD');
    };
    return {
      path,
      git,
      commit,
      push: () => pushLane({ branch, base: 'main' }, gitCodeHost(path), path),
      owns: (tip: string, signal?: AbortSignal) => ownPushedTip({ branch, tip }, path, signal),
      log: async () => join(path, await git('rev-parse', '--git-path', `logs/${tracking}`)),
    };
  };
  const clone = async (name: string, ...flags: string[]) => {
    const path = join(fixture, name);
    await run('git', 'clone', '-q', ...flags, `file://${origin}`, path);
    const made = at(path);
    await made.git('config', 'user.name', name);
    await made.git('config', 'user.email', `${name}@example.com`);
    await made.git('config', 'commit.gpgsign', 'false');
    return made;
  };
  const first = at(project);
  await first.commit('base.txt');
  await first.git('push', '-q', 'origin', 'main');
  return { run, remote, clone, first };
};

type Clones = Awaited<ReturnType<typeof openClones>>;
type Clone = Clones['first'];

const startLane = async (lane: Clone, ...from: string[]) => {
  await lane.git('checkout', '-q', '-b', branch, ...from);
};

const pushByOther = async ({ clone }: Clones) => {
  const other = await clone('other');
  await startLane(other);
  const tip = await other.commit('other.txt');
  await other.git('push', '-q', 'origin', branch);
  return { other, tip };
};

const expectReplaced = async ({ remote }: Clones, lane: Clone) => {
  const old = await remote();
  expect(await lane.owns(old)).toBe(true);
  expect(await lane.push()).toEqual({ kind: 'safe' });
  expect(await remote()).toBe(await lane.git('rev-parse', branch));
  expect(await remote()).not.toBe(old);
};

const expectKept = async ({ remote }: Clones, lane: Clone) => {
  const tip = await remote();
  expect(await lane.owns(tip)).toBe(false);
  expect(await lane.push()).toEqual({ kind: 'behind', tip });
  expect(await remote()).toBe(tip);
};

test.each<[string, (lane: Clone) => Promise<unknown>]>([
  ['an amend', (lane) => lane.commit('again.txt', '--amend')],
  [
    'two amends with no push between them',
    async (lane) => {
      await lane.commit('again.txt', '--amend');
      await lane.commit('more.txt', '--amend');
    },
  ],
  [
    'a rebase',
    async (lane) => {
      await lane.git('checkout', '-q', 'main');
      await lane.commit('newer-base.txt');
      await lane.git('rebase', '-q', 'main', branch);
    },
  ],
  ['a lane that went back', (lane) => lane.git('reset', '-q', '--hard', 'HEAD~1')],
])('%s replaces the tip that this clone pushed', async (_, rewrite) => {
  const clones = await openClones();
  const { first } = clones;
  await startLane(first);
  await first.commit('one.txt');
  await first.commit('two.txt');
  expect(await first.push()).toEqual({ kind: 'safe' });

  await rewrite(first);
  await expectReplaced(clones, first);
});

test('a tip of the other clone that the lane held and dropped stays', async () => {
  const clones = await openClones();
  const { first } = clones;
  await pushByOther(clones);
  await first.git('fetch', '-q', 'origin');
  await startLane(first, `origin/${branch}`);
  await first.git('reset', '-q', '--hard', 'main');
  await first.commit('one.txt');

  await expectKept(clones, first);
});

test('a push on top of a tip of the other clone stays when the lane drops both', async () => {
  const clones = await openClones();
  const { first } = clones;
  await pushByOther(clones);
  await first.git('fetch', '-q', 'origin');
  await startLane(first, `origin/${branch}`);
  await first.commit('one.txt');
  expect(await first.push()).toEqual({ kind: 'safe' });
  await first.git('reset', '-q', '--hard', 'main');
  await first.commit('two.txt');

  await expectKept(clones, first);
});

test('an own commit on top of a tip of the other clone is replaced when the lane keeps that tip', async () => {
  const clones = await openClones();
  const { first } = clones;
  await pushByOther(clones);
  await first.git('fetch', '-q', 'origin');
  await startLane(first, `origin/${branch}`);
  await first.commit('one.txt');
  expect(await first.push()).toEqual({ kind: 'safe' });
  await first.commit('two.txt', '--amend');

  await expectReplaced(clones, first);
});

test('a tip of the other clone stays when no fetch entry marks it', async () => {
  const clones = await openClones();
  await pushByOther(clones);
  const lane = await clones.clone('single', '--single-branch');
  await startLane(lane);
  await lane.git('pull', '-q', 'origin', branch);
  await lane.commit('one.txt');
  expect(await lane.push()).toEqual({ kind: 'safe' });
  await lane.git('reset', '-q', '--hard', 'main');
  await lane.commit('two.txt');

  await expectKept(clones, lane);
});

test('a fresh clone does not own the branch that it holds', async () => {
  const clones = await openClones();
  await pushByOther(clones);
  const fresh = await clones.clone('fresh', '-b', branch);
  await fresh.git('reset', '-q', '--hard', 'origin/main');
  await fresh.commit('one.txt');
  await expectKept(clones, fresh);

  await fresh.git('reset', '-q', '--hard', `origin/${branch}`);
  await fresh.commit('two.txt');
  expect(await fresh.push()).toEqual({ kind: 'safe' });
  await fresh.git('reset', '-q', '--hard', 'origin/main');
  await fresh.commit('three.txt');
  await expectKept(clones, fresh);
});

test('a clone with no reflog file owns no tip', async () => {
  const clones = await openClones();
  const { first } = clones;
  await startLane(first);
  await first.commit('one.txt');
  expect(await first.push()).toEqual({ kind: 'safe' });
  await first.commit('two.txt', '--amend');
  rmSync(await first.log());

  await expectKept(clones, first);
});

test('a reflog that names a missing commit proves nothing', async () => {
  const { first, remote } = await openClones();
  await startLane(first);
  await first.commit('one.txt');
  expect(await first.push()).toEqual({ kind: 'safe' });
  await first.commit('two.txt', '--amend');
  expect(await first.owns(await remote())).toBe(true);
  const log = await first.log();
  writeFileSync(log, readFileSync(log, 'utf8').replace('0'.repeat(40), 'f'.repeat(40)));

  expect(await first.owns(await remote())).toBe(false);
});

test('an expired entry of the other clone still marks its commit', async () => {
  const clones = await openClones();
  const { first, run } = clones;
  await pushByOther(clones);
  await run('env', 'GIT_COMMITTER_DATE=2020-01-01T00:00:00Z', 'git', '-C', first.path, 'fetch', '-q', 'origin');
  await startLane(first, `origin/${branch}`);
  await first.commit('one.txt');
  expect(await first.push()).toEqual({ kind: 'safe' });
  await first.git('reflog', 'expire', '--expire=2021-01-01', '--expire-unreachable=2021-01-01', tracking);
  const log = readFileSync(await first.log(), 'utf8');
  expect(log.trimEnd().split('\n')).toHaveLength(1);
  expect(log).toContain('\tupdate by push\n');
  await first.git('reset', '-q', '--hard', 'main');
  await first.commit('two.txt');

  await expectKept(clones, first);
});

test('a reftable repository owns no tip', async () => {
  const clones = await openClones();
  const lane = await clones.clone('reftable', '--ref-format=reftable');
  await startLane(lane);
  await lane.commit('one.txt');
  expect(await lane.push()).toEqual({ kind: 'safe' });
  await lane.commit('two.txt', '--amend');

  await expectKept(clones, lane);
});

test('a shallow clone replaces its own tip after the fetch', async () => {
  const { clone, remote } = await openClones();
  const lane = await clone('shallow', '--depth', '1');
  await startLane(lane);
  await lane.commit('one.txt');
  expect(await lane.push()).toEqual({ kind: 'safe' });
  const amended = await lane.commit('two.txt', '--amend');
  expect(await lane.git('rev-parse', '--is-shallow-repository')).toBe('true');
  expect(await lane.owns(await remote())).toBe(false);

  expect(await lane.push()).toEqual({ kind: 'safe' });
  expect(await remote()).toBe(amended);
  expect(await lane.git('rev-parse', '--is-shallow-repository')).toBe('false');
});

test('a branch that is gone from origin is pushed again', async () => {
  const { clone, first, remote } = await openClones();
  await startLane(first);
  const tip = await first.commit('one.txt');
  expect(await first.push()).toEqual({ kind: 'safe' });
  const other = await clone('other');
  await other.git('push', '-q', 'origin', `:${branch}`);
  expect(await remote()).toBe('');

  expect(await first.push()).toEqual({ kind: 'safe' });
  expect(await remote()).toBe(tip);
});

test('a tip that origin has starts no push', async () => {
  const { first } = await openClones();
  await startLane(first);
  await first.commit('one.txt');
  const ran = join(first.path, '../hook-ran');
  writeFileSync(join(first.path, '.git/hooks/pre-push'), `#!/bin/sh\n: > '${ran}'\n`, { mode: 0o755 });
  expect(await first.push()).toEqual({ kind: 'safe' });
  expect(existsSync(ran)).toBe(true);
  rmSync(ran);

  expect(await first.push()).toEqual({ kind: 'safe' });
  expect(existsSync(ran)).toBe(false);
});

test('a push of the other clone that this clone did not fetch stays', async () => {
  const clones = await openClones();
  const { clone, first } = clones;
  await startLane(first);
  await first.commit('one.txt');
  expect(await first.push()).toEqual({ kind: 'safe' });
  const other = await clone('other', '-b', branch);
  await other.commit('other.txt');
  await other.git('push', '-q', 'origin', branch);
  await first.commit('two.txt', '--amend');

  await expectKept(clones, first);
});

test('a tip of the other clone with no own work is replaced', async () => {
  const clones = await openClones();
  const { first, remote } = clones;
  const { other } = await pushByOther(clones);
  await other.git('push', '-q', 'origin', `${branch}:main`);
  await other.git('commit', '-q', '--allow-empty', '-m', 'test: no change');
  await other.git('push', '-q', 'origin', branch);
  await startLane(first);
  const tip = await first.commit('one.txt');

  expect(await first.owns(await remote())).toBe(false);
  expect(await first.push()).toEqual({ kind: 'safe' });
  expect(await remote()).toBe(tip);
});

test('an abort throws', async () => {
  const { first } = await openClones();
  await startLane(first);
  const tip = await first.commit('one.txt');
  await first.push();

  await expect(first.owns(tip, AbortSignal.abort(new Error('stopped')))).rejects.toThrow('stopped');
});
