import { lstatSync } from 'node:fs';
import { lstat, realpath } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { findCheckout, mainCheckout, runGit } from '../process/git.ts';

const configName = '.celetis.yaml';
export const hasConfig = (folder: string) =>
  lstatSync(join(folder, configName), { throwIfNoEntry: false }) !== undefined;

export const isFile = (path: string) =>
  lstat(path).then(
    (stat) => stat.isFile(),
    () => false,
  );

export function nearestRoot(start: string, top: string, has: (folder: string) => boolean): string | null {
  for (let folder = start; ; folder = dirname(folder)) {
    if (has(folder)) return folder;
    if (folder === top || dirname(folder) === folder) return null;
  }
}

export function otherRoots(listing: string): string[] {
  return listing
    .split('\0')
    .filter(Boolean)
    .map((path) => path.slice(0, -configName.length).replace(/\/$/, ''))
    .sort();
}

export function elsewhereLine(top: string, folders: readonly string[]): string {
  return `celetis: this folder is outside the project root ${folders.map((folder) => join(top, folder)).join(' ')}; start there`;
}

export async function findProject(
  start: string,
  top: string,
  unwired: 'stop' | 'start',
): Promise<{ root: string; others: string[] }> {
  const root = nearestRoot(start, top, hasConfig);
  if (root !== null) return { root, others: [] };
  const listed = await runGit(
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', `:(glob)**/${configName}`],
    { cwd: top },
  );
  if (listed.code !== 0) throw new HostError(listed.stderr.trimEnd(), exits.blocked);
  // The index still lists a deleted file until the deletion is staged.
  const others = otherRoots(listed.stdout).filter((folder) => hasConfig(join(top, folder)));
  if (unwired === 'start') return { root: start, others };
  if (others.length > 0) throw new HostError(elsewhereLine(top, others), exits.prerequisite);
  return { root: top, others: [] };
}

export async function projectFolders(
  cwd: string,
): Promise<Readonly<{ root: string; top: string; main: string; mainTop: string }> | null> {
  const found = await findCheckout(cwd);
  if (found === null) return null;
  const { top } = found;
  const mainTop = await mainCheckout(cwd, found);
  const root = nearestRoot(await realpath(cwd), top, hasConfig) ?? top;
  return { root, top, main: join(mainTop, relative(top, root)), mainTop };
}
