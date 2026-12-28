import { afterEach, expect, test } from 'bun:test';
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { removeFixtures, setup } from '../fake-github.ts';
import { openLab } from '../lab.ts';

const celetisEntry = resolve(import.meta.dir, '../../engine/celetis');
let lab: ReturnType<typeof openLab> | undefined;

afterEach(async () => {
  removeFixtures();
  await lab?.close();
  lab = undefined;
}, 120_000);

type Done = { code: number; stdout: string; stderr: string };

const done = (result: Done) => {
  expect(result.code, result.stderr).toBe(0);
  return result.stdout.trim();
};

const openIssue = async () => {
  lab = openLab();
  const opened = lab;
  const { fixture, origin, project, git, cloud, exec } = opened;
  await opened.createProject('');
  const key = await opened.createIssue('continue the lane');
  await opened.celetis(project, 'issue', key, 'route', 'chore');
  const note = join(fixture, 'note.md');
  writeFileSync(note, 'The step stopped.\n');
  const args = bunArgs(celetisEntry, ['--agent', 'claude', 'worktree', key]);
  const tip = (cwd: string, ref = 'HEAD') => git(cwd, 'rev-parse', ref);
  return {
    ...opened,
    key,
    branch: `chore/${key}-intent-continue-the-lane`,
    tip,
    remote: (branch: string) => tip(origin, `refs/heads/${branch}`),
    branches: (cwd: string) => git(cwd, 'branch', '--list', '--format=%(refname:lstrip=2)', `*/${key}-*`),
    inCloud: (cwd: string) => cloud(cwd, 'worktree', key),
    onComputer: (cwd: string) => exec(cwd, process.execPath, ...args),
    push: async (cwd: string) => done(await cloud(cwd, 'issue', key, 'stopped', note)),
    change: async (cwd: string, file: string, text = 'change\n') => {
      writeFileSync(join(cwd, file), text);
      await git(cwd, 'add', file);
      await git(cwd, 'commit', '-m', `test: change ${file}`);
      return tip(cwd);
    },
  };
};

const openPushedLane = async () => {
  const opened = await openIssue();
  const { project, change, push, inCloud } = opened;
  const lane = done(await inCloud(project));
  const pushed = await change(lane, 'change.txt');
  await push(project);
  return { ...opened, lane, pushed };
};

const openOldCopy = async () => {
  const opened = await openPushedLane();
  const second = await opened.clone('second');
  const continued = done(await opened.inCloud(second));
  const newer = await opened.change(continued, 'newer.txt');
  await opened.push(second);
  expect(await opened.remote(opened.branch)).toBe(newer);
  return { ...opened, newer };
};

test('a fresh shallow clone continues the lane', async () => {
  const { clone, git, change, push, project, lane, branch, tip, remote, inCloud } = await openPushedLane();
  const pushed = await change(lane, 'more.txt');
  await push(project);
  expect(await remote(branch)).toBe(pushed);
  const second = await clone('second', '--depth', '1');

  const entry = await inCloud(second);
  const continued = done(entry);
  expect(await tip(continued)).toBe(pushed);
  expect(await git(continued, 'branch', '--show-current')).toBe(branch);
  expect(entry.stderr).toContain(`${branch} continues from origin at ${pushed}`);
  expect(await tip(second, `refs/remotes/origin/${branch}`)).toBe(pushed);
  const own = (cwd: string) => git(cwd, 'rev-list', '--count', 'origin/main..HEAD');
  expect(await own(continued)).toBe(await own(lane));
  expect(await git(second, 'config', `branch.${branch}.celetis-base`)).toBe('main');
});

test('the same entry on a computer', async () => {
  const { clone, pushed, tip, onComputer } = await openPushedLane();
  expect(await tip(done(await onComputer(await clone('second'))))).toBe(pushed);
});

test('a base that moved is merged after the adoption', async () => {
  const { clone, git, project, change, pushed, tip, inCloud } = await openPushedLane();
  const base = await change(project, 'base.txt');
  await git(project, 'push', 'origin', 'main');

  const lane = done(await inCloud(await clone('second')));
  expect(await git(lane, 'log', '-1', '--format=%P')).toBe(`${pushed} ${base}`);

  await change(project, 'change.txt', 'other\n');
  await git(project, 'push', 'origin', 'main');
  const conflict = await inCloud(await clone('third'));
  expect(conflict.code, conflict.stderr).toBe(4);
  expect(await tip(conflict.stdout.trim())).toBe(pushed);
});

test('a parked and a landed branch are no lane', async () => {
  const { clone, git, project, key, branch, branches, change, tip, inCloud } = await openPushedLane();
  await git(project, 'merge', '--squash', branch);
  await git(project, 'commit', '-m', `test: land the lane (#${key})`);
  const base = await change(project, 'later.txt');
  await git(project, 'push', 'origin', 'main', `main:refs/heads/chore/${key}-parked`);

  const second = await clone('second');
  const created = await inCloud(second);
  expect(await tip(done(created))).toBe(base);
  expect(created.stderr).not.toContain('continues from origin');

  await git(project, 'checkout', '-b', `feat/${key}-own`);
  const own = await change(project, 'own.txt');
  await git(project, 'push', 'origin', `feat/${key}-own`);
  const third = await clone('third');
  expect(await tip(done(await inCloud(third)))).toBe(own);
  expect(await branches(third)).toBe(`feat/${key}-own`);
});

test('two branches with own work', async () => {
  const { clone, git, project, key, branch, branches, change, inCloud } = await openPushedLane();
  await git(project, 'checkout', '-b', `feat/${key}-own`);
  await change(project, 'own.txt');
  await git(project, 'push', 'origin', `feat/${key}-own`);

  const second = await clone('second');
  const refused = await inCloud(second);
  expect(refused.code, refused.stderr).toBe(3);
  expect(refused.stderr).toContain(`several branches of origin match #${key}: `);
  expect(refused.stderr).toContain(branch);
  expect(refused.stderr).toContain(`feat/${key}-own`);
  expect(await branches(second)).toBe('');
  expect(existsSync(join(second, '.claude/worktrees'))).toBe(false);
});

const hidden = '\u009b2K\u202e';
const escaped = '\\u009b2K\\u202e';
const raw = /[\u009b\u202e]/;

test('several branch names of origin are printed with escaped control characters', async () => {
  const { clone, git, project, key, inCloud } = await openPushedLane();
  await git(project, 'checkout', '-b', `feat/${key}-own${hidden}`, `chore/${key}-intent-continue-the-lane`);
  await git(project, 'push', 'origin', `feat/${key}-own${hidden}`);

  const refused = await inCloud(await clone('second'));
  expect(refused.code, refused.stderr).toBe(3);
  expect(refused.stderr).toContain(`feat/${key}-own${escaped}`);
  expect(refused.stderr).not.toMatch(raw);
});

test('a failed list of PRs prints the branch name with escaped control characters', async () => {
  const { project, git, celetis, store } = await setup('ok', ['chore'], 'A change.', { landing: 'pr' });
  const branch = `chore/1-own${hidden}`;
  await git('checkout', '-b', branch);
  writeFileSync(join(project, 'suite.ts'), 'lane\n');
  await git('commit', '-am', 'test: change the suite');
  await git('push', 'origin', branch);
  await git('checkout', 'main');
  await git('branch', '-D', branch);
  writeFileSync(
    join(project, '../gh/store.json'),
    JSON.stringify({ ...JSON.parse(store()), pulls: [{ state: 'closed' }] }),
  );

  const refused = await celetis('worktree', '1').then(
    () => '',
    (error: Error) => error.message,
  );
  expect(refused).toContain(`cannot list the PRs of chore/1-own${escaped} on `);
});

test('an adopted branch name is printed with escaped control characters', async () => {
  const { clone, git, project, key, cloud, celetis, change, inCloud, push, fixture, origin } = await openIssue();
  const branch = `chore/${key}-own${hidden}`;
  const shown = `chore/${key}-own${escaped}`;
  const note = join(fixture, 'note.md');
  await git(project, 'checkout', '-b', branch);
  await change(project, 'own.txt');
  await git(project, 'push', 'origin', branch);
  const second = await clone('second');
  const adoption = await inCloud(second);
  const lane = done(adoption);
  expect(adoption.stderr).toContain(`${shown} continues from origin`);
  expect(adoption.stderr).not.toMatch(raw);
  await git(second, 'worktree', 'remove', lane);
  const again = await inCloud(second);
  expect(done(again)).toBe(lane);
  expect(again.stderr).not.toMatch(raw);
  await change(lane, 'lane.txt');
  await push(second);
  await celetis(second, 'issue', key, 'assisted', note);
  await git(project, 'pull', '--ff-only', 'origin', branch);
  const newer = await change(project, 'newer.txt');
  await git(project, 'push', 'origin', branch);

  const refuses = async (text: string) => {
    for (const args of [
      ['issue', key, 'stopped', note],
      ['land', key, 'test: add the change'],
    ]) {
      const refused = await cloud(second, ...args);
      expect(refused.code, refused.stderr).toBe(6);
      expect(refused.stderr).toContain(text);
      expect(refused.stderr).not.toMatch(raw);
    }
  };
  await refuses(`${shown} on origin has the commit ${newer}`);

  writeFileSync(join(lane, 'lane.txt'), 'mine\n');
  const dirty = await inCloud(second);
  expect(dirty.code, dirty.stderr).toBe(3);
  expect(dirty.stderr).toContain('the lane worktree is dirty');
  expect(dirty.stderr).toContain(escaped);
  expect(dirty.stderr).not.toMatch(raw);
  await git(lane, 'checkout', 'lane.txt');

  await git(lane, 'pull', '--ff-only', 'origin', branch);
  await change(lane, 'last.txt');
  const hook = join(origin, 'hooks/pre-receive');
  writeFileSync(hook, '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  await refuses(`cannot push ${shown} to origin`);

  rmSync(hook);
  const landed = await cloud(second, 'land', key, 'test: add the change');
  expect(landed.code, landed.stderr).toBe(0);
  expect(landed.stdout).toContain(`land: ${shown} and its worktree are gone`);
  expect(landed.stderr).not.toMatch(raw);
});

test('a failed setup of an adopted lane prints the branch name with escaped control characters', async () => {
  const { clone, git, project, key, change, branches, inCloud } = await openIssue();
  const branch = `chore/${key}-own${hidden}`;
  await git(project, 'checkout', '-b', branch);
  await change(project, 'setup.ts', 'process.exit(1);\n');
  const config = join(project, '.celetis.yaml');
  await change(project, '.celetis.yaml', `${readFileSync(config, 'utf8')}worktreeSetup: setup.ts\n`);
  await git(project, 'push', 'origin', branch);

  const second = await clone('second');
  const refused = await inCloud(second);
  expect(refused.code, refused.stderr).toBe(6);
  expect(refused.stderr).toContain('worktree setup failed');
  expect(refused.stderr).toContain(`Deleted branch chore/${key}-own${escaped}`);
  expect(refused.stderr).not.toMatch(raw);
  expect(await branches(second)).toBe('');
});

test('origin does not answer', async () => {
  const { project, git, celetis } = await setup('ok', ['chore']);
  const origin = join(project, '../origin.git');
  renameSync(origin, `${origin}.away`);
  await expect(celetis('worktree', '1')).rejects.toThrow('exit 6');
  expect(await git('branch', '--list', '*/1-*')).toBe('');

  renameSync(`${origin}.away`, origin);
  expect(existsSync(await celetis('worktree', '1'))).toBe(true);
});

test('an old copy moves forward in a cloud session', async () => {
  const { project, lane, branch, newer, tip, inCloud } = await openOldCopy();
  const entry = await inCloud(project);
  expect(done(entry)).toBe(lane);
  expect(await tip(lane)).toBe(newer);
  expect(existsSync(join(lane, 'newer.txt'))).toBe(true);
  expect(entry.stderr).toContain(`${branch} moves forward to ${newer} of origin`);
});

test('an old copy with no worktree moves forward on a computer', async () => {
  const { project, git, lane, newer, tip, onComputer } = await openOldCopy();
  await git(project, 'worktree', 'remove', lane);
  expect(done(await onComputer(project))).toBe(lane);
  expect(await tip(lane)).toBe(newer);
  expect(await git(lane, 'status', '--porcelain')).toBe('');
});

test('an old copy with a changed file stays', async () => {
  const { project, lane, pushed, tip, inCloud } = await openOldCopy();
  const file = join(lane, 'change.txt');
  writeFileSync(file, 'mine\n');

  const refused = await inCloud(project);
  expect(refused.code, refused.stderr).toBe(3);
  expect(refused.stderr).toContain('the lane worktree is dirty');
  expect(await tip(lane)).toBe(pushed);
  expect(readFileSync(file, 'utf8')).toBe('mine\n');
});

test('a diverged lane', async () => {
  const { project, git, lane, branch, key, newer, change, tip, remote, inCloud, onComputer } = await openOldCopy();
  const mine = await change(lane, 'mine.txt');

  const refused = await inCloud(project);
  expect(refused.code, refused.stderr).toBe(3);
  expect(refused.stderr).toContain(mine);
  expect(refused.stderr.trimEnd()).toEndWith(`git merge -m 'Merge the lane of origin (#${key})' ${newer}`);
  expect(await tip(lane)).toBe(mine);
  expect(await remote(branch)).toBe(newer);

  const again = await onComputer(project);
  expect(again.code, again.stderr).toBe(3);
  expect(again.stderr.trimEnd().split('\n').at(-1)).toBe(refused.stderr.trimEnd().split('\n').at(-1));
  expect(await tip(lane)).toBe(mine);
  expect(await remote(branch)).toBe(newer);

  await git(lane, 'merge', '-m', `Merge the lane of origin (#${key})`, newer);
  const joined = await tip(lane);
  expect(done(await inCloud(project))).toBe(lane);
  expect(await tip(lane)).toBe(joined);
});

test('an own rewrite enters with no line', async () => {
  const { project, git, lane, branch, change, push, tip, remote, onComputer } = await openPushedLane();
  const pushed = await change(lane, 'more.txt');
  await push(project);
  const enters = async () => {
    const own = await tip(lane);
    const entry = await onComputer(project);
    expect(done(entry)).toBe(lane);
    expect(entry.stderr).not.toContain('origin');
    expect(await tip(lane)).toBe(own);
    expect(await remote(branch)).toBe(pushed);
  };

  await git(lane, 'commit', '--amend', '-m', 'test: amend');
  await enters();
  await git(lane, 'reset', '--hard', 'HEAD~1');
  await enters();
});

test('a dropped commit of another machine comes back', async () => {
  const { project, git, lane, branch, newer, pushed, tip, onComputer } = await openOldCopy();
  done(await onComputer(project));
  expect(await tip(lane)).toBe(newer);
  await git(lane, 'reset', '--hard', pushed);

  const entry = await onComputer(project);
  expect(done(entry)).toBe(lane);
  expect(await tip(lane)).toBe(newer);
  expect(entry.stderr).toContain(`${branch} moves forward to ${newer} of origin`);
});

test('an open PR in a shallow clone continues', async () => {
  const { project, git, run, openPull } = await setup('ok', ['chore'], 'A change.', { landing: 'pr' });
  const commit = async (file: string) => {
    writeFileSync(join(project, file), 'change\n');
    await git('add', file);
    await git('commit', '-m', `test: add ${file}`);
    return git('rev-parse', 'HEAD');
  };
  const branch = 'chore/1-change';
  await git('checkout', '-b', branch);
  await commit('change.txt');
  const pushed = await commit('more.txt');
  await git('push', 'origin', branch);
  await git('checkout', 'main');
  const base = await commit('base.txt');
  await git('push', 'origin', 'main');
  openPull(branch, pushed);
  const second = join(project, '../second');
  await git('clone', '--depth', '1', `file://${join(project, '../origin.git')}`, second);
  await git('-C', second, 'config', 'user.name', 'second');
  await git('-C', second, 'config', 'user.email', 'second@example.com');
  const github = 'https://github.com/example/project.git';
  await git('-C', second, 'config', `url.${join(project, '../origin.git')}.insteadOf`, github);
  await git('-C', second, 'remote', 'set-url', 'origin', github);
  expect(await git('-C', second, 'rev-parse', '--is-shallow-repository')).toBe('true');

  const entry = [process.execPath, ...bunArgs(celetisEntry, ['--agent', 'claude', 'worktree', '1'])];
  const lane = await run('env', '-C', second, ...entry);
  expect(await git('-C', lane, 'branch', '--show-current')).toBe(branch);
  expect(await git('-C', lane, 'log', '-1', '--format=%P')).toBe(`${pushed} ${base}`);
});

test('a shallow lane that contains its branch of origin stays', async () => {
  const { clone, git, origin, lane, branch, pushed, change, push, project, tip, inCloud } = await openPushedLane();
  const newer = await change(lane, 'more.txt');
  await push(project);
  const second = await clone('second', '--depth', '1', '--no-single-branch');
  await git(second, 'branch', branch, `origin/${branch}`);
  await git(origin, 'update-ref', `refs/heads/${branch}`, pushed);

  const entry = await inCloud(second);
  expect(await tip(done(entry))).toBe(newer);
  expect(entry.stderr).not.toContain(pushed);
});

test('a lane whose branch on origin has no own work stays', async () => {
  const { git, project, branch, pushed, change, inCloud } = await openPushedLane();
  const base = await change(project, 'base.txt');
  await git(project, 'push', '--force', 'origin', 'main', `main:refs/heads/${branch}`);

  const lane = done(await inCloud(project));
  expect(await git(lane, 'log', '-1', '--format=%P')).toBe(`${pushed} ${base}`);
});

test('a lane on one machine', async () => {
  const { project, change, push, tip, inCloud, onComputer } = await openIssue();
  const lane = done(await onComputer(project));
  const own = await change(lane, 'change.txt');
  const again = async () => {
    const entry = await onComputer(project);
    expect(done(entry)).toBe(lane);
    expect(entry.stderr).not.toContain('origin');
    expect(await tip(lane)).toBe(own);
  };

  await again();
  await push(project);
  await again();
  expect(done(await inCloud(project))).toBe(lane);
});

test('a merged pull request is no lane', async () => {
  const { project, git, celetis, mergedPull } = await setup('ok', ['chore'], 'A change.', { landing: 'pr' });
  const commit = async (text: string) => {
    writeFileSync(join(project, 'suite.ts'), text);
    await git('commit', '-am', 'test: change the suite');
    return git('rev-parse', 'HEAD');
  };
  await git('checkout', '-q', '-b', 'chore/1-old');
  const tip = await commit('lane\n');
  await git('push', 'origin', 'chore/1-old');
  await git('checkout', '-q', 'main');
  await git('branch', '-D', 'chore/1-old');
  const base = await commit('main\n');
  await git('push', 'origin', 'main');
  mergedPull('chore/1-old', tip);

  const lane = await celetis('worktree', '1');
  expect(await git('-C', lane, 'rev-parse', 'HEAD')).toBe(base);
  expect(await git('-C', lane, 'branch', '--show-current')).toBe('chore/1-change');
});
