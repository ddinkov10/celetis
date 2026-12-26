import type { CodeHost } from '../code-host/code-host.ts';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { runGit } from '../process/git.ts';
import { baseRefspec } from './base.ts';

export type Push = Readonly<{ kind: 'safe' } | { kind: 'behind'; tip: string } | { kind: 'failed'; text: string }>;

async function read(args: readonly string[], cwd: string, signal?: AbortSignal): Promise<string> {
  const result = await runGit(args, { cwd, signal });
  signal?.throwIfAborted();
  if (result.code !== 0)
    throw new HostError(result.stderr.trimEnd() || `git ${args[0]} failed (exit ${result.code})`, exits.blocked);
  return result.stdout.trimEnd();
}

async function holds(args: readonly string[], cwd: string, signal?: AbortSignal): Promise<boolean> {
  const result = await runGit(args, { cwd, signal });
  signal?.throwIfAborted();
  if (result.code === 0) return true;
  if (result.code === 1 && !result.stderr.trim()) return false;
  throw new HostError(result.stderr.trimEnd() || `git ${args[0]} failed (exit ${result.code})`, exits.blocked);
}

export async function mergedTree(
  base: string,
  target: string,
  cwd: string,
  signal?: AbortSignal,
): Promise<string | null> {
  const merge = await runGit(['merge-tree', '--write-tree', base, target], { cwd, signal });
  signal?.throwIfAborted();
  if (merge.code === 0) return merge.stdout.trimEnd();
  if (merge.code === 1 && /^[0-9a-f]{40,}$/m.test(merge.stdout.split('\n', 1)[0] ?? '')) return null;
  throw new HostError(merge.stderr.trimEnd() || `git merge-tree failed (exit ${merge.code})`, exits.blocked);
}

export async function originTip(branch: string, cwd: string, signal?: AbortSignal): Promise<string | null> {
  const ref = `refs/heads/${branch}`;
  const listed = await read(['ls-remote', '--heads', 'origin', ref], cwd, signal);
  const found = listed
    .split('\n')
    .map((line) => line.split('\t'))
    .find(([, name]) => name === ref);
  return found?.[0] ?? null;
}

export async function fetchBranches(branches: readonly string[], cwd: string, signal?: AbortSignal): Promise<void> {
  const shallow = (await read(['rev-parse', '--is-shallow-repository'], cwd, signal)) === 'true';
  const depth = shallow ? ['--unshallow'] : [];
  await read(['fetch', '-q', ...depth, 'origin', ...branches.map(baseRefspec)], cwd, signal);
}

export async function contains(ref: string, commit: string, cwd: string, signal?: AbortSignal): Promise<boolean> {
  return (
    (await holds(['rev-parse', '--verify', '-q', `${commit}^{commit}`], cwd, signal)) &&
    (await holds(['merge-base', '--is-ancestor', commit, ref], cwd, signal))
  );
}

export async function ownWork(
  lane: Readonly<{ branch: string; tip: string; base: string }>,
  codeHost: CodeHost,
  cwd: string,
  signal?: AbortSignal,
): Promise<boolean> {
  const base = `refs/remotes/origin/${lane.base}`;
  const merged = await mergedTree(base, lane.tip, cwd, signal);
  if (merged === (await read(['rev-parse', `${base}^{tree}`], cwd, signal))) return false;
  const pulls = await codeHost.pulls({ head: lane.branch, state: 'closed' });
  return !pulls.some((pull) => pull.mergedAt !== null && pull.head.sha === lane.tip);
}

export async function pushLane(
  lane: Readonly<{ branch: string; base: string }>,
  codeHost: CodeHost,
  cwd: string,
  signal?: AbortSignal,
): Promise<Push> {
  const { branch, base } = lane;
  const ref = `refs/heads/${branch}`;
  const ahead = await runGit(['rev-list', '-n', '1', ref, `^refs/remotes/origin/${base}`], { cwd, signal });
  signal?.throwIfAborted();
  if (ahead.code === 0 && !ahead.stdout.trim()) return { kind: 'safe' };
  const push = async (...lease: string[]): Promise<Exclude<Push, { kind: 'behind' }>> => {
    const args = ['-c', `remote.origin.fetch=${baseRefspec(branch)}`, 'push', ...lease, 'origin', `${ref}:${ref}`];
    const result = await runGit(args, { cwd, signal });
    signal?.throwIfAborted();
    if (result.code === 0) return { kind: 'safe' };
    return { kind: 'failed', text: result.stderr.trimEnd() || `git push failed (exit ${result.code})` };
  };
  const first = await push();
  if (first.kind === 'safe') return first;
  const tip = await originTip(branch, cwd, signal).catch((error: unknown) => {
    if (error instanceof HostError) return null;
    throw error;
  });
  if (tip === null || (await contains(ref, tip, cwd, signal))) return first;
  await fetchBranches([branch, base], cwd, signal);
  if (await ownWork({ branch, tip, base }, codeHost, cwd, signal)) return { kind: 'behind', tip };
  return push(`--force-with-lease=${ref}:${tip}`);
}
