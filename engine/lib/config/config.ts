import fs from 'node:fs';
import { resolve } from 'node:path';
import type { Host } from '../host/names.ts';
import { engineRevision } from '../release/release.ts';
import {
  bunFloor,
  type Config,
  ConfigError,
  type ConfigReader,
  type ConfigSource,
  laneAct,
  parseConfigText,
  validateConfig,
} from './core.ts';

const notRegularFile = 'need a regular, readable file, with no symlink';

// An atomic replace between the lstat and the open changes the inode; a retry reads the new file.
export function readSnapshot(file: string, tries = 3): Uint8Array {
  let before: fs.BigIntStats;
  try {
    before = fs.lstatSync(file, { bigint: true });
  } catch (error) {
    throw new ConfigError([], notRegularFile, (error as NodeJS.ErrnoException).code);
  }
  if (!before.isFile()) throw new ConfigError([], notRegularFile);
  let fd: number;
  try {
    fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    throw new ConfigError([], `cannot open the file: ${code}`, code);
  }
  try {
    const opened = fs.fstatSync(fd, { bigint: true });
    if (opened.dev !== before.dev || opened.ino !== before.ino) {
      if (tries > 1) return readSnapshot(file, tries - 1);
      throw new ConfigError([], 'the file changed during the read');
    }
    return fs.readFileSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}

export function decode(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new ConfigError([], 'invalid UTF-8');
  }
}

export function readConfigText(checkout: string): string {
  if (Bun.semver.order(Bun.version, bunFloor) < 0) {
    throw new ConfigError([], `need Bun >=${bunFloor} on PATH, found ${Bun.version}`);
  }
  return decode(readSnapshot(`${checkout}/.celetis.yaml`));
}

export function readConfigSource(checkout: string): ConfigSource {
  return parseConfigText(readConfigText(checkout));
}

export function readConfig(checkout: string): Config {
  return validateConfig(readConfigSource(checkout));
}

let daemon = false;

export function readAsDaemon(): void {
  daemon = true;
}

export async function engineReader(checkout: string, host?: Host): Promise<ConfigReader> {
  const root = resolve(import.meta.dir, '../../..');
  const part = await engineRevision(root).then(
    (revision) => `the engine ${revision.slice(0, 12)}`,
    () => `the engine at ${root}`,
  );
  const act = daemon
    ? 'run celetis update, then restart the daemon'
    : host === 'codex'
      ? 'run celetis update, then start a new Codex session'
      : 'run celetis update';
  const linked = await fs.promises.lstat(`${checkout}/.git`).then(
    (entry) => entry.isFile(),
    () => false,
  );
  return { part, act: linked ? laneAct(act) : act };
}
