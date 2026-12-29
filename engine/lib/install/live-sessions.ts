import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { processState } from '../process/identity.ts';
import { count, filled, revisionText } from '../state/schemas.ts';
import { repositoryLayout } from '../state/state.ts';

type Live = Readonly<{ kind: 'live'; revision: string }> | Readonly<{ kind: 'none' }> | Readonly<{ kind: 'unknown' }>;

const none: Live = { kind: 'none' };
const unknown: Live = { kind: 'unknown' };

const barrierOf = z.looseObject({ pid: count, start: filled });
const sessionOf = z.looseObject({ revision: revisionText, barrier: barrierOf.nullable() });
const runOf = z.looseObject({ state: z.string(), session: sessionOf.nullable() });
const daemonSessionOf = z.looseObject({ revision: revisionText, barrier: barrierOf });

const text = async (path: string): Promise<string | null | undefined> => {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT' ? null : undefined;
  }
};

const json = (source: string): unknown => {
  try {
    return JSON.parse(source);
  } catch {
    return undefined;
  }
};

const lives = async (barrier: z.output<typeof barrierOf> | null): Promise<Live['kind']> => {
  if (barrier === null) return 'live';
  const state = await processState(barrier.pid, barrier.start);
  return state === 'runs' ? 'live' : state === 'gone' ? 'none' : 'unknown';
};

const live = async (
  body: Readonly<{ revision: string; barrier: z.output<typeof barrierOf> | null }>,
): Promise<Live> => {
  const state = await lives(body.barrier);
  return state === 'live' ? { kind: 'live', revision: body.revision } : state === 'none' ? none : unknown;
};

const readRun = async (path: string): Promise<Live> => {
  const source = await text(path);
  if (source === null) return none;
  if (source === undefined) return unknown;
  const parsed = runOf.safeParse(json(source));
  if (!parsed.success) return unknown;
  const { session, state } = parsed.data;
  if (state === 'finished' || session === null) return none;
  return live(session);
};

const readDaemonSession = async (path: string): Promise<Live> => {
  const source = await text(path);
  if (source === null) return none;
  if (source === undefined) return unknown;
  const parsed = daemonSessionOf.safeParse(json(source));
  return parsed.success ? live(parsed.data) : unknown;
};

export async function liveSessions(common: string): Promise<ReadonlySet<string> | null> {
  const layout = repositoryLayout(common);
  let names: string[];
  try {
    names = await readdir(layout.runs.path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') return null;
    names = [];
  }
  const reads = await Promise.all([
    ...names.filter((name) => name.endsWith('.json')).map((name) => readRun(join(layout.runs.path, name))),
    readDaemonSession(layout.coordinator),
    readDaemonSession(layout.chief),
  ]);
  if (reads.some((read) => read.kind === 'unknown')) return null;
  return new Set(reads.flatMap((read) => (read.kind === 'live' ? [read.revision] : [])));
}
