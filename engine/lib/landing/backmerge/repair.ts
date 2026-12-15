import { stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { HostError } from '../../command/errors.ts';
import { printable } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { streamBun } from '../../process/process.ts';
import { laneFolder } from '../../state/state.ts';
import { baseRefspec } from '../../workflow/base.ts';
import { runSetup, worktrees } from '../../workflow/worktree.ts';
import { contains, dropWorktree, sha } from '../branch/removal.ts';
import { described, type LandingTools } from '../frame.ts';
import { temporaryNames } from '../target.ts';
import type { BackMerge } from './backmerge.ts';

export type Repair = Readonly<
  | { kind: 'none' }
  | { kind: 'pending'; worktree: string; cause: string }
  | { kind: 'ready'; worktree: string; tip: string }
>;

const placeOf = (tools: LandingTools, branch: string) => {
  const { folder, ref } = temporaryNames(branch, 'repair');
  return { worktree: join(laneFolder(tools.main), folder), local: ref };
};

export const nextAct = (again: string) => `fix it there, commit, run the verify gate, then ${again}`;

async function present(worktree: string): Promise<boolean> {
  return stat(worktree).then(
    () => true,
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return false;
      throw new HostError(`cannot read the repair worktree ${printable(worktree)}: ${error.message}`, exits.blocked);
    },
  );
}

async function merging(tools: LandingTools, worktree: string): Promise<boolean> {
  const head = await tools.gitRaw(['rev-parse', '-q', '--verify', 'MERGE_HEAD'], worktree);
  if (head.code > 1) throw new HostError(head.stderr.trimEnd(), exits.blocked);
  return head.code === 0;
}

const conflicted = async (tools: LandingTools, worktree: string) =>
  (await tools.git(['diff', '--name-only', '--diff-filter=U', '-z'], undefined, worktree))
    .split('\0')
    .filter(Boolean)
    .map(printable)
    .join(', ');

// A repair that lacks the moved branch takes its new tip by a merge, so the put never drops a commit of the branch.
export async function readRepair(
  tools: LandingTools,
  request: Pick<BackMerge, 'branch' | 'defaultBranch' | 'landed' | 'again'>,
  branchTip: string,
): Promise<Repair> {
  const { git, gitRaw, die } = tools;
  const { branch, defaultBranch, landed, again } = request;
  const { worktree } = placeOf(tools, branch);
  if (!(await present(worktree))) return { kind: 'none' };
  const pending = (cause: string): Repair => ({ kind: 'pending', worktree, cause });
  const listed = (await worktrees(tools.main, tools.signal)).some((tree) => tree.path === resolve(worktree));
  if (!listed) return pending('the folder is no worktree of this repository; remove the folder');
  if (await merging(tools, worktree)) return pending('its merge is not committed');
  if ((await git(['status', '--porcelain'], undefined, worktree)) !== '') return pending('it has uncommitted changes');
  let tip = await git(['rev-parse', 'HEAD'], undefined, worktree);
  if (landed !== null && !(await contains(tools, tip, landed)))
    return pending(
      `it lacks the landed commit ${landed}; merge ${printable(defaultBranch)} into the repair there and commit it`,
    );
  if (!(await contains(tools, tip, branchTip)) && !(await contains(tools, branchTip, tip))) {
    const shown = printable(branch);
    const merge = await gitRaw(
      ['merge', '--no-ff', '-q', '-m', `chore: merge ${branch} into its repair`, branchTip],
      worktree,
    );
    if (merge.code !== 0) {
      if (!(await merging(tools, worktree))) throw new HostError(merge.stderr.trimEnd(), exits.blocked);
      die(
        'repair',
        `${shown} changed, and its new commits conflict with the repair in ${await conflicted(tools, worktree)}; the repair worktree ${printable(worktree)} holds the started merge; ${nextAct(again)}`,
      );
    }
    tip = await git(['rev-parse', 'HEAD'], undefined, worktree);
  }
  return { kind: 'ready', worktree, tip };
}

export async function keepRepair(
  tools: LandingTools,
  request: Pick<BackMerge, 'branch' | 'defaultBranch' | 'again'>,
  from: Readonly<{ conflict: true; base: string; source: string } | { conflict: false; commit: string }>,
): Promise<never> {
  const { main, config, signal, git, gitRaw, die } = tools;
  const { branch, defaultBranch, again } = request;
  const shown = printable(branch);
  const shownDefault = printable(defaultBranch);
  const { worktree, local } = placeOf(tools, branch);
  const path = printable(worktree);
  await dropWorktree(worktree, main).catch((error: unknown) =>
    die('blocked', `cannot remove the leftover repair worktree ${path}: ${described(error)}`),
  );
  await git(['worktree', 'add', '-q', '-B', local, worktree, from.conflict ? from.base : from.commit]);
  let files = '';
  if (from.conflict) {
    const merge = await gitRaw(
      ['merge', '--no-ff', '-q', '-m', `chore: merge ${defaultBranch} into ${branch}`, from.source],
      worktree,
    );
    files = await conflicted(tools, worktree);
    if (merge.code !== 0 && files === '') throw new HostError(merge.stderr.trimEnd(), exits.blocked);
  }
  const setup = await runSetup(worktree, config, main, (file, args, cwd) => streamBun(file, args, cwd, signal)).catch(
    (error: unknown) => {
      tools.interrupted();
      tools.emitError(error);
      return -1;
    },
  );
  tools.interrupted();
  const setupLine = setup === 0 ? '' : `; its setup ${config.worktreeSetup} failed with status ${setup}`;
  if (from.conflict)
    die(
      'repair',
      `${shownDefault} conflicts with ${shown} in ${files}; the repair worktree ${path} holds the started merge${setupLine}; ${nextAct(again)}`,
    );
  return die(
    'checks',
    `the repair worktree ${path} holds the merge of ${shownDefault} into ${shown} that failed the checks${setupLine}; ${nextAct(again)}`,
  );
}

export async function dropRepair(tools: LandingTools, branch: string): Promise<void> {
  const { worktree, local } = placeOf(tools, branch);
  const path = printable(worktree);
  try {
    const kept = await present(worktree);
    const branchTip = await sha(tools, `refs/heads/${local}`);
    if (!kept && branchTip === null) return;
    await tools.git(['fetch', '-q', 'origin', baseRefspec(branch)]);
    const target = `refs/remotes/origin/${branch}`;
    const stays = (cause: string) => console.log(`land: warning: the repair worktree ${path} stays: ${cause}`);
    if (kept) {
      if ((await merging(tools, worktree)) || (await tools.git(['status', '--porcelain'], undefined, worktree)) !== '')
        return stays('it has uncommitted changes');
      if (!(await contains(tools, target, await tools.git(['rev-parse', 'HEAD'], undefined, worktree))))
        return stays(`it has commits that ${printable(branch)} lacks`);
      await dropWorktree(worktree, tools.main);
    }
    if (branchTip !== null) {
      if (!(await contains(tools, target, branchTip)))
        return stays(`its branch ${local} has commits that ${printable(branch)} lacks`);
      await tools.git(['branch', '-q', '-D', '--', local]);
    }
  } catch (error) {
    tools.interrupted();
    console.log(`land: warning: cannot remove the repair worktree ${path}: ${described(error)}`);
  }
}
