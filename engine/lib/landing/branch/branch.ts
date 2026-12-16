import { join } from 'node:path';
import { HostError } from '../../command/errors.ts';
import { printable } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { services } from '../../services/services.ts';
import { laneFolder } from '../../state/state.ts';
import { trunkOf } from '../../trunk/trunk.ts';
import { baseRefspec, validBranch } from '../../workflow/base.ts';
import { issueBranch } from '../../workflow/workflow.ts';
import { checkLessons, moveMain, readyMain } from '../checkout.ts';
import { described, framed, type LandingEnd, type LandingTools } from '../frame.ts';
import { againCommand, type BranchLanding, shownTarget, targetOf, temporaryNames } from '../target.ts';
import { mergeBranch } from './merge.ts';
import { prBranch } from './pr.ts';
import {
  contains,
  dropTemporary,
  dropWorktree,
  originTip,
  readRemoval,
  removalStops,
  removeBranch,
  sha,
  stopText,
} from './removal.ts';

export type Combined = Readonly<{
  target: string;
  source: string;
  base: string;
  tip: string;
  tree: string;
  subject: string;
  worktree: string;
  make(): Promise<string>;
  preflight(): Promise<void>;
  arrived(commit: string): Promise<boolean>;
}>;

export type BranchMechanism = Readonly<{
  ready(): Promise<void>;
  commit(): Promise<string>;
  check(commit: string): Promise<void>;
  put(commit: string): Promise<void>;
}>;

export const onOrigin = (branch: string): string => `refs/remotes/origin/${branch}`;

export async function namedBranch(
  tools: LandingTools,
  branch: string,
): Promise<Readonly<{ defaultBranch: string; trunk: string; readDefault(): Promise<string> }>> {
  const { config, main, signal, checked, die } = tools;
  const shown = printable(branch);
  if (!(await validBranch(branch))) die('usage', `${shown} is no valid branch name`);
  if (issueBranch(branch)) die('usage', `${shown} is the branch of an issue; land that issue`);
  const readDefault = async () => {
    const read = await checked(
      ({ codeHost }) => codeHost.repository(),
      `cannot read the default branch from ${services(config, main, signal).codeHost.name}`,
    );
    return read.defaultBranch;
  };
  const defaultBranch = await readDefault();
  const trunk = trunkOf(config, defaultBranch);
  const refused = trunkRefusal(branch, trunk, defaultBranch);
  if (refused !== null) die('usage', refused);
  return { defaultBranch, trunk, readDefault };
}

export function trunkRefusal(branch: string, trunk: string, defaultBranch: string): string | null {
  if (branch !== trunk) return null;
  return trunk === defaultBranch
    ? `${printable(branch)} is the default branch; name another branch`
    : `${printable(branch)} is the trunk; set the trunk to ${printable(defaultBranch)} first`;
}

export async function mergeTree(
  tools: LandingTools,
  base: string,
  tip: string,
): Promise<Readonly<{ tree: string; files: readonly string[]; conflict: boolean }>> {
  const merge = await tools.gitRaw(['merge-tree', '--write-tree', '--name-only', '--no-messages', '-z', base, tip]);
  const [tree, ...files] = merge.stdout.split('\0').filter(Boolean);
  if (merge.code > 1 || tree === undefined) throw new HostError(merge.stderr.trimEnd(), exits.blocked);
  return { tree, files, conflict: merge.code === 1 };
}

export function mechanismOf(
  tools: LandingTools,
  combined: Combined,
  pull: Readonly<{ ref: string; again: string }>,
): BranchMechanism {
  const { config } = tools;
  return config.landing === 'merge' ? mergeBranch(tools, combined, config) : prBranch(tools, combined, pull);
}

// The commit goes to the target only when `final` gives true right before the put.
export async function checkAndPut(
  tools: LandingTools,
  combined: Combined,
  mechanism: BranchMechanism,
  commit: string,
  shown: string,
  final: () => Promise<boolean>,
): Promise<string | null> {
  const { worktree } = combined;
  try {
    await tools.git(['worktree', 'add', '-q', '--detach', worktree, commit]);
    await checkLessons(tools, worktree, shown);
    await mechanism.check(commit);
    if (!(await final())) return null;
    await mechanism.put(commit);
    return commit;
  } finally {
    await dropWorktree(worktree, tools.main).catch((error: unknown) =>
      console.log(`land: warning: cannot remove the temporary worktree ${worktree}: ${described(error)}`),
    );
  }
}

export async function runBranchLanding(landing: BranchLanding, main: string, signal: AbortSignal): Promise<LandingEnd> {
  const { branch, remove, from } = landing;
  const shown = shownTarget(targetOf(landing));
  const again = `run ${againCommand(landing)} again`;
  return framed(landing.selection, main, signal, async (tools) => {
    const { top, config, git, die, sameSettings, setCleanup, setLanded } = tools;
    const { defaultBranch, trunk, readDefault } = await namedBranch(tools, branch);
    const shownTrunk = printable(trunk);

    const names = temporaryNames(branch, 'land');
    const worktree = join(laneFolder(top), names.folder);
    await dropWorktree(worktree, main).catch((error: unknown) =>
      die('blocked', `cannot remove the worktree ${worktree} of an earlier landing: ${described(error)}`),
    );
    const pushed = (await originTip(tools, branch)) !== null;
    const local = await sha(tools, `refs/heads/${branch}`);
    if (!pushed && !(remove && local !== null)) die('usage', `${shown} is not on origin; nothing to land`);
    const fetchTrunk = (message: string) => git(['fetch', '-q', 'origin', baseRefspec(trunk)], ['blocked', message]);
    const fetchBoth = () =>
      git(
        ['fetch', '-q', 'origin', baseRefspec(trunk), baseRefspec(branch)],
        ['blocked', `cannot fetch ${shownTrunk} and ${shown} from origin`],
      );
    await (pushed ? fetchBoth() : fetchTrunk(`cannot fetch ${shownTrunk} from origin`));
    const base = await git(['rev-parse', onOrigin(trunk)]);
    const tip = pushed ? await git(['rev-parse', onOrigin(branch)]) : null;
    const removal = { branch, trunk, from };
    if (!remove && local !== null && tip !== null) {
      const ahead = await git(['rev-list', '--count', local, '--not', tip, base]);
      if (ahead !== '0')
        console.log(`land: warning: ${ahead} commit(s) of the local ${shown} are not on origin and do not land`);
    }
    if (tip === null || (await contains(tools, base, tip))) {
      await dropTemporary(tools, names.ref);
      if (!remove) die('usage', `${shown} has no commit that ${shownTrunk} lacks; nothing to land`);
      await removeBranch(tools, removal, false);
      return { status: exits.done, defect: null, landed: null };
    }

    const refuseStops = async () => {
      const stops = removalStops(await readRemoval(tools, removal));
      if (stops.length > 0) die('prerequisite', stopText(branch, stops, false));
    };
    if (remove) await refuseStops();

    const { tree, files, conflict } = await mergeTree(tools, base, tip);
    const subject = `chore: merge ${branch} into ${trunk}`;
    const preflight = async () => {
      await sameSettings(defaultBranch);
      if ((await readDefault()) !== defaultBranch)
        die('blocked', `the default branch changed from ${printable(defaultBranch)}; invoke landing again`);
      if (remove) await refuseStops();
      await fetchBoth();
      for (const [name, head] of [
        [trunk, base],
        [branch, tip],
      ] as const)
        if ((await git(['rev-parse', onOrigin(name)])) !== head)
          die('repair', `the head of ${printable(name)} changed; ${again}`);
    };
    const arrived = async (commit: string) => {
      await fetchTrunk(`cannot read ${shownTrunk} from origin, so ${shown} can be on it; ${again}`);
      const head = await git(['rev-parse', onOrigin(trunk)]);
      if (await contains(tools, head, commit)) return true;
      if (head !== base) die('repair', `the head of ${shownTrunk} changed; ${again}`);
      return false;
    };
    const make = () => git(['commit-tree', tree, '-p', base, '-p', tip, '-m', subject]);
    const combined = {
      target: trunk,
      source: branch,
      base,
      tip,
      tree,
      subject,
      worktree,
      make,
      preflight,
      arrived,
    };
    const mechanism = mechanismOf(tools, combined, { ref: names.ref, again: `land ${shown} again` });
    if (config.landing === 'merge') await readyMain(tools, trunk, base);
    await mechanism.ready();
    if (conflict)
      die(
        'repair',
        `${shown} conflicts with ${shownTrunk} in ${files.map(printable).join(', ')}; run celetis land --update ${shown} to merge ${shownTrunk} into ${shown}; then ${again}`,
      );
    await checkAndPut(tools, combined, mechanism, await mechanism.commit(), shown, async () => {
      await preflight();
      return true;
    });
    const landed = trunk === defaultBranch ? { trunk } : null;
    setLanded(landed);
    setCleanup(
      remove
        ? `${shown} is on ${shownTrunk}, but its removal stopped; ${again}`
        : `${shown} is on ${shownTrunk}, but the landing stopped; run git pull on ${shownTrunk} in the main checkout`,
    );
    console.log(`land: ${shown} is on ${shownTrunk}`);
    if (!(await moveMain(tools, trunk)).moved)
      console.log(`land: the main checkout did not move to origin/${shownTrunk}; run git pull on ${shownTrunk} there`);
    if (remove) await removeBranch(tools, removal, true);
    return { status: exits.done, defect: null, landed };
  });
}
