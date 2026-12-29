import { lstat, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, join } from 'node:path';
import { HostError } from '../command/errors.ts';
import { locateCheckouts } from '../command/operation.ts';
import { shortRevision } from '../daemon/client.ts';
import { engineBranch, readEngine } from '../install/installation.ts';
import { jsonFile } from '../plugin/metadata.ts';
import { git, runGit } from '../process/git.ts';
import { installTrunkCopy, readTrunkCopy, trunkPaths } from './trunk.ts';

export type Selection = Readonly<{ kind: 'own' }> | Readonly<{ kind: 'pass'; root: string }>;

export const daemonCommands: ReadonlySet<string> = new Set([
  'land',
  'queue',
  'run',
  'coordinator',
  'chief',
  'assist',
  'accept-epic',
  'intake',
  'daemon',
  'sauron',
]);

const own: Selection = { kind: 'own' };

export async function isSourceCheckout(top: string, main = top): Promise<boolean> {
  if (!(await lstat(join(top, 'engine', 'celetis')).catch(() => null))?.isFile()) return false;
  const manifest = await jsonFile(join(top, 'plugins', 'celetis', '.claude-plugin', 'plugin.json')).catch(() => null);
  if (manifest?.name !== 'celetis') return false;
  const marks = await gitAt(main, ['config', '--global', '--type=path', '--get-all', 'celetis.source']);
  if (marks.code !== 0) return false;
  const folder = await realpath(main).catch(() => null);
  const marked = await Promise.all(
    marks.stdout
      .split('\n')
      .filter(isAbsolute)
      .map((path) => realpath(path).catch(() => null)),
  );
  return folder !== null && marked.includes(folder);
}

export async function runsTrunkCopy(root: string, main: string, common: string): Promise<boolean> {
  const [own, versions] = await Promise.all([
    realpath(root).catch(() => null),
    realpath(trunkPaths(common).versions).catch(() => null),
  ]);
  return own !== null && versions !== null && dirname(own) === versions && (await isSourceCheckout(main));
}

// No Git variable of the caller and no parent folder can supply the mark or the Git folder of top.
const gitAt = (top: string, args: string[]) => runGit(['-C', top, ...args], { scope: { ceiling: dirname(top) } });

// A folder can ship its own .git file and admin folder; only the worktree list of the main checkout names a lane.
async function isLane(active: string, main: string, common: string): Promise<boolean> {
  const found = await gitAt(active, ['rev-parse', '--absolute-git-dir']);
  const folder = found.code === 0 ? await realpath(found.stdout.trim()).catch(() => null) : null;
  if (folder === null || dirname(folder) !== (await realpath(join(common, 'worktrees')).catch(() => null)))
    return false;
  const listed = await gitAt(main, ['worktree', 'list', '--porcelain', '-z']);
  if (listed.code !== 0) return false;
  const paths = listed.stdout
    .split('\0')
    .filter((field) => field.startsWith('worktree '))
    .map((field) => realpath(field.slice(9)).catch(() => null));
  return (await Promise.all(paths)).includes(active);
}

export async function daemonEntry(main: string, common: string, revision: string): Promise<string | null> {
  const stored = join(trunkPaths(common).versions, revision, 'engine', 'celetis');
  if ((await isSourceCheckout(main)) && (await lstat(stored).catch(() => null))?.isFile()) return stored;
  const installed = await readEngine().catch(() => null);
  return installed?.revision === revision ? installed.entry : null;
}

async function trunkRoot(main: string, common: string): Promise<string> {
  const kept = await readTrunkCopy(common);
  if (kept) return kept.root;
  const branch = await engineBranch(main);
  const revision = await git(['rev-parse', '--verify', 'HEAD'], main);
  console.error(`celetis: installs the trunk copy at ${shortRevision(revision)}`);
  return (await installTrunkCopy({ main, common, branch: branch.name, revision })).root;
}

const locate = async (cwd: string) => {
  const folder = await realpath(cwd).catch(() => null);
  if (folder === null) return null;
  return locateCheckouts(folder).catch((error: unknown) => {
    if (error instanceof HostError) return null;
    throw error;
  });
};

export async function sourceCommon(folder: string): Promise<string | null> {
  const checkout = await locate(folder);
  if (checkout?.activeTop == null || checkout.mainTop === null) return null;
  return (await isSourceCheckout(checkout.activeTop, checkout.mainTop)) ? checkout.common : null;
}

export async function inSourceCheckout(folder: string): Promise<boolean> {
  return (await sourceCommon(folder)) !== null;
}

export async function selectEngine(
  at: Readonly<{ argv: readonly string[]; host: string | undefined; cwd: string; own: string }>,
): Promise<Selection> {
  const [name = ''] = at.argv;
  if (
    name === 'install' ||
    name === 'update' ||
    (name === 'daemon' && at.argv[1]?.startsWith('--')) ||
    at.host === 'codex' ||
    at.host === 'opencode'
  )
    return own;
  const checkout = await locate(at.cwd);
  const { mainTop: main, activeTop: active, common } = checkout ?? { mainTop: null, activeTop: null, common: null };
  if (main === null || active === null || common === null || !(await isSourceCheckout(active, main))) return own;
  const lane = active !== main && !daemonCommands.has(name) && (await isLane(active, main, common));
  const root = lane ? active : await trunkRoot(main, common);
  return (await realpath(root)) === (await realpath(at.own)) ? own : { kind: 'pass', root };
}
