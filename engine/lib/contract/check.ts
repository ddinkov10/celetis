import { readFile, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { HostError } from '../command/errors.ts';
import type { Host } from '../config/core.ts';
import { installedRoot } from '../plugin/metadata.ts';
import { isSourceCheckout } from '../source/source.ts';
import { withPluginRead } from '../update/lock.ts';
import { contractVersions, exits, pluginContract, pluginContractFile } from './contract.ts';

const absent = new Set(['ENOENT', 'ENOTDIR', 'EISDIR']);
const retry = 'run celetis update, then start the daemon again';

export async function sourcePlugin(host: Host, main: string, root: string): Promise<string | null> {
  return host === 'claude' && (await isSourceCheckout(main)) ? join(root, 'plugins', 'celetis') : null;
}

export async function sessionPlugin(host: Host, main: string, root: string): Promise<{ root: string; local: boolean }> {
  const local = await sourcePlugin(host, main, root);
  return local === null ? { root: await requireContract(host, main), local: false } : { root: local, local: true };
}

export function requireContract(host: Host, cwd: string): Promise<string> {
  return withPluginRead(host, async () => {
    const root = await realpath(await installedRoot(host, cwd));
    const file = join(root, pluginContractFile);
    let text = '';
    try {
      text = await readFile(file, 'utf8');
    } catch (error) {
      if (!absent.has((error as NodeJS.ErrnoException).code ?? ''))
        throw new HostError(`celetis: cannot read ${file}: ${(error as Error).message}`, exits.blocked);
    }
    const needed = pluginContract(text);
    if (needed === null)
      throw new HostError(
        `celetis: the ${host} plugin declares no valid contract version in ${file}; ${retry}`,
        exits.prerequisite,
      );
    const served = contractVersions.serves.map((entry) => entry.contract).sort((a, b) => a - b);
    if (!served.includes(needed))
      throw new HostError(
        `celetis: the ${host} plugin needs contract ${needed} and this engine serves ${served.join(', ')}; ${retry}`,
        exits.prerequisite,
      );
    return root;
  });
}
