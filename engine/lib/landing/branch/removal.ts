import { randomBytes } from 'node:crypto';
import { readdir, rm } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { HostError } from '../../command/errors.ts';
import { printable } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { runGit } from '../../process/git.ts';
import type { IssueKey } from '../../tracker/key.ts';
import type { Issue } from '../../tracker/tracker.ts';
import { alsoLabel, markedBranches } from '../../workflow/also.ts';
import { namedBranches, parentLabels } from '../../workflow/base.ts';
import { deleteBranchAt, type Tree, worktrees } from '../../workflow/worktree.ts';
import { described, type LandingTools } from '../frame.ts';

export type Removal = Readonly<{ branch: string; defaultBranch: string; from: string }>;

export type RemovalState = Readonly<{
  branch: string;
  main: string;
  from: string;
  unpushed: number;
  issues: readonly Pick<Issue, 'key' | 'labels' | 'parent'>[];
  parents: ReadonlyMap<IssueKey, readonly string[]>;
  lanes: readonly Readonly<{ branch: string; base: string; work: boolean }>[];
  checkouts: readonly Readonly<{ path: string; dirty: boolean }>[];
}>;

const same = (a: string, b: string) => resolve(a) === resolve(b);
const inside = (folder: string, path: string) => {
  const way = relative(resolve(path), resolve(folder));
  return way !== '..' && !way.startsWith(`..${sep}`) && !isAbsolute(way);
};

export function removalStops(state: RemovalState): readonly string[] {
  const { branch } = state;
  const shown = printable(branch);
  const lines: string[] = [];
  for (const issue of state.issues) {
    const own = namedBranches(issue.labels);
    const named = own.length > 0 || issue.parent === null ? own : namedBranches(state.parents.get(issue.parent) ?? []);
    if (named.includes(branch))
      lines.push(
        `#${issue.key} names ${shown} as its base; run celetis issue ${issue.key} base <branch> to name another`,
      );
    if (markedBranches(issue.labels).includes(branch))
      lines.push(`#${issue.key} has the mark ${printable(alsoLabel(branch))}; land it, or remove the label from it`);
  }
  for (const lane of state.lanes)
    if (lane.base === branch && lane.work)
      lines.push(`the lane ${printable(lane.branch)} has work on ${shown}; land it or delete it`);
  for (const checkout of state.checkouts) {
    const path = printable(checkout.path);
    if (same(checkout.path, state.main))
      lines.push(`the main checkout ${path} is on ${shown}; switch it to another branch`);
    else if (inside(state.from, checkout.path))
      lines.push(`the start folder is in the checkout ${path} of ${shown}; run the command from another folder`);
    if (checkout.dirty) lines.push(`the checkout ${path} of ${shown} has uncommitted changes; commit or discard them`);
  }
  if (state.unpushed > 0)
    lines.push(`${state.unpushed} commit(s) of ${shown} are not on origin; push them or drop them`);
  return lines;
}

async function read(tools: LandingTools, args: string[], absent: number | null = null, at = tools.main) {
  const result = await tools.gitRaw(args, at);
  if (result.code === 0) return result.stdout.replace(/\r?\n$/, '');
  if (result.code === absent) return null;
  throw new HostError(result.stderr.trimEnd() || `git ${args[0]} failed (exit ${result.code})`, exits.blocked);
}

export const sha = (tools: LandingTools, ref: string) => read(tools, ['rev-parse', '--verify', '-q', ref], 1);

export async function contains(tools: LandingTools, descendant: string, ancestor: string): Promise<boolean> {
  return (await read(tools, ['merge-base', '--is-ancestor', ancestor, descendant], 1)) !== null;
}

export async function originTip(tools: LandingTools, branch: string): Promise<string | null> {
  const ref = `refs/heads/${branch}`;
  const listed = (await read(tools, ['ls-remote', '--heads', 'origin', ref])) as string;
  const found = listed
    .split('\n')
    .map((line) => line.split('\t'))
    .find(([, name]) => name === ref);
  return found?.[0] ?? null;
}

async function fetchTips(tools: LandingTools, removal: Removal, tip: string | null): Promise<void> {
  const refspec = (name: string) => `+refs/heads/${name}:refs/remotes/origin/${name}`;
  const names = tip === null ? [removal.defaultBranch] : [removal.defaultBranch, removal.branch];
  await read(tools, ['fetch', '-q', 'origin', ...names.map(refspec)]);
}

// Git can still list a worktree with no folder. In a folder with no `.git`, `git status` can read the checkout around it.
async function dirty(tools: LandingTools, { path, prunable }: Tree): Promise<boolean> {
  const files = await readdir(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw new HostError(`cannot read the checkout ${printable(path)}: ${error.message}`, exits.blocked);
  });
  if (files.length === 0 || prunable) return files.length > 0;
  return ((await read(tools, ['status', '--porcelain'], null, path)) as string) !== '';
}

export async function readRemoval(tools: LandingTools, removal: Removal): Promise<RemovalState> {
  const { branch, defaultBranch } = removal;
  const { issues, parents } = await tools.tracked(async ({ tracker }) => {
    await tracker.sync();
    const open = (await tracker.issues('open')).filter((issue) => !issue.pull);
    const parents = new Map<IssueKey, readonly string[]>();
    for (const { labels, parent } of open) {
      if (parent === null || namedBranches(labels).length > 0 || parents.has(parent)) continue;
      const listed = open.find((issue) => issue.key === parent);
      parents.set(parent, listed ? listed.labels : await parentLabels(tracker, parent));
    }
    return { issues: open.map(({ key, labels, parent }) => ({ key, labels, parent })), parents };
  });
  const tip = await originTip(tools, branch);
  await fetchTips(tools, removal, tip);
  const trees = await worktrees(tools.main, tools.signal);
  const checkouts = await Promise.all(
    trees
      .filter((tree) => tree.branch === branch)
      .map(async (tree) => ({ path: tree.path, dirty: await dirty(tools, tree) })),
  );
  const tips = [...(tip === null ? [] : [`refs/remotes/origin/${branch}`]), `refs/remotes/origin/${defaultBranch}`];
  const unpushedOf = async (name: string) =>
    (await sha(tools, `refs/heads/${name}`)) === null
      ? 0
      : Number(await read(tools, ['rev-list', '--count', `refs/heads/${name}`, '--not', ...tips]));
  const records =
    (await read(tools, ['config', '--local', '-z', '--get-regexp', '^branch\\..*\\.celetis-base$'], 1)) ?? '';
  const lanes = await Promise.all(
    records
      .split('\0')
      .filter(Boolean)
      .map((record) => {
        const [key = '', base = ''] = record.split('\n');
        return { branch: key.slice('branch.'.length, -'.celetis-base'.length), base };
      })
      .filter((lane) => lane.base === branch)
      .map(async (lane) => {
        const tree = trees.find((candidate) => candidate.branch === lane.branch);
        return {
          ...lane,
          work: (await unpushedOf(lane.branch)) > 0 || (tree !== undefined && (await dirty(tools, tree))),
        };
      }),
  );
  return {
    branch,
    main: tools.main,
    from: removal.from,
    unpushed: await unpushedOf(branch),
    issues,
    parents,
    lanes,
    checkouts,
  };
}

// No signal: a stopped landing must remove the worktree too. On Windows, `git worktree remove` deletes through a junction, so `rm` comes first.
export async function dropWorktree(worktree: string, main: string): Promise<void> {
  await rm(worktree, { recursive: true, force: true });
  const { stderr } = await runGit(['worktree', 'remove', '--force', '--force', worktree], { cwd: main });
  if ((await worktrees(main)).some(({ path }) => same(path, worktree)))
    throw new HostError(stderr.trimEnd() || `Git still lists the worktree ${printable(worktree)}`, exits.blocked);
}

// `git worktree move` refuses a main, locked, replaced, or used worktree before the first file goes away.
async function dropCheckout(tools: LandingTools, tree: Tree): Promise<void> {
  const { path } = tree;
  if (await dirty(tools, tree))
    throw new HostError(`the checkout ${printable(path)} has uncommitted changes`, exits.blocked);
  if (tree.prunable) return dropWorktree(path, tools.main);
  const aside = join(dirname(path), `remove-${randomBytes(8).toString('hex')}`);
  await read(tools, ['worktree', 'move', path, aside]).catch((error: unknown) => {
    throw new HostError(`cannot remove the checkout ${printable(path)}: ${described(error)}`, exits.blocked);
  });
  await dropWorktree(aside, tools.main);
}

export async function dropTemporary(tools: LandingTools, ref: string, commit?: string): Promise<void> {
  const warn = (cause: string) => console.log(`land: warning: cannot delete origin/${ref}: ${cause}`);
  try {
    const tip = commit ?? (await originTip(tools, ref));
    const deletion = tip === null ? 'gone' : await deleteBranchAt(ref, tip, tools.main, tools.signal);
    if (deletion === 'moved') warn('it got a new commit');
    if (deletion === 'refused') warn('GitHub refused the deletion with HTTP 403');
  } catch (error) {
    warn(tools.signal.aborted ? 'the landing stopped' : described(error));
  }
}

export const stopText = (branch: string, causes: readonly string[], landed: boolean): string => {
  const shown = printable(branch);
  return `${shown} stays${landed ? ' after the landing' : ''}: ${causes.join('; ')}; fix each cause, then run celetis land --branch ${shown} --remove again`;
};

export async function removeBranch(tools: LandingTools, removal: Removal, landed: boolean): Promise<void> {
  const { branch, defaultBranch } = removal;
  const shown = printable(branch);
  const stop = (causes: readonly string[]): never =>
    tools.die(landed ? 'cleanup' : 'prerequisite', stopText(branch, causes, landed));
  const failed = (error: unknown): never => {
    tools.interrupted();
    tools.emitError(error);
    return tools.die('cleanup', `the removal of ${shown} stopped; run celetis land --branch ${shown} --remove again`);
  };
  const state = await readRemoval(tools, removal);
  const tip = await originTip(tools, branch);
  await fetchTips(tools, removal, tip);
  const stops = [...removalStops(state)];
  const defaultRef = `refs/remotes/origin/${defaultBranch}`;
  if (tip !== null && !(await contains(tools, defaultRef, tip)))
    stops.push(`origin/${shown} has commits that ${printable(defaultBranch)} lacks; land them first`);
  if (stops.length > 0) stop(stops);
  const deletion = tip === null ? 'gone' : await deleteBranchAt(branch, tip, tools.main, tools.signal).catch(failed);
  if (deletion === 'moved') stop([`origin/${shown} got a new commit before the deletion`]);
  if (deletion === 'refused')
    console.log(
      `land: warning: GitHub refused the deletion of origin/${shown} with HTTP 403; delete the remote branch from a session with write access`,
    );
  const lacking = await (async () => {
    for (const tree of (await worktrees(tools.main, tools.signal)).filter((candidate) => candidate.branch === branch)) {
      tools.interrupted();
      await dropCheckout(tools, tree);
    }
    const local = await sha(tools, `refs/heads/${branch}`);
    if (local === null) return false;
    if (!(await contains(tools, defaultRef, local))) return true;
    await read(tools, ['branch', '-q', '-D', '--', branch]);
    return false;
  })().catch(failed);
  if (lacking) stop([`the local ${shown} has commits that ${printable(defaultBranch)} lacks`]);
  if (deletion === 'gone') console.log(`land: ${shown} and its worktrees are gone`);
}
