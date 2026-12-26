import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, realpathSync } from 'node:fs';
import { lstat, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createConnection } from 'node:net';
import { constants, userInfo } from 'node:os';
import { join, resolve as resolvePath, sep } from 'node:path';
import { bunArgs, childEnv, run } from '../engine/lib/process/process.ts';
import {
  createJob,
  type Job,
  joinJob,
  makePrivateFolder,
  openJob,
  privateFolderProblem,
  terminateWindowsProcess,
  windowsProcess,
} from '../engine/lib/process/windows.ts';
import { privateMode } from '../engine/lib/state/state.ts';
import { closeTerminal, type Exec, listTerminals } from '../engine/lib/terminal/terminal.ts';
import { type ControlAnswer, controlNames, judgeControl } from './lab/control.ts';
import {
  addSeed,
  checkFixture,
  freePort,
  type LabOptions,
  type LabRecord,
  labEnvironment,
  linkPrograms,
  makeFixtureHome,
  parseUp,
  pathRefusal,
  quoted,
  readLab,
  readSeeds,
  realPrograms,
  rootOf,
  writeLab,
} from './lab/environment.ts';
import {
  descendants,
  endWindowsTree,
  environmentOf,
  jobName,
  labProcesses,
  processTable,
  token,
} from './lab/processes.ts';
import { compareRealState, readRealState } from './lab/real-state.ts';

const usage =
  'usage: herdr-lab.ts up --fixture <folder> [--bin <folder>]... [--env <key>=<value>]... [--host claude] [--no-herdr] | run <id> [--cwd <folder>] <command> [<argument>...] | seed <id> <repository> | clean <id> | down <id>';
const timeout = 30_000;
const windows = process.platform === 'win32';

type LabId = string & { readonly lab: unique symbol };

function labId(value: string): LabId | null {
  return /^celetis-lab-[0-9a-f]{6}$/.test(value) ? (value as LabId) : null;
}

function corePipe(session: string): string {
  return `\\\\.\\pipe\\herdr-core-${userInfo().username}-${session}.sock`;
}

function labSocket(id: LabId): string {
  return windows ? corePipe(id) : `${rootOf(id)}/run/herdr-core/${id}.sock`;
}

async function checkRoot(id: LabId): Promise<'missing' | 'ok' | 'unsafe'> {
  try {
    const root = rootOf(id);
    const stat = await lstat(root);
    if (!stat.isDirectory() || !privateMode(stat)) return 'unsafe';
    return windows && privateFolderProblem(root) !== null ? 'unsafe' : 'ok';
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT' ? 'missing' : 'unsafe';
  }
}

function inLab(): boolean {
  return process.env.HC_SESSION?.startsWith('celetis-lab-') ?? false;
}

function firstLine(text: string): string {
  return text.trim().split('\n')[0] ?? '';
}

function answers(socket: string): Promise<boolean> {
  return new Promise((resolve) => {
    const connection = createConnection({ path: socket });
    const done = (ok: boolean) => {
      clearTimeout(timer);
      connection.destroy();
      resolve(ok);
    };
    const timer = setTimeout(() => done(false), 1000);
    connection.once('connect', () => done(true));
    connection.once('error', () => done(false));
  });
}

function realSocket(env: NodeJS.ProcessEnv): string {
  if (env.HC_SOCKET) return env.HC_SOCKET;
  if (env.HC_TERMINAL_SOCKET) return env.HC_TERMINAL_SOCKET;
  const session = env.HC_SESSION || 'default';
  if (windows) return corePipe(session);
  if (env.XDG_RUNTIME_DIR) return `${env.XDG_RUNTIME_DIR}/herdr-core/${session}.sock`;
  return `${env.XDG_STATE_HOME || `${env.HOME}/.local/state`}/herdr-core/${session}/${session}.sock`;
}

async function signal(
  pid: number,
  name: 'SIGTERM' | 'SIGKILL',
  owned: (args: string, environment: string) => boolean,
): Promise<boolean> {
  const env = { ...process.env, LC_ALL: 'C' };
  const args = await run('ps', ['-ww', '-o', 'command=', '-p', String(pid)], { env });
  const full = await run('ps', ['eww', '-o', 'command=', '-p', String(pid)], { env });
  if (args.code !== 0 || full.code !== 0) return false;
  const argv = args.stdout.trim();
  const environment = environmentOf(full.stdout.trim(), argv);
  if (environment === null || !owned(argv, environment)) return false;
  try {
    process.kill(pid, name);
    console.log(`herdr-lab: ${name} ${pid} ${argv}`);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error;
    return false;
  }
}

async function sweep(id: LabId, signalled: Set<number>): Promise<string[]> {
  const lab = token(id);
  const owned = (_args: string, environment: string) => lab.test(environment);
  const first = new Map<number, number>();
  const killed = new Set<number>();
  const start = Date.now();
  for (;;) {
    const rows = labProcesses(await processTable(), id);
    // The macOS core runs as a launchd job without the lab environment, so only its socket shows it.
    const core = await answers(labSocket(id));
    if (!rows.length && !core) return [];
    if (Date.now() - start >= 90_000)
      return [
        ...(rows.length ? [`processes ${rows.map((row) => row.pid).join(' ')} still run`] : []),
        ...(core ? [`a core still answers at ${labSocket(id)}`] : []),
      ];
    for (const { pid } of rows) {
      const since = first.get(pid);
      if (since === undefined) {
        first.set(pid, Date.now());
        if (!signalled.has(pid)) await signal(pid, 'SIGTERM', owned);
      } else if (!killed.has(pid) && Date.now() - since >= 10_000) {
        killed.add(pid);
        await signal(pid, 'SIGKILL', owned);
      }
    }
    await Bun.sleep(500);
  }
}

async function realReads(id: LabId): Promise<string[]> {
  const problems: string[] = [];
  const socket = realSocket(process.env);
  if (!(await answers(socket))) console.log(`herdr-lab: skipped the real hc ls: no core answers at ${socket}`);
  else {
    const list = await run('hc', ['ls', '--json'], { env: process.env, timeout });
    if (list.code !== 0) console.log(`herdr-lab: skipped the real hc ls: exit ${list.code}: ${firstLine(list.stderr)}`);
    else if (list.stdout.includes(id)) problems.push(`the real hc ls holds ${id}`);
    else {
      const terminals = (JSON.parse(list.stdout) as { terminals: unknown[] }).terminals.length;
      console.log(`herdr-lab: real hc ls: ${terminals} terminals, no lab text`);
    }
  }
  const spaces = await run('herdr-app', ['ls'], { env: process.env, timeout });
  if (spaces.code !== 0)
    console.log(`herdr-lab: skipped the real herdr-app ls: exit ${spaces.code}: ${firstLine(spaces.stderr)}`);
  else if (spaces.stdout.includes(id)) problems.push(`the real herdr-app ls holds ${id}`);
  else {
    const count = (JSON.parse(spaces.stdout) as { spaces: unknown[] }).spaces.length;
    console.log(`herdr-lab: real herdr-app ls: ${count} spaces, no lab text`);
  }
  return problems;
}

async function herdrBinary(): Promise<string | null> {
  const link = Bun.which('herdr-app');
  return link ? realpath(link) : null;
}

function appEnv(env: Record<string, string>): Record<string, string> {
  const keys = [
    'HC_SESSION',
    'XDG_STATE_HOME',
    'XDG_RUNTIME_DIR',
    'HERDR_APP_HOME',
    'PATH',
    'DO_NOT_TRACK',
    'HERDR_TELEMETRY',
  ];
  return Object.fromEntries(
    keys.flatMap((key) => {
      const value = env[key];
      return value === undefined ? [] : [[key, value]];
    }),
  );
}

function bundleOf(binary: string): string | null {
  return /^(.+\.app)\/Contents\/MacOS\/[^/]+$/.exec(binary)?.[1] ?? null;
}

async function labApp(root: string, binary: string): Promise<number> {
  const home = new RegExp(`(^|\\s)HERDR_APP_HOME=${root}/app(\\s|$)`);
  const deadline = Date.now() + timeout;
  for (;;) {
    const rows = await processTable().catch(() => []);
    const app = rows.find(
      (row) =>
        !row.stat.includes('Z') &&
        row.environment !== null &&
        home.test(row.environment) &&
        (row.args === binary || row.args.startsWith(`${binary} `)),
    );
    if (app) return app.pid;
    if (Date.now() > deadline) throw new Error('the Herdr app did not start');
    await Bun.sleep(250);
  }
}

async function closing(root: string): Promise<number> {
  const lines = (await readFile(join(root, 'violations'), 'utf8').catch(() => '')).split('\n').filter(Boolean);
  const record = await readLab(root).catch(() => null);
  const reports: string[] = [];
  if (!record?.state) console.log('herdr-lab: no record of the real state');
  else {
    try {
      const after = await readRealState(process.env, record.state.checkout?.top ?? null, record.host);
      const found = compareRealState(record.state, after, record.fixture);
      lines.push(...found.violations);
      reports.push(...found.reports);
    } catch (error) {
      lines.push((error as Error).message);
    }
  }
  for (const line of lines) console.error(`herdr-lab: violation: ${line}`);
  for (const line of reports) console.log(line);
  return lines.length ? 1 : 0;
}

async function down(id: LabId): Promise<number> {
  const root = rootOf(id);
  const state = await checkRoot(id);
  if (state === 'unsafe') {
    console.error(`herdr-lab: refused: ${root} is not a private folder of this user`);
    return 2;
  }
  if (state === 'missing' && !labProcesses(await processTable(), id).length) {
    console.log(`herdr-lab: no lab ${id}`);
    return 0;
  }
  const signalled = new Set<number>();
  const problems: string[] = [];
  if (state === 'ok') {
    await endWatcher(id);
    const pid = Number((await readFile(`${root}/app.pid`, 'utf8').catch(() => '')).trim());
    const binary = await herdrBinary();
    if (Number.isInteger(pid) && pid > 1 && binary) {
      const home = new RegExp(`(^|\\s)HERDR_APP_HOME=${root}/app(\\s|$)`);
      const app = (args: string, environment: string) =>
        (args === binary || args.startsWith(`${binary} `)) && home.test(environment);
      if (await signal(pid, 'SIGTERM', app)) signalled.add(pid);
    }
    const record = await readLab(root).catch((error: Error) => {
      problems.push(error.message);
      return null;
    });
    if (record && (await answers(labSocket(id))))
      await run(Bun.which('hc') ?? 'hc', ['server', 'stop', '--json'], {
        env: labEnvironment(process.env, record),
        timeout,
      });
  }
  const survivors = await sweep(id, signalled);
  problems.push(...(await realReads(id)), ...survivors);
  const verdict = await closing(root);
  if (problems.length) {
    for (const problem of problems) console.error(`herdr-lab: ${problem}`);
    console.error(`herdr-lab: kept ${root}`);
    return 1;
  }
  await rm(root, { recursive: true, force: true });
  console.log(`herdr-lab: removed lab ${id}`);
  return verdict;
}

interface Plan {
  id: LabId;
  root: string;
  record: LabRecord;
}

function newLabId(): LabId {
  const id = labId(`celetis-lab-${randomBytes(3).toString('hex')}`);
  if (!id) throw new Error('cannot make a lab id');
  return id;
}

async function plan(options: LabOptions, id: LabId): Promise<Plan | number> {
  const refusal = await checkFixture(options, process.env);
  if (refusal) {
    console.error(refusal);
    return 2;
  }
  let state: LabRecord['state'];
  try {
    state = await readRealState(process.env, process.cwd(), options.host);
  } catch (error) {
    console.error(`herdr-lab: up failed: ${(error as Error).message}`);
    return 1;
  }
  const root = rootOf(id);
  const record: LabRecord = {
    ...options,
    id,
    root,
    home: join(options.fixture, 'home'),
    port: await freePort(),
    programs: realPrograms(process.env, options),
    state,
  };
  const conflict = pathRefusal(process.env, record);
  if (conflict) {
    console.error(conflict);
    return 2;
  }
  return { id, root, record };
}

async function furnish(record: LabRecord, folders: string[]): Promise<void> {
  await writeLab(record);
  for (const name of [...folders, 'seeds', 'tmp', 'cache', join('cache', 'bun'), join('cache', 'npm')])
    await mkdir(join(record.root, name), { mode: 0o700 });
  await makeFixtureHome(record);
}

async function prove(record: LabRecord, env: Record<string, string>): Promise<ControlAnswer> {
  const folder = join(record.root, 'control');
  const init = await run('git', ['init', '-q', folder], { env, timeout });
  if (init.code !== 0) throw new Error(`git init: exit ${init.code}: ${firstLine(init.stderr)}`);
  const file = join(folder, 'answer.json');
  const control = bunArgs(join(import.meta.dir, 'lab', 'control.ts'), [file, ...controlNames(record)]);
  if (record.light) {
    const reads = await run(process.execPath, control, { env, cwd: folder, timeout });
    if (reads.code !== 0) throw new Error(`control.ts: exit ${reads.code}: ${firstLine(reads.stderr)}`);
  } else {
    const tab = await run(
      process.execPath,
      bunArgs(join(import.meta.dir, 'lab', 'tab.ts'), [folder, 'control', process.execPath, ...control]),
      { env, timeout },
    );
    if (tab.code !== 0) throw new Error(`tab.ts: exit ${tab.code}: ${firstLine(tab.stderr)}`);
    await addSeed(record.root, tab.stdout.trim());
  }
  const deadline = Date.now() + timeout;
  while (!existsSync(file)) {
    if (Date.now() > deadline) throw new Error(`the control tab wrote no ${file} in 30 s`);
    await Bun.sleep(250);
  }
  const answer = JSON.parse(await readFile(file, 'utf8')) as ControlAnswer;
  const lines = judgeControl(answer, record);
  for (const line of lines) console.error(line);
  if (lines.length) throw new Error('the control proof failed');
  return answer;
}

function ready(
  record: LabRecord,
  control: ControlAnswer,
  lab: { socket: string; appPid: number | null; hc: string; herdrApp: string } | null,
): void {
  const { id, root, fixture, home, port, light } = record;
  const herdr = lab ?? { socket: null, appPid: null, hc: null, herdrApp: null };
  console.log(JSON.stringify({ id, root, fixture, home, port, light, ...herdr, control }));
}

async function up(options: LabOptions): Promise<number> {
  if (process.platform !== 'darwin') {
    console.error('herdr-lab: up runs only on macOS, Linux, and Windows');
    return 2;
  }
  if (inLab()) {
    console.error('herdr-lab: refused: HC_SESSION already names a lab');
    return 2;
  }
  const hc = Bun.which('hc');
  const app = Bun.which('herdr-app');
  if (!options.light && (!hc || !app)) {
    console.error('herdr-lab: refused: hc and herdr-app must be on PATH');
    return 2;
  }
  const planned = await plan(options, newLabId());
  if (typeof planned === 'number') return planned;
  const { id, root, record } = planned;
  try {
    await mkdir(root, { mode: 0o700 });
  } catch (error) {
    console.error(`herdr-lab: cannot make ${root}: ${(error as Error).message}`);
    return 1;
  }
  console.log(id);
  try {
    await furnish(record, ['state', 'run', 'app', 'bin']);
    await linkPrograms(process.env, record);
    const env = labEnvironment(process.env, record);
    await watch(id, env);
    if (options.light || !hc || !app) {
      ready(record, await prove(record, env), null);
      return 0;
    }
    const start = await run(hc, ['server', 'start', '--json'], { env, timeout });
    if (start.code !== 0) throw new Error(`hc server start: exit ${start.code}: ${firstLine(start.stderr)}`);
    const socket = labSocket(id);
    if (!(await lstat(socket).catch(() => null))?.isSocket()) throw new Error(`no lab socket at ${socket}`);
    const terminals = await run(hc, ['ls', '--json'], { env, timeout });
    if (terminals.code !== 0 || (JSON.parse(terminals.stdout) as { terminals: unknown[] }).terminals.length)
      throw new Error('the lab hc ls is not empty');
    const binary = await realpath(app);
    const bundle = bundleOf(binary);
    if (!bundle) throw new Error(`herdr-app is not in an app bundle: ${binary}`);
    const log = `${root}/app.log`;
    const keys = appEnv(env);
    const pairs = Object.entries(keys).flatMap(([key, value]) => ['--env', `${key}=${value}`]);
    // open passes its own environment to the app, so it gets only the lab keys too.
    const opened = Bun.spawn(['open', '-n', '-g', '--stdout', log, '--stderr', log, ...pairs, '-a', bundle], {
      env: keys,
      stdout: 'ignore',
      stderr: 'pipe',
      timeout,
    });
    const code = await opened.exited;
    if (code !== 0) throw new Error(`open: exit ${code}: ${firstLine(await new Response(opened.stderr).text())}`);
    const appPid = await labApp(root, binary);
    await writeFile(`${root}/app.pid`, `${appPid}\n`);
    const deadline = Date.now() + timeout;
    while ((await run(app, ['status'], { env, timeout })).code !== 0) {
      if (Date.now() > deadline) throw new Error('the lab herdr-app status did not answer in 30 s');
      await Bun.sleep(250);
    }
    const spaces = await run(app, ['ls'], { env, timeout });
    if (spaces.code !== 0 || (JSON.parse(spaces.stdout) as { spaces: unknown[] }).spaces.length)
      throw new Error('the lab herdr-app ls is not empty');
    const version = async (file: string) => (await run(file, ['--version'], { env, timeout })).stdout.trim();
    ready(record, await prove(record, env), { socket, appPid, hc: await version(hc), herdrApp: await version(app) });
    return 0;
  } catch (error) {
    console.error(`herdr-lab: up failed: ${(error as Error).message}`);
    await down(id);
    return 1;
  }
}

async function upLinux(options: LabOptions): Promise<number> {
  if (inLab()) {
    console.error('herdr-lab: refused: HC_SESSION already names a lab');
    return 2;
  }
  const hc = Bun.which('hc');
  if (!options.light && !hc) {
    console.error('herdr-lab: refused: hc must be on PATH');
    return 2;
  }
  const planned = await plan(options, newLabId());
  if (typeof planned === 'number') return planned;
  const { id, root, record } = planned;
  try {
    await mkdir(root, { mode: 0o700 });
  } catch (error) {
    console.error(`herdr-lab: cannot make ${root}: ${(error as Error).message}`);
    return 1;
  }
  console.log(id);
  try {
    await furnish(record, ['state', 'run', 'app', 'bin']);
    await linkPrograms(process.env, record);
    const env = labEnvironment(process.env, record);
    await watch(id, env);
    if (options.light || !hc) {
      ready(record, await prove(record, env), null);
      return 0;
    }
    const app = `${root}/bin/herdr-app`;
    const fake = join(import.meta.dir, 'fake-herdr-app.ts');
    const command = [process.execPath, ...bunArgs(fake, [])].map(quoted).join(' ');
    await writeFile(app, `#!/bin/sh\nexec env BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 DO_NOT_TRACK=1 ${command} "$@"\n`, {
      mode: 0o700,
    });
    const start = await run(hc, ['server', 'start', '--json'], { env, timeout });
    if (start.code !== 0) throw new Error(`hc server start: exit ${start.code}: ${firstLine(start.stderr)}`);
    const socket = labSocket(id);
    if (!(await lstat(socket).catch(() => null))?.isSocket()) throw new Error(`no lab socket at ${socket}`);
    const terminals = await run(hc, ['ls', '--json'], { env, timeout });
    if (terminals.code !== 0 || (JSON.parse(terminals.stdout) as { terminals: unknown[] }).terminals.length)
      throw new Error('the lab hc ls is not empty');
    const deadline = Date.now() + timeout;
    while ((await run(app, ['status'], { env, timeout })).code !== 0) {
      if (Date.now() > deadline) throw new Error('the lab herdr-app status did not answer in 30 s');
      await Bun.sleep(250);
    }
    const spaces = await run(app, ['ls'], { env, timeout });
    if (spaces.code !== 0 || (JSON.parse(spaces.stdout) as { spaces: unknown[] }).spaces.length)
      throw new Error('the lab herdr-app ls is not empty');
    const version = async (file: string) => (await run(file, ['--version'], { env, timeout })).stdout.trim();
    ready(record, await prove(record, env), {
      socket,
      appPid: null,
      hc: await version(hc),
      herdrApp: await version(app),
    });
    return 0;
  } catch (error) {
    console.error(`herdr-lab: up failed: ${(error as Error).message}`);
    await down(id);
    return 1;
  }
}

interface Window {
  pid: number;
  start: string;
}

async function herdrApps(): Promise<number[]> {
  const list = await run('tasklist.exe', ['/FO', 'CSV', '/NH', '/FI', 'IMAGENAME eq herdr-app.exe'], { timeout });
  if (list.code !== 0) throw new Error(`tasklist: exit ${list.code}: ${firstLine(list.stderr)}`);
  return [...list.stdout.matchAll(/^"herdr-app\.exe","(\d+)"/gim)].map((match) => Number(match[1]));
}

async function watch(id: LabId, env: NodeJS.ProcessEnv): Promise<void> {
  // A job name ends with its last handle, also while its members run; on Windows the watcher holds one until down.
  const watcher = Bun.spawn([process.execPath, ...bunArgs(join(import.meta.dir, 'lab', 'watch.ts'), [id])], {
    env: childEnv(env),
    detached: true,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  watcher.unref();
  const reader = watcher.stdout.getReader();
  let timer: Timer | undefined;
  const first = await Promise.race([
    reader.read(),
    new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), timeout);
    }),
  ]);
  clearTimeout(timer);
  await reader.cancel();
  if (!first?.value || !new TextDecoder().decode(first.value).startsWith('ready'))
    throw new Error('the watcher did not start');
  const shown = windows ? windowsProcess(watcher.pid) : null;
  const start = shown?.state === 'runs' ? ` ${shown.start}` : '';
  await writeFile(join(rootOf(id), 'watch.pid'), `${watcher.pid}${start}\n`);
}

// A seed read of the watcher runs hc, and hc starts a core when none answers, so down ends the watcher before the core.
async function endWatcher(id: LabId): Promise<void> {
  const [pid = '', start = ''] = (await readFile(join(rootOf(id), 'watch.pid'), 'utf8').catch(() => ''))
    .trim()
    .split(' ');
  const watcher = Number(pid);
  if (!Number.isInteger(watcher) || watcher <= 1) return;
  const deadline = Date.now() + timeout;
  if (windows) {
    const shown = windowsProcess(watcher);
    if (shown.state !== 'runs' || shown.start !== start) return;
    const tree = endWindowsTree(watcher, start);
    const runs = () =>
      tree.some((member) => {
        const now = windowsProcess(member.pid);
        return now.state === 'runs' && now.start === member.start;
      });
    while (runs() && Date.now() < deadline) await Bun.sleep(50);
    return;
  }
  const rows = await processTable();
  const own = new Set(labProcesses(rows, id).map((row) => row.pid));
  if (!rows.find((row) => row.pid === watcher && own.has(watcher))?.args.includes('watch.ts')) return;
  const tree = descendants(rows, watcher).filter((member) => own.has(member));
  for (const member of tree)
    try {
      process.kill(member, 'SIGKILL');
    } catch {}
  while (labProcesses(await processTable(), id).some((row) => tree.includes(row.pid)) && Date.now() < deadline)
    await Bun.sleep(50);
}

async function labWindow(job: Job, before: Set<number>): Promise<Window> {
  const self = windowsProcess(process.pid);
  if (self.state !== 'runs') throw new Error('cannot read the start of herdr-lab');
  const deadline = Date.now() + timeout;
  for (;;) {
    const fresh = (await herdrApps()).filter((pid) => !before.has(pid));
    const members = job.members() ?? [];
    const held = fresh.filter((pid) => members.includes(pid));
    const pid = held.length === 1 ? held[0] : fresh.length === 1 ? fresh[0] : undefined;
    const shown = pid === undefined ? null : windowsProcess(pid);
    if (pid !== undefined && shown?.state === 'runs' && BigInt(shown.start) > BigInt(self.start))
      return { pid, start: shown.start };
    if (Date.now() > deadline)
      throw new Error(`cannot tell the lab window: new herdr-app.exe ${fresh.join(' ') || 'none'}`);
    await Bun.sleep(250);
  }
}

async function upWindows(options: LabOptions): Promise<number> {
  if (inLab()) {
    console.error('herdr-lab: refused: HC_SESSION already names a lab');
    return 2;
  }
  const hc = Bun.which('hc');
  const app = Bun.which('herdr-app');
  if (!options.light && (!hc || !app)) {
    console.error('herdr-lab: refused: hc and herdr-app must be on PATH');
    return 2;
  }
  const id = newLabId();
  const job = createJob(jobName(id), false);
  // A non-detached child that starts before joinJob makes the detached watcher end with this process.
  joinJob(job);
  const planned = await plan(options, id);
  if (typeof planned === 'number') return planned;
  const { root, record } = planned;
  try {
    await mkdir(root);
  } catch (error) {
    console.error(`herdr-lab: cannot make ${root}: ${(error as Error).message}`);
    return 1;
  }
  let reason: string | null;
  try {
    reason = makePrivateFolder(root);
  } catch (error) {
    reason = (error as Error).message;
  }
  if (reason) {
    console.error(`herdr-lab: cannot make ${root} private: ${reason}`);
    await rm(root, { recursive: true, force: true });
    return 1;
  }
  console.log(id);
  try {
    await writeFile(join(root, 'job'), `${jobName(id)}\n`);
    await furnish(record, ['app']);
    const env = labEnvironment(process.env, record);
    // The job, not the environment, marks a Windows lab process, and the caller TEMP gives the watcher the lab root.
    await watch(id, process.env);
    if (options.light || !hc || !app) {
      ready(record, await prove(record, env), null);
      return 0;
    }
    const start = await run(hc, ['server', 'start', '--json'], { env, timeout });
    if (start.code !== 0) throw new Error(`hc server start: exit ${start.code}: ${firstLine(start.stderr)}`);
    const socket = labSocket(id);
    if (!(await answers(socket))) throw new Error(`no lab core answers at ${socket}`);
    const terminals = await run(hc, ['ls', '--json'], { env, timeout });
    if (terminals.code !== 0 || (JSON.parse(terminals.stdout) as { terminals: unknown[] }).terminals.length)
      throw new Error('the lab hc ls is not empty');
    const before = new Set(await herdrApps());
    Bun.spawn([app], { env: childEnv(env), detached: true, stdio: ['ignore', 'ignore', 'ignore'] }).unref();
    const deadline = Date.now() + timeout;
    while ((await run(app, ['status'], { env, timeout })).code !== 0) {
      if (Date.now() > deadline) throw new Error('the lab herdr-app status did not answer in 30 s');
      await Bun.sleep(250);
    }
    const window = await labWindow(job, before);
    await writeFile(join(root, 'app.json'), `${JSON.stringify(window)}\n`);
    const spaces = await run(app, ['ls'], { env, timeout });
    if (spaces.code !== 0 || (JSON.parse(spaces.stdout) as { spaces: unknown[] }).spaces.length)
      throw new Error('the lab herdr-app ls is not empty');
    const version = async (file: string) => (await run(file, ['--version'], { env, timeout })).stdout.trim();
    ready(record, await prove(record, env), {
      socket,
      appPid: window.pid,
      hc: await version(hc),
      herdrApp: await version(app),
    });
    return 0;
  } catch (error) {
    console.error(`herdr-lab: up failed: ${(error as Error).message}`);
    await downWindows(id, true);
    return 1;
  }
}

async function windowOf(root: string): Promise<Window | null> {
  const file = join(root, 'app.json');
  try {
    const window = JSON.parse(await readFile(file, 'utf8')) as Window;
    if (Number.isInteger(window.pid) && /^\d+$/.test(window.start)) return window;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
  }
  throw new Error(`a bad record in ${file}`);
}

async function downWindows(id: LabId, member = false): Promise<number> {
  const root = rootOf(id);
  const state = await checkRoot(id);
  if (state === 'unsafe') {
    console.error(`herdr-lab: refused: ${root} is not a private folder of this user`);
    return 2;
  }
  const job = openJob(jobName(id));
  if (state === 'missing' && !job) {
    console.log(`herdr-lab: no lab ${id}`);
    return 0;
  }
  try {
    const problems: string[] = [];
    const record = join(root, 'job');
    if (state === 'ok') await endWatcher(id);
    const lab =
      state === 'ok'
        ? await readLab(root).catch((error: Error) => {
            problems.push(error.message);
            return null;
          })
        : null;
    if (lab && (await answers(labSocket(id))))
      await run(Bun.which('hc') ?? 'hc', ['server', 'stop', '--json'], {
        env: labEnvironment(process.env, lab),
        timeout,
      });
    // A job name goes with its last handle, so a lost watcher hides the members; only a down that saw the job empty removes this record.
    if (!job && state === 'ok' && existsSync(record))
      problems.push(`the lab job ${jobName(id)} cannot be opened, and no down saw it empty`);
    const window =
      state === 'ok'
        ? await windowOf(root).catch((error: Error) => {
            problems.push(error.message);
            return null;
          })
        : null;
    const deadline = Date.now() + 90_000;
    let emptied = false;
    for (;;) {
      if (job && member) job.terminateOthers();
      else job?.terminate();
      const shown = window ? windowsProcess(window.pid) : null;
      if (window && shown?.state === 'runs' && shown.start === window.start)
        terminateWindowsProcess(window.pid, window.start, 1);
      const others = job ? (job.members()?.filter((pid) => pid !== process.pid) ?? null) : [];
      emptied = others?.length === 0;
      const open = shown?.state === 'unknown' || (shown?.state === 'runs' && shown.start === window?.start);
      const core = await answers(labSocket(id));
      if (others?.length === 0 && !open && !core) break;
      if (Date.now() >= deadline) {
        if (others === null) problems.push(`cannot read the members of the lab job ${jobName(id)}`);
        else if (others.length) problems.push(`processes ${others.join(' ')} still run in the lab job`);
        if (shown?.state === 'unknown') problems.push(`cannot read the lab window process ${window?.pid}`);
        else if (open) problems.push(`the lab window process ${window?.pid} still runs`);
        if (core) problems.push(`a core still answers at ${labSocket(id)}`);
        break;
      }
      await Bun.sleep(500);
    }
    if (job && emptied && state === 'ok') await rm(record, { force: true });
    problems.push(...(await realReads(id)));
    const verdict = await closing(root);
    const local = process.env.LOCALAPPDATA;
    if (!local) problems.push('LOCALAPPDATA is not set, so the lab core folder is unknown');
    if (problems.length) {
      for (const problem of problems) console.error(`herdr-lab: ${problem}`);
      console.error(`herdr-lab: kept ${root}`);
      return 1;
    }
    await rm(join(local as string, 'herdr-core', id), { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
    console.log(`herdr-lab: removed lab ${id}`);
    return verdict;
  } finally {
    job?.close();
  }
}

function under(folder: string, parent: string): boolean {
  const fold = (text: string) => (windows ? text.toLowerCase() : text);
  const prefix = fold(parent.endsWith(sep) ? parent : parent + sep);
  return (fold(folder) + sep).startsWith(prefix);
}

function cwdRefusal(cwd: string, record: LabRecord): string | null {
  const refusal = `herdr-lab: refused: --cwd ${cwd}: not under ${record.fixture} or ${record.root}`;
  try {
    const folder = realpathSync.native(cwd);
    return [record.fixture, record.root].some((parent) => under(folder, realpathSync.native(parent))) ? null : refusal;
  } catch {
    return refusal;
  }
}

async function labOf(id: LabId): Promise<LabRecord | number> {
  const state = await checkRoot(id);
  if (state !== 'ok') {
    console.error(
      state === 'missing'
        ? `herdr-lab: no lab ${id}`
        : `herdr-lab: refused: ${rootOf(id)} is not a private folder of this user`,
    );
    return 2;
  }
  const record = await readLab(rootOf(id)).catch(() => null);
  if (!record) {
    console.error(`herdr-lab: refused: no readable lab record in ${rootOf(id)}`);
    return 2;
  }
  return record;
}

async function terminalLabOf(id: LabId): Promise<LabRecord | number> {
  const record = await labOf(id);
  if (typeof record !== 'number' && record.light) {
    console.error('herdr-lab: refused: a light lab has no terminal');
    return 2;
  }
  return record;
}

function joinLab(id: LabId): boolean {
  if (!windows) return true;
  const job = openJob(jobName(id));
  if (!job) {
    console.error(`herdr-lab: no lab job ${jobName(id)}`);
    return false;
  }
  joinJob(job);
  job.close();
  return true;
}

async function seedIn(id: LabId, given: string): Promise<number> {
  const record = await terminalLabOf(id);
  if (typeof record === 'number') return record;
  const repository = resolvePath(given);
  const refusal = `herdr-lab: refused: ${repository}: not under ${record.fixture}`;
  try {
    if (!under(realpathSync.native(repository), realpathSync.native(record.fixture))) {
      console.error(refusal);
      return 2;
    }
  } catch {
    console.error(refusal);
    return 2;
  }
  if (!joinLab(id)) return 2;
  const env = labEnvironment(process.env, record);
  const tab = await run(process.execPath, bunArgs(join(import.meta.dir, 'lab', 'tab.ts'), [repository, 'seed']), {
    env,
    cwd: record.fixture,
    timeout,
  });
  if (tab.code !== 0) {
    console.error(`herdr-lab: seed failed: tab.ts: exit ${tab.code}: ${firstLine(tab.stderr)}`);
    return 1;
  }
  const terminal = tab.stdout.trim();
  await addSeed(record.root, terminal);
  console.log(terminal);
  return 0;
}

async function cleanIn(id: LabId): Promise<number> {
  const record = await terminalLabOf(id);
  if (typeof record === 'number') return record;
  if (!joinLab(id)) return 2;
  const env = labEnvironment(process.env, record);
  const exec: Exec = (file, args, options) =>
    run(file === 'hc' ? (Bun.which('hc', { PATH: env.PATH }) ?? file) : file, args, { ...options, env });
  try {
    const terminals = await listTerminals(exec);
    const seeds = await readSeeds(record.root);
    for (const { id: terminal } of terminals) {
      if (seeds.includes(terminal)) continue;
      await closeTerminal(terminal, exec);
      console.log(terminal);
    }
  } catch (error) {
    console.error(`herdr-lab: clean failed: ${(error as Error).message}`);
    return 1;
  }
  return 0;
}

async function runIn(id: LabId, cwd: string | null, command: string, args: string[]): Promise<number> {
  const record = await labOf(id);
  if (typeof record === 'number') return record;
  const violations = (await readFile(join(record.root, 'violations'), 'utf8').catch(() => ''))
    .split('\n')
    .filter(Boolean);
  if (violations.length) {
    console.error('herdr-lab: refused: the lab has a violation');
    for (const line of violations) console.error(line);
    return 2;
  }
  const folder = cwd ?? record.fixture;
  const refusal = cwdRefusal(folder, record);
  if (refusal) {
    console.error(refusal);
    return 2;
  }
  if (!joinLab(id)) return 2;
  return new Promise((resolve) => {
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(command, args, { stdio: 'inherit', cwd: folder, env: labEnvironment(process.env, record) });
    } catch (error) {
      console.error(`herdr-lab: cannot run ${command}: ${(error as Error).message}`);
      return resolve(127);
    }
    const forward = new Map<NodeJS.Signals, () => void>();
    for (const name of ['SIGHUP', 'SIGINT', 'SIGTERM'] as const) {
      const handler = () => child.kill(name);
      forward.set(name, handler);
      process.on(name, handler);
    }
    let settled = false;
    const finish = (code: number) => {
      if (settled) return;
      settled = true;
      for (const [name, handler] of forward) process.off(name, handler);
      resolve(code);
    };
    child.once('error', (error) => {
      console.error(`herdr-lab: cannot run ${command}: ${error.message}`);
      finish(127);
    });
    child.once('close', (code, name) => finish(code ?? (name ? 128 + constants.signals[name] : 1)));
  });
}

async function main(argv: string[]): Promise<number> {
  const [command, value = '', ...rest] = argv;
  if (command === 'up') {
    const options = parseUp(argv.slice(1));
    if ('refused' in options) {
      console.error(options.refused);
      return 2;
    }
    return windows ? upWindows(options) : process.platform === 'linux' ? upLinux(options) : up(options);
  }
  if (
    (command === 'down' && argv.length === 2) ||
    (command === 'clean' && argv.length === 2) ||
    (command === 'seed' && argv.length === 3) ||
    (command === 'run' && rest.length)
  ) {
    const id = labId(value);
    if (!id) {
      console.error(`herdr-lab: refused lab id ${JSON.stringify(value)}`);
      return 2;
    }
    if (command === 'run') {
      const given = rest[0] === '--cwd';
      const [program = '', ...args] = given ? rest.slice(2) : rest;
      if (given && rest.length < 3) {
        console.error(usage);
        return 2;
      }
      return runIn(id, given ? (rest[1] ?? null) : null, program, args);
    }
    if (command === 'seed') return seedIn(id, rest[0] ?? '');
    if (command === 'clean') return cleanIn(id);
    if (inLab()) {
      console.error('herdr-lab: refused: HC_SESSION already names a lab');
      return 2;
    }
    return windows ? downWindows(id) : down(id);
  }
  console.error(usage);
  return 2;
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  console.error(`herdr-lab: ${(error as Error).message}`);
  process.exitCode = 1;
}
