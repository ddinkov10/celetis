import { afterEach, expect, test } from 'bun:test';
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CodeHostError, type Pull } from '../../engine/lib/code-host/code-host.ts';
import { HostError } from '../../engine/lib/command/errors.ts';
import { printable } from '../../engine/lib/config/core.ts';
import { exits } from '../../engine/lib/contract/contract.ts';
import { gitCodeHost } from '../../engine/lib/git-host/git-host.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { ownWork, sendLane, staysHere } from '../../engine/lib/workflow/origin.ts';
import { removeFixtures, setup } from '../fake-github.ts';
import { openLab } from '../lab.ts';

const celetisEntry = resolve(import.meta.dir, '../../engine/celetis');
const boardAdapter = resolve(import.meta.dir, '../../engine/board/adapter.ts');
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

const agentArgs = (...args: string[]) => bunArgs(celetisEntry, ['--agent', 'claude', ...args]);

const press = (project: string, act: 'hold' | 'undefer') => `
  const { celetisAdapter } = await import(${JSON.stringify(boardAdapter)});
  const engine = async () => ({ command: 'celetis', entry: ${JSON.stringify(celetisEntry)} });
  const adapter = await celetisAdapter(${JSON.stringify(project)}, {}, engine);
  await adapter.${act}('1').catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
`;

const warnings = (text: string) => text.split('\n').filter((line) => line.includes('warning:'));

const refusal = 'no-\x1blane';

const refuseLanes = (hooks: string) => {
  mkdirSync(hooks, { recursive: true });
  writeFileSync(
    join(hooks, 'pre-push'),
    `#!/bin/sh\nwhile read -r from new to old; do\n  case "$to" in refs/heads/chore/*) echo '${refusal}' >&2; exit 1 ;; esac\ndone\n`,
    { mode: 0o755 },
  );
};

const openChore = async () => {
  lab = openLab();
  const opened = lab;
  const { fixture, origin, project, celetis, cloud, exec } = opened;
  await opened.createProject('');
  const onComputer = (...args: string[]) => exec(project, process.execPath, ...agentArgs(...args));
  const withGit = (cases: string, env: string[], ...args: string[]) => {
    const bin = join(fixture, 'wrapper');
    mkdirSync(bin);
    writeFileSync(
      join(bin, 'git'),
      `#!/bin/sh\nPATH="\${PATH#*:}"\nexport PATH\ncase " $* " in\n${cases}\nesac\nexec git "$@"\n`,
      { mode: 0o755 },
    );
    const act = ['env', ...env, process.execPath, ...agentArgs(...args)];
    return exec(project, 'sh', '-c', 'PATH="$0:$PATH" exec "$@"', bin, ...act);
  };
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
    onComputer,
    stopHere: () => onComputer('issue', key, 'stopped', note),
    withGit,
    stopWithGit: (cases: string) => withGit(cases, ['CLAUDE_CODE_REMOTE=true'], 'issue', key, 'stopped', note),
    keepLanesHere: async () => {
      appendFileSync(join(project, '.celetis.yaml'), 'pushLanes: false\n');
      await git('commit', '-am', 'keep the lanes');
      await git('push', 'origin', 'main');
      await celetis(project, 'worktree', key);
    },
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

test('an act on a computer pushes the lane before its record', async () => {
  const { stopHere, onComputer, key, remote, branch, tip } = await openLane();
  expect((await onComputer('issue', key, 'state')).code).toBe(0);
  expect(await remote(branch)).toBe('');

  const done = await stopHere();
  expect(done.code, done.stderr).toBe(0);
  expect(warnings(done.stderr)).toEqual([]);
  expect(await remote(branch)).toBe(await tip());
});

test('with pushLanes: false a computer pushes nothing, and a cloud session pushes', async () => {
  const { keepLanesHere, stopHere, stop, view, remote, branch, tip } = await openLane();
  await keepLanesHere();
  const kept = await stopHere();
  expect(kept.code, kept.stderr).toBe(0);
  expect(await view()).toContain('The step stopped.');
  expect(await remote(branch)).toBe('');
  expect((await stop()).code).toBe(0);
  expect(await remote(branch)).toBe(await tip());
});

test('with pushLanes: false an act on a computer has no new warning and no stop', async () => {
  const { project, act, celetis, git, note, store } = await setup('ok', ['chore']);
  writeFileSync(note, 'The step stopped.\n');
  const lane = await celetis('worktree', '1');
  await change(git, lane, 'change.txt');
  writeFileSync(join(lane, 'left.txt'), 'left\n');
  await git('branch', 'feat/1-other');
  appendFileSync(join(project, '.celetis.yaml'), 'pushLanes: false\n');
  renameSync(join(project, '../origin.git'), join(project, '../away.git'));

  const done = await act('stopped', note);
  expect(done.code, done.stderr).toBe(0);
  expect(done.stderr).toBe('');
  expect(store()).toContain('The step stopped.');
});

test('origin is away', async () => {
  const { origin, stopHere, view, remote, branch, tip } = await openLane();
  renameSync(origin, `${origin}.away`);
  const done = await stopHere();
  expect(done.code, done.stderr).toBe(0);
  expect(warnings(done.stderr)).toEqual([`issue: warning: ${staysHere(branch)}`]);
  expect(done.stderr).toContain('does not appear to be a git repository');
  expect(await view()).toContain('The step stopped.');

  renameSync(`${origin}.away`, origin);
  const again = await stopHere();
  expect(again.code, again.stderr).toBe(0);
  expect(warnings(again.stderr)).toEqual([]);
  expect(await remote(branch)).toBe(await tip());
});

test('a hook refuses', async () => {
  const { project, stopHere, view, remote, branch } = await openLane();
  refuseLanes(join(project, '.git/hooks'));
  const done = await stopHere();
  expect(done.code, done.stderr).toBe(0);
  expect(warnings(done.stderr)).toEqual([`issue: warning: ${staysHere(branch)}`]);
  expect(done.stderr).toContain(printable(refusal));
  expect(done.stderr).not.toContain('\x1b');
  expect(await view()).toContain('The step stopped.');
  expect(await remote(branch)).toBe('');
});

test('a hook does not end', async () => {
  const { project, act, celetis, git, note, store } = await setup('ok', ['chore']);
  writeFileSync(note, 'The step stopped.\n');
  await change(git, await celetis('worktree', '1'), 'change.txt');
  const pids = join(project, '../pids');
  mkdirSync(join(project, '.git/hooks'), { recursive: true });
  writeFileSync(join(project, '.git/hooks/pre-push'), `#!/bin/sh\necho $$ >> '${pids}'\nexec sleep 300\n`, {
    mode: 0o755,
  });
  const branch = 'chore/1-change';
  const send = (options: Parameters<typeof sendLane>[3]) =>
    sendLane({ branch, base: null }, (signal) => gitCodeHost(project, signal), project, options);
  try {
    expect(await send({ limit: 1_000 })).toEqual({ kind: 'failed', text: 'the push did not end in 1 s' });
    const stopped = await send({ limit: null, signal: AbortSignal.timeout(1_000) }).catch((error: unknown) => error);
    expect(stopped).toBeInstanceOf(DOMException);

    const started = Date.now();
    const done = await act('stopped', note);
    const seconds = (Date.now() - started) / 1000;
    expect(done.code, done.stderr).toBe(0);
    expect(seconds).toBeGreaterThan(55);
    expect(seconds).toBeLessThan(90);
    expect(done.stderr).toContain(`issue: warning: ${staysHere(branch)}\nthe push did not end in 60 s`);
    expect(store()).toContain('The step stopped.');
  } finally {
    const started = existsSync(pids) ? readFileSync(pids, 'utf8').split('\n').filter(Boolean) : [];
    for (const pid of started)
      try {
        process.kill(Number(pid));
      } catch {}
  }
}, 150_000);

test.each([
  ['Hold landing', 'hold', ['bug'], ['bug', 'hold-landing']],
  ['Bring back', 'undefer', ['bug', 'deferred'], ['bug']],
] as const)(
  'a hook that outlasts the limit of the push does not stop the press %s',
  async (_, act, labels, after) => {
    const { project, celetis, git, store, exec } = await setup('ok', [...labels]);
    await change(git, await celetis('worktree', '1'), 'change.txt');
    mkdirSync(join(project, '.git/hooks'), { recursive: true });
    writeFileSync(join(project, '.git/hooks/pre-push'), '#!/bin/sh\nexec sleep 70\n', { mode: 0o755 });

    const started = Date.now();
    const done = await exec(project, process.execPath, '-e', press(project, act));
    expect(done.code, done.stderr).toBe(0);
    expect((Date.now() - started) / 1000).toBeGreaterThan(55);
    expect(JSON.parse(store()).labels).toEqual([...after]);
  },
  150_000,
);

test.each([
  ['Hold landing', 'hold', ['bug']],
  ['Bring back', 'undefer', ['bug', 'deferred']],
] as const)(
  'a failed press %s names the cause of the exit, not a warning of the lane',
  async (_, act, labels) => {
    const { project, celetis, git, store, exec } = await setup('refuse422', [...labels]);
    const lane = await celetis('worktree', '1');
    await change(git, lane, 'change.txt');
    writeFileSync(join(lane, 'open.txt'), 'open\n');
    mkdirSync(join(project, '.git/hooks'), { recursive: true });
    const hookLines = ['issue: prerequisite: the hook refuses', 'issue: blocked: the hook refuses'];
    writeFileSync(
      join(project, '.git/hooks/pre-push'),
      `#!/bin/sh\n${hookLines.map((line) => `echo '${line}' >&2\n`).join('')}exit 1\n`,
      { mode: 0o755 },
    );

    const direct = await exec(project, process.execPath, ...agentArgs('issue', '1', act));
    expect(direct.code, direct.stderr).toBe(exits.blocked);
    expect(warnings(direct.stderr)).toHaveLength(2);
    for (const line of hookLines) expect(direct.stderr.split('\n')).toContain(line);

    const done = await exec(project, process.execPath, '-e', press(project, act));
    expect(done.code).toBe(1);
    expect(done.stderr).toBe('issue: blocked: #1: the write failed; nothing changed\n');
    expect(JSON.parse(store()).labels).toEqual([...labels]);
  },
  60_000,
);

test.each([
  [
    'a code host',
    () => new CodeHostError('git\x1b failed', 'no\x1b answer', 'failed'),
    'git\x1b failed\nno\x1b answer',
  ],
  ['git', () => new HostError('no\x1b lane', exits.blocked), 'no\x1b lane'],
])('an error of %s is a failed push with a printable text', async (_, thrown, text) => {
  const { project } = await setup('ok', []);
  const codeHostOf = () => ({
    ...gitCodeHost(project),
    repository: async () => {
      throw thrown();
    },
  });
  const push = await sendLane({ branch: 'main', base: null }, codeHostOf, project, { limit: null });
  expect(push).toEqual({ kind: 'failed', text: text.split('\n').map(printable).join('\n') });
});

test('the sentence of the warning shows a branch in its printable form', () => {
  const branch = 'chore/1-a\u{202e}b';
  expect(staysHere(branch)).toStartWith(`cannot push ${printable(branch)} to origin; `);
});

test('a failed write of git is a warning on a computer and exit 6 in a cloud session', async () => {
  const { project, git, stopHere, stop, lane, view, branch, remote } = await openLane();
  expect((await stop()).code).toBe(0);
  const pushed = await remote(branch);
  await change(git, lane, 'next.txt');
  writeFileSync(join(project, '.git/refs/remotes/origin', `${branch}.lock`), '');
  const before = await view();

  const refused = await stop();
  expect(refused.code, refused.stderr).toBe(6);
  expect(refused.stderr).toContain(`cannot push ${branch} to origin; nothing was written`);
  expect(refused.stderr).toContain('.lock');
  expect(await view()).toBe(before);

  const done = await stopHere();
  expect(done.code, done.stderr).toBe(0);
  expect(warnings(done.stderr)).toEqual([`issue: warning: ${staysHere(branch)}`]);
  expect(done.stderr).toContain('.lock');
  expect(await view()).not.toBe(before);
  expect(await remote(branch)).toBe(pushed);
});

test('a failed local read is a warning on a computer', async () => {
  const { key, note, withGit, view, remote, branch } = await openLane();
  const failing = `*' branch --list '*) echo '${refusal}' >&2; exit 1 ;;`;
  const done = await withGit(failing, [], 'issue', key, 'stopped', note);
  expect(done.code, done.stderr).toBe(0);
  expect(warnings(done.stderr)).toEqual([`issue: warning: ${staysHere(`the lane of #${key}`)}`]);
  expect(done.stderr).toContain(printable(refusal));
  expect(done.stderr).not.toContain('\x1b');
  expect(await view()).toContain('The step stopped.');
  expect(await remote(branch)).toBe('');
});

test('own work on origin stops the act on a computer', async () => {
  const opened = await openLane();
  const { stopHere, view, remote, branch, key } = opened;
  expect((await stopHere()).code).toBe(0);
  const newer = await pushFromSecond(opened);
  const before = await view();

  const refused = await stopHere();
  expect(refused.code, refused.stderr).toBe(6);
  expect(refused.stderr).toContain(`worktree ${key}`);
  expect(refused.stderr).toContain(newer);
  expect(await view()).toBe(before);
  expect(await remote(branch)).toBe(newer);
});

test('two lane branches stop no act on a computer', async () => {
  const { git, key, branch, stopHere, view, remote } = await openLane();
  const other = `feat/${key}-\u{202e}other`;
  await git('branch', other);

  const done = await stopHere();
  expect(done.code, done.stderr).toBe(0);
  const branches = `${branch} ${printable(other)}`;
  expect(warnings(done.stderr)).toEqual([`issue: warning: ${staysHere(branches)}`]);
  expect(done.stderr).toContain(`several branches match #${key}: ${branches}; keep one`);
  expect(done.stderr).not.toContain('\u{202e}');
  expect(await view()).toContain('The step stopped.');
  expect(await remote(branch)).toBe('');
});

test('an unfinished move of the base stops no act on a computer', async () => {
  const { celetis, project, git, key, branch, withGit, stopHere, stop, view, remote } = await openChore();
  await git('push', 'origin', 'main:refs/heads/develop');
  const lane = await celetis(project, 'worktree', key);
  await celetis(project, 'issue', key, 'base', 'develop');
  const moved = await withGit(`*' checkout -q --no-track -B '*) echo no-move >&2; exit 1 ;;`, [], 'worktree', key);
  expect(moved.code, moved.stderr).toBe(6);
  await change(git, lane, 'change.txt');
  const before = await view();

  const refused = await stop();
  expect(refused.code, refused.stderr).toBe(3);
  expect(await view()).toBe(before);

  const done = await stopHere();
  expect(done.code, done.stderr).toBe(0);
  expect(warnings(done.stderr)).toEqual([`issue: warning: ${staysHere(branch)}`]);
  expect(done.stderr).toContain(`the move of ${branch} to its base stopped`);
  expect(await view()).toContain('The step stopped.');
  expect(await remote(branch)).toBe('');
});

test('an own rewrite before an act replaces the tip', async () => {
  const { git, lane, stopHere, remote, branch, tip } = await openLane();
  expect((await stopHere()).code).toBe(0);
  const old = await tip();
  await git('-C', lane, 'commit', '--amend', '-m', 'test: amend the change');

  const done = await stopHere();
  expect(done.code, done.stderr).toBe(0);
  expect(warnings(done.stderr)).toEqual([]);
  expect(await tip()).not.toBe(old);
  expect(await remote(branch)).toBe(await tip());
});

test('uncommitted changes on a computer', async () => {
  const { lane, stopHere, remote, branch, tip } = await openLane();
  writeFileSync(join(lane, 'left.txt'), 'left\n');

  const done = await stopHere();
  expect(done.code, done.stderr).toBe(0);
  expect(warnings(done.stderr)).toEqual([
    `issue: warning: ${lane} has uncommitted changes; they stay on this computer`,
  ]);
  expect(await remote(branch)).toBe(await tip());
});

test('a lane with no commit is not pushed', async () => {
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

test('a push of another session before the second push survives', async () => {
  const { clone, git, project, branch, stopWithGit, view, remote } = await openLane();
  await change(git, project, 'base.txt');
  await git('push', 'origin', 'main', `main:refs/heads/${branch}`);
  const second = await clone('second');
  await git('-C', second, 'checkout', branch);
  await change(git, second, 'second.txt');
  const newer = await git('-C', second, 'rev-parse', 'HEAD');
  const before = await view();

  const refused = await stopWithGit(
    `*' push --force-with-lease='*:refs/heads/chore/*) git -C ${second} push -q origin ${branch} ;;`,
  );
  expect(refused.code, refused.stderr).toBe(6);
  expect(refused.stderr).toContain(`cannot push ${branch} to origin; nothing was written`);
  expect(await remote(branch)).toBe(newer);
  expect(await view()).toBe(before);
});

test('two lane branches stop the act', async () => {
  const { git, key, branch, stop, view, remote } = await openLane();
  await git('branch', `feat/${key}-other`);
  const before = await view();

  const refused = await stop();
  expect(refused.code, refused.stderr).toBe(3);
  expect(refused.stderr).toContain(`several branches match #${key}: ${branch} feat/${key}-other; keep one`);
  expect(await remote(branch)).toBe('');
  expect(await view()).toBe(before);
});

test('a failed push with no answer from origin names the failure of the push', async () => {
  const { branch, stopWithGit, view } = await openLane();
  const before = await view();

  const refused = await stopWithGit(
    `*':refs/heads/chore/'*) : > "$0.pushed"; echo no-push >&2; exit 1 ;;\n*' ls-remote '*) if [ -e "$0.pushed" ]; then echo no-answer >&2; exit 1; fi ;;`,
  );
  expect(refused.code, refused.stderr).toBe(6);
  expect(refused.stderr).toContain(`cannot push ${branch} to origin; nothing was written\nno-push`);
  expect(await view()).toBe(before);
});

test('a failed first read writes nothing', async () => {
  const { branch, stopWithGit, view, remote } = await openLane();
  const before = await view();

  const refused = await stopWithGit(`*' ls-remote --heads '*) echo no-answer >&2; exit 1 ;;`);
  expect(refused.code, refused.stderr).toBe(6);
  expect(refused.stderr).toContain(`cannot push ${branch} to origin; nothing was written\nno-answer`);
  expect(await remote(branch)).toBe('');
  expect(await view()).toBe(before);
});

test('a lane whose worktree folder is gone is pushed', async () => {
  const { lane, stop, remote, branch, tip } = await openLane();
  const pushed = await tip();
  rmSync(lane, { recursive: true });

  const done = await stop();
  expect(done.code, done.stderr).toBe(0);
  expect(await remote(branch)).toBe(pushed);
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

const openHeldLane = async () => {
  lab = openLab();
  const opened = lab;
  const { fixture, origin, project, celetis } = opened;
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
  await change(git, lane, 'newer.txt');
  return {
    ...opened,
    landArgs: ['land', key, 'test: add the change'],
    tip: () => git('-C', lane, 'rev-parse', 'HEAD'),
    pushed: () => opened.git(origin, 'rev-parse', `feat/${key}-intent-hold-the-lane`),
    record: () => celetis(project, 'issue', key, 'view', '--latest', '## Held'),
  };
};

test('a cloud landing pushes before a held record', async () => {
  const { cloud, project, landArgs, tip, pushed, record } = await openHeldLane();
  const held = await cloud(project, ...landArgs);
  expect(held.code, held.stderr).toBe(9);
  expect(await pushed()).toBe(await tip());
  expect(await record()).toContain(await tip());
});

test('a landing on a computer pushes before a held record', async () => {
  const { exec, project, landArgs, tip, pushed, record } = await openHeldLane();
  const held = await exec(project, process.execPath, ...agentArgs(...landArgs));
  expect(held.code, held.stderr).toBe(9);
  expect(held.stdout).not.toContain('warning:');
  expect(await pushed()).toBe(await tip());
  expect(await record()).toContain(await tip());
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

test('a landing on a computer that lacks work of origin stops', async () => {
  const opened = await openLane();
  const { onComputer, project, key, stopHere, view, remote, branch } = opened;
  expect((await stopHere()).code).toBe(0);
  await opened.celetis(project, 'issue', key, 'assisted', opened.note);
  const newer = await pushFromSecond(opened);
  const before = await view();
  const base = await remote('main');

  const refused = await onComputer('land', key, 'test: add the change');
  expect(refused.code, refused.stderr).toBe(6);
  expect(refused.stderr).toContain(newer);
  expect(await remote('main')).toBe(base);
  expect(await remote(branch)).toBe(newer);
  expect(await view()).toBe(before);
});

test('a landing with a hook that refuses the lane', async () => {
  const { project, onComputer, cloud, key, remote, branch } = await openLane();
  refuseLanes(join(project, '.git/hooks'));
  const base = await remote('main');

  const refused = await cloud(project, 'land', key, 'test: add the change');
  expect(refused.code, refused.stderr).toBe(6);
  expect(refused.stderr).toContain(printable(refusal));
  expect(await remote('main')).toBe(base);

  const landed = await onComputer('land', key, 'test: add the change');
  expect(landed.code, landed.stderr).toBe(0);
  expect(warnings(landed.stdout)).toEqual([`land: warning: ${staysHere(branch)}`]);
  expect(landed.stdout).toContain(printable(refusal));
  expect(landed.stdout).not.toContain('\x1b');
  expect(await remote('main')).not.toBe(base);
});

test('with pushLanes: false a landing on a computer pushes no lane', async () => {
  const { project, keepLanesHere, onComputer, key, remote } = await openLane();
  await keepLanesHere();
  refuseLanes(join(project, '.git/hooks'));
  const base = await remote('main');

  const landed = await onComputer('land', key, 'test: add the change');
  expect(landed.code, landed.stderr).toBe(0);
  expect(landed.stdout).not.toContain('warning:');
  expect(await remote('main')).not.toBe(base);
});
