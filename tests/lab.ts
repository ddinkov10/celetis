import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { configSchema } from '../engine/lib/config/core.ts';
import { bunArgs, run } from '../engine/lib/process/process.ts';

const checkout = resolve(import.meta.dir, '..');
const labEntry = join(checkout, 'scripts/herdr-lab.ts');

function herdrLab(args: string[], timeout: number) {
  return run(process.execPath, bunArgs(labEntry, args), { cwd: checkout, timeout });
}

function labId(stdout: string): string {
  return stdout.split('\n')[0] ?? '';
}

export function openLab() {
  const fixture = realpathSync(mkdtempSync(join(tmpdir(), 'celetis-test-')));
  const origin = join(fixture, 'origin.git');
  const project = join(fixture, 'project');
  let removed = false;

  mkdirSync(join(fixture, 'bin'));
  writeFileSync(join(fixture, 'bin/gh'), '#!/bin/sh\necho "gh: the lab has no GitHub" >&2\nexit 1\n', { mode: 0o755 });
  const hostFlag = process.env.CLAUDE_CODE_REMOTE === 'true' ? ['--host', 'claude'] : [];
  const started = herdrLab(['up', '--fixture', fixture, ...hostFlag], 60_000);

  const exec = async (cwd: string, command: string, ...args: string[]) => {
    const id = labId((await started).stdout);
    return herdrLab(['run', id, '--cwd', cwd, command, ...args], 60_000);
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
    const up = await started;
    if (up.code !== 0) throw new Error(`up: exit ${up.code}\n${up.stdout}${up.stderr}`);
    const { port } = JSON.parse(up.stdout.split('\n')[1] ?? '') as { port: number };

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

  return { fixture, origin, project, exec, inLab, git, celetis, cloud, clone, createProject, createIssue, down, close };
}
