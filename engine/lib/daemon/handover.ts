import { readFile, rm, writeFile } from 'node:fs/promises';
import { z } from 'zod';
import { processStart, processState } from '../process/identity.ts';
import { moveTrunkCopy, trunkPaths } from '../source/trunk.ts';
import { revision } from '../state/fields.ts';
import { identityFields, revisionText } from '../state/schemas.ts';
import { type RepositoryLayout, writeAtomic } from '../state/state.ts';

export const cancelLine = 'daemon: the stop cancels the restart; no successor starts';

export const dueRecord = z.strictObject({ ...identityFields, from: revisionText.nullable() });
type Due = z.infer<typeof dueRecord>;

async function readDue(layout: RepositoryLayout): Promise<Due | null> {
  try {
    return dueRecord.parse(JSON.parse(await readFile(layout.daemonSuccessor, 'utf8')));
  } catch {
    return null;
  }
}

const writeDue = (layout: RepositoryLayout, due: Due) =>
  writeAtomic(layout.daemonSuccessor, `${JSON.stringify(due)}\n`);

export async function beginHandover(layout: RepositoryLayout, start: string, common: string | null): Promise<void> {
  const text = common ? (await readFile(trunkPaths(common).current, 'utf8').catch(() => '')).trimEnd() : '';
  await rm(layout.successorClaim, { force: true });
  await writeDue(layout, { pid: process.pid, start, from: revision.test(text) ? text : null });
}

export async function nameSuccessor(layout: RepositoryLayout, pid: number): Promise<void> {
  const [due, start] = await Promise.all([readDue(layout), processStart(pid)]);
  if (due && start) await writeDue(layout, { ...due, pid, start });
}

export async function dueSuccessor(layout: RepositoryLayout): Promise<Due | null> {
  const due = await readDue(layout);
  return due && (await processState(due.pid, due.start)) !== 'gone' ? due : null;
}

export async function claimHandover(layout: RepositoryLayout): Promise<boolean> {
  try {
    await writeFile(layout.successorClaim, '', { flag: 'wx' });
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw error;
  }
}

export async function cancelHandover(layout: RepositoryLayout, common: string | null): Promise<void> {
  const due = await readDue(layout);
  if (common && due?.from) await moveTrunkCopy(common, due.from);
  await endHandover(layout);
}

export async function endHandover(layout: RepositoryLayout): Promise<void> {
  await Promise.all([rm(layout.daemonSuccessor, { force: true }), rm(layout.successorClaim, { force: true })]);
}
