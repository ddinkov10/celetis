import { type SpawnOptions, spawn } from 'node:child_process';
import { realpath } from 'node:fs/promises';
import { devNull } from 'node:os';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { childEnv, run } from './process.ts';

type RunOptions = NonNullable<Parameters<typeof run>[2]>;

export type GitScope = { readonly outside: true } | { readonly ceiling: string };

export type GitOptions = Omit<RunOptions, 'env'> & { readonly scope?: GitScope; readonly execute?: typeof run };

export const gitPrefix = ['-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null'];

const networkCommands = new Set(['clone', 'fetch', 'ls-remote', 'pull', 'push']);

export function networkCommand(args: readonly string[]): boolean {
  for (let index = 0; index < args.length; index++) {
    const arg = args[index] ?? '';
    if (arg === '-C' || arg === '-c') index++;
    else if (!arg.startsWith('-')) return networkCommands.has(arg);
  }
  return false;
}

const transportVariables = new Set(['GIT_SSL_CAINFO', 'GIT_SSL_CAPATH']);

export const withoutGitVariables = (env: NodeJS.ProcessEnv): NodeJS.ProcessEnv =>
  Object.fromEntries(
    Object.entries(env).filter(([key]) => !/^git_/i.test(key) || transportVariables.has(key.toUpperCase())),
  );

// Git for Windows refuses the device path \\.\nul of os.devNull, and accepts nul.
const nullDevice = process.platform === 'win32' ? 'nul' : devNull;

const batchSsh = 'ssh -o BatchMode=yes';

const isOutside = (scope: GitScope | undefined) => scope !== undefined && 'outside' in scope;

async function sshCommand(env: NodeJS.ProcessEnv, cwd: RunOptions['cwd']): Promise<NodeJS.ProcessEnv> {
  if (env.GIT_SSH_COMMAND) return {};
  const configured = await run('git', ['config', '--get', 'core.sshCommand'], { cwd, env });
  if (configured.code > 1) throw new HostError(`git: ${configured.stderr.trimEnd()}`, exits.blocked);
  const command = configured.stdout.trim();
  if (command) return { GIT_SSH_COMMAND: `${command} -o BatchMode=yes` };
  return env.GIT_SSH ? {} : { GIT_SSH_COMMAND: batchSsh };
}

// GIT_DIR at the null device stops repository discovery, whatever the cwd.
const outsideVariables = {
  GIT_DIR: nullDevice,
  GIT_CONFIG_GLOBAL: nullDevice,
  GIT_CONFIG_SYSTEM: nullDevice,
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_SSH_COMMAND: batchSsh,
};

async function gitEnv(
  args: readonly string[],
  scope: GitScope | undefined,
  cwd: RunOptions['cwd'],
): Promise<NodeJS.ProcessEnv> {
  const session = childEnv();
  const env: NodeJS.ProcessEnv = { ...(scope ? withoutGitVariables(session) : session), GIT_OPTIONAL_LOCKS: '0' };
  if (scope && 'ceiling' in scope) env.GIT_CEILING_DIRECTORIES = scope.ceiling;
  if (!networkCommand(args) && !isOutside(scope)) return env;
  return {
    ...env,
    GIT_TERMINAL_PROMPT: '0',
    GCM_INTERACTIVE: 'false',
    GIT_ASKPASS: '',
    SSH_ASKPASS_REQUIRE: 'never',
    ...(isOutside(scope) ? outsideVariables : await sshCommand(env, cwd)),
  };
}

export async function runGit(
  args: readonly string[],
  { scope, execute = run, ...options }: GitOptions = {},
): Promise<{ code: number; stdout: string; stderr: string }> {
  const env = await gitEnv(args, scope, options.cwd);
  const timeout = options.timeout ?? (isOutside(scope) ? 30_000 : undefined);
  return execute('git', [...args], { ...options, timeout, env });
}

export async function spawnGit(args: readonly string[], options: Omit<SpawnOptions, 'env'>): Promise<number> {
  const env = await gitEnv(args, undefined, options.cwd);
  return new Promise((resolve) => {
    const child = spawn('git', args, { ...options, env });
    child.once('error', (error) => {
      console.error(error.message);
    });
    child.once('close', (code) => resolve(code ?? exits.blocked));
  });
}

export async function git(args: string[], cwd: string, options: Omit<GitOptions, 'cwd'> = {}): Promise<string> {
  const timeout = options.timeout ?? (isOutside(options.scope) ? undefined : 10_000);
  const result = await runGit([...gitPrefix, ...args], { ...options, cwd, timeout });
  if (result.code !== 0)
    throw new HostError(
      [
        `git ${args.find((arg) => !arg.startsWith('-'))} failed (exit ${result.code})`,
        result.stderr.trimEnd(),
        result.stdout.trimEnd(),
      ]
        .filter(Boolean)
        .join('\n'),
      exits.blocked,
    );
  return result.stdout.trimEnd();
}

export async function commonDir(cwd: string): Promise<string> {
  const result = await runGit(['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd });
  if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
  return result.stdout.replace(/\n$/, '');
}

export async function readPaths(
  flags: readonly string[],
  read: (flags: readonly string[]) => Promise<string>,
): Promise<string[]> {
  const paths = (await read(flags)).split('\n');
  // A path with a newline makes the shared output ambiguous.
  return paths.length === flags.length ? paths : Promise.all(flags.map((flag) => read([flag])));
}

export type CheckoutPaths = Readonly<{ top: string; common: string; gitDir: string }>;

async function checkoutPaths(cwd: string): Promise<CheckoutPaths> {
  const paths = await readPaths(['--show-toplevel', '--git-common-dir', '--absolute-git-dir'], async (flags) => {
    const result = await runGit(['rev-parse', '--path-format=absolute', ...flags], { cwd });
    if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
    return result.stdout.replace(/\n$/, '');
  });
  const [top = '', common = '', gitDir = ''] = await Promise.all(paths.map((path) => realpath(path)));
  return { top, common, gitDir };
}

export async function findCheckout(cwd: string): Promise<CheckoutPaths | null> {
  try {
    return await checkoutPaths(cwd);
  } catch (error) {
    if (error instanceof HostError && error.message.startsWith('fatal: not a git repository')) return null;
    throw error;
  }
}

export async function mainCheckout(cwd: string, own?: CheckoutPaths): Promise<string> {
  const { top, common, gitDir } = own ?? (await checkoutPaths(cwd));
  if (gitDir === common) return top;
  const listed = await runGit(['worktree', 'list', '--porcelain', '-z'], { cwd });
  if (listed.code !== 0) throw new HostError(listed.stderr.trimEnd(), exits.blocked);
  const first = listed.stdout.split('\0\0')[0]?.split('\0') ?? [];
  const candidate = first[0]?.startsWith('worktree ') ? first[0].slice(9) : '';
  const message = `celetis: cannot identify the main checkout from Git metadata: ${common}`;
  if (!candidate || first.includes('bare')) throw new HostError(message, exits.prerequisite);
  try {
    const main = await checkoutPaths(candidate);
    const owner = main.top === candidate ? main : await checkoutPaths(main.top);
    if (owner.gitDir === common) return main.top;
  } catch (error) {
    throw new HostError(`${message}\n${error instanceof Error ? error.message : String(error)}`, exits.prerequisite);
  }
  throw new HostError(message, exits.prerequisite);
}
