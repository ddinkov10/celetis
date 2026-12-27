import { join } from 'node:path';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { git, gitPrefix, runGit } from '../process/git.ts';
import { lessonFile, lessonsPath } from './record.ts';

declare const commitBrand: unique symbol;
export type CommitId = string & { readonly [commitBrand]: true };
export type StoreRevision = CommitId | 'none';

type CommittedFile = Readonly<{ mode: string; id: string }>;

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

export async function committedFiles(root: string, commit: CommitId): Promise<Map<string, CommittedFile>> {
  const listed = await git(['ls-tree', '-r', '-z', commit, '--', lessonsPath], root);
  const files = new Map<string, CommittedFile>();
  for (const line of listed.split('\0')) {
    const tab = line.indexOf('\t');
    const [mode, , id] = line.slice(0, tab).split(' ') as [string, string, string];
    if (tab >= 0) files.set(line.slice(tab + 1), { mode, id });
  }
  return files;
}

export async function readBlobs(root: string, ids: readonly string[]): Promise<Buffer[]> {
  const result = await runGit([...gitPrefix, 'cat-file', '--batch'], {
    cwd: root,
    timeout: 10_000,
    input: `${ids.join('\n')}\n`,
    bytes: true,
  });
  if (result.code !== 0)
    throw new HostError(
      [`git cat-file failed (exit ${result.code})`, result.stderr.trimEnd()].filter(Boolean).join('\n'),
      exits.blocked,
    );
  const output = Buffer.from(result.stdout, 'latin1');
  let at = 0;
  return ids.map((id) => {
    const end = output.indexOf('\n', at);
    const header = output.toString('latin1', at, end);
    const size = Number(header.startsWith(`${id} blob `) ? header.slice(id.length + 6) : Number.NaN);
    if (!Number.isInteger(size)) throw new HostError(`git cat-file cannot read the blob ${id}`, exits.blocked);
    at = end + size + 2;
    return output.subarray(end + 1, end + 1 + size);
  });
}

async function diskBlobs(root: string, paths: readonly string[]): Promise<Map<string, string>> {
  if (!paths.length) return new Map();
  const ids = (
    await git(['hash-object', '--no-filters', '--stdin-paths'], root, {
      input: paths.map((path) => join(root, path)).join('\n'),
    })
  ).split('\n');
  return new Map(paths.map((path, i) => [path, ids[i] as string]));
}

export async function storeRevision(root: string, live: readonly string[]): Promise<StoreRevision> {
  const head = await resolveCommit(root, 'HEAD');
  if (!head) return 'none';
  const committed = await committedFiles(root, head);
  const tracked = [...committed.keys()].filter((path) => lessonFile(path) === 'live');
  if (tracked.length !== live.length || live.some((path) => !committed.has(path))) return 'none';
  const disk = await diskBlobs(root, live);
  return live.every((path) => disk.get(path) === committed.get(path)?.id) ? head : 'none';
}

export async function changedSince(
  root: string,
  commit: CommitId,
  active: readonly string[],
): Promise<ReadonlySet<string>> {
  const committed = await committedFiles(root, commit);
  const disk = await diskBlobs(root, active);
  return new Set(active.filter((path) => committed.get(path)?.id !== disk.get(path)));
}
