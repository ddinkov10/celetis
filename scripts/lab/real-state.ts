import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { enginePaths } from '../../engine/lib/install/installation.ts';
import { childEnv, run } from '../../engine/lib/process/process.ts';
import { checkoutTop, claudeJson } from './environment.ts';

export type RealState = {
  checkout: { top: string; head: string; ref: string; status: string; branches: string; config: string } | null;
  installation: { current: string; versions: string[] };
  claude: string;
  trust: string[] | null;
};

const timeout = 30_000;
const windows = process.platform === 'win32';

function firstLine(text: string): string {
  return text.trim().split('\n')[0] ?? '';
}

function unreadable(what: string, reason: string): Error {
  return new Error(`real state: ${what}: cannot read: ${reason}`);
}

async function guarded<T>(what: string, read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (error) {
    const message = (error as Error).message;
    throw message.startsWith('real state: ') ? error : unreadable(what, firstLine(message));
  }
}

async function git(env: NodeJS.ProcessEnv, top: string, args: string[], allowed = [0]): Promise<string> {
  const result = await run('git', ['-C', top, ...args], { env, timeout });
  if (!allowed.includes(result.code))
    throw new Error(`git ${args[0]}: exit ${result.code}: ${firstLine(result.stderr)}`);
  return result.stdout.trim();
}

async function readCheckout(caller: NodeJS.ProcessEnv, folder: string): Promise<RealState['checkout']> {
  const env = { ...caller, GIT_OPTIONAL_LOCKS: '0' };
  const top = await checkoutTop(env, folder);
  if (top === null) return null;
  return {
    top,
    ref: await git(env, top, ['symbolic-ref', '-q', 'HEAD'], [0, 1]),
    head: await git(env, top, ['rev-parse', 'HEAD']),
    status: await git(env, top, ['status', '--porcelain', '--untracked-files=all']),
    branches: await git(env, top, ['for-each-ref', 'refs/heads']),
    config: createHash('sha256')
      .update(await git(env, top, ['config', '--local', '--list']))
      .digest('hex'),
  };
}

async function readInstallation(): Promise<RealState['installation']> {
  const paths = enginePaths();
  const current = await readFile(paths.current, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return 'none';
    throw error;
  });
  const versions = await readdir(paths.versions).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  return { current: current.trim(), versions: versions.sort() };
}

async function readClaude(caller: NodeJS.ProcessEnv): Promise<string> {
  const path = Bun.which('claude', { PATH: childEnv(caller).PATH ?? '' });
  if (!path) return 'none';
  const result = await run(path, ['--version'], { env: caller, timeout });
  if (result.code === 0) return result.stdout.trim();
  throw new Error(`claude --version: exit ${result.code}: ${firstLine(result.stderr)}`);
}

async function readTrust(caller: NodeJS.ProcessEnv): Promise<string[]> {
  let text: string;
  try {
    text = await readFile(claudeJson(caller), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const projects = (JSON.parse(text) as { projects?: Record<string, unknown> }).projects;
  return Object.keys(projects ?? {}).sort();
}

export async function readRealState(
  caller: NodeJS.ProcessEnv,
  folder: string | null,
  host: 'claude' | null,
): Promise<RealState> {
  return {
    checkout: folder === null ? null : await guarded('checkout', () => readCheckout(caller, folder)),
    installation: await guarded('installation', readInstallation),
    claude: await guarded('claude', () => readClaude(caller)),
    trust: host === 'claude' ? await guarded('trust', () => readTrust(caller)) : null,
  };
}

function show(text: string): string {
  return text === '' ? '(none)' : text.split('\n').join(' | ');
}

function slashes(path: string): string {
  const flat = path.replaceAll('\\', '/').replace(/\/+$/, '');
  return windows ? flat.toLowerCase() : flat;
}

export function compareRealState(
  before: RealState,
  after: RealState,
  fixture: string,
): { violations: string[]; reports: string[] } {
  const violations: string[] = [];
  const reports: string[] = [];
  const changed = (what: string, was: string, now: string) => {
    if (was !== now) violations.push(`real state: ${what} changed: ${show(was)} -> ${show(now)}`);
  };
  changed('checkout top', before.checkout?.top ?? '', after.checkout?.top ?? '');
  for (const key of ['ref', 'head', 'status', 'branches', 'config'] as const)
    changed(key, before.checkout?.[key] ?? '', after.checkout?.[key] ?? '');
  changed('installation current', before.installation.current, after.installation.current);
  changed('installation versions', before.installation.versions.join('\n'), after.installation.versions.join('\n'));
  changed('claude version', before.claude, after.claude);
  if (before.trust && after.trust) {
    const prefix = `${slashes(fixture)}/`;
    for (const key of after.trust.filter((item) => !before.trust?.includes(item)))
      if (`${slashes(key)}/`.startsWith(prefix)) reports.push(`herdr-lab: report: trust key ${key}`);
      else violations.push(`real state: trust changed: (none) -> ${key}`);
    for (const key of before.trust.filter((item) => !after.trust?.includes(item)))
      violations.push(`real state: trust changed: ${key} -> (none)`);
  }
  return { violations, reports };
}
