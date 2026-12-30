import { expect } from 'bun:test';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { RunFailure, stages } from '../engine/lib/chief/duty.ts';
import { bunArgs } from '../engine/lib/process/process.ts';
import { openLab } from './lab.ts';

export const checkout = resolve(import.meta.dir, '..');

// The app name, the transcript row, and the plugin ID come from their readers in `engine/`, not from the real program.
const fakeHost = String.raw`
const { appendFileSync, existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { join } = require('node:path');
const [plugin, ...args] = process.argv.slice(2);
if (args[0] === '--version') {
  console.log('2.1.358 (Claude Code)');
  process.exit(0);
}
if (args.join(' ') === 'plugin list --json') {
  console.log(JSON.stringify([{ id: 'celetis@celetis', scope: 'user', enabled: true, installPath: plugin }]));
  process.exit(0);
}
const hosts = join(__dirname, 'hosts');
mkdirSync(hosts, { recursive: true });
const value = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
const prompt = args.at(-1);
const resumed = value('--resume');
const session = resumed ?? value('--session-id');
const roleFile = join(hosts, session + '.role');
const role = resumed
  ? readFileSync(roleFile, 'utf8')
  : prompt === '/celetis:chief'
    ? 'chief'
    : prompt === '/celetis:coordinate'
      ? 'coordinator'
      : 'run-' + / #(.+)$/.exec(prompt)[1];
writeFileSync(roleFile, role);
const at = (name) => join(hosts, role + '.' + name);
writeFileSync(at('in'), '');
writeFileSync(at('args'), JSON.stringify(args));
appendFileSync(at('spawns'), session + ' ' + process.pid + ' ' + process.env.HC_TERMINAL_ID + '\n');
const project = join(process.env.HOME, '.claude', 'projects', 'fake');
mkdirSync(project, { recursive: true });
if (!existsSync(at('unsaved')))
  writeFileSync(
    join(project, session + '.jsonl'),
    JSON.stringify({ sessionId: session, type: 'user', cwd: process.cwd(), timestamp: new Date().toISOString() }) + '\n',
  );
const report = (state) => process.stdout.write('\x1b]7501;state=' + state + ':app=claude-code\x1b\\');
process.stdin.setRawMode(true);
process.stdin.on('data', (chunk) => appendFileSync(at('in'), chunk));
report('working');
setTimeout(() => report('idle'), 1500);
setInterval(() => {
  let command;
  try {
    command = JSON.parse(readFileSync(at('do'), 'utf8'));
  } catch {
    return;
  }
  unlinkSync(at('do'));
  if (command.print !== undefined) process.stdout.write(command.print + '\r\n');
  if (command.state !== undefined) report(command.state);
  if (command.hook !== undefined) {
    const { hooks } = JSON.parse(readFileSync(value('--settings'), 'utf8'));
    const hook = hooks[command.hook.hook_event_name][0].hooks[0];
    const input = JSON.stringify({ session_id: session, cwd: process.cwd(), ...command.hook });
    const { status, stderr } = spawnSync(hook.command, hook.args, { input, encoding: 'utf8' });
    if (status !== 0) writeFileSync(at('hook-error'), status + ' ' + stderr);
  }
  if (command.exit !== undefined) process.exit(command.exit);
  appendFileSync(at('done'), '.');
}, 20);
`;

const claude = `#!/bin/sh
exec '${process.execPath}' "$(dirname "$0")/../fake-host.cjs" '${join(checkout, 'plugins/celetis')}' "$@"
`;

let lab: ReturnType<typeof openLab> | undefined;

export const closeLab = async () => {
  // A live daemon starts a new hc core while `down` stops the lab, so `down` keeps the lab.
  await lab?.celetis(lab.project, 'daemon', 'stop').catch(() => {});
  await lab?.close();
  lab = undefined;
};

export const until = async <T>(what: string, read: () => T | Promise<T>): Promise<NonNullable<T>> => {
  const end = Date.now() + 60_000;
  for (;;) {
    const value = await read();
    if (value) return value as NonNullable<T>;
    if (Date.now() > end) throw new Error(`no ${what} in 60 seconds`);
    await Bun.sleep(200);
  }
};

export const readText = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : '');

type Status = {
  runs: {
    issue: string;
    terminal?: string | null;
    state?: string;
    attention?: { state: string; changedMs: number } | null;
  }[];
};
type ChiefStatus = {
  chief: boolean;
  coordinator: boolean;
  entries: { id: number; sender: string }[];
  stage: (typeof stages)[number];
  opens: number;
  auto: 'on' | 'off' | 'stopping';
  together: boolean;
  failures: RunFailure[];
  resume: { possible: boolean; why: string | null };
  errand: string[] | null;
};
export type Kind = 'chief' | 'coordinator';

export const open = async (
  autoLanes = '[]',
  prepare?: (lab: ReturnType<typeof openLab>) => Promise<{ config: string; env: string[] }>,
) => {
  lab = openLab({ claude });
  const opened = lab;
  const { fixture, project, git, celetis, exec, inLab } = opened;
  writeFileSync(join(fixture, 'fake-host.cjs'), fakeHost);
  await opened.createProject('');
  const added = await prepare?.(opened);
  writeFileSync(join(project, '.gitignore'), '.celetis/\n');
  await git(project, 'commit', '-am', 'track the settings');
  await celetis(
    project,
    'setup',
    'write',
    '--tracker',
    'local',
    '--hosts',
    'claude',
    '--landing',
    'merge',
    '--suite',
    'suite.ts',
  );
  writeFileSync(
    join(project, '.celetis.yaml'),
    `${readFileSync(join(project, '.celetis.yaml'), 'utf8')}maxAgents: 5\nautoLanes: ${autoLanes}\n${added?.config ?? ''}`,
  );
  await git(project, 'add', '-A');
  await git(project, 'commit', '-m', 'configure');
  await git(project, 'push', 'origin', 'main');

  const engine = (args: string[]) => bunArgs(join(checkout, 'engine/celetis'), ['--agent', 'claude', ...args]);
  const startDaemon = () =>
    inLab(project, 'env', ...(added?.env ?? []), process.execPath, ...engine(['daemon', 'start']));
  await startDaemon();

  const cli = (...args: string[]) => exec(project, process.execPath, ...engine(args));
  const record = (kind: Kind) =>
    JSON.parse(readText(join(project, `.git/celetis/daemon/${kind}.json`)) || 'null') as {
      terminal: string;
      token: string;
      barrier: { pid: number; start: string };
      session: string | null;
      mode?: string;
      errand?: true;
      usage?: { id: string; sessionId: string | null };
    } | null;
  const as = (kind: Kind, ...args: string[]) => {
    const variable = kind === 'chief' ? 'CELETIS_CHIEF' : 'CELETIS_COORDINATOR';
    return exec(project, 'env', `${variable}=${record(kind)?.token}`, process.execPath, ...engine(args));
  };
  const done = async (kind: Kind, ...args: string[]) => {
    const result = await as(kind, ...args);
    expect(result.code, `${args.join(' ')}: ${result.stdout}${result.stderr}`).toBe(0);
    return result.stdout.trim();
  };
  const status = async () => JSON.parse(await celetis(project, 'coordinator', 'status')) as Status;
  const chiefStatus = async () => JSON.parse(await celetis(project, 'chief', 'status')) as ChiefStatus;
  const file = (name: string, content: string) => {
    const path = join(fixture, name);
    writeFileSync(path, content);
    return path;
  };

  const host = (role: string, name: string) => join(fixture, 'hosts', `${role}.${name}`);
  const input = (role: string) => readText(host(role, 'in'));
  const spawns = (role: string) => readText(host(role, 'spawns')).split('\n').filter(Boolean);
  const tell = async (
    role: string,
    command: { print?: string; state?: string; exit?: number; hook?: Record<string, unknown> },
  ) => {
    const before = readText(host(role, 'done')).length;
    writeFileSync(`${host(role, 'do')}.new`, JSON.stringify(command));
    renameSync(`${host(role, 'do')}.new`, host(role, 'do'));
    if (command.exit === undefined)
      await until(`the fake host ${role} to act`, () => readText(host(role, 'done')).length > before);
  };
  const terminalOf = (role: string) => spawns(role).at(-1)?.split(' ')[2] ?? '';
  const hc = (...args: string[]) => inLab(project, 'hc', ...args);
  // hc can answer "was removed" to the kill that ends the terminal.
  const kill = (terminal: string) =>
    hc('kill', terminal).catch((error: Error) => {
      if (!error.message.includes('was removed')) throw error;
    });
  const seen = async (terminal: string) =>
    JSON.parse(await hc('get', terminal, '--json')) as { status?: { app?: string; state?: string } };

  return {
    lab: opened,
    fixture,
    project,
    celetis,
    startDaemon,
    git,
    cli,
    as,
    done,
    record,
    status,
    chiefStatus,
    file,
    host,
    input,
    spawns,
    tell,
    terminalOf,
    hc,
    kill,
    seen,
  };
};

export type World = Awaited<ReturnType<typeof open>>;

export const atClaude = (w: World, terminal: string) =>
  until('claude status', async () => (await w.seen(terminal)).status?.app === 'claude-code');

export const openChief = async (w: World) => {
  const opened = await w.cli('chief');
  expect(opened.code, opened.stderr).toBe(0);
  for (const kind of ['coordinator', 'chief'] as const) await atClaude(w, w.record(kind)?.terminal ?? '');
};

export const decisions = (w: World) =>
  JSON.parse(readText(join(w.project, '.git/celetis/daemon/decisions.json')) || '{"entries":[],"answers":[]}') as {
    entries: { id: number; issue: string | null; sender: string }[];
    answers: { issue: string; authority: string; coordinator: { pid: number } }[];
  };

export const runView = async (w: World, key: string) =>
  (await w.status()).runs.find((run) => run.issue === key && run.terminal);

export const waiting = (w: World, key: string) =>
  until(`a waiting run of #${key}`, async () => (await runView(w, key))?.state === 'waiting');

export const createWork = async (w: World) => {
  const key = await w.lab.createIssue(`work ${Math.random().toString(36).slice(2)}`);
  await w.celetis(w.project, 'issue', key, 'route', 'chore');
  const lane = await w.celetis(w.project, 'worktree', key);
  writeFileSync(join(lane, 'change.txt'), 'change\n');
  await w.git(lane, 'add', 'change.txt');
  await w.git(lane, 'commit', '-m', 'test: add the change');
  return key;
};

export const startRun = async (w: World, key: string) => {
  const before = w.spawns(`run-${key}`).length;
  await w.celetis(w.project, 'run', key);
  await until('a new run host', () => w.spawns(`run-${key}`).length > before);
  await waiting(w, key);
};

export const chores = '[chore]\ngates:\n  chore: auto';

export const newIssue = async (w: World) => {
  const key = await w.lab.createIssue('bump a pin');
  await w.celetis(w.project, 'issue', key, 'route', 'chore');
  return key;
};

export const failingIssue = async (w: World) => {
  const key = await newIssue(w);
  mkdirSync(join(w.fixture, 'hosts'), { recursive: true });
  writeFileSync(w.host(`run-${key}`, 'unsaved'), '');
  return key;
};

export const finishedEpic = async (w: World) => {
  const issue = (...args: string[]) => w.celetis(w.project, 'issue', ...args);
  const epic = await w.lab.createIssue('several features');
  await issue(epic, 'route', 'feature');
  const child = await w.lab.createIssue('one feature');
  await issue(epic, 'link', child);
  await issue(child, 'wontfix', w.file('reason.md', 'Not needed.\n'));
  const declaration = '{"mode":"independent","rationale":"Each child stands alone."}';
  const body = `# Several features\n\n## Epic acceptance\n\n\`\`\`json\n${declaration}\n\`\`\`\n`;
  await issue(epic, 'epic', w.file('epic.md', body));
  return epic;
};

export const hasChiefHeader = (w: World, key: string) => {
  const args = JSON.parse(readText(w.host(`run-${key}`, 'args'))) as string[];
  expect(args[args.indexOf('--disallowedTools') + 1]).toBe('AskUserQuestion');
  expect(args[args.indexOf('--append-system-prompt') + 1]).toContain('- chief: yes');
  return args;
};
