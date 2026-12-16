import { join } from 'node:path';
import { HostError } from '../../command/errors.ts';
import { printable } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { laneFolder } from '../../state/state.ts';
import { baseRefspec } from '../../workflow/base.ts';
import { pullLine } from '../../workflow/worktree.ts';
import { type Combined, checkAndPut, mechanismOf, mergeTree, namedBranch, onOrigin } from '../branch/branch.ts';
import { contains, dropTemporary, dropWorktree, originTip } from '../branch/removal.ts';
import { onBranch } from '../checkout.ts';
import { described, framed, type LandingEnd, type LandingTools } from '../frame.ts';
import { againCommand, temporaryNames, type UpdateLanding } from '../target.ts';
import { dropRepair, keepRepair, nextAct, readRepair } from './repair.ts';

export type BackMerge = Readonly<{
  branch: string;
  trunk: string;
  defaultBranch: string;
  landed: string | null;
  again: string;
  stillWanted(): Promise<boolean>;
}>;

export async function backMerge(
  tools: LandingTools,
  request: BackMerge,
): Promise<Readonly<{ kind: 'done'; commit: string | null } | { kind: 'dropped' }>> {
  const { main, top, signal, git, die, sameSettings } = tools;
  const { branch, trunk, defaultBranch, again, stillWanted } = request;
  const shown = printable(branch);
  const shownTrunk = printable(trunk);
  const names = temporaryNames(branch, 'update');
  const worktree = join(laneFolder(top), names.folder);
  await dropWorktree(worktree, main).catch((error: unknown) =>
    die('blocked', `cannot remove the worktree ${worktree} of an earlier merge into ${shown}: ${described(error)}`),
  );
  const fetchBoth = () =>
    git(
      ['fetch', '-q', 'origin', baseRefspec(trunk), baseRefspec(branch)],
      ['blocked', `cannot fetch ${shownTrunk} and ${shown} from origin`],
    );
  await fetchBoth();
  const base = await git(['rev-parse', onOrigin(branch)]);
  const tip = await git(['rev-parse', onOrigin(trunk)]);
  let repair = await readRepair(tools, request, base);
  if (repair.kind === 'pending')
    die('prerequisite', `the repair worktree ${printable(repair.worktree)} is not ready: ${repair.cause}; ${again}`);
  if (repair.kind === 'ready' && (await contains(tools, base, repair.tip))) {
    await dropRepair(tools, branch);
    repair = { kind: 'none' };
  }
  if (repair.kind === 'none' && (await contains(tools, base, tip))) {
    await dropTemporary(tools, names.ref);
    return { kind: 'done', commit: null };
  }

  const repaired = repair.kind === 'ready' ? repair.tip : null;
  const repairedAt = repair.kind === 'ready' ? repair.worktree : null;
  const { tree, conflict } =
    repaired === null
      ? await mergeTree(tools, base, tip)
      : { tree: await git(['rev-parse', `${repaired}^{tree}`]), conflict: false };
  const subject = `chore: merge ${trunk} into ${branch}`;
  const moved = () => die('repair', `the head of ${shown} changed, and ${shown} is as it was; ${again}`);
  const preflight = async () => {
    await sameSettings(defaultBranch);
    await fetchBoth();
    if ((await git(['rev-parse', onOrigin(branch)])) !== base) moved();
  };
  const arrived = async (commit: string) => {
    await git(
      ['fetch', '-q', 'origin', baseRefspec(branch)],
      ['blocked', `cannot read ${shown} from origin, so ${shownTrunk} can be on it; ${again}`],
    );
    const head = await git(['rev-parse', onOrigin(branch)]);
    if (await contains(tools, head, commit)) return true;
    if (head !== base) moved();
    return false;
  };
  const dropped = async () => {
    await dropTemporary(tools, names.ref);
    console.log(`land: ${shown} is no longer marked; ${shown} is as it was`);
    return { kind: 'dropped' } as const;
  };
  if (conflict && !(await stillWanted())) return dropped();
  const make = async () => repaired ?? git(['commit-tree', tree, '-p', base, '-p', tip, '-m', subject]);
  const combined: Combined = {
    target: branch,
    source: trunk,
    base,
    tip,
    tree,
    subject,
    worktree,
    make,
    preflight,
    arrived,
  };
  const mechanism = mechanismOf(tools, combined, { ref: names.ref, again });
  await mechanism.ready();
  if (conflict) await keepRepair(tools, request, { conflict: true, base, source: tip });
  const made = await mechanism.commit();
  const commit = await checkAndPut(
    tools,
    combined,
    mechanism,
    made,
    `the merge of ${shownTrunk} into ${shown}`,
    async () => {
      await preflight();
      return stillWanted();
    },
  ).catch(async (error: unknown) => {
    if (!(error instanceof HostError) || error.code !== exits.checks) throw error;
    tools.emitError(error);
    if (repairedAt !== null)
      die('checks', `the repair in the worktree ${printable(repairedAt)} failed the checks; ${nextAct(again)}`);
    return keepRepair(tools, request, { conflict: false, commit: made });
  });
  if (commit === null) return dropped();
  if (await contains(tools, commit, tip)) console.log(`land: ${shownTrunk} is on ${shown}`);
  else console.log(`land: ${shown} has the repair, and lacks newer commits of ${shownTrunk}; ${again}`);
  await dropRepair(tools, branch);
  const pull = await pullLine(branch, top, signal);
  if (pull !== null) console.log(pull);
  if (await onBranch(tools, branch))
    console.log(`land: the main checkout did not move to origin/${shown}; run git pull on ${shown} there`);
  return { kind: 'done', commit };
}

export async function runUpdateLanding(landing: UpdateLanding, main: string, signal: AbortSignal): Promise<LandingEnd> {
  const branch = landing.update;
  const shown = printable(branch);
  return framed(landing.selection, main, signal, async (tools) => {
    const { defaultBranch, trunk } = await namedBranch(tools, branch);
    if (branch === defaultBranch) tools.die('usage', `${shown} is the default branch; name another branch`);
    if ((await originTip(tools, branch)) === null) tools.die('usage', `${shown} is not on origin; nothing to update`);
    const end = await backMerge(tools, {
      branch,
      trunk,
      defaultBranch,
      landed: null,
      again: `run ${againCommand(landing)} again`,
      stillWanted: async () => true,
    });
    if (end.kind === 'done' && end.commit === null)
      console.log(`land: ${shown} has all of ${printable(trunk)}; nothing to merge`);
    return { status: exits.done, defect: null, landed: null };
  });
}
