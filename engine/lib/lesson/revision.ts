import { join } from 'node:path';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { gitPrefix, runGit } from '../process/git.ts';
import { lessonFile, lessonsPath } from './record.ts';

declare const commitBrand: unique symbol;
export type CommitId = string & { readonly [commitBrand]: true };
export type StoreRevision = CommitId | 'none';

async function read(cwd: string, args: string[], input?: string) {
  const result = await runGit([...gitPrefix, ...args], { cwd, timeout: 10_000, input });
  if (result.code !== 0)
    throw new HostError(
      [`git ${args[0]} failed (exit ${result.code})`, result.stderr.trimEnd()].filter(Boolean).join('\n'),
      exits.blocked,
    );
  return result.stdout;
}

export async function resolveCommit(cwd: string, value: string): Promise<CommitId | null> {
  const result = await runGit(
    [...gitPrefix, 'rev-parse', '--verify', '--quiet', '--end-of-options', `${value}^{commit}`],
    { cwd, timeout: 10_000 },
  );
  if (result.code === 0) return result.stdout.trim() as CommitId;
  if (result.code === 1) return null;
  throw new HostError(
    [`git rev-parse failed (exit ${result.code})`, result.stderr.trimEnd()].filter(Boolean).join('\n'),
    exits.blocked,
  );
}

async function committedBlobs(root: string, commit: CommitId): Promise<Map<string, string>> {
  const listed = await read(root, ['ls-tree', '-r', '-z', commit, '--', lessonsPath]);
  const blobs = new Map<string, string>();
  for (const line of listed.split('\0')) {
    const tab = line.indexOf('\t');
    if (tab >= 0) blobs.set(line.slice(tab + 1), line.slice(0, tab).split(' ')[2] as string);
  }
  return blobs;
}

async function diskBlobs(root: string, paths: readonly string[]): Promise<Map<string, string>> {
  if (!paths.length) return new Map();
  const ids = (
    await read(root, ['hash-object', '--no-filters', '--stdin-paths'], paths.map((path) => join(root, path)).join('\n'))
  ).split('\n');
  return new Map(paths.map((path, i) => [path, ids[i] as string]));
}

export async function storeRevision(root: string, live: readonly string[]): Promise<StoreRevision> {
  const head = await resolveCommit(root, 'HEAD');
  if (!head) return 'none';
  const committed = await committedBlobs(root, head);
  const tracked = [...committed.keys()].filter((path) => lessonFile(path) === 'live');
  if (tracked.length !== live.length || live.some((path) => !committed.has(path))) return 'none';
  const disk = await diskBlobs(root, live);
  return live.every((path) => disk.get(path) === committed.get(path)) ? head : 'none';
}

export async function changedSince(
  root: string,
  commit: CommitId,
  active: readonly string[],
): Promise<ReadonlySet<string>> {
  const committed = await committedBlobs(root, commit);
  const disk = await diskBlobs(root, active);
  return new Set(active.filter((path) => committed.get(path) !== disk.get(path)));
}
