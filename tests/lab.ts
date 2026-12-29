import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { configSchema } from '../engine/lib/config/core.ts';
import { bunArgs, childEnv, run } from '../engine/lib/process/process.ts';

const checkout = resolve(import.meta.dir, '..');
const labEntry = join(checkout, 'scripts/herdr-lab.ts');

function herdrLab(args: string[], timeout: number) {
  return run(process.execPath, bunArgs(labEntry, args), { cwd: checkout, timeout });
}

function labId(stdout: string): string {
  return stdout.split('\n')[0] ?? '';
}

export function openLab({
  herdr = true,
  env = {},
  claude,
  celetis: engine = false,
}: {
  herdr?: boolean;
  env?: Record<string, string>;
  claude?: string;
  celetis?: boolean;
} = {}) {
  const fixture = realpathSync(mkdtempSync(join(tmpdir(), 'celetis-test-')));
  const origin = join(fixture, 'origin.git');
  const project = join(fixture, 'project');
  let removed = false;

  mkdirSync(join(fixture, 'bin'));
  writeFileSync(join(fixture, 'bin/gh'), '#!/bin/sh\necho "gh: the lab has no GitHub" >&2\nexit 1\n', { mode: 0o755 });
  if (claude) writeFileSync(join(fixture, 'bin/claude'), claude, { mode: 0o755 });
  if (engine) {
    const words = [process.execPath, ...bunArgs(join(checkout, 'engine/celetis'), [])];
    writeFileSync(
      join(fixture, 'bin/celetis'),
      `#!/bin/sh\nexec ${words.map((word) => `'${word}'`).join(' ')} "$@"\n`,
      { mode: 0o755 },
    );
    if (process.platform === 'win32')
      writeFileSync(
        join(fixture, 'bin/celetis.cmd'),
        `@echo off\r\n${words.map((word) => `"${word}"`).join(' ')} %*\r\n`,
      );
  }
  const hostFlag = process.env.CLAUDE_CODE_REMOTE === 'true' ? ['--host', 'claude'] : [];
  const started = herdrLab(
    [
      'up',
      '--fixture',
      fixture,
      ...hostFlag,
      ...(herdr ? [] : ['--no-herdr']),
      ...Object.entries(env).flatMap(([name, value]) => ['--env', `${name}=${value}`]),
    ],
    60_000,
  );

  const ready = async () => {
    const up = await started;
    if (up.code !== 0) throw new Error(`up: exit ${up.code}\n${up.stdout}${up.stderr}`);
    return up.stdout;
  };
  const exec = async (cwd: string, command: string, ...args: string[]) => {
    const id = labId(await ready());
    return herdrLab(['run', id, '--cwd', cwd, command, ...args], 60_000);
  };
  const start = async (cwd: string, command: string, ...args: string[]) => {
    const id = labId(await ready());
    const child = Bun.spawn([process.execPath, ...bunArgs(labEntry, ['run', id, '--cwd', cwd, command, ...args])], {
      cwd: checkout,
      env: childEnv(),
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const done = Promise.all([child.exited, child.stdout.text(), child.stderr.text()]).then(
      ([code, stdout, stderr]) => ({ code, output: `${stdout}${stderr}` }),
    );
    return { done, stop: () => child.kill('SIGTERM') };
  };
  const inLab = async (cwd: string, command: string, ...args: string[]) => {
    const done = await exec(cwd, command, ...args);
    if (done.code !== 0)
      throw new Error(`${[command, ...args].join(' ')}: exit ${done.code}\n${done.stdout}\n${done.stderr}`);
    return done.stdout.trim();
  };
  const git = (cwd: string, ...args: string[]) => inLab(cwd, 'git', ...args);
  const celetisArgs = (args: string[]) => bunArgs(join(checkout, 'engine/celetis'), ['--agent', 'claude', ...args]);
  const celetis = (cwd: string, ...args: string[]) => inLab(cwd, process.execPath, ...celetisArgs(args));
  const cloud = (cwd: string, ...args: string[]) =>
    exec(cwd, 'env', 'CLAUDE_CODE_REMOTE=true', process.execPath, ...celetisArgs(args));
  const clone = async (name: string, ...flags: string[]) => {
    const path = join(fixture, name);
    await git(fixture, 'clone', ...flags, `file://${origin}`, path);
    return path;
  };

  const down = async () => {
    const done = await herdrLab(['down', labId((await started).stdout)], 100_000);
    removed = done.code === 0;
    return done;
  };

  const createProject = async (suite: string) => {
    const { port } = JSON.parse((await ready()).split('\n')[1] ?? '') as { port: number };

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
    writeFileSync(join(project, 'suite.ts'), suite);
    writeFileSync(join(project, '.gitignore'), '.celetis/\n.claude/\n');
    await git(project, 'add', '.');
    await git(project, 'commit', '-m', 'base');
    await git(project, 'push', 'origin', 'HEAD:main');
    await git(project, 'remote', 'set-head', 'origin', 'main');
  };

  const createIssue = async (title: string) => {
    const intent = join(fixture, 'intent.md');
    writeFileSync(intent, `# Intent: ${title}\n`);
    return (await celetis(project, 'issue', 'create', intent)).replace('local:', '');
  };

  const close = async () => {
    const id = labId((await started).stdout);
    if (id && !removed) {
      const log = join(fixture, 'project/.git/celetis/daemon/daemon.log');
      console.log(existsSync(log) ? readFileSync(log, 'utf8') : `no daemon log at ${log}`);
      const done = await down();
      console.log(`down ${id}: exit ${done.code}\n${done.stdout}${done.stderr}`);
    }
    rmSync(fixture, { recursive: true, force: true });
  };

  return {
    fixture,
    origin,
    project,
    exec,
    start,
    inLab,
    git,
    celetis,
    cloud,
    clone,
    createProject,
    createIssue,
    down,
    close,
  };
}
