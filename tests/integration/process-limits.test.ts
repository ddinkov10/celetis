import { afterEach, beforeEach, expect, test } from 'bun:test';
import { chmodSync, closeSync, mkdirSync, mkdtempSync, openSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installedRoot } from '../../engine/lib/plugin/metadata.ts';
import { run } from '../../engine/lib/process/process.ts';

const home = { saved: process.env.CELETIS_HOME, dir: '' };

beforeEach(() => {
  home.saved = process.env.CELETIS_HOME;
  home.dir = mkdtempSync(join(tmpdir(), 'celetis-home-'));
  process.env.CELETIS_HOME = home.dir;
});

afterEach(() => {
  if (home.saved === undefined) delete process.env.CELETIS_HOME;
  else process.env.CELETIS_HOME = home.saved;
  rmSync(home.dir, { recursive: true, force: true });
});

let dir: string;
const path = process.env.PATH;
const updateFd = process.env.CELETIS_UPDATE_FD;

beforeEach(() => {
  delete process.env.CELETIS_UPDATE_FD;
  dir = mkdtempSync(join(tmpdir(), 'celetis-process-limits-'));
});

afterEach(() => {
  process.env.PATH = path;
  if (updateFd !== undefined) process.env.CELETIS_UPDATE_FD = updateFd;
  rmSync(dir, { recursive: true, force: true });
});

async function withDescriptor<T>(
  descriptor: boolean,
  use: (inheritedFd: number | undefined) => Promise<T>,
): Promise<T> {
  if (!descriptor) return use(undefined);
  const fd = openSync(join(dir, 'update-fd'), 'w');
  try {
    return await use(fd);
  } finally {
    closeSync(fd);
  }
}

for (const [label, descriptor] of [
  ['no descriptor', false],
  ['descriptor 3', true],
] as const) {
  test(`${label}: run ends a command at its timeout`, () =>
    withDescriptor(descriptor, async (inheritedFd) => {
      const started = Date.now();
      const result = await run('sleep', ['2'], { timeout: 300, inheritedFd });
      expect(Date.now() - started).toBeLessThan(1500);
      expect(result.code).toBe(143);
    }));

  test(`${label}: run ends a command at its abort`, () =>
    withDescriptor(descriptor, async (inheritedFd) => {
      const started = Date.now();
      const result = await run('sleep', ['2'], { signal: AbortSignal.timeout(300), inheritedFd });
      expect(Date.now() - started).toBeLessThan(1500);
      expect(result.code).toBe(1);
      expect(result.stderr).toBe('');
    }));

  test(`${label}: a missing program gives a failure`, () =>
    withDescriptor(descriptor, async (inheritedFd) => {
      const result = await run(join(dir, 'no-such-program'), [], { inheritedFd });
      expect(result.code).toBe(1);
      expect(result.stderr).not.toBe('');
    }));

  test(`${label}: a failed child keeps the stderr of many children that end at once`, () =>
    withDescriptor(descriptor, async (inheritedFd) => {
      for (let round = 0; round < 30; round++) {
        const results = await Promise.all(
          Array.from({ length: 100 }, () => run('sh', ['-c', 'echo kept-line >&2; exit 2'], { inheritedFd })),
        );
        for (const result of results) {
          expect(result.code).toBe(2);
          expect(result.stderr).toContain('kept-line');
        }
      }
    }));

  test(`${label}: a failed child with a descendant on its pipes ends within the bound`, () =>
    withDescriptor(descriptor, async (inheritedFd) => {
      const started = Date.now();
      const result = await run('sh', ['-c', 'sleep 4 & exit 3'], { inheritedFd });
      expect(Date.now() - started).toBeLessThan(2500);
      expect(result.code).toBe(3);
    }));
}

test('installedRoot stops a claude that hangs', async () => {
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'claude'), '#!/bin/sh\nexec sleep 13\n');
  chmodSync(join(bin, 'claude'), 0o755);
  process.env.PATH = `${bin}:${path}`;
  const started = Date.now();
  const error = await installedRoot('claude', dir).then(
    () => null,
    (failure: Error) => failure,
  );
  const seconds = (Date.now() - started) / 1000;
  expect(seconds).toBeGreaterThan(9);
  expect(seconds).toBeLessThan(12);
  expect(error?.message).toContain('celetis: claude plugin list --json failed (exit 143)');
}, 120_000);
