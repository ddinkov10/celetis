import { afterEach, expect, test } from 'bun:test';
import { appendFileSync, chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { removeFixtures, setup } from '../fake-github.ts';
import { openLab } from '../lab.ts';

let lab: ReturnType<typeof openLab> | undefined;

afterEach(async () => {
  removeFixtures();
  await lab?.close();
  lab = undefined;
}, 120_000);

test('a landing by the daemon reaches origin and closes the issue', async () => {
  lab = openLab();
  const { fixture, origin, project, git, celetis } = lab;
  const suiteLog = join(fixture, 'suite.log');

  await lab.createProject(
    `import { appendFileSync } from 'node:fs';
appendFileSync(${JSON.stringify(suiteLog)}, \`\${JSON.stringify({ cwd: process.cwd(), ppid: process.ppid })}\\n\`);
`,
  );
  const base = await git(project, 'rev-parse', 'HEAD');

  const key = await lab.createIssue('add a change');
  await celetis(project, 'issue', key, 'route', 'chore');
  const lane = await celetis(project, 'worktree', key);
  writeFileSync(join(lane, 'change.txt'), 'change\n');
  await git(lane, 'add', 'change.txt');
  await git(lane, 'commit', '-m', 'test: add the change');

  const daemonPid = Number(/daemon: started PID (\d+)/.exec(await celetis(project, 'daemon', 'start'))?.[1]);
  await celetis(project, 'land', key, 'test: add the change');

  const suiteRuns = readFileSync(suiteLog, 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as unknown);
  const originLog = (await git(origin, 'log', '--format=%H%x09%P%x09%s', 'main'))
    .split('\n')
    .map((line) => line.split('\t'));
  const commit = originLog[0]?.[0] ?? '';
  const changedPaths = await git(origin, 'diff', '--name-status', base, 'main');
  const issue = JSON.parse(await celetis(project, 'issue', key, 'view')) as {
    state: string;
    history: { kind: string; body?: string }[];
  };
  const comments = issue.history.flatMap((entry) => (entry.kind === 'comment' ? [entry.body] : []));

  expect(suiteRuns).toEqual([{ cwd: lane, ppid: daemonPid }]);
  expect(originLog).toEqual([
    [commit, base, `test: add the change (#${key})`],
    [base, '', 'base'],
  ]);
  expect(changedPaths).toBe('A\tchange.txt');
  expect(await git(project, 'rev-parse', 'HEAD')).toBe(commit);
  expect(issue.state).toBe('closed');
  expect(comments).toContain(`Landed on main in ${commit}.`);
  expect(await git(project, 'branch', '--list', 'chore/*')).toBe('');
  expect(existsSync(lane)).toBe(false);

  await celetis(project, 'daemon', 'stop');
  const down = await lab.down();
  expect(down.code, down.stdout + down.stderr).toBe(0);
});

const chore = async (title: string) => {
  lab = openLab();
  const { project, celetis } = lab;
  await lab.createProject('');
  const key = await lab.createIssue(title);
  await celetis(project, 'issue', key, 'route', 'chore');
  const lane = await celetis(project, 'worktree', key);
  writeFileSync(join(lane, 'change.txt'), 'change\n');
  await lab.git(lane, 'add', 'change.txt');
  await lab.git(lane, 'commit', '-m', 'test: add the change');
  return { lab, key, lane };
};

const view = async (project: string, key: string) =>
  JSON.parse(await (lab as NonNullable<typeof lab>).celetis(project, 'issue', key, 'view')) as {
    state: string;
    history: { kind: string; body?: string }[];
  };

test('a lane with no net change does not land', async () => {
  const { lab, key, lane } = await chore('revert the change');
  const { origin, project, git, celetis } = lab;
  await git(lane, 'revert', '--no-edit', 'HEAD');
  const branch = await git(lane, 'branch', '--show-current');
  const base = await git(origin, 'rev-parse', 'main');

  await expect(celetis(project, 'land', key, 'test: add the change')).rejects.toThrow(
    new RegExp(
      `exit 4\\n[\\s\\S]*land: repair: ${branch} has no net change against main; commit the change or discard #${key}`,
    ),
  );

  const issue = await view(project, key);
  expect(issue.state).toBe('open');
  expect(issue.history.filter((entry) => entry.body?.startsWith('Landed on'))).toEqual([]);
  expect(existsSync(lane)).toBe(true);
  expect(await git(origin, 'rev-parse', 'main')).toBe(base);
});

test('a main checkout on a prototype branch stops the landing', async () => {
  const { lab, key } = await chore('keep a prototype in the main checkout');
  const { origin, project, git, celetis } = lab;
  await git(project, 'checkout', '-b', `prototype/${key}-x`);
  const base = await git(origin, 'rev-parse', 'main');

  await expect(celetis(project, 'land', key, 'test: add the change')).rejects.toThrow(
    new RegExp(`exit 6\\n[\\s\\S]*land: blocked: switch the main checkout off prototype/${key}-x first`),
  );
  expect(await git(origin, 'rev-parse', 'main')).toBe(base);
  expect((await view(project, key)).state).toBe('open');

  await git(project, 'checkout', 'main');
  await celetis(project, 'land', key, 'test: add the change');
  expect((await view(project, key)).state).toBe('closed');
});

test('a push that origin accepts and does not answer lands', async () => {
  const { lab, key } = await chore('lose the answer of the push');
  const { fixture, origin, project, git, celetis } = lab;
  const once = join(fixture, 'once');
  const hook = join(origin, 'hooks/reference-transaction');
  writeFileSync(
    hook,
    `#!/bin/sh
[ "$1" = committed ] || exit 0
while read o n r; do [ "$r" = refs/heads/main ] && [ ! -e "${once}" ] && { : > "${once}"; kill -9 $PPID; }; done
exit 0
`,
  );
  chmodSync(hook, 0o755);

  await celetis(project, 'land', key, 'test: add the change');

  expect(existsSync(once)).toBe(true);
  expect((await view(project, key)).state).toBe('closed');
  expect(await git(origin, 'log', '-1', '--format=%s', 'main')).toBe(`test: add the change (#${key})`);
  expect(await git(project, 'rev-parse', 'HEAD')).toBe(await git(origin, 'rev-parse', 'main'));
});

const openPrLane = async () => {
  const { project, git, celetis } = await setup('ok', ['chore'], 'A change.', { landing: 'pr' });
  appendFileSync(join(project, '.celetis.yaml'), 'pushLanes: false\n');
  await git('commit', '-am', 'test: keep the lanes');
  await git('push', 'origin', 'main');
  const branch = 'chore/1-change';
  const lane = await celetis('worktree', '1');
  const commit = async (cwd: string, file: string, ...flags: string[]) => {
    writeFileSync(join(cwd, file), 'change\n');
    await git('-C', cwd, 'add', file);
    await git('-C', cwd, 'commit', ...flags, '-m', `test: add ${file}`);
    return git('-C', cwd, 'rev-parse', 'HEAD');
  };
  const other = async () => {
    const path = join(project, '../other');
    await git('clone', join(project, '../origin.git'), path);
    await git('-C', path, 'config', 'user.name', 'other');
    await git('-C', path, 'config', 'user.email', 'other@example.com');
    await git('-C', path, 'checkout', '-B', branch, `origin/${branch}`).catch(() =>
      git('-C', path, 'checkout', '-b', branch),
    );
    const tip = await commit(path, 'other.txt');
    await git('-C', path, 'push', 'origin', branch);
    return { path, tip };
  };
  return {
    git,
    lane,
    branch,
    commit,
    other,
    remote: () => git('-C', join(project, '../origin.git'), 'rev-parse', `refs/heads/${branch}`),
    // The fake `gh` opens no PR, so a landing whose push arrived stops at the PR.
    land: () =>
      celetis('land', '1', 'test: add the change').then(
        () => '',
        (error: Error) => error.message,
      ),
  };
};

test('a pr landing after an own rewrite', async () => {
  const { git, lane, branch, commit, other, remote, land } = await openPrLane();
  await commit(lane, 'one.txt');
  await git('-C', lane, 'push', 'origin', branch);
  const amended = await commit(lane, 'two.txt', '--amend');
  expect(await land()).toContain(`cannot open the PR of ${branch}`);
  expect(await remote()).toBe(amended);

  const { tip } = await other();
  await commit(lane, 'three.txt', '--amend');
  expect(await land()).toContain(`cannot push ${branch} to origin`);
  expect(await remote()).toBe(tip);
});

test('a pr landing keeps a commit of another machine that no fetch recorded', async () => {
  const { git, lane, branch, commit, other, remote, land } = await openPrLane();
  const { path } = await other();
  await git('-C', lane, 'pull', '--ff-only', path, branch);
  const pushed = await commit(lane, 'one.txt');
  expect(await land()).toContain(`cannot open the PR of ${branch}`);
  expect(await remote()).toBe(pushed);

  await git('-C', lane, 'reset', '--hard', 'main');
  await commit(lane, 'two.txt');
  expect(await land()).toContain(`cannot push ${branch} to origin`);
  expect(await remote()).toBe(pushed);
});
