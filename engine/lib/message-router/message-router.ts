import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import type { z } from 'zod';
import { git } from '../process/git.ts';
import { routerSession, withLock, writeAtomic } from '../state/state.ts';
import { laneKey } from '../workflow/workflow.ts';
import { type Change, readChange } from './change.ts';
import { entryOf, type Facts, newFacts, observe } from './compare.ts';
import { type LandedEntry, mailFile, sessionFile, toldFile } from './mail.ts';
import { findRecord, missing, names, type Position, recordStat, scanRecord } from './record.ts';
import { laneBaseOf } from './register.ts';

type Files = ReturnType<typeof routerSession>;
type Open = ReadonlyMap<string, Readonly<{ change: Change; facts: Facts }>>;
type Watched = {
  seen: string | null;
  base: string | null;
  record: string | null;
  at: Position | null;
  open: Open;
  rows: number;
  silent: boolean;
  warned: boolean;
  failed: boolean;
};

const interval = 2000;
const silentRows = 10;
const errorLimit = 200;

// The later lines of an error of Git can hold the content of the repository.
const described = (error: unknown) =>
  (error instanceof Error ? error.message : String(error)).split('\n', 1)[0]?.slice(0, errorLimit);

async function readRecord<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (error) {
    if (missing(error)) return null;
    throw error;
  }
  try {
    return schema.parse(JSON.parse(text));
  } catch {
    throw new Error(`cannot read ${basename(path)}`);
  }
}

async function sessionsOf(common: string): Promise<{ gitDir: string; files: Files }[]> {
  const found: { gitDir: string; files: Files }[] = [];
  for (const worktree of await names(join(common, 'worktrees'))) {
    const gitDir = join(common, 'worktrees', worktree);
    for (const session of await names(join(gitDir, 'celetis-message-router'))) {
      const files = routerSession(gitDir, session);
      if (existsSync(files.session)) found.push({ gitDir, files });
    }
  }
  return found;
}

export function createMessageRouter(
  { main, common }: Readonly<{ main: string; common: string }>,
  log: Pick<Console, 'log' | 'error'> = console,
): { pass(): Promise<void>; watch(): void; close(): Promise<void> } {
  const halt = new AbortController();
  const { signal } = halt;
  const watched = new Map<string, Watched>();
  const changes = new Map<string, Change>();
  let running: Promise<void> | null = null;

  const lines = async (args: string[], cwd: string) => (await git(args, cwd, { signal })).split('\n').filter(Boolean);

  const send = async (files: Files, told: z.infer<typeof toldFile>, entries: LandedEntry[], closed: string[]) =>
    withLock(
      files.lock,
      async () => {
        const waiting = (await readRecord(files.mail, mailFile))?.entries ?? [];
        const added = entries.filter(({ commit }) => !waiting.some((entry) => entry.commit === commit));
        if (added.length)
          await writeAtomic(files.mail, JSON.stringify(mailFile.parse({ schema: 1, entries: [...waiting, ...added] })));
        // The mail goes first: a crash here repeats a note, and the other order loses it.
        const next = {
          schema: 1,
          told: [...told.told, ...entries.map(({ commit }) => commit)],
          closed: [...told.closed, ...closed],
        };
        await writeAtomic(files.told, JSON.stringify(toldFile.parse(next)));
        return added;
      },
      { signal },
    );

  const compare = async (root: string, files: Files, state: Watched, refs: ReadonlyMap<string, string>) => {
    const session = await readRecord(files.session, sessionFile);
    if (!session) return;
    if (session.session !== basename(files.folder.path)) throw new Error('session.json names another session');
    const lane = refs.get(`refs/heads/${session.lane}`);
    const path = await findRecord({ ...session, record: state.record ?? session.record }, files.record);
    const record = path && (await recordStat(path));
    // A record that is missing now tells nothing about what the session read.
    if (!lane || !path || !record) return;
    state.record = path;
    const tip = () => refs.get(`refs/remotes/origin/${state.base}`);
    const key = () => [state.base, tip(), lane, record.file, record.size].join(' ');
    if (state.seen === key()) return;
    state.base = await laneBaseOf(session.lane, root);
    const base = tip();
    if (!base) return;

    const told = (await readRecord(files.told, toldFile)) ?? { schema: 1, told: [], closed: [] };
    const done = new Set([...told.told, ...told.closed]);
    const range = `${session.start}..${base}`;
    const lacks = new Set(await lines(['rev-list', range, '--not', lane], root));
    const open = new Map<string, Readonly<{ change: Change; facts: Facts }>>();
    for (const commit of await lines(['rev-list', '--reverse', '--no-merges', range], root)) {
      if (done.has(commit)) continue;
      const change = changes.get(commit) ?? (await readChange(commit, { main, root }, signal));
      if (change.unread && !changes.has(commit))
        log.error(`daemon: message router: ${commit}: cannot read the whole change`);
      changes.set(commit, change);
      // The landing can remove the session folder at the same time, and a write here can stop that removal.
      if (change.issue !== null && change.issue === laneKey(session.lane)) continue;
      open.set(commit, state.open.get(commit) ?? { change, facts: newFacts(change) });
    }

    let empty = true;
    const scan = async (from: number, isKnown: boolean) => {
      const targets = [...open].flatMap(([commit, target]) => (state.open.has(commit) === isKnown ? [target] : []));
      if (targets.length === 0) return null;
      return scanRecord(
        path,
        session.host,
        from,
        (row) => {
          empty = false;
          for (const { change, facts } of targets) observe(change, facts, row, [main, root]);
        },
        signal,
      );
    };
    const from = state.at?.file === record.file && state.at.offset <= record.size ? state.at.offset : 0;
    const first = await scan(0, false);
    const next = await scan(from, true);
    state.at = first ?? next;
    state.open = open;
    const whole = first !== null || from === 0;
    state.silent = empty && (whole || state.silent);
    state.rows = first?.rows ?? (whole ? 0 : state.rows) + (next?.rows ?? 0);
    if (state.silent && state.rows >= silentRows && !state.warned) {
      state.warned = true;
      log.log(
        `daemon: message router: ${session.session} ${session.lane}: no tool call in the ${state.rows} rows of the session record`,
      );
    }

    const entries = [...open.values()].flatMap(({ change, facts }) => entryOf(change, facts) ?? []);
    const linked = new Set(entries.map(({ commit }) => commit));
    const partial = first?.partial || next?.partial;
    const closed = [...open.values()].flatMap(({ change: { commit, unread } }) =>
      partial || unread || linked.has(commit) || lacks.has(commit) ? [] : [commit],
    );
    if (entries.length || closed.length) {
      if (!existsSync(files.session)) return;
      for (const { commit, issue, places } of await send(files, told, entries, closed))
        log.log(
          `daemon: message router: ${session.session} ${session.lane}: ${issue === null ? '' : `#${issue} `}${commit} ${places.length ? 'full' : 'line'}`,
        );
      for (const commit of [...linked, ...closed]) open.delete(commit);
    }
    state.seen = key();
    state.failed = false;
  };

  const pass = async () => {
    const sessions = await sessionsOf(common);
    const listed = new Set(sessions.map(({ files }) => files.session));
    for (const path of watched.keys()) if (!listed.has(path)) watched.delete(path);
    if (sessions.length === 0) return;
    const heads = await lines(
      ['for-each-ref', '--format=%(refname) %(objectname)', 'refs/heads', 'refs/remotes/origin'],
      main,
    );
    const refs = new Map(heads.map((line) => line.split(' ') as [string, string]));
    for (const { gitDir, files } of sessions) {
      const state = watched.get(files.session) ?? {
        seen: null,
        base: null,
        record: null,
        at: null,
        open: new Map(),
        rows: 0,
        silent: true,
        warned: false,
        failed: false,
      };
      watched.set(files.session, state);
      let root: string | null = null;
      try {
        root = dirname(resolve(gitDir, (await readFile(join(gitDir, 'gitdir'), 'utf8')).trim()));
        await compare(root, files, state, refs);
      } catch (error) {
        if (signal.aborted) return;
        // A landing removes its worktree also in the middle of a pass.
        if (state.failed || !existsSync(files.session) || (root !== null && !existsSync(root))) continue;
        state.failed = true;
        log.error(`daemon: message router: ${basename(files.folder.path)}: ${described(error)}`);
      }
    }
    const needed = new Set([...watched.values()].flatMap(({ open }) => [...open.keys()]));
    for (const [commit, { unread }] of changes) if (!unread && !needed.has(commit)) changes.delete(commit);
  };

  const loop = async () => {
    while (!signal.aborted) {
      await pass().catch((error: unknown) => {
        if (!signal.aborted) log.error(`daemon: message router: ${described(error)}`);
      });
      await pause(interval, undefined, { signal }).catch(() => {});
    }
  };

  return {
    pass,
    watch() {
      running ??= loop();
    },
    async close() {
      halt.abort();
      await running;
    },
  };
}
