import { afterEach, expect, test } from 'bun:test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openLab } from '../lab.ts';

let lab: ReturnType<typeof openLab> | undefined;

afterEach(() => lab?.close(), 120_000);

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
