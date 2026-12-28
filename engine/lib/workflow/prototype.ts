import type { Pull } from '../code-host/code-host.ts';
import { printable } from '../config/core.ts';
import type { IssueKey } from '../tracker/key.ts';
import { failureText, fetchBranches, heads, type LaneTip, leaseOf, originTip, read } from './origin.ts';
import { prototypeKey } from './workflow.ts';
import { printableLines } from './worktree.ts';

export type Standing = 'open' | 'closed' | 'none';

export type ArchiveIo = Readonly<{
  standing(key: IssueKey): Promise<Standing>;
  openPulls(): Promise<readonly Pick<Pull, 'head' | 'base'>[]>;
  log(line: string): void;
  warn(line: string): void;
}>;

export function archiveRef(branch: string, tip: string): string {
  return `refs/celetis/${branch}/${tip}`;
}

export async function archivePrototypes(
  landed: IssueKey,
  io: ArchiveIo,
  cwd: string,
  signal: AbortSignal,
): Promise<void> {
  const warn = (line: string, error: unknown) => {
    signal.throwIfAborted();
    io.warn(`${line}\n${printableLines(failureText(error) ?? String(error))}`);
  };
  const standings = new Map<IssueKey, Standing | 'unknown'>([[landed, 'closed']]);
  const standingOf = async (key: IssueKey) => {
    const known = standings.get(key);
    if (known !== undefined) return known;
    const standing = await io.standing(key).catch((error: unknown) => {
      warn(`cannot read #${key}; its prototype branches stay on origin`, error);
      return 'unknown' as const;
    });
    standings.set(key, standing);
    return standing;
  };
  const archive = async ({ branch, tip }: LaneTip) => {
    const ref = archiveRef(branch, tip);
    try {
      await fetchBranches([branch], cwd, signal);
      await read(
        ['push', '-q', '--atomic', leaseOf({ branch, tip }), 'origin', `${tip}:${ref}`, `:refs/heads/${branch}`],
        cwd,
        signal,
      );
      io.log(printable(`origin/${branch} is now ${ref}`));
    } catch (error) {
      if ((await originTip(branch, cwd, signal).catch(() => tip)) === null) return;
      warn(`cannot move origin/${printable(branch)} to the archive; the branch stays until a later landing`, error);
    }
  };
  try {
    const found = (await heads(['prototype/*'], cwd, signal)).flatMap((head) => {
      const key = prototypeKey(head.branch);
      return key === null ? [] : [{ ...head, key }];
    });
    if (found.length === 0) return;
    const held = new Set((await io.openPulls()).flatMap(({ head, base }) => [head.ref, base.ref]));
    for (const { key, ...head } of found)
      if (!held.has(head.branch) && (await standingOf(key)) === 'closed') await archive(head);
  } catch (error) {
    if (signal.aborted) io.warn('the archive of the prototype branches did not end; a later landing goes on with it');
    else warn('cannot archive the prototype branches; they stay on origin', error);
  }
}
