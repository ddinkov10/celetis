import { type CodeHost, CodeHostError } from '../code-host/code-host.ts';
import { HostError } from '../command/errors.ts';
import { printable } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { runGit } from '../process/git.ts';
import type { IssueKey } from '../tracker/key.ts';
import { baseRefspec, validBranch } from './base.ts';
import { keyedSubject, laneKey, subjectKey } from './workflow.ts';

export type LandedInput = Readonly<{
  branch: string;
  trunk: string;
  landing: 'merge' | 'pr';
  cwd: string;
  signal?: AbortSignal;
  codeHost: CodeHost;
}>;

export const landedKey = (branch: string): string => `branch.${branch}.celetis-landed`;

export type MarkFacts = Readonly<{ branch: string; valid: boolean; onOrigin: boolean; hasChange: boolean }>;

export async function readMarks(
  marks: readonly string[],
  landedAt: string | null,
  cwd: string,
  signal?: AbortSignal,
): Promise<readonly MarkFacts[]> {
  if (marks.length === 0) return [];
  const run = async (args: readonly string[], message: string, absent: number | null = null) => {
    const result = await runGit(args, { cwd, signal });
    signal?.throwIfAborted();
    if (result.code === 0) return result.stdout;
    if (result.code === absent && !result.stderr) return null;
    throw new HostError(result.stderr.trimEnd() || message, exits.blocked);
  };
  const listed = (await run(['ls-remote', '--heads', 'origin'], 'cannot list the branches of origin')) as string;
  const heads = new Set(listed.split('\n').map((line) => line.split('\t')[1]));
  const valid = await Promise.all(marks.map(validBranch));
  const present = marks.filter((mark, i) => valid[i] && heads.has(`refs/heads/${mark}`));
  if (landedAt !== null && present.length > 0)
    await run(
      ['fetch', '-q', 'origin', ...present.map(baseRefspec)],
      `cannot fetch ${present.map(printable).join(' ')} from origin`,
    );
  return Promise.all(
    marks.map(async (branch, i) => {
      const onOrigin = present.includes(branch);
      const hasChange =
        landedAt !== null &&
        onOrigin &&
        (await run(
          ['merge-base', '--is-ancestor', landedAt, `refs/remotes/origin/${branch}`],
          'git merge-base failed',
          1,
        )) !== null;
      return { branch, valid: valid[i] === true, onOrigin, hasChange };
    }),
  );
}

export async function keyedCommit(
  git: (args: string[]) => Promise<string>,
  n: IssueKey,
  laneBase: string,
): Promise<string | null> {
  const listed = await git([
    'log',
    '--format=%H%x09%s',
    '--fixed-strings',
    `--grep=${keyedSubject('', n).trimStart()}`,
    `origin/${laneBase}`,
  ]);
  const found = listed.split('\n').find((line) => subjectKey(line.slice(line.indexOf('\t') + 1)) === n);
  return found?.slice(0, found.indexOf('\t')) ?? null;
}

export async function landedCommit(input: LandedInput): Promise<string | null> {
  const { branch, trunk, landing, cwd, signal, codeHost } = input;
  const read = async (args: readonly string[], absent: number | null = null): Promise<string | null> => {
    const result = await runGit(args, { cwd, signal });
    signal?.throwIfAborted();
    if (result.code === 0) return result.stdout.trimEnd();
    if (result.code === absent && !result.stderr) return null;
    throw new HostError(result.stderr.trimEnd() || `git ${args[0]} failed (exit ${result.code})`, exits.blocked);
  };
  const onTrunk = `refs/remotes/origin/${trunk}`;
  const contained = async (commit: string) => {
    await read(['fetch', '-q', 'origin', baseRefspec(trunk)]);
    return (await read(['merge-base', '--is-ancestor', commit, onTrunk], 1)) !== null;
  };
  if (landing === 'merge') {
    const recorded = await read(['config', '--get', landedKey(branch)], 1);
    return recorded !== null && (await contained(recorded)) ? recorded : null;
  }
  const tip = await read(['rev-parse', '--verify', '-q', `refs/heads/${branch}`], 1);
  if (tip === null) return null;
  const closed = await codeHost.pulls({ head: branch, state: 'closed' }).catch((error: unknown) => {
    if (error instanceof CodeHostError) throw new HostError(error.text, exits.blocked);
    throw error;
  });
  const pull = closed.find((each) => each.mergedAt && each.base.ref === trunk && each.head.sha === tip);
  if (!pull) return null;
  if (pull.mergeCommit && (await contained(pull.mergeCommit))) return pull.mergeCommit;
  const n = laneKey(branch);
  const found =
    n === null
      ? ''
      : await read([
          'log',
          '-n',
          '1',
          '--format=%H',
          '--fixed-strings',
          `--grep=${keyedSubject('', n).trimStart()}`,
          onTrunk,
        ]);
  if (!found)
    throw new HostError(
      `PR #${pull.number} is merged, but origin/${printable(trunk)} has no commit of ${printable(branch)}: ${pull.url}`,
      exits.blocked,
    );
  return found;
}
