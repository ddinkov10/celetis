import { readFile } from 'node:fs/promises';
import { type CodeHost, CodeHostError } from '../code-host/code-host.ts';
import { HostError } from '../command/errors.ts';
import { printable } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { runGit } from '../process/git.ts';
import type { IssueKey } from '../tracker/key.ts';
import { TrackerError } from '../tracker/tracker.ts';
import { baseRefspec } from './base.ts';
import { foreignTips } from './pushes.ts';
import { branchGlobs, branchPattern } from './workflow.ts';
import { deleteBranchAt, printableLines } from './worktree.ts';

export type Push = Readonly<{ kind: 'safe' } | { kind: 'behind'; tip: string } | { kind: 'failed'; text: string }>;

export type LaneTip = Readonly<{ branch: string; tip: string }>;

export type RemoteEnd = Readonly<
  { kind: 'gone' } | { kind: 'parked'; commit: string } | { kind: 'kept'; tip: string } | { kind: 'refused' }
>;

export type Comparison = Readonly<{ kind: 'current' } | { kind: 'ahead' | 'diverged'; tip: string }>;

export async function read(
  args: readonly string[],
  cwd: string,
  signal?: AbortSignal,
  input?: string | Uint8Array,
): Promise<string> {
  const result = await runGit(args, { cwd, signal, input });
  signal?.throwIfAborted();
  if (result.code !== 0)
    throw new HostError(
      printableLines(result.stderr.trimEnd()) || `git ${args[0]} failed (exit ${result.code})`,
      exits.blocked,
    );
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

export async function heads(patterns: readonly string[], cwd: string, signal?: AbortSignal): Promise<LaneTip[]> {
  const refs = patterns.map((pattern) => `refs/heads/${pattern}`);
  const listed = await read(['ls-remote', '--heads', 'origin', ...refs], cwd, signal);
  return listed
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [tip, ref] = line.split('\t') as [string, string];
      return { branch: ref.slice('refs/heads/'.length), tip };
    });
}

export async function originTip(branch: string, cwd: string, signal?: AbortSignal): Promise<string | null> {
  return (await heads([branch], cwd, signal)).find((head) => head.branch === branch)?.tip ?? null;
}

export async function laneTips(n: IssueKey, cwd: string): Promise<readonly LaneTip[]> {
  return (await heads(branchGlobs(n), cwd)).filter((head) => branchPattern(n).test(head.branch));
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

export async function ownPushedTip(
  lane: Readonly<{ branch: string; tip: string }>,
  cwd: string,
  signal?: AbortSignal,
): Promise<boolean> {
  const { branch, tip } = lane;
  const answer = async (...args: string[]) => {
    const result = await runGit(args, { cwd, signal });
    signal?.throwIfAborted();
    return result.code === 0 ? result.stdout.trimEnd() : null;
  };
  if ((await answer('rev-parse', '--is-shallow-repository')) !== 'false') return false;
  const path = await answer('rev-parse', '--path-format=absolute', '--git-path', `logs/refs/remotes/origin/${branch}`);
  const log = path && (await readFile(path, 'utf8').catch(() => null));
  const foreign = log ? foreignTips(log, tip) : null;
  if (foreign === null) return false;
  const dropped = ['rev-list', '--count', tip, `^refs/heads/${branch}`];
  const all = await answer(...dropped);
  return all !== null && all === (await answer(...dropped, ...foreign.map((commit) => `^${commit}`)));
}

async function recordHeldTip(lane: LaneTip, cwd: string, signal?: AbortSignal): Promise<boolean> {
  const { branch, tip } = lane;
  if (!(await contains(`refs/heads/${branch}`, tip, cwd, signal))) return false;
  // A push over a tip that no fetch recorded leaves no trace of that tip in the reflog that `ownPushedTip` reads.
  await read(['update-ref', '-m', 'tip on origin', `refs/remotes/origin/${branch}`, tip], cwd, signal);
  return true;
}

export const leaseOf = ({ branch, tip }: LaneTip): string => `--force-with-lease=refs/heads/${branch}:${tip}`;

export async function ownTipLease(branch: string, cwd: string, signal?: AbortSignal): Promise<readonly string[]> {
  try {
    const tip = await originTip(branch, cwd, signal);
    if (tip === null) return [];
    const lane = { branch, tip };
    if (await recordHeldTip(lane, cwd, signal)) return [];
    return (await ownPushedTip(lane, cwd, signal)) ? [leaseOf(lane)] : [];
  } catch (error) {
    if (error instanceof HostError) return [];
    throw error;
  }
}

export async function compareLane(
  lane: Readonly<{ branch: string; base: string }>,
  codeHost: CodeHost,
  cwd: string,
): Promise<Comparison> {
  const { branch, base } = lane;
  const ref = `refs/heads/${branch}`;
  const tip = await originTip(branch, cwd);
  if (tip === null) return { kind: 'current' };
  const isCurrent = async () => (await contains(ref, tip, cwd)) || (await ownPushedTip({ branch, tip }, cwd));
  if (await isCurrent()) return { kind: 'current' };
  await fetchBranches([branch, base], cwd);
  // A shallow history can hide that the lane contains the tip.
  if ((await isCurrent()) || !(await ownWork({ branch, tip, base }, codeHost, cwd))) return { kind: 'current' };
  return { kind: (await contains(tip, ref, cwd)) ? 'ahead' : 'diverged', tip };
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
    return { kind: 'failed', text: printableLines(result.stderr.trimEnd()) || `git push failed (exit ${result.code})` };
  };
  const readTip = () =>
    originTip(branch, cwd, signal).catch((error: unknown) => {
      if (error instanceof HostError) return error;
      throw error;
    });
  let tip = await readTip();
  if (tip instanceof HostError) return { kind: 'failed', text: tip.message };
  if (tip === (await read(['rev-parse', '--verify', ref], cwd, signal))) return { kind: 'safe' };
  if (tip === null || (await recordHeldTip({ branch, tip }, cwd, signal))) {
    const first = await push();
    if (first.kind === 'safe') return first;
    tip = await readTip();
    if (tip === null || tip instanceof HostError || (await contains(ref, tip, cwd, signal))) return first;
  }
  const lease = leaseOf({ branch, tip });
  if (await ownPushedTip({ branch, tip }, cwd, signal)) return push(lease);
  await fetchBranches([branch, base], cwd, signal);
  const isReplaceable =
    (await contains(ref, tip, cwd, signal)) ||
    (await ownPushedTip({ branch, tip }, cwd, signal)) ||
    !(await ownWork({ branch, tip, base }, codeHost, cwd, signal));
  return isReplaceable ? push(lease) : { kind: 'behind', tip };
}

export const computerLimit = 60_000;

export const staysHere = (branch: string): string =>
  `cannot push ${printable(branch)} to origin; another machine cannot continue this work until a later act pushes it`;

export function failureText(error: unknown): string | null {
  if (error instanceof HostError) return error.message;
  if (!(error instanceof CodeHostError || error instanceof TrackerError)) return null;
  const { text, stderr } = error;
  return stderr === null || text.includes(stderr.trimEnd()) ? text : `${text}\n${stderr}`;
}

export async function sendLane(
  { branch, base }: Readonly<{ branch: string; base: string | null }>,
  codeHostOf: (signal?: AbortSignal) => CodeHost,
  cwd: string,
  { limit, signal }: Readonly<{ limit: number | null; signal?: AbortSignal }>,
): Promise<Push> {
  const end = limit === null ? undefined : AbortSignal.timeout(limit);
  const stop = signal && end ? AbortSignal.any([signal, end]) : (signal ?? end);
  try {
    const codeHost = codeHostOf(stop);
    return await pushLane({ branch, base: base ?? (await codeHost.repository()).defaultBranch }, codeHost, cwd, stop);
  } catch (error) {
    signal?.throwIfAborted();
    if (limit !== null && end?.aborted) return { kind: 'failed', text: `the push did not end in ${limit / 1000} s` };
    const text = failureText(error);
    if (text === null) throw error;
    return { kind: 'failed', text: printableLines(text) };
  }
}

async function endAsRead(branch: string, cwd: string, signal?: AbortSignal): Promise<RemoteEnd> {
  const tip = await originTip(branch, cwd, signal);
  return tip === null ? { kind: 'gone' } : { kind: 'kept', tip };
}

async function parkBranch(
  { branch, base, tip }: Readonly<{ branch: string; base: string; tip: string }>,
  cwd: string,
  signal?: AbortSignal,
): Promise<RemoteEnd> {
  const ref = `refs/heads/${branch}`;
  const refused = (error: unknown): RemoteEnd => {
    if (error instanceof HostError) return { kind: 'refused' };
    throw error;
  };
  let commit = '';
  const park = async (): Promise<RemoteEnd> => {
    await fetchBranches([base], cwd, signal);
    commit = await read(['rev-parse', `refs/remotes/origin/${base}`], cwd, signal);
    await read(['push', '-q', `--force-with-lease=${ref}:${tip}`, 'origin', `${commit}:${ref}`], cwd, signal);
    return { kind: 'parked', commit };
  };
  const end = await park().catch(refused);
  if (end.kind !== 'refused') return end;
  const left = await endAsRead(branch, cwd, signal).catch(refused);
  if (left.kind === 'kept' && left.tip === commit) return { kind: 'parked', commit };
  return left.kind === 'kept' && left.tip === tip ? end : left;
}

export async function endRemoteLane(
  lane: Readonly<{ branch: string; base: string }>,
  cwd: string,
  signal?: AbortSignal,
): Promise<RemoteEnd> {
  const { branch, base } = lane;
  const tip = await originTip(branch, cwd, signal);
  if (tip === null) return { kind: 'gone' };
  const isHeld = async () =>
    (await contains(`refs/heads/${branch}`, tip, cwd, signal)) ||
    (await contains(`refs/remotes/origin/${base}`, tip, cwd, signal)) ||
    (await ownPushedTip({ branch, tip }, cwd, signal));
  if (!(await isHeld())) {
    await fetchBranches([branch, base], cwd, signal);
    if (!(await isHeld())) return { kind: 'kept', tip };
  }
  const deletion = await deleteBranchAt(branch, tip, cwd, signal);
  if (deletion === 'gone') return { kind: 'gone' };
  if (deletion === 'refused') return parkBranch({ branch, base, tip }, cwd, signal);
  return endAsRead(branch, cwd, signal);
}
