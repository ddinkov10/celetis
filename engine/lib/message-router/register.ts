import { createReadStream, existsSync } from 'node:fs';
import { z } from 'zod';
import type { Host } from '../host/names.ts';
import { findCheckout, runGit } from '../process/git.ts';
import { routerSession, withLock, writeAtomic } from '../state/state.ts';
import { moving, readBase } from '../workflow/base.ts';
import { laneKey } from '../workflow/workflow.ts';
import { sessionFile } from './mail.ts';
import { findRecord } from './record.ts';

export type RefMove = Readonly<{ commit: string; at: number }>; // seconds, newest first

export function refMoves(reflog: string): RefMove[] {
  return reflog.split('\n').flatMap((line) => {
    const move = /^([0-9a-f]+)\t.*@\{(\d+)\}$/.exec(line);
    return move ? [{ commit: move[1] as string, at: Number(move[2]) }] : [];
  });
}

export function tipAt(moves: readonly RefMove[], at: number): string | null {
  return moves.find((move) => move.at <= at)?.commit ?? null;
}

const stamped = z.looseObject({ timestamp: z.iso.datetime() });

export function firstTime(rows: string): number | null {
  for (const line of rows.split('\n')) {
    let row: unknown;
    try {
      row = JSON.parse(line);
    } catch {
      continue;
    }
    const found = stamped.safeParse(row);
    if (found.success) return Date.parse(found.data.timestamp);
  }
  return null;
}

async function recordTime(path: string): Promise<number | null> {
  let rest = '';
  try {
    for await (const part of createReadStream(path, { encoding: 'utf8', highWaterMark: 64 * 1024 })) {
      rest += part;
      const end = rest.lastIndexOf('\n');
      if (end < 0) continue;
      const time = firstTime(rest.slice(0, end));
      if (time !== null) return time;
      rest = rest.slice(end + 1);
    }
  } catch (error) {
    // The host can write the record after the first prompt.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
  return firstTime(rest);
}

async function answer(args: readonly string[], cwd: string): Promise<string | null> {
  const { code, stdout } = await runGit(args, { cwd });
  return code === 0 ? stdout.trim() || null : null;
}

export async function laneBaseOf(lane: string, cwd: string): Promise<string | null> {
  const base =
    (await readBase(lane, cwd)) ??
    (await answer(['symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD'], cwd))?.replace(/^origin\//, '');
  return base === undefined || base === moving ? null : base;
}

export async function register({
  host,
  session,
  cwd,
  record,
  startedAt,
}: Readonly<{
  host: Host;
  session: string;
  cwd: string;
  record: string | null;
  startedAt: number | null;
}>): Promise<boolean> {
  const found = await findCheckout(cwd);
  const lane = found && (await answer(['branch', '--show-current'], cwd));
  if (!found || !lane || laneKey(lane) === null) return false;
  const base = await laneBaseOf(lane, cwd);
  if (base === null) return false;
  const ref = `refs/remotes/origin/${base}`;
  const files = routerSession(found.gitDir, session);
  const path = startedAt === null ? await findRecord({ host, session, record }, files.record) : null;
  const time = path === null ? startedAt : await recordTime(path);
  let tip: string | null = null;
  if (time !== null) {
    const reflog = await answer(['reflog', 'show', '--date=unix', '--format=%H%x09%gd', ref, '--'], cwd);
    tip = tipAt(refMoves(reflog ?? ''), time / 1000);
  }
  tip ??= await answer(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], cwd);
  const start = tip && (await answer(['merge-base', 'HEAD', tip], cwd));
  if (!start) return false;
  await withLock(files.lock, async () => {
    if (existsSync(files.session)) return;
    await writeAtomic(
      files.session,
      JSON.stringify(sessionFile.parse({ schema: 1, host, session, lane, start, record })),
    );
  });
  return true;
}
