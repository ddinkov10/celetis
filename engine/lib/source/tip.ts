import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { engineBranch } from '../install/installation.ts';
import { git, runGit } from '../process/git.ts';

export type TrunkCheck =
  | Readonly<{ kind: 'current' }>
  | Readonly<{ kind: 'behind'; tip: string }>
  | Readonly<{ kind: 'diverged'; tip: string }>
  | Readonly<{ kind: 'unread'; reason: string }>;

export const tipTimeout = 30_000;

export async function fetchTrunkTip(
  main: string,
  branch: string,
  options: Readonly<{ signal?: AbortSignal; timeout?: number }> = {},
): Promise<string> {
  const fetched = await runGit(['fetch', '-q', 'origin', branch], { cwd: main, ...options });
  if (fetched.code !== 0)
    throw new HostError(`git fetch failed (exit ${fetched.code})\n${fetched.stderr.trimEnd()}`, exits.blocked);
  return git(['rev-parse', '--verify', `refs/remotes/origin/${branch}^{commit}`], main);
}

export async function isStrictAncestor(main: string, older: string, newer: string): Promise<boolean> {
  if (older === newer) return false;
  const result = await runGit(['merge-base', '--is-ancestor', older, newer], { cwd: main });
  if (result.code > 1)
    throw new HostError(`git merge-base failed (exit ${result.code})\n${result.stderr.trimEnd()}`, exits.blocked);
  return result.code === 0;
}

export async function trunkCheck(main: string, from: string, signal?: AbortSignal): Promise<TrunkCheck> {
  try {
    const { name } = await engineBranch(main);
    const tip = await fetchTrunkTip(main, name, { signal, timeout: tipTimeout });
    if (tip === from) return { kind: 'current' };
    return { kind: (await isStrictAncestor(main, from, tip)) ? 'behind' : 'diverged', tip };
  } catch (error) {
    const reason = (error instanceof Error ? error.message : String(error)).split('\n')[0] ?? '';
    return { kind: 'unread', reason };
  }
}
