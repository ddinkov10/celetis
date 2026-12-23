import { afterEach, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { configSchema } from '../../engine/lib/config/core.ts';
import { bunArgs, run } from '../../engine/lib/process/process.ts';

const checkout = resolve(import.meta.dir, '../..');
const labEntry = join(checkout, 'scripts/herdr-lab.ts');

let fixture = '';
let started: ReturnType<typeof run> | undefined;
let removed = false;

function herdrLab(args: string[], timeout: number) {
  return run(process.execPath, bunArgs(labEntry, args), { cwd: checkout, timeout });
}

function labId(stdout: string): string {
  return stdout.split('\n')[0] ?? '';
}

afterEach(async () => {
  const id = started ? labId((await started).stdout) : '';
  if (id && !removed) {
    const log = join(fixture, 'project/.git/celetis/daemon/daemon.log');
    console.log(existsSync(log) ? readFileSync(log, 'utf8') : `no daemon log at ${log}`);
    const down = await herdrLab(['down', id], 100_000);
    console.log(`down ${id}: exit ${down.code}\n${down.stdout}${down.stderr}`);
  }
  if (fixture) rmSync(fixture, { recursive: true, force: true });
}, 120_000);

test('a landing by the daemon reaches origin and closes the issue', async () => {
  fixture = realpathSync(mkdtempSync(join(tmpdir(), 'celetis-integration-')));
  const origin = join(fixture, 'origin.git');
  const project = join(fixture, 'project');
  const suiteLog = join(fixture, 'suite.log');

  started = herdrLab(['up', '--fixture', fixture], 60_000);
  const up = await started;
  if (up.code !== 0) throw new Error(`up: exit ${up.code}\n${up.stdout}${up.stderr}`);
  const id = labId(up.stdout);
  const { port } = JSON.parse(up.stdout.split('\n')[1] ?? '') as { port: number };

  const inLab = async (cwd: string, command: string, ...args: string[]) => {
    const done = await herdrLab(['run', id, '--cwd', cwd, command, ...args], 60_000);
    if (done.code !== 0)
      throw new Error(`${[command, ...args].join(' ')}: exit ${done.code}\n${done.stdout}\n${done.stderr}`);
    return done.stdout.trim();
  };
  const git = (cwd: string, ...args: string[]) => inLab(cwd, 'git', ...args);
  const celetis = (cwd: string, ...args: string[]) =>
    inLab(cwd, process.execPath, ...bunArgs(join(checkout, 'engine/celetis'), ['--agent', 'claude', ...args]));

  await git(fixture, 'init', '--bare', '-b', 'main', origin);
  await git(fixture, 'clone', origin, project);
  writeFileSync(
    join(project, '.celetis.yaml'),
    [
      'agents: {order: [claude]}',
      `schema: ${configSchema}`,
      'tracker: local',
      'landing: merge',
      'suite: suite.ts',
      `board: {port: ${port}}`,
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(project, 'suite.ts'),
    `import { appendFileSync } from 'node:fs';
appendFileSync(${JSON.stringify(suiteLog)}, \`\${JSON.stringify({ cwd: process.cwd(), ppid: process.ppid })}\\n\`);
`,
  );
  writeFileSync(join(project, '.gitignore'), '.celetis/\n.claude/\n');
  await git(project, 'add', '.');
  await git(project, 'commit', '-m', 'base');
  await git(project, 'push', 'origin', 'HEAD:main');
  await git(project, 'remote', 'set-head', 'origin', 'main');
  const base = await git(project, 'rev-parse', 'HEAD');

  const intent = join(fixture, 'intent.md');
  writeFileSync(intent, '# Intent: add a change\n');
  const key = (await celetis(project, 'issue', 'create', intent)).replace('local:', '');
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
  const down = await herdrLab(['down', id], 100_000);
  removed = down.code === 0;
  expect(down.code, down.stdout + down.stderr).toBe(0);
});
