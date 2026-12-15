import { join } from 'node:path';
import { HostError } from '../../command/errors.ts';
import { printable } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { services } from '../../services/services.ts';
import { laneFolder } from '../../state/state.ts';
import { baseRefspec, validBranch } from '../../workflow/base.ts';
import { issueBranch } from '../../workflow/workflow.ts';
import { checkLessons, moveMain } from '../checkout.ts';
import { described, framed, type LandingEnd } from '../frame.ts';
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
  branch: string;
  defaultBranch: string;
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

const onOrigin = (branch: string) => `refs/remotes/origin/${branch}`;

export async function runBranchLanding(landing: BranchLanding, main: string, signal: AbortSignal): Promise<LandingEnd> {
  const { branch, remove, from } = landing;
  const shown = shownTarget(targetOf(landing));
  const again = `run ${againCommand(landing)} again`;
  return framed(landing.selection, main, signal, async (tools) => {
    const { config, git, gitRaw, checked, die, sameSettings, setCleanup, setLanded } = tools;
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
    const shownDefault = printable(defaultBranch);
    if (branch === defaultBranch) die('usage', `${shown} is the default branch; name another branch`);

    const names = temporaryNames(branch);
    const worktree = join(laneFolder(main), names.folder);
    await dropWorktree(worktree, main).catch((error: unknown) =>
      die('blocked', `cannot remove the worktree ${worktree} of an earlier landing: ${described(error)}`),
    );
    const pushed = (await originTip(tools, branch)) !== null;
    const local = await sha(tools, `refs/heads/${branch}`);
    if (!pushed && !(remove && local !== null)) die('usage', `${shown} is not on origin; nothing to land`);
    const fetchDefault = (message: string) =>
      git(['fetch', '-q', 'origin', baseRefspec(defaultBranch)], ['blocked', message]);
    const fetchBoth = () =>
      git(
        ['fetch', '-q', 'origin', baseRefspec(defaultBranch), baseRefspec(branch)],
        ['blocked', `cannot fetch ${shownDefault} and ${shown} from origin`],
      );
    await (pushed ? fetchBoth() : fetchDefault(`cannot fetch ${shownDefault} from origin`));
    const base = await git(['rev-parse', onOrigin(defaultBranch)]);
    const tip = pushed ? await git(['rev-parse', onOrigin(branch)]) : null;
    const removal = { branch, defaultBranch, from };
    if (!remove && local !== null && tip !== null) {
      const ahead = await git(['rev-list', '--count', local, '--not', tip, base]);
      if (ahead !== '0')
        console.log(`land: warning: ${ahead} commit(s) of the local ${shown} are not on origin and do not land`);
    }
    if (tip === null || (await contains(tools, base, tip))) {
      await dropTemporary(tools, names.ref);
      if (!remove) die('usage', `${shown} has no commit that ${shownDefault} lacks; nothing to land`);
      await removeBranch(tools, removal, false);
      return { status: exits.done, defect: null, landed: null };
    }

    const refuseStops = async () => {
      const stops = removalStops(await readRemoval(tools, removal));
      if (stops.length > 0) die('prerequisite', stopText(branch, stops, false));
    };
    if (remove) await refuseStops();

    const merge = await gitRaw(['merge-tree', '--write-tree', '--name-only', '--no-messages', '-z', base, tip]);
    const [tree, ...files] = merge.stdout.split('\0').filter(Boolean);
    if (merge.code > 1 || tree === undefined) throw new HostError(merge.stderr.trimEnd(), exits.blocked);
    const subject = `chore: merge ${branch} into ${defaultBranch}`;
    const preflight = async () => {
      await sameSettings();
      if ((await readDefault()) !== defaultBranch)
        die('blocked', `the default branch changed from ${shownDefault}; invoke landing again`);
      if (remove) await refuseStops();
      await fetchBoth();
      for (const [name, head] of [
        [defaultBranch, base],
        [branch, tip],
      ] as const)
        if ((await git(['rev-parse', onOrigin(name)])) !== head)
          die('repair', `the head of ${printable(name)} changed; ${again}`);
    };
    const arrived = async (commit: string) => {
      await fetchDefault(`cannot read ${shownDefault} from origin, so ${shown} can be on it; ${again}`);
      const head = await git(['rev-parse', onOrigin(defaultBranch)]);
      if (await contains(tools, head, commit)) return true;
      if (head !== base) die('repair', `the head of ${shownDefault} changed; ${again}`);
      return false;
    };
    const make = () => git(['commit-tree', tree, '-p', base, '-p', tip, '-m', subject]);
    const combined = { branch, defaultBranch, base, tip, tree, subject, worktree, make, preflight, arrived };
    const mechanism = config.landing === 'merge' ? mergeBranch(tools, combined, config) : prBranch(tools, combined);
    await mechanism.ready();
    if (merge.code === 1)
      die(
        'repair',
        `${shown} conflicts with ${shownDefault} in ${files.map(printable).join(', ')}; land an issue on ${shown} that takes the text of ${shownDefault}, or merge ${shownDefault} into ${shown} by hand and push it; then ${again}`,
      );
    const commit = await mechanism.commit();
    try {
      await git(['worktree', 'add', '-q', '--detach', worktree, commit]);
      await checkLessons(tools, worktree, shown);
      await mechanism.check(commit);
      await preflight();
      await mechanism.put(commit);
      setLanded({ trunk: defaultBranch });
      setCleanup(
        remove
          ? `${shown} is on ${shownDefault}, but its removal stopped; ${again}`
          : `${shown} is on ${shownDefault}, but the landing stopped; run git pull on ${shownDefault} in the main checkout`,
      );
      console.log(`land: ${shown} is on ${shownDefault}`);
    } finally {
      await dropWorktree(worktree, main).catch((error: unknown) =>
        console.log(`land: warning: cannot remove the temporary worktree ${worktree}: ${described(error)}`),
      );
    }
    if (!(await moveMain(tools, defaultBranch)).moved)
      console.log(
        `land: the main checkout did not move to origin/${shownDefault}; run git pull on ${shownDefault} there`,
      );
    if (remove) await removeBranch(tools, removal, true);
    return { status: exits.done, defect: null, landed: { trunk: defaultBranch } };
  });
}
