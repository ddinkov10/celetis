import { readFile, writeFile } from 'node:fs/promises';
import type { z } from 'zod';
import { HostError } from '../command/errors.ts';
import { type ExitCode, exits } from '../contract/contract.ts';
import { runGit } from '../process/git.ts';
import { daemonScript, type ProcessState, processScript, processStart, processState } from '../process/identity.ts';
import { run } from '../process/process.ts';
import { sameStart } from '../process/start.ts';
import type { IssueKey } from '../tracker/key.ts';
import { type OwnerRecord, ownerRecordOf } from './owner.ts';
import type { identity } from './schemas.ts';
import { repositoryLayout } from './state.ts';

export type Identity = Readonly<z.output<typeof identity>>;
export type LockClaim =
  | Readonly<{ kind: 'taken' }>
  | Readonly<{ kind: 'held'; holder: string }>
  | Readonly<{ kind: 'unknown' }>;

export interface LockOwner {
  owns(name: string): boolean;
  take(name: string): Promise<string | null>;
  adopt(name: string, session: Identity | null): Promise<LockClaim>;
  registerSession(pid: number | undefined): Promise<void>;
  release(name: string, handOff?: boolean): Promise<string | null>;
  releaseAll(handOff?: boolean): Promise<void>;
}

function die(message: string, code: ExitCode = exits.blocked): never {
  throw new HostError(`daemon: ${message}`, code);
}

export const issueLock = (key: IssueKey): string => `issue-${key}`;
export const landLock = (key: IssueKey): string => `land-${key}`;
export const branchLandLock = (hash: string): string => `land-branch-${hash}`;
export const updateLandLock = (hash: string): string => `land-update-${hash}`;

const ref = (name: string) => `refs/celetis/locks/${name}`;
const recordPath = async (common: string) => repositoryLayout(common).noProgress;
const git = (main: string, args: string[], input?: string) => runGit(args, { cwd: main, input });
const untraced: typeof run = (file, args, options) =>
  run(file, args, {
    ...options,
    env: Object.fromEntries(Object.entries(options?.env ?? {}).filter(([key]) => !/^git_trace/i.test(key))),
  });
async function refValue(main: string, name: string): Promise<string | 'unread'> {
  const read = await runGit(['rev-parse', '--verify', '--quiet', ref(name)], { cwd: main, execute: untraced });
  if (read.code === 0) return read.stdout.trimEnd();
  return read.code === 1 && !read.stderr ? '' : 'unread';
}

function dieUnread(): never {
  die('cannot read the owner of a lock; check Git access and run the command again');
}

async function ownerRecord(main: string, owner: string): Promise<OwnerRecord | null | 'unread'> {
  const read = await git(main, ['cat-file', 'blob', owner]);
  return read.code === 0 ? ownerRecordOf(read.stdout) : 'unread';
}

async function daemonState(daemon: Identity): Promise<ProcessState> {
  const state = await processState(daemon.pid, daemon.start);
  if (state === 'gone') return 'gone';
  const script = await processScript(daemon.pid, daemonScript);
  return script === 'runs' ? state : script;
}

const same = (a: Identity | null, b: Identity | null) => !!a && !!b && a.pid === b.pid && sameStart(a.start, b.start);

async function holderFrom(main: string, owner: string): Promise<string> {
  const record = await ownerRecord(main, owner);
  if (record === 'unread') dieUnread();
  const { daemon, session } = record ?? { daemon: null, session: null };
  if (daemon && (await daemonState(daemon)) !== 'gone') return String(daemon.pid);
  if (session && (await processState(session.pid, session.start)) !== 'gone') return String(session.pid);
  return '';
}

export async function lockHolder(main: string, name: string): Promise<string> {
  const old = await refValue(main, name);
  if (old === 'unread') dieUnread();
  return old ? holderFrom(main, old) : '';
}

export async function isRecorded(common: string, n: string, line: string): Promise<boolean> {
  const path = await recordPath(common);
  return (await readFile(path, 'utf8').catch(() => '')).split('\n').includes(`${n}\t${line}`);
}

export async function addRecord(common: string, n: string, line: string): Promise<void> {
  if (!(await isRecorded(common, n, line))) await writeFile(await recordPath(common), `${n}\t${line}\n`, { flag: 'a' });
}

export function createLockOwner(main: string, ownStart?: string, role: 'daemon' | 'session' = 'daemon'): LockOwner {
  let owner = '';
  let daemon: Identity | null = null;
  let session: Identity | null = null;
  const held = new Set<string>();
  const blob = async (value: unknown) => {
    const r = await git(main, ['hash-object', '-w', '--stdin'], `${JSON.stringify(value)}\n`);
    if (r.code !== 0) die('cannot write the lock owner');
    return r.stdout.trimEnd();
  };
  const queueAfterIssue = (name: string) => {
    if (name === 'queue' && [...held].some((lock) => lock.startsWith('issue-')))
      die('cannot take queue ownership after an issue lock; release the issue lock first', exits.internal);
  };
  const begin = async () => {
    if (owner) return;
    const start = ownStart ?? (await processStart(process.pid));
    if (!start) die('cannot read process identity; allow process access and start the run again');
    const self = { pid: process.pid, start };
    daemon = role === 'daemon' ? self : null;
    owner = await blob({ daemon, session: role === 'daemon' ? null : self });
  };
  const withSession = (next: Identity) => blob({ daemon, session: next });
  const moved = (next: string) => [...held].map((name) => `update ${ref(name)} ${next} ${owner}\n`).join('');
  const release = async (name: string, handOff = false): Promise<string | null> => {
    if (!held.has(name)) return null;
    const sessionGone = session === null || (await processState(session.pid, session.start)) === 'gone';
    const result =
      owner && sessionGone
        ? await git(main, ['update-ref', '--no-deref', '-d', ref(name), owner])
        : owner && handOff
          ? await git(main, ['update-ref', '--no-deref', ref(name), await blob({ daemon: null, session }), owner])
          : null;
    if (result && result.code !== 0) return result.stderr.trimEnd();
    held.delete(name);
    return null;
  };
  return {
    owns: (name) => held.has(name),
    async take(name) {
      queueAfterIssue(name);
      await begin();
      for (;;) {
        const old = await refValue(main, name);
        if (old === 'unread') dieUnread();
        const holder = old ? await holderFrom(main, old) : '';
        if (holder) return holder;
        const r = await git(main, ['update-ref', '--no-deref', ref(name), owner, old]);
        if (r.code === 0) {
          held.add(name);
          return null;
        }
        const now = await refValue(main, name);
        if (now === 'unread') dieUnread();
        if (now === old) die(`cannot take the ${name} lock; check Git access and start the run again`);
      }
    },
    async adopt(name, claimed) {
      queueAfterIssue(name);
      await begin();
      for (;;) {
        const old = await refValue(main, name);
        if (old === 'unread') return { kind: 'unknown' };
        if (old === owner && held.has(name)) return { kind: 'taken' };
        const record = old ? await ownerRecord(main, old) : null;
        if (record === 'unread') return { kind: 'unknown' };
        const { daemon: keeper, session: recorded } = record ?? { daemon: null, session: null };
        let next = owner;
        if (keeper) {
          const state = await daemonState(keeper);
          if (state === 'runs') return { kind: 'held', holder: String(keeper.pid) };
          if (state === 'unknown') return { kind: 'unknown' };
        }
        if (recorded) {
          const state = await processState(recorded.pid, recorded.start);
          if (state === 'unknown') return { kind: 'unknown' };
          if (state === 'runs') {
            if (!same(recorded, claimed) || (session && !same(session, recorded)))
              return { kind: 'held', holder: String(recorded.pid) };
            if (!session) next = await withSession(recorded);
          }
        }
        const r =
          next === owner
            ? await git(main, ['update-ref', '--no-deref', ref(name), owner, old])
            : await git(
                main,
                ['update-ref', '--no-deref', '--stdin'],
                `update ${ref(name)} ${next} ${old}\n${moved(next)}`,
              );
        if (r.code === 0) {
          if (next !== owner) {
            owner = next;
            session = recorded;
          }
          held.add(name);
          return { kind: 'taken' };
        }
        const now = await refValue(main, name);
        if (now === 'unread') return { kind: 'unknown' };
        if (now === old) die(`cannot take the ${name} lock; check Git access and start the run again`);
      }
    },
    async registerSession(pid) {
      if (!pid) die('cannot read session process identity; start the run again');
      const start = await processStart(pid);
      if (!start) die('cannot read session process identity; start the run again');
      const next = await withSession({ pid, start });
      const r = await git(main, ['update-ref', '--no-deref', '--stdin'], moved(next));
      if (r.code !== 0) die('cannot register the session in its locks; start the run again');
      owner = next;
      session = { pid, start };
    },
    release,
    async releaseAll(handOff = false) {
      for (const name of [...held]) await release(name, handOff);
    },
  };
}
