import { realpath, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { HostError } from '../command/errors.ts';
import { type Config, printable, validateWorktreeSetup } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { runGit } from '../process/git.ts';
import { runBun } from '../process/process.ts';
import { projectFile } from '../setup/wiring.ts';
import { setupMarker } from '../state/state.ts';
import type { IssueKey } from '../tracker/key.ts';
import { moving, readBase, unfinishedLine, writeBase } from './base.ts';
import { keyedSubject, prototypeGlob } from './workflow.ts';

export async function markerOf(checkout: string): Promise<string> {
  const result = await runGit(['rev-parse', '--path-format=absolute', '--git-dir'], { cwd: checkout });
  if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
  const dir = result.stdout.trimEnd();
  return setupMarker(dir);
}

export async function setupFile(checkout: string, reference: string): Promise<string> {
  let target = resolve(checkout, reference);
  try {
    if (validateWorktreeSetup(reference) === '') throw new Error('need a nonempty file reference');
    target = join(await realpath(checkout), reference);
    return await projectFile(checkout, reference);
  } catch (error) {
    throw new HostError(
      `worktreeSetup ${target}: ${error instanceof Error ? error.message : String(error)}`,
      exits.usage,
    );
  }
}

export async function runSetup(checkout: string, config: Config, main: string, run = runBun): Promise<number> {
  const setup = config.worktreeSetup ?? '';
  if (setup === '') return exits.done;
  const file = await setupFile(checkout, setup);
  const code = await run(file, [resolve(main)], checkout);
  if (code === 0) await writeFile(await markerOf(checkout), '', { flag: 'a' });
  return code;
}

export type Tree = { path: string; branch?: string; prunable: boolean };

export async function worktrees(cwd: string, signal?: AbortSignal): Promise<Tree[]> {
  signal?.throwIfAborted();
  const result = await runGit(['worktree', 'list', '--porcelain', '-z'], { cwd, signal });
  signal?.throwIfAborted();
  if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
  return result.stdout
    .split('\0\0')
    .filter(Boolean)
    .map((record) => {
      const fields = record.split('\0');
      return {
        path: resolve((fields.find((field) => field.startsWith('worktree ')) as string).slice(9)),
        branch: fields.find((field) => field.startsWith('branch refs/heads/'))?.slice(18),
        prunable: fields.some((field) => field.startsWith('prunable')),
      };
    });
}

export async function pullLine(
  base: string,
  main: string,
  signal?: AbortSignal,
  list: (cwd: string, signal?: AbortSignal) => Promise<Tree[]> = worktrees,
): Promise<string | null> {
  try {
    const tree = (await list(main, signal)).find(
      (item) => item.branch === base && !item.prunable && item.path !== resolve(main),
    );
    return tree
      ? printable(`land: the worktree ${tree.path} is on ${base} and did not move; run git pull there`)
      : null;
  } catch {
    return null;
  }
}

export async function checkoutOf(branch: string, cwd = process.cwd(), signal?: AbortSignal): Promise<string> {
  return (await worktrees(cwd, signal)).find((tree) => tree.branch === branch)?.path ?? '';
}

export async function prototypeInMain(n: IssueKey, top: string, signal?: AbortSignal): Promise<string | null> {
  signal?.throwIfAborted();
  const result = await runGit(['branch', '--show-current'], { cwd: top, signal });
  signal?.throwIfAborted();
  if (result.code !== 0)
    throw new HostError(result.stderr.split('\n')[0] || `git branch failed (exit ${result.code})`, exits.blocked);
  const branch = result.stdout.trimEnd();
  return branch.startsWith(`prototype/${n}-`) ? branch : null;
}

export async function removeCheckout(
  checkout: string,
  cwd: string,
  force = false,
  signal?: AbortSignal,
): Promise<void> {
  signal?.throwIfAborted();
  const result = await runGit(['worktree', 'remove', ...(force ? ['--force'] : []), checkout], { cwd, signal });
  signal?.throwIfAborted();
  if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
  process.stderr.write(result.stdout + result.stderr);
}

async function refuseDirty(checkout: string, branch: string): Promise<void> {
  const status = await runGit(['status', '--porcelain'], { cwd: checkout });
  if (status.code !== 0) throw new HostError(status.stderr.trimEnd(), exits.blocked);
  if (!status.stdout) return;
  const unfinished = (await readBase(branch, checkout)) === moving;
  throw new HostError(
    unfinished ? unfinishedLine(branch, checkout) : `the lane worktree is dirty: ${checkout}; commit first`,
    exits.prerequisite,
  );
}

export async function forwardLane(
  lane: Readonly<{ branch: string; checkout: string; from: string; to: string }>,
  cwd: string,
): Promise<void> {
  const { branch, checkout, from, to } = lane;
  if (checkout) await refuseDirty(checkout, branch);
  const result = checkout
    ? await runGit(['merge', '-q', '--ff-only', to], { cwd: checkout })
    : await runGit(['update-ref', `refs/heads/${branch}`, to, from], { cwd });
  if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
}

export async function moveLane(checkout: string, branch: string, base: string, n: IssueKey): Promise<void> {
  await refuseDirty(checkout, branch);
  await writeBase(branch, moving, checkout);
  await rm(await markerOf(checkout), { force: true });
  const result = await runGit(['checkout', '-q', '--no-track', '-B', branch, `origin/${base}`], { cwd: checkout });
  if (result.code !== 0)
    throw new HostError(
      `${result.stderr.trimEnd()}\n${printable(`cannot move ${branch} to origin/${base}; run celetis --agent <host> worktree ${n} again`)}`,
      exits.blocked,
    );
  await writeBase(branch, base, checkout);
}

export async function updateLane(checkout: string, branch: string, base: string, n: IssueKey): Promise<void> {
  const git = (args: string[]) => runGit(args, { cwd: checkout });
  const upstream = `origin/${base}`;
  const contains = async (ancestor: string, descendant: string) => {
    const result = await git(['merge-base', '--is-ancestor', ancestor, descendant]);
    if (result.code > 1) throw new HostError(result.stderr.trimEnd(), exits.blocked);
    return result.code === 0;
  };
  if (await contains(upstream, 'HEAD')) return;
  await refuseDirty(checkout, branch);
  const merge = (await contains('HEAD', upstream))
    ? await git(['merge', '-q', '--ff-only', upstream])
    : await git(['merge', '--no-ff', '--no-edit', '-m', keyedSubject(`Merge ${upstream} into ${branch}`, n), upstream]);
  if (merge.code === 0) return;
  const unmerged = await git(['ls-files', '-u']);
  const abort = await git(['merge', '--abort']);
  const conflict = unmerged.code === 0 && unmerged.stdout !== '' && abort.code === 0;
  throw new HostError(
    [
      merge.stdout.trim(),
      merge.stderr.trim(),
      printable(
        conflict
          ? `cannot merge ${upstream} into ${branch}: a conflict; merge it in ${checkout} and commit, then run celetis --agent <host> worktree ${n} again`
          : `cannot merge ${upstream} into ${branch}; merge it by hand and commit, then run the step again`,
      ),
    ]
      .filter(Boolean)
      .join('\n'),
    conflict ? exits.repair : exits.blocked,
  );
}

const refusedWith403 = (stderr: string) =>
  /^(?:error: RPC failed; HTTP 403 |fatal: unable to access .*: The requested URL returned error: 403$)/m.test(stderr);

export const refusedDeletion = (branch: string) =>
  `GitHub refused the deletion of origin/${branch} with HTTP 403; the local lane is gone; delete the remote branch from a session with write access`;

export async function deleteRemoteBranches(
  branches: readonly string[],
  cwd: string,
  signal?: AbortSignal,
): Promise<readonly string[]> {
  const refs = branches.map((branch) => `refs/heads/${branch}`);
  signal?.throwIfAborted();
  const deletion = await runGit(['push', '-q', 'origin', '--delete', ...refs], { cwd, signal });
  signal?.throwIfAborted();
  if (deletion.code === 0) return [];
  const left = await runGit(['ls-remote', '--heads', 'origin', ...refs], { cwd, signal });
  signal?.throwIfAborted();
  process.stderr.write(left.stderr);
  const failed = new HostError(`${deletion.stdout}${deletion.stderr}`.trimEnd(), exits.blocked);
  if (left.code !== 0) throw failed;
  const listed = new Set(left.stdout.split('\n').map((line) => line.slice(line.indexOf('\t') + 1)));
  const staying = branches.filter((branch) => listed.has(`refs/heads/${branch}`));
  if (staying.length > 0 && !refusedWith403(deletion.stderr)) throw failed;
  return staying;
}

export type Deletion = 'gone' | 'moved' | 'refused';

export async function deleteBranchAt(
  branch: string,
  tip: string,
  cwd: string,
  signal?: AbortSignal,
): Promise<Deletion> {
  const ref = `refs/heads/${branch}`;
  signal?.throwIfAborted();
  const deletion = await runGit(['push', '-q', `--force-with-lease=${ref}:${tip}`, 'origin', '--delete', ref], {
    cwd,
    signal,
  });
  signal?.throwIfAborted();
  if (deletion.code === 0) return 'gone';
  const left = await runGit(['ls-remote', '--heads', 'origin', ref], { cwd, signal });
  signal?.throwIfAborted();
  const failed = new HostError(`${deletion.stdout}${deletion.stderr}`.trimEnd(), exits.blocked);
  if (left.code !== 0) throw failed;
  const now = left.stdout
    .split('\n')
    .map((line) => line.split('\t'))
    .find(([, name]) => name === ref);
  if (now === undefined) return 'gone';
  if (now[0] !== tip) return 'moved';
  if (refusedWith403(deletion.stderr)) return 'refused';
  throw failed;
}

export async function removeLane(
  n: IssueKey,
  branch: string,
  checkout: string,
  cwd: string,
  signal?: AbortSignal,
): Promise<void> {
  const git = async (args: string[], output = false) => {
    signal?.throwIfAborted();
    const result = await runGit(args, { cwd, signal });
    signal?.throwIfAborted();
    if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
    if (output) process.stderr.write(result.stdout + result.stderr);
    return result.stdout.trimEnd();
  };
  const prototypes = await git(['branch', '--list', '--format=%(refname:lstrip=2)', prototypeGlob(n)]);
  for (const prototype of prototypes.split('\n').filter(Boolean)) {
    const at = await checkoutOf(prototype, cwd, signal);
    if (at) {
      signal?.throwIfAborted();
      await runGit(['worktree', 'unlock', at], { cwd, signal });
      await removeCheckout(at, cwd, false, signal);
    }
    await git(['branch', '-D', prototype], true);
  }
  if (checkout) {
    signal?.throwIfAborted();
    await runGit(['worktree', 'unlock', checkout], { cwd, signal });
    await removeCheckout(checkout, cwd, false, signal);
  }
  await git(['branch', '-D', branch], true);
}
