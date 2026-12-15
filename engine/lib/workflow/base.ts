import { HostError } from '../command/errors.ts';
import { printable } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { type GitOptions, runGit } from '../process/git.ts';
import type { IssueKey } from '../tracker/key.ts';
import { type Issue, type Tracker, TrackerError } from '../tracker/tracker.ts';
import { branchPattern, isLaneBranch, laneKey } from './workflow.ts';

export type BaseLabel = `base:${string}`;

export const baseLabel = (branch: string): BaseLabel => `base:${branch}`;

export const branchOfLabel = (label: string): string | null => (/^base:/i.test(label) ? label.slice(5) : null);

export type NamedBase = Readonly<{ kind: 'branch'; branch: string } | { kind: 'refused'; reason: string }>;

async function read(args: readonly string[], absent: number | null, options: GitOptions = {}): Promise<string | null> {
  const result = await runGit(args, options);
  options.signal?.throwIfAborted();
  if (result.code === 0) return result.stdout.replace(/\r?\n$/, '');
  // A git that did not start also gives code 1, with a message.
  if (result.code === absent && !(absent === 1 && result.stderr)) return null;
  throw new HostError(result.stderr.trimEnd() || `git ${args[0]} failed (exit ${result.code})`, exits.blocked);
}

export async function validBranch(branch: string): Promise<boolean> {
  // git check-ref-format accepts both as the name of a branch ref.
  if (branch === 'HEAD' || branch.startsWith('-')) return false;
  return (await read(['check-ref-format', `refs/heads/${branch}`], 1)) !== null;
}

const baseLabels = (labels: readonly string[]) => labels.filter((label) => branchOfLabel(label) !== null);

export const namedBranches = (labels: readonly string[]): readonly string[] =>
  baseLabels(labels).map((label) => branchOfLabel(label) as string);

export const parentLabels = (tracker: Pick<Tracker, 'issue'>, parent: IssueKey): Promise<readonly string[]> =>
  tracker.issue(parent).then(
    (issue) => issue.labels,
    (error: unknown) => {
      if (error instanceof TrackerError && error.notFound && !error.untrusted) return [];
      throw error;
    },
  );

export async function namedBase(
  tracker: Pick<Tracker, 'issue'>,
  issue: Pick<Issue, 'key' | 'labels' | 'parent'>,
  defaultBranch: string,
  valid = validBranch,
): Promise<NamedBase> {
  let holder = issue.key;
  let found = baseLabels(issue.labels);
  if (found.length === 0 && issue.parent !== null) {
    holder = issue.parent;
    found = baseLabels(await parentLabels(tracker, holder));
  }
  const refused = (reason: string): NamedBase => ({ kind: 'refused', reason: printable(`#${holder} ${reason}`) });
  const [label] = found;
  if (label === undefined) return { kind: 'branch', branch: defaultBranch };
  if (found.length > 1) return refused(`has several base labels (${found.join(' ')}); keep one`);
  const branch = branchOfLabel(label) as string;
  if (!(await valid(branch))) return refused(`has the label ${label}, which names no valid branch; correct it`);
  if (branchPattern(issue.key).test(branch)) {
    const lane = holder === issue.key ? 'its own lane branch' : `the lane branch of #${issue.key}`;
    return refused(`names ${lane} ${branch} as its base; name another branch`);
  }
  return { kind: 'branch', branch };
}

export type Verdict = 'same' | 'move' | 'differs' | 'missing';

export function verdictOf(
  state: Readonly<{ named: string; lane: string | null; onOrigin: boolean; ownCommits: boolean }>,
): Verdict {
  if (!state.onOrigin) return 'missing';
  if (state.lane === null || state.lane === state.named) return 'same';
  return state.ownCommits ? 'differs' : 'move';
}

// The colon keeps this value apart from each branch name.
export const moving = ':moving';

const record = (branch: string) => `branch.${branch}.celetis-base`;

export function readBase(
  branch: string,
  cwd: string,
  options: Pick<GitOptions, 'signal' | 'execute' | 'timeout'> = {},
): Promise<string | null> {
  return read(['config', '--local', '--get', '--', record(branch)], 1, { ...options, cwd });
}

export async function writeBase(branch: string, base: string, cwd: string): Promise<void> {
  await read(['config', '--local', '--', record(branch), base], null, { cwd });
}

export async function onOrigin(base: string, cwd: string, signal?: AbortSignal): Promise<boolean> {
  const args = ['ls-remote', '--exit-code', '--', 'origin', `refs/heads/${base}`];
  return (await read(args, 2, { cwd, signal })) !== null;
}

export function folderBase(branch: string, record: string | null, defaultBranch: string): string {
  if (branch === '' || branch === defaultBranch || branch.startsWith('prototype/')) return defaultBranch;
  return isLaneBranch(branch) ? (record ?? defaultBranch) : branch;
}

export async function proposedBase(cwd: string, defaultBranch: string): Promise<string> {
  const branch = (await read(['branch', '--show-current'], null, { cwd })) ?? '';
  const record = isLaneBranch(branch) ? await readBase(branch, cwd) : null;
  if (record === moving)
    throw new HostError(
      printable(
        `the move of ${branch} to its base stopped; run celetis --agent <host> worktree ${laneKey(branch) ?? '<n>'}`,
      ),
      exits.prerequisite,
    );
  const candidate = folderBase(branch, record, defaultBranch);
  if (candidate === defaultBranch) return candidate;
  return (await onOrigin(candidate, cwd)) ? candidate : defaultBranch;
}

export const baseRefspec = (base: string): string => `+refs/heads/${base}:refs/remotes/origin/${base}`;

export const differsLine = (n: IssueKey, named: string, lane: string, branch: string, checkout: string): string =>
  printable(
    `the base of #${n} is now ${named}, but ${
      lane === moving
        ? `${branch} has its own work and its last move did not end;`
        : `${branch} has work from ${lane}; name ${lane} again, or`
    } delete the lane (${checkout && `git worktree remove ${checkout}, then `}git branch -D ${branch}) and start again`,
  );

export const unfinishedLine = (branch: string, checkout: string): string =>
  printable(
    `the last move of ${branch} did not end and ${checkout} has changed files; save each file of your own, then delete the lane (git worktree remove --force ${checkout}, then git branch -D ${branch}) and start again`,
  );

export const missingLine = (n: IssueKey, named: string): string =>
  printable(`the base ${named} of #${n} is not on origin; push that branch, or name another base`);

export async function landingBase(
  n: IssueKey,
  branch: string,
  defaultBranch: string,
  cwd: string,
  signal?: AbortSignal,
): Promise<NamedBase> {
  const base = (await readBase(branch, cwd, { signal })) ?? defaultBranch;
  if (base === moving)
    return {
      kind: 'refused',
      reason: printable(
        `the move of ${branch} to its base stopped; run celetis --agent <host> worktree ${n}, then land again`,
      ),
    };
  if (base !== defaultBranch && !(await onOrigin(base, cwd, signal)))
    return { kind: 'refused', reason: missingLine(n, base) };
  return { kind: 'branch', branch: base };
}
