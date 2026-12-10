import { readFile, realpath } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { z } from 'zod';
import { HostError } from '../command/errors.ts';
import { contractVersions } from '../contract/contract.ts';
import { runsFromInstall } from '../daemon/client.ts';
import { readEngine } from '../install/installation.ts';
import { versionFolderGone } from '../install/version-folder.ts';
import { sourceCommon } from '../source/source.ts';
import { revision as fullRevision } from '../state/fields.ts';

export type Served = Readonly<{ contract: number; digest: string }>;
export type StartEngine = Readonly<{ root: string; served: Served }>;
export type Pick = Readonly<{ kind: 'run'; root: string }> | Readonly<{ kind: 'refused'; line: string }>;

const versionsSchema = z.object({ serves: z.array(z.object({ contract: z.number().int(), digest: z.string() })) });

export function startEngine(root: string): StartEngine {
  const served = contractVersions.serves.reduce((top, entry) => (entry.contract > top.contract ? entry : top));
  return { root, served: { contract: served.contract, digest: served.digest } };
}

async function serves(root: string, { contract, digest }: Served): Promise<boolean> {
  try {
    const read = versionsSchema.safeParse(
      JSON.parse(await readFile(join(root, 'engine', 'lib', 'contract', 'versions.json'), 'utf8')),
    );
    return read.success && read.data.serves.some((entry) => entry.contract === contract && entry.digest === digest);
  } catch {
    return false;
  }
}

const removed: Pick = {
  kind: 'refused',
  line: 'celetis: an update removed the engine version of this session; start a fresh session',
};

const trunkOf = (root: string): Readonly<{ current: string; versions: string; data: string }> | null => {
  const versions = dirname(root);
  const data = dirname(versions);
  return basename(versions) === 'versions' && basename(data) === 'celetis'
    ? { current: join(data, 'current'), versions, data }
    : null;
};

async function trunkCopy(root: string, common: string): Promise<string | null> {
  const store = trunkOf(root);
  if (store === null) return null;
  if ((await realpath(store.data).catch(() => null)) !== join(common, 'celetis')) return null;
  const text = await readFile(store.current, 'utf8').catch(() => null);
  const revision = text?.endsWith('\n') ? text.slice(0, -1) : '';
  return fullRevision.test(revision) ? join(store.versions, revision) : null;
}

export async function pickEngine(start: StartEngine, checkout: string): Promise<Pick> {
  const installed = await runsFromInstall(start.root);
  const common = await sourceCommon(checkout);
  if (!installed && common !== null) {
    const copy = await trunkCopy(start.root, common);
    if (copy !== null && (await serves(copy, start.served))) return { kind: 'run', root: copy };
    return (await versionFolderGone(start.root)) ? removed : { kind: 'run', root: start.root };
  }
  let failure: string | null = null;
  try {
    const engine = await readEngine();
    if (!engine) {
      if (!installed)
        return {
          kind: 'refused',
          line: 'celetis: no engine is installed, and this session runs a Celetis source engine only in a Celetis source checkout; install the engine, then call again',
        };
      return (await versionFolderGone(start.root)) ? removed : { kind: 'run', root: start.root };
    }
    if (engine.root === start.root || (await serves(engine.root, start.served)))
      return { kind: 'run', root: engine.root };
  } catch (error) {
    failure =
      error instanceof HostError
        ? error.message
        : `celetis: the installed engine cannot be read: ${error instanceof Error ? error.message : String(error)}`;
  }
  if (installed && !(await versionFolderGone(start.root))) return { kind: 'run', root: start.root };
  return {
    kind: 'refused',
    line:
      failure ??
      `celetis: the installed engine does not serve contract ${start.served.contract} of the tools of this session; start a fresh session`,
  };
}
