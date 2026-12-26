import { mkdir, readdir, readFile, stat, symlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { homedir, tmpdir } from 'node:os';
import { delimiter, dirname, isAbsolute, join, parse, relative, resolve } from 'node:path';
import { configHome } from '../../engine/lib/host/homes.ts';
import { childEnv, run } from '../../engine/lib/process/process.ts';
import type { RealState } from './real-state.ts';

const windows = process.platform === 'win32';
const linux = process.platform === 'linux';

export type HostName = 'claude' | 'codex' | 'opencode' | 'celetis' | 'gh';
export const hostNames: readonly HostName[] = ['claude', 'codex', 'opencode', 'celetis', 'gh'];

export type LabOptions = {
  fixture: string;
  bins: string[];
  env: Record<string, string>;
  host: 'claude' | null;
  light: boolean;
};

export type RealProgram = { name: HostName; path: string };

export type LabRecord = LabOptions & {
  id: string;
  root: string;
  home: string;
  port: number;
  programs: RealProgram[];
  state: RealState | null;
};

export const fixedKeys: readonly string[] = [
  'HOME',
  'USERPROFILE',
  'HOMEDRIVE',
  'HOMEPATH',
  'PATH',
  'ZDOTDIR',
  'GIT_CEILING_DIRECTORIES',
  'GIT_CONFIG_NOSYSTEM',
  'GIT_TERMINAL_PROMPT',
  'GCM_INTERACTIVE',
  'GIT_ASKPASS',
  'SSH_ASKPASS_REQUIRE',
  'DISABLE_UPDATES',
  'BUN_RUNTIME_TRANSPILER_CACHE_PATH',
  'DO_NOT_TRACK',
  'BUN_INSTALL_CACHE_DIR',
  'npm_config_cache',
  'TMPDIR',
  'TEMP',
  'TMP',
  'HC_SESSION',
  'XDG_STATE_HOME',
  'XDG_RUNTIME_DIR',
  'HERDR_APP_HOME',
  'CELETIS_LAB_PORT',
];

// The platforms where a fixture HOME loses the sign-in of the real claude.
export const realHomeWithHost: ReadonlySet<NodeJS.Platform> = new Set<NodeJS.Platform>(['darwin']);

const allowlist: readonly string[] = windows
  ? [
      'SystemRoot',
      'SystemDrive',
      'windir',
      'ComSpec',
      'PATHEXT',
      'OS',
      'PROCESSOR_ARCHITECTURE',
      'NUMBER_OF_PROCESSORS',
      'USERNAME',
      'USERDOMAIN',
      'LOGONSERVER',
      'COMPUTERNAME',
      'LOCALAPPDATA',
      'APPDATA',
      'ProgramData',
      'ProgramFiles',
      'ProgramFiles(x86)',
      'ProgramW6432',
      'CommonProgramFiles',
      'ALLUSERSPROFILE',
      'PUBLIC',
    ]
  : ['USER', 'LOGNAME', 'SHELL', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TERM'];

function sameKey(a: string, b: string): boolean {
  return windows ? a.toUpperCase() === b.toUpperCase() : a === b;
}

function callerValue(caller: NodeJS.ProcessEnv, key: string): string | undefined {
  if (caller[key] !== undefined || !windows) return caller[key];
  const match = Object.keys(caller).find((name) => sameKey(name, key));
  return match === undefined ? undefined : caller[match];
}

function nativeAbsolute(path: string): boolean {
  return windows ? /^([A-Za-z]:[\\/]|\\\\)/.test(path) : path.startsWith('/');
}

function under(path: string, folder: string): boolean {
  const rest = relative(folder, path);
  return rest !== '' && !rest.startsWith('..') && !isAbsolute(rest);
}

export function sameFolder(a: string, b: string): boolean {
  return relative(a, b) === '';
}

export function parseUp(argv: string[]): LabOptions | { refused: string } {
  const refused = (text: string) => ({ refused: `herdr-lab: refused: ${text}` });
  let fixture: string | null = null;
  const bins: string[] = [];
  const env: Record<string, string> = {};
  let host: 'claude' | null = null;
  let light = false;
  for (let index = 0; index < argv.length; index++) {
    const option = argv[index] as string;
    if (option === '--no-herdr') {
      light = true;
      continue;
    }
    if (!['--fixture', '--bin', '--env', '--host'].includes(option)) return refused(`${option}: not an option of up`);
    const value = argv[++index];
    if (value === undefined) return refused(`${option} needs a value`);
    if (option === '--fixture' || option === '--bin') {
      if (!nativeAbsolute(value)) return refused(`${option} ${value}: not a native absolute path`);
      if (option === '--fixture') fixture = resolve(value);
      else bins.push(resolve(value));
    } else if (option === '--env') {
      const pair = /^([^=]+)=(.*)$/s.exec(value);
      if (!pair) return refused(`--env ${value}: not <key>=<value>`);
      env[pair[1] as string] = pair[2] as string;
    } else {
      if (value !== 'claude') return refused(`--host ${value}: only claude`);
      host = 'claude';
    }
  }
  if (fixture === null) return refused('--fixture is required');
  const fixed = host === 'claude' ? [...fixedKeys, 'CLAUDE_CONFIG_DIR'] : fixedKeys;
  for (const key of Object.keys(env))
    if (fixed.some((name) => sameKey(name, key))) return refused(`--env ${key}: a fixed key of the lab`);
  return { fixture, bins: bins.length ? bins : [join(fixture, 'bin')], env, host, light };
}

export async function checkoutTop(env: NodeJS.ProcessEnv, folder: string): Promise<string | null> {
  // LC_ALL=C keeps the English text of git; "(or any" leaves out a GIT_DIR that names no repository.
  const found = await run('git', ['-C', folder, 'rev-parse', '--show-toplevel'], {
    env: { ...env, LC_ALL: 'C' },
    timeout: 30_000,
  });
  if (found.code === 0) return found.stdout.trim();
  const reason = found.stderr.trim().split('\n')[0] ?? '';
  if (found.code === 128 && reason.startsWith('fatal: not a git repository (or any')) return null;
  throw new Error(`git rev-parse: exit ${found.code}: ${reason}`);
}

export async function checkFixture(options: LabOptions, caller: NodeJS.ProcessEnv): Promise<string | null> {
  if (!(await stat(options.fixture).catch(() => null))?.isDirectory())
    return `herdr-lab: refused: --fixture ${options.fixture}: not a folder`;
  const env = { ...caller };
  for (const key of Object.keys(env)) if (sameKey(key, 'GIT_CEILING_DIRECTORIES')) delete env[key];
  const top = await checkoutTop(env, options.fixture);
  if (top !== null) return `herdr-lab: refused: --fixture ${options.fixture}: inside the Git work tree ${top}`;
  for (const bin of options.bins) {
    const found = await stat(bin).catch(() => null);
    if (!found && sameFolder(bin, join(options.fixture, 'bin'))) await mkdir(bin);
    else if (!found?.isDirectory()) return `herdr-lab: refused: --bin ${bin}: not a folder`;
  }
  return null;
}

function finder(caller: NodeJS.ProcessEnv): (name: string) => string | null {
  const PATH = childEnv(caller).PATH ?? '';
  return (name) => Bun.which(name, { PATH });
}

export function realPrograms(caller: NodeJS.ProcessEnv, options: LabOptions): RealProgram[] {
  const folders = (childEnv(caller).PATH ?? '').split(delimiter).filter(Boolean);
  const programs: RealProgram[] = [];
  for (const name of hostNames) {
    if (name === 'claude' && options.host === 'claude') continue;
    for (const folder of folders) {
      const path = Bun.which(name, { PATH: folder });
      if (!path || options.bins.some((bin) => under(path, bin))) continue;
      if (!programs.some((program) => sameFolder(program.path, path))) programs.push({ name, path });
    }
  }
  return programs;
}

function systemFolders(caller: NodeJS.ProcessEnv): string[] {
  if (!windows) return ['/usr/bin', '/bin', '/usr/sbin', '/sbin'];
  const root = callerValue(caller, 'SystemRoot');
  if (!root) return [];
  return [
    join(root, 'System32'),
    root,
    join(root, 'System32', 'Wbem'),
    join(root, 'System32', 'WindowsPowerShell', 'v1.0'),
  ];
}

function claudeFolder(caller: NodeJS.ProcessEnv): string | null {
  const path = finder(caller)('claude');
  return path ? dirname(path) : null;
}

export async function linkPrograms(caller: NodeJS.ProcessEnv, record: LabRecord): Promise<void> {
  if (windows) return;
  const which = finder(caller);
  const targets: [string, string | null][] = [
    ['bun', process.execPath],
    ['git', which('git')],
    ['hc', record.light ? null : which('hc')],
    ['herdr-app', record.light || linux ? null : which('herdr-app')],
    ['claude', record.host === 'claude' ? which('claude') : null],
  ];
  for (const [name, target] of targets)
    if (target && !record.bins.some((bin) => Bun.which(name, { PATH: bin })))
      await symlink(target, join(record.root, 'bin', name));
}

function labPath(caller: NodeJS.ProcessEnv, record: LabRecord): string[] {
  const which = finder(caller);
  const folderOf = (name: string) => {
    const path = which(name);
    return path ? dirname(path) : null;
  };
  const folders = windows
    ? [
        ...record.bins,
        record.host === 'claude' ? claudeFolder(caller) : null,
        record.light ? null : folderOf('hc'),
        record.light ? null : folderOf('herdr-app'),
        dirname(process.execPath),
        folderOf('git'),
        ...systemFolders(caller),
      ]
    : [join(record.root, 'bin'), ...record.bins, ...systemFolders(caller)];
  const path: string[] = [];
  for (const folder of folders)
    if (folder !== null && !path.some((kept) => sameFolder(kept, folder))) path.push(folder);
  return path;
}

export function pathRefusal(caller: NodeJS.ProcessEnv, record: LabRecord): string | null {
  const claude = record.host === 'claude' ? claudeFolder(caller) : null;
  const allowed = claude ? [...record.bins, claude] : record.bins;
  for (const folder of labPath(caller, record)) {
    if (allowed.some((kept) => sameFolder(kept, folder))) continue;
    for (const { name } of record.programs)
      if (Bun.which(name, { PATH: folder })) return `herdr-lab: refused: PATH folder ${folder} holds the real ${name}`;
  }
  return null;
}

// On macOS the Keychain entry of the sign-in follows HOME and CLAUDE_CONFIG_DIR, so a real home keeps the caller's value or none.
function claudeConfig(caller: NodeJS.ProcessEnv): string | null {
  return realHomeWithHost.has(process.platform)
    ? callerValue(caller, 'CLAUDE_CONFIG_DIR') || null
    : configHome('claude');
}

export function claudeJson(caller: NodeJS.ProcessEnv): string {
  return join(claudeConfig(caller) ?? callerValue(caller, 'HOME') ?? homedir(), '.claude.json');
}

export function labHomes(caller: NodeJS.ProcessEnv, record: LabRecord): { home: string; profile: string } {
  if (record.host !== 'claude' || !realHomeWithHost.has(process.platform))
    return { home: record.home, profile: record.home };
  return {
    home: callerValue(caller, 'HOME') ?? homedir(),
    profile: callerValue(caller, 'USERPROFILE') ?? homedir(),
  };
}

export function labEnvironment(caller: NodeJS.ProcessEnv, record: LabRecord): Record<string, string> {
  const env: Record<string, string> = {};
  const set = (key: string, value: string) => {
    for (const name of Object.keys(env)) if (sameKey(name, key)) delete env[name];
    env[key] = value;
  };
  for (const key of allowlist) {
    const value = callerValue(caller, key);
    if (value !== undefined) set(key, value);
  }
  set('HC_SESSION', record.id);
  if (!windows) {
    set('XDG_STATE_HOME', join(record.root, 'state'));
    set('XDG_RUNTIME_DIR', join(record.root, 'run'));
  }
  set('HERDR_APP_HOME', join(record.root, 'app'));
  for (const [key, value] of Object.entries(record.env)) set(key, value);
  const { home, profile } = labHomes(caller, record);
  set('HOME', home);
  if (windows) {
    // HOMEDRIVE and HOMEPATH come from the lab home: libuv copies the caller's values into a child env that lacks them.
    const drive = parse(profile).root.replace(/[\\/]$/, '');
    set('USERPROFILE', profile);
    set('HOMEDRIVE', drive);
    set('HOMEPATH', profile.slice(drive.length));
  }
  set('PATH', labPath(caller, record).join(delimiter));
  if (!windows) set('ZDOTDIR', record.home);
  set('GIT_CEILING_DIRECTORIES', dirname(record.fixture));
  set('GIT_CONFIG_NOSYSTEM', '1');
  set('GIT_TERMINAL_PROMPT', '0');
  set('GCM_INTERACTIVE', 'false');
  set('GIT_ASKPASS', '');
  set('SSH_ASKPASS_REQUIRE', 'never');
  set('DISABLE_UPDATES', '1');
  set('BUN_RUNTIME_TRANSPILER_CACHE_PATH', '0');
  set('DO_NOT_TRACK', '1');
  set('BUN_INSTALL_CACHE_DIR', join(record.root, 'cache', 'bun'));
  set('npm_config_cache', join(record.root, 'cache', 'npm'));
  for (const key of windows ? ['TEMP', 'TMP'] : ['TMPDIR']) set(key, join(record.root, 'tmp'));
  set('CELETIS_LAB_PORT', String(record.port));
  const config = record.host === 'claude' ? claudeConfig(caller) : null;
  if (config) set('CLAUDE_CONFIG_DIR', config);
  return env;
}

export function quoted(text: string): string {
  return `'${text.replaceAll("'", `'\\''`)}'`;
}

export async function makeFixtureHome(record: LabRecord): Promise<void> {
  await mkdir(record.home, { recursive: true, mode: 0o700 });
  await writeFile(join(record.home, '.gitconfig'), '[user]\n\tname = Celetis lab\n\temail = lab@celetis.invalid\n');
  if (windows) return;
  const first = [join(record.root, 'bin'), ...record.bins].map(quoted).join(':');
  for (const name of ['.bash_profile', '.profile', '.zprofile', '.zshrc'])
    await writeFile(join(record.home, name), `export PATH=${first}:"$PATH"\n`);
}

export function freePort(): Promise<number> {
  return new Promise((done, fail) => {
    const server = createServer();
    server.once('error', fail);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address !== null ? address.port : 0;
      server.close(() => (port ? done(port) : fail(new Error('no free port on 127.0.0.1'))));
    });
  });
}

export function rootOf(id: string): string {
  return windows ? join(tmpdir(), id) : `/tmp/${id}`;
}

function labFile(root: string): string {
  return join(root, 'lab.json');
}

function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isRecord(value: unknown): value is LabRecord {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  const env = record.env;
  return (
    typeof record.id === 'string' &&
    typeof record.root === 'string' &&
    typeof record.home === 'string' &&
    typeof record.fixture === 'string' &&
    Number.isInteger(record.port) &&
    typeof record.light === 'boolean' &&
    (record.host === 'claude' || record.host === null) &&
    strings(record.bins) &&
    (record.state === null || (typeof record.state === 'object' && !Array.isArray(record.state))) &&
    typeof env === 'object' &&
    env !== null &&
    Object.values(env).every((item) => typeof item === 'string') &&
    Array.isArray(record.programs) &&
    record.programs.every(
      (program: { name?: unknown; path?: unknown }) =>
        hostNames.includes(program?.name as HostName) && typeof program?.path === 'string',
    )
  );
}

export async function readLab(root: string): Promise<LabRecord | null> {
  const file = labFile(root);
  let text: string;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
  let record: unknown;
  try {
    record = JSON.parse(text);
  } catch {
    record = null;
  }
  if (!isRecord(record)) throw new Error(`a bad record in ${file}`);
  return record;
}

export async function writeLab(record: LabRecord): Promise<void> {
  await writeFile(labFile(record.root), `${JSON.stringify(record)}\n`, { mode: 0o600 });
}

// One file for each seed: two `seed` commands at the same time write no common file.
export async function addSeed(root: string, terminal: string): Promise<void> {
  await writeFile(join(root, 'seeds', terminal), '');
}

export function readSeeds(root: string): Promise<string[]> {
  return readdir(join(root, 'seeds'));
}
