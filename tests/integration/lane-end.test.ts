import { afterEach, expect, test } from 'bun:test';
import { appendFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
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

type Git = (cwd: string, ...args: string[]) => Promise<string>;
type Before = Readonly<{ deletion?: string; parking?: string }>;

const change = async (git: Git, cwd: string, file: string) => {
  writeFileSync(join(cwd, file), 'change\n');
  await git(cwd, 'add', file);
  await git(cwd, 'commit', '-m', `test: add ${file}`);
  return git(cwd, 'rev-parse', 'HEAD');
};

const landArgs = (key: string) => [
  process.execPath,
  ...bunArgs(celetisEntry, ['--agent', 'claude', 'land', key, 'test: add the change']),
];

const refusingGit = (folder: string, { deletion = '', parking = '' }: Before = {}) => {
  const bin = join(folder, 'wrapper');
  mkdirSync(bin);
  writeFileSync(
    join(bin, 'git'),
    `#!/bin/sh
PATH="\${PATH#*:}"
export PATH
case " $* " in
  *' push '*' --delete '*)
    ${deletion || ':'}
    echo 'error: RPC failed; HTTP 403 curl 22 The requested URL returned error: 403' >&2
    exit 1 ;;
  *' push '*' --force-with-lease='*:refs/heads/chore/*)
    ${parking || ':'} ;;
esac
exec git "$@"
`,
    { mode: 0o755 },
  );
  return (args: readonly string[]) =>
    ['sh', '-c', 'PATH="$0:$PATH" exec "$@"', bin, 'env', 'CLAUDE_CODE_REMOTE=true', ...args] as [string, ...string[]];
};

const openLane = async () => {
  lab = openLab();
  const opened = lab;
  const { fixture, origin, project, git, celetis, cloud, exec } = opened;
  await opened.createProject('');
  const key = await opened.createIssue('end the lane');
  await celetis(project, 'issue', key, 'route', 'chore');
  const lane = await celetis(project, 'worktree', key);
  const branch = `chore/${key}-intent-end-the-lane`;
  const tip = await change(git, lane, 'change.txt');
  const remote = (name = branch) => git(origin, 'for-each-ref', '--format=%(objectname)', `refs/heads/${name}`);
  return {
    ...opened,
    key,
    lane,
    branch,
    tip,
    remote,
    gone: `land: ${branch} and its worktree are gone`,
    kept: (commit: string) =>
      `land: warning: origin/${branch} has commits at ${commit} that the landing did not see; the branch stays`,
    inCloud: () => cloud(project, 'land', key, 'test: add the change'),
    onComputer: () => exec(project, ...(landArgs(key) as [string, ...string[]])),
    refused: (before?: Before) => exec(project, ...refusingGit(fixture, before)(landArgs(key))),
    state: async () => (JSON.parse(await celetis(project, 'issue', key, 'view')) as { state: string }).state,
    second: async () => {
      await git(lane, 'push', 'origin', branch);
      const second = await opened.clone('second');
      await git(second, 'checkout', branch);
      return { second, newer: await change(git, second, 'second.txt') };
    },
  };
};

test('a landing removes its branch', async () => {
  const { inCloud, remote, gone, lane } = await openLane();
  const landed = await inCloud();
  expect(landed.code, landed.stderr).toBe(0);
  expect(await remote()).toBe('');
  expect(landed.stdout.split('\n')).toContain(gone);
  expect(existsSync(lane)).toBe(false);
});

test('a refused deletion parks the branch', async () => {
  const { refused, remote, branch, state, lane } = await openLane();
  const landed = await refused();
  expect(landed.code, landed.stderr).toBe(0);
  const main = await remote('main');
  expect(await remote()).toBe(main);
  expect(landed.stdout.split('\n')).toContain(
    `land: the worktree of ${branch} is gone; origin/${branch} has no own work at ${main} and can be deleted at any time`,
  );
  expect(await state()).toBe('closed');
  expect(existsSync(lane)).toBe(false);
});

test('a landing after a parking whose cleanup stopped ends the lane', async () => {
  const { fixture, project, git, key, lane, branch, refused, onComputer, remote, gone } = await openLane();
  const prototype = join(fixture, 'prototype');
  await git(project, 'worktree', 'add', '-b', `prototype/${key}-look`, prototype);
  writeFileSync(join(prototype, 'note.txt'), 'open\n');

  const stopped = await refused();
  expect(stopped.code, stopped.stderr).toBe(7);
  expect(stopped.stderr).toContain(`'${prototype}' contains modified or untracked files`);
  const main = await remote('main');
  expect(await remote()).toBe(main);
  expect(await git(project, 'rev-list', '--count', `${branch}..${main}`)).toBe('1');
  expect(existsSync(lane)).toBe(true);

  rmSync(join(prototype, 'note.txt'));
  const landed = await onComputer();
  expect(landed.code, landed.stderr).toBe(0);
  expect(await remote()).toBe('');
  expect(landed.stdout.split('\n')).toContain(gone);
  expect(existsSync(lane)).toBe(false);
});

test('a parked lane starts again', async () => {
  const { project, act, celetis, git, note, reopen, run } = await setup('ok', ['chore'], 'A change.', { cloud: true });
  writeFileSync(note, 'The step stopped.\n');
  const at: Git = (cwd, ...args) => git('-C', cwd, ...args);
  const origin = join(project, '../origin.git');
  const branch = 'chore/1-change';
  await change(at, await celetis('worktree', '1'), 'change.txt');
  await run(...refusingGit(join(project, '..'))(landArgs('1')));
  const parked = await at(origin, 'rev-parse', branch);
  expect(parked).toBe(await at(origin, 'rev-parse', 'main'));

  reopen();
  const lane = await celetis('worktree', '1');
  const next = await change(at, lane, 'next.txt');
  const done = await act('stopped', note);
  expect(done.code, done.stderr).toBe(0);
  expect(await at(origin, 'rev-parse', branch)).toBe(next);
});

test('a landing after a stop of the cleanup ends the branch', async () => {
  const { origin, inCloud, remote, gone, branch, state } = await openLane();
  const hook = join(origin, 'hooks/update');
  writeFileSync(
    hook,
    `#!/bin/sh\ncase "$1 $3" in\n  'refs/heads/${branch} 0000'*) echo no-deletion >&2; exit 1 ;;\nesac\n`,
    { mode: 0o755 },
  );
  const stopped = await inCloud();
  expect(stopped.code, stopped.stderr).toBe(7);
  expect(stopped.stderr).toContain('no-deletion');
  expect(await remote()).not.toBe('');

  rmSync(hook);
  const landed = await inCloud();
  expect(landed.code, landed.stderr).toBe(0);
  expect(await remote()).toBe('');
  expect(landed.stdout.split('\n')).toContain(gone);
  expect(await state()).toBe('closed');
});

test('newer commits on origin survive a landing from an old lane', async () => {
  const { git, second, onComputer, remote, branch, state, lane } = await openLane();
  const { second: clone, newer } = await second();
  await git(clone, 'push', 'origin', branch);
  const base = await remote('main');

  const refused = await onComputer();
  expect(refused.code, refused.stderr).toBe(6);
  expect(refused.stderr).toContain(newer);
  expect(await remote()).toBe(newer);
  expect(await remote('main')).toBe(base);
  expect(await state()).toBe('open');
  expect(existsSync(lane)).toBe(true);
});

test('with pushLanes: false newer commits on origin survive a landing from an old lane', async () => {
  const { project, git, celetis, key, second, onComputer, remote, branch, kept, gone, state, lane } = await openLane();
  appendFileSync(join(project, '.celetis.yaml'), 'pushLanes: false\n');
  await git(project, 'commit', '-am', 'keep the lanes');
  await git(project, 'push', 'origin', 'main');
  await celetis(project, 'worktree', key);
  const { second: clone, newer } = await second();
  await git(clone, 'push', 'origin', branch);

  const landed = await onComputer();
  expect(landed.code, landed.stderr).toBe(0);
  expect(await remote()).toBe(newer);
  expect(landed.stdout.split('\n')).toContain(kept(newer));
  expect(landed.stdout).not.toContain(gone);
  expect(await state()).toBe('closed');
  expect(existsSync(lane)).toBe(false);
});

test('a push during the parking survives', async () => {
  const { second, refused, remote, branch, kept } = await openLane();
  const { second: clone, newer } = await second();
  const landed = await refused({ deletion: `git -C ${clone} push -q origin ${branch}` });
  expect(landed.code, landed.stderr).toBe(0);
  expect(await remote()).toBe(newer);
  expect(landed.stdout.split('\n')).toContain(kept(newer));
});

test('a push after the refused deletion survives', async () => {
  const { second, refused, remote, branch, kept } = await openLane();
  const { second: clone, newer } = await second();
  const landed = await refused({ parking: `git -C ${clone} push -q origin ${branch}` });
  expect(landed.code, landed.stderr).toBe(0);
  expect(await remote()).toBe(newer);
  expect(landed.stdout.split('\n')).toContain(kept(newer));
  expect(landed.stdout).not.toContain('HTTP 403');
});

test('a parking whose answer is lost is a parking', async () => {
  const { refused, remote, branch } = await openLane();
  const landed = await refused({ parking: 'git "$@"\n    exit 1' });
  expect(landed.code, landed.stderr).toBe(0);
  const main = await remote('main');
  expect(await remote()).toBe(main);
  expect(landed.stdout.split('\n')).toContain(
    `land: the worktree of ${branch} is gone; origin/${branch} has no own work at ${main} and can be deleted at any time`,
  );
});

test('a branch that is gone at the parking needs no act', async () => {
  const { origin, refused, remote, branch, gone } = await openLane();
  const landed = await refused({ parking: `git -C ${origin} update-ref -d refs/heads/${branch}` });
  expect(landed.code, landed.stderr).toBe(0);
  expect(await remote()).toBe('');
  expect(landed.stdout.split('\n')).toContain(gone);
});

test.each([
  ['a refused parking', () => 'exit 1'],
  ['a parking with no answer from origin', (origin: string) => `mv ${origin} ${origin}.away`],
])('%s names the branch to delete', async (_, parking) => {
  const { origin, refused, branch, lane } = await openLane();
  const landed = await refused({ parking: parking(origin) });
  expect(landed.code, landed.stderr).toBe(0);
  expect(landed.stdout).toContain(`land: warning: GitHub refused the deletion of origin/${branch} with HTTP 403`);
  expect(existsSync(lane)).toBe(false);
});

test('a landing on a computer', async () => {
  const { git, lane, branch, onComputer, remote, gone } = await openLane();
  await git(lane, 'push', 'origin', branch);
  await change(git, lane, 'more.txt');
  const landed = await onComputer();
  expect(landed.code, landed.stderr).toBe(0);
  expect(await remote()).toBe('');
  expect(landed.stdout.split('\n')).toContain(gone);
});

test('a rewritten lane whose push failed leaves no branch', async () => {
  const { project, git, lane, branch, tip, onComputer, remote, gone, state } = await openLane();
  await git(lane, 'push', 'origin', branch);
  await git(lane, 'commit', '--amend', '-m', 'test: amend');
  writeFileSync(
    join(project, '.git/hooks/pre-push'),
    `#!/bin/sh
while read -r source _ target _; do
  [ "$target" = 'refs/heads/${branch}' ] && [ "$source" != '(delete)' ] && exit 1
done
exit 0
`,
    { mode: 0o755 },
  );
  expect(await remote()).toBe(tip);

  const landed = await onComputer();
  expect(landed.code, landed.stderr).toBe(0);
  expect(landed.stdout).toContain(`land: warning: cannot push ${branch} to origin`);
  expect(await remote()).toBe('');
  expect(landed.stdout.split('\n')).toContain(gone);
  expect(await state()).toBe('closed');
});

const openHeld = async () => {
  lab = openLab();
  const opened = lab;
  const { fixture, project, git, celetis, cloud } = opened;
  await opened.createProject('');
  const config = join(project, '.celetis.yaml');
  writeFileSync(config, `${await Bun.file(config).text()}holdLanding: true\n`);
  await git(project, 'commit', '-am', 'hold each landing');
  await git(project, 'push', 'origin', 'main');
  const key = await opened.createIssue('release the lane');
  const text = join(fixture, 'text.md');
  writeFileSync(text, 'The text.\n');
  await celetis(project, 'issue', key, 'route', 'feature');
  await celetis(project, 'issue', key, 'spec', text);
  await celetis(project, 'issue', key, 'plan', text);
  const lane = await celetis(project, 'worktree', key);
  await change(git, lane, 'change.txt');
  await cloud(project, 'issue', key, 'built');
  const second = await opened.clone('second');
  return {
    ...opened,
    key,
    second,
    hold: async () => {
      const head = await change(git, lane, 'newer.txt');
      const held = await cloud(project, 'land', key, 'test: add the change');
      expect(held.code, held.stderr).toBe(9);
      const comment = await celetis(project, 'issue', key, 'view', '--latest', '## Held');
      expect(comment).toContain(`head: ${head}`);
      await celetis(second, 'issue', 'sync');
      return { number: key, head, patch: /^patch: ([0-9a-f]{40})$/m.exec(comment)?.[1] };
    },
    board: async () => {
      const started = await celetis(second, 'daemon', 'start');
      const url = /daemon: board (http:\/\/[^/\s]+)/.exec(started)?.[1];
      if (!url) throw new Error(`no board URL in: ${started}`);
      const readBoard = async () =>
        (await (await fetch(`${url}/api/board`)).json()) as { source: { readAt: string | null; error: string | null } };
      const deadline = Date.now() + 30_000;
      let { source } = await readBoard();
      while (source.readAt === null && Date.now() < deadline) {
        await Bun.sleep(100);
        ({ source } = await readBoard());
      }
      if (source.readAt === null) throw new Error(`the board read did not finish in 30 s: ${source.error}`);
      return async (card: object, act: 'land' | 'discard' = 'land') => {
        const answer = await fetch(`${url}/api/held/${act}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: url },
          body: JSON.stringify(card),
        });
        return { status: answer.status, body: (await answer.json()) as { ok?: boolean; error?: string } };
      };
    },
  };
};

const openRewritten = async () => {
  const opened = await openHeld();
  const { git, celetis, origin, second, key, hold } = opened;
  await hold();
  const lane = await celetis(second, 'worktree', key);
  const branch = await git(lane, 'branch', '--show-current');
  await change(git, lane, 'mine.txt');
  await git(lane, 'push', 'origin', branch);
  await git(lane, 'commit', '--amend', '-m', 'test: amend');
  return {
    ...opened,
    lane,
    branch,
    remote: () => git(origin, 'rev-parse', `refs/heads/${branch}`),
    state: async () => (JSON.parse(await celetis(second, 'issue', key, 'view')) as { state: string }).state,
  };
};

test('a Discard after an own rewrite', async () => {
  const { git, celetis, second, key, lane, remote, state, board } = await openRewritten();
  const tip = await git(lane, 'rev-parse', 'HEAD');
  expect(await remote()).not.toBe(tip);

  expect(await (await board())({ number: key }, 'discard')).toEqual({ status: 200, body: { ok: true } });
  expect(await remote()).toBe(tip);
  expect(await state()).toBe('closed');
  expect(existsSync(lane)).toBe(false);
  await celetis(second, 'daemon', 'stop');
});

test('a repeated Discard finds the comment that the cloud signed', async () => {
  const { fixture, git, celetis, second, key, lane, branch, board } = await openRewritten();
  const tip = await git(lane, 'rev-parse', 'HEAD');
  const text = `Discarded. The commits stay on the origin branch ${branch} at ${tip}.`;
  const signed = join(fixture, 'signed.md');
  writeFileSync(signed, `${text}\n\n---\n_Generated by [Claude Code](https://claude.ai/code)_\n`);
  await celetis(second, 'issue', key, 'comment', signed);

  expect(await (await board())({ number: key }, 'discard')).toEqual({ status: 200, body: { ok: true } });
  expect((await celetis(second, 'issue', key, 'view')).split(text)).toHaveLength(2);
  await celetis(second, 'daemon', 'stop');
});

test('a Discard with other work on origin', async () => {
  const { git, celetis, project, second, key, lane, branch, remote, state, board } = await openRewritten();
  const other = await celetis(project, 'worktree', key);
  const newer = await change(git, other, 'other.txt');
  await git(other, 'push', 'origin', branch);

  const refused = await (await board())({ number: key }, 'discard');
  expect(refused.status).toBe(409);
  expect(refused.body.error).toContain('press: To ');
  expect(await remote()).toBe(newer);
  expect(await state()).toBe('open');
  expect(existsSync(lane)).toBe(true);
  await celetis(second, 'daemon', 'stop');
});

test('a computer releases a lane that the cloud held', async () => {
  const { git, celetis, origin, second, key, hold, board } = await openHeld();
  const lane = await celetis(second, 'worktree', key);
  const card = await hold();
  const press = await board();

  const old = await press(card);
  expect(old.body.error).toContain(`run celetis --agent <host> worktree ${key} to take the lane from origin`);

  expect(await celetis(second, 'worktree', key)).toBe(lane);
  expect(await git(lane, 'rev-parse', 'HEAD')).toBe(card.head);
  expect(await press(card)).toEqual({ status: 200, body: { ok: true } });
  expect(await git(origin, 'log', '-1', '--format=%s', 'main')).toBe(`test: add the change (#${key})`);
  expect(await git(origin, 'branch', '--list', `feat/${key}-*`)).toBe('');
  await celetis(second, 'daemon', 'stop');
});

test('a computer releases a held lane whose base moved', async () => {
  const { git, celetis, origin, project, second, key, hold, board } = await openHeld();
  const lane = await celetis(second, 'worktree', key);
  const card = await hold();
  await change(git, project, 'trunk.txt');
  await git(project, 'push', 'origin', 'main');
  const press = await board();

  const old = await press(card);
  expect(old.status).toBe(409);
  expect(old.body.error).toContain(`run celetis --agent <host> worktree ${key} to take the lane from origin`);

  await celetis(second, 'worktree', key);
  expect(await git(lane, 'rev-parse', 'HEAD')).not.toBe(card.head);
  expect(await press(card)).toEqual({ status: 200, body: { ok: true } });
  const files = await git(origin, 'ls-tree', '--name-only', 'main');
  expect(files.split('\n')).toEqual(expect.arrayContaining(['change.txt', 'newer.txt', 'trunk.txt']));
  await celetis(second, 'daemon', 'stop');
});

test('a held lane with other content needs a new hold', async () => {
  const { exec, git, celetis, origin, second, key, hold, board } = await openHeld();
  const card = await hold();
  const lane = await celetis(second, 'worktree', key);
  await change(git, lane, 'other.txt');
  const press = await board();

  const other = await press(card);
  expect(other.status).toBe(409);
  expect(other.body.error).toContain(`run celetis --agent <host> worktree ${key} to take the lane from origin`);
  expect(await git(origin, 'ls-tree', '--name-only', 'main')).not.toContain('newer.txt');

  const held = await exec(second, ...(landArgs(key) as [string, ...string[]]));
  expect(held.code, held.stderr).toBe(9);
  const comment = await celetis(second, 'issue', key, 'view', '--latest', '## Held');
  const [, head, patch] = /^head: (\S+)\npatch: (\S+)$/m.exec(comment) ?? [];
  expect(await press({ number: key, head, patch })).toEqual({ status: 200, body: { ok: true } });
  expect(await git(origin, 'ls-tree', '--name-only', 'main')).toContain('other.txt');
  await celetis(second, 'daemon', 'stop');
});

test('a held lane that conflicts with its moved base gives a refusal', async () => {
  const { exec, git, celetis, project, second, key, hold, board } = await openHeld();
  const card = await hold();
  writeFileSync(join(project, 'newer.txt'), 'trunk\n');
  await git(project, 'add', 'newer.txt');
  await git(project, 'commit', '-m', 'test: conflict');
  await git(project, 'push', 'origin', 'main');
  const entry = await exec(second, process.execPath, ...bunArgs(celetisEntry, ['--agent', 'claude', 'worktree', key]));
  expect(entry.code, entry.stderr).toBe(4);
  const lane = entry.stdout.trim();
  await exec(lane, 'git', 'merge', '--no-edit', 'origin/main');
  await git(lane, 'checkout', '--ours', 'newer.txt');
  await git(lane, 'add', 'newer.txt');
  await git(lane, 'commit', '--no-edit');

  const refused = await (await board())(card);
  expect(refused.status).toBe(409);
  expect(refused.body.error).toContain(`run celetis --agent <host> worktree ${key} to take the lane from origin`);
  await celetis(second, 'daemon', 'stop');
});

test('a press without the lane names the entry', async () => {
  const { celetis, second, key, hold, board } = await openHeld();
  const card = await hold();
  const refused = await (await board())(card);
  expect(refused.body.error).toBe(
    `press: no lane branch matches #${key}; run celetis --agent <host> worktree ${key} to take the lane from origin, in a terminal, in the main checkout (replace <host> with your agent, for example claude)`,
  );
  await celetis(second, 'daemon', 'stop');
});
