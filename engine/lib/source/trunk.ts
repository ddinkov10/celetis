import { lstat, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { type Engine, engineAt, type GitEngine, installVersion } from '../install/installation.ts';
import { liveSessions } from '../install/live-sessions.ts';
import { runGit } from '../process/git.ts';
import { revision as fullRevision } from '../state/fields.ts';
import { trunkLock, withLock, writeAtomic } from '../state/state.ts';

export function trunkPaths(common: string) {
  const data = join(common, 'celetis');
  return { versions: join(data, 'versions'), current: join(data, 'current'), lock: trunkLock(data) };
}

const foreign = (path: string) =>
  new HostError(
    `celetis: ${path} is not a file of the celetis engine; move it away, then run the command again`,
    exits.prerequisite,
  );

export async function readTrunkCopy(common: string): Promise<Engine | null> {
  const paths = trunkPaths(common);
  const found = await lstat(paths.current).catch(() => null);
  if (!found) return null;
  const text = found.isFile() ? await readFile(paths.current, 'utf8') : '';
  const revision = text.slice(0, -1);
  const engine = text.endsWith('\n') && fullRevision.test(revision) ? await engineAt(paths, revision, '') : null;
  if (!engine) throw foreign(paths.current);
  return { ...engine, command: engine.entry };
}

export async function installTrunkCopy(
  at: Readonly<{ main: string; common: string; branch: string; revision: string }>,
): Promise<Engine> {
  const paths = trunkPaths(at.common);
  const remote = await runGit(['config', '--get', 'remote.origin.url'], { cwd: at.main });
  const wanted: GitEngine = {
    kind: 'git',
    source: remote.code === 0 ? remote.stdout.trimEnd() : at.main,
    ref: { kind: 'branch', name: at.branch },
    revision: at.revision,
  };
  const kept = await readTrunkCopy(at.common);
  const live = await liveSessions(at.common);
  const keep = live === null ? null : new Set([...(kept ? [kept.revision] : []), ...live]);
  await installVersion(at.main, wanted, paths, keep, {
    activate: async () => {
      if (!(await lstat(paths.current).catch(() => null)))
        await writeAtomic(paths.current, `${at.revision}\n`, { mode: 0o644 });
    },
  });
  const engine = await engineAt(paths, at.revision, '');
  if (!engine) throw foreign(join(paths.versions, at.revision));
  return { ...engine, command: engine.entry };
}

export const moveTrunkCopy = (common: string, revision: string): Promise<void> => {
  const { lock, current } = trunkPaths(common);
  return withLock(lock, () => writeAtomic(current, `${revision}\n`, { mode: 0o644 }));
};
