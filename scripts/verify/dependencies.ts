import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const exactVersion = /^\d+\.\d+\.\d+$/;

export async function installedVersion(file: string): Promise<string | undefined> {
  try {
    return JSON.parse(await readFile(file, 'utf8')).version;
  } catch {
    return undefined;
  }
}

const setupCommand =
  'run bun --no-env-file --no-install --config=/dev/null --no-macros scripts/worktree-setup.ts "$PWD" (AGENTS.md, "Verify gate")';
const relockCommands = 'run bun install --ignore-scripts and bun install --frozen-lockfile --ignore-scripts in engine/';
const dependencyMaps = ['dependencies', 'devDependencies'] as const;
type DependencyMaps = Partial<Record<(typeof dependencyMaps)[number], Record<string, string>>>;
type LockMetadata = { os?: unknown; cpu?: unknown; libc?: unknown; bundled?: unknown };

const installPath = (key: string) => (key.match(/(@[^/]+\/)?[^/]+/g) ?? []).join('/node_modules/');

export async function checkDependencies(root: string): Promise<string[]> {
  const errors: string[] = [];
  const manifest: Record<string, unknown> & DependencyMaps = JSON.parse(
    await readFile(join(root, 'engine/package.json'), 'utf8'),
  );
  const refuse = (detail: string) =>
    errors.push(
      `verify: engine/package.json: ${detail}; keep only "name", "private": true, "dependencies", and "devDependencies" with exact x.y.z versions, then ${relockCommands}`,
    );
  const fields = ['name', 'private', ...dependencyMaps];
  for (const key of Object.keys(manifest)) if (!fields.includes(key)) refuse(`unknown field ${key}`);
  for (const key of fields) if (!(key in manifest)) refuse(`missing field ${key}`);
  if ('private' in manifest && manifest.private !== true) refuse('private is not true');
  for (const map of dependencyMaps)
    for (const [name, version] of Object.entries(manifest[map] ?? {}))
      if (!exactVersion.test(version ?? ''))
        refuse(`${name} has the version ${version} in ${map}, not an exact x.y.z version`);

  type Lock = {
    packages?: Record<string, [string, unknown?, LockMetadata?, ...unknown[]]>;
    workspaces?: Record<string, DependencyMaps>;
  };
  let lock: Lock;
  try {
    lock = Bun.JSONC.parse(await readFile(join(root, 'engine/bun.lock'), 'utf8')) as Lock;
  } catch (error) {
    errors.push(
      `verify: engine/bun.lock is missing or is not valid JSONC: ${(error as Error).message}; run bun install --ignore-scripts in engine/, then commit engine/bun.lock`,
    );
    return errors;
  }
  for (const map of dependencyMaps) {
    const declared: Record<string, string | undefined> = manifest[map] ?? {};
    const locked: Record<string, string | undefined> = lock.workspaces?.['']?.[map] ?? {};
    const names = [...new Set([...Object.keys(declared), ...Object.keys(locked)])].sort();
    for (const name of names) {
      const want = declared[name];
      const have = locked[name];
      if (want === have) continue;
      const detail =
        want === undefined
          ? `${name} is only in ${map} of engine/bun.lock`
          : have === undefined
            ? `${name} is only in ${map} of engine/package.json`
            : `${name} is ${want} in ${map} of engine/package.json and ${have} in ${map} of engine/bun.lock`;
      errors.push(
        `verify: engine/package.json disagrees with engine/bun.lock: ${detail}; run bun install --ignore-scripts in engine/, commit engine/bun.lock, then run bun install --frozen-lockfile --ignore-scripts in engine/`,
      );
    }
  }

  for (const [name, [spec, , metadata]] of Object.entries(lock.packages ?? {})) {
    // The tarball of the parent holds a bundled package, so its files need not match the version that Bun locks.
    if (metadata?.bundled === true) continue;
    const version = spec.slice(spec.lastIndexOf('@') + 1);
    const path = `engine/node_modules/${installPath(name)}`;
    const installed = await installedVersion(join(root, path, 'package.json'));
    const platform = metadata?.os !== undefined || metadata?.cpu !== undefined || metadata?.libc !== undefined;
    if (installed === undefined) {
      if (!platform) errors.push(`verify: ${path} is missing; ${setupCommand}`);
    } else if (installed !== version)
      errors.push(`verify: ${path} has ${installed}, and engine/bun.lock locks ${version}; ${setupCommand}`);
  }
  return errors;
}

export async function checkBunTypes(root: string, floor: string): Promise<string[]> {
  const manifest: DependencyMaps = JSON.parse(await readFile(join(root, 'engine/package.json'), 'utf8'));
  const have = manifest.devDependencies?.['@types/bun'];
  if (have === floor) return [];
  return [
    `verify: engine/package.json: @types/bun is ${have ?? 'missing'} in devDependencies, and bunFloor is ${floor} (engine/lib/config/core.ts); set @types/bun to ${floor}, then ${relockCommands}`,
  ];
}
