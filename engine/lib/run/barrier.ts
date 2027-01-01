import { readFile, stat } from 'node:fs/promises';
import { z } from 'zod';
import { daemonScript, processScript, processStart, processState } from '../process/identity.ts';
import type { Identity } from '../state/locks.ts';
import { identityFields } from '../state/schemas.ts';
import { startFiles } from '../state/state.ts';

export const barrierFile = z.looseObject(identityFields);

export function pidOf(source: string): Identity | null {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    return null;
  }
  const found = barrierFile.safeParse(value);
  return found.success ? { pid: found.data.pid, start: found.data.start } : null;
}

export async function barrierOf(source: string): Promise<Identity | null | 'unknown'> {
  const found = pidOf(source);
  if (found === null) return null;
  const { pid, start } = found;
  const state = await processState(pid, start);
  const script = state === 'gone' ? 'gone' : await processScript(pid, daemonScript);
  if (state === 'gone' || script === 'gone') return null;
  return state === 'runs' && script === 'runs' ? { pid, start } : 'unknown';
}

export async function releasedLive(dir: string): Promise<boolean> {
  const files = startFiles(dir);
  if (!(await stat(files.go).catch(() => null))?.isFile()) return false;
  const source = await readFile(files.pid, 'utf8').catch(() => null);
  return source !== null && (await barrierOf(source)) !== null;
}

export async function daemonOf(): Promise<Identity> {
  return { pid: process.pid, start: await processStart(process.pid) };
}
