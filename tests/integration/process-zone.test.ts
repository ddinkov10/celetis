import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type ChildProcess, spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { runGit } from '../../engine/lib/process/git.ts';
import {
  processAlive,
  processStart,
  processState,
  processTable,
  terminateChild,
} from '../../engine/lib/process/identity.ts';
import { bunArgs, run } from '../../engine/lib/process/process.ts';
import { endOwnedAttempt } from '../../engine/lib/run/attempt-end.ts';
import { createLockOwner, lockHolder } from '../../engine/lib/state/locks.ts';
import { commitMigration, readLocalRecord } from '../../engine/lib/state/migration.ts';

const engine = resolve(import.meta.dir, '../../engine/lib');
const lock = 'issue-12';
const zone = process.env.TZ;
const path = process.env.PATH;

type Holder = Readonly<{ process: ChildProcess; pid: number; child: number }>;

let main: string;
let holders: Holder[];

async function git(args: string[], input?: string): Promise<string> {
  const result = await runGit(args, { cwd: main, input });
  if (result.code !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}

async function hold(tz: string, script = 'daemon.ts'): Promise<Holder> {
  const program = join(main, script);
  writeFileSync(
    program,
    `import { spawn } from 'node:child_process';
import { createLockOwner } from ${JSON.stringify(join(engine, 'state/locks.ts'))};
const taken = await createLockOwner(${JSON.stringify(main)}).take('${lock}');
if (taken !== null) throw new Error('the lock is held by ' + taken);
const child = spawn('sleep', ['600'], { stdio: 'ignore' });
console.log(child.pid);
setInterval(() => {}, 1000);
`,
  );
  const holder = spawn(process.execPath, bunArgs(program, []), {
    env: { ...process.env, TZ: tz },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const child = await new Promise<number>((report, fail) => {
    holder.stdout.once('data', (data) => report(Number(String(data))));
    holder.once('exit', () => fail(new Error('the holder ended before its report')));
  });
  const held = { process: holder, pid: holder.pid as number, child };
  holders.push(held);
  return held;
}

async function end({ process: holder, child }: Holder): Promise<void> {
  try {
    process.kill(child, 'SIGKILL');
  } catch {}
  if (holder.exitCode !== null || holder.signalCode !== null) return;
  const ended = new Promise((done) => holder.once('exit', done));
  holder.kill('SIGKILL');
  await ended;
}

async function v4Text(pid: number, tz: string): Promise<string> {
  const read = await run('ps', ['-p', String(pid), '-o', 'lstart='], { env: { ...process.env, LC_ALL: 'C', TZ: tz } });
  expect(read.stdout.trimEnd()).toMatch(/^\w{3} \w{3} [ \d]\d \d{2}:\d{2}:\d{2} \d{4}$/);
  return read.stdout.trimEnd();
}

function failRead(field: string): void {
  const bin = join(main, 'bin');
  mkdirSync(bin);
  writeFileSync(
    join(bin, 'ps'),
    `#!/bin/sh\ncase "$*" in *"-o ${field}") exit 1 ;; esac\nexec '${Bun.which('ps')}' "$@"\n`,
    { mode: 0o700 },
  );
  process.env.PATH = `${bin}:${path}`;
}

async function interruptedMigration(pid: number) {
  const file = join(main, 'record.json');
  writeFileSync(file, '{"schema":1}\n', { mode: 0o600 });
  const source = await readLocalRecord(file, [main], 'private');
  if (!source) throw new Error('no record');
  const token = createHash('sha256')
    .update(await v4Text(pid, 'America/New_York'))
    .digest('hex')
    .slice(0, 16);
  const digest = createHash('sha256').update(source.bytes).digest('base64url');
  const fragment = join(
    main,
    `.celetis-migrate-${basename(file)}.1.${digest}.${pid.toString(36)}.${token}.${'A'.repeat(22)}.a`,
  );
  writeFileSync(fragment, source.bytes.subarray(0, 4), { mode: 0o600 });
  return { file, fragment, commit: () => commitMigration(source, 1, '{"schema":2}\n') };
}

async function record(owner: unknown): Promise<void> {
  const blob = await git(['hash-object', '-w', '--stdin'], `${JSON.stringify(owner)}\n`);
  await git(['update-ref', '--no-deref', `refs/celetis/locks/${lock}`, blob]);
}

const lockRecord = async () => JSON.parse(await git(['cat-file', 'blob', `refs/celetis/locks/${lock}`]));

describe.skipIf(process.platform === 'win32')('a process in two time zones', () => {
  beforeEach(async () => {
    holders = [];
    main = mkdtempSync(join(tmpdir(), 'celetis-process-zone-'));
    await git(['init', '-q']);
  });

  afterEach(async () => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
    process.env.PATH = path;
    for (const holder of holders) await end(holder);
    rmSync(main, { recursive: true, force: true });
  });

  test('a live owner keeps its lock for a reader in another zone', async () => {
    const { pid } = await hold('UTC');
    process.env.TZ = 'Asia/Tokyo';
    expect(await lockHolder(main, lock)).toBe(String(pid));
    expect(await createLockOwner(main).take(lock)).toBe(String(pid));
    const { daemon } = await lockRecord();
    expect(daemon.pid).toBe(pid);
    expect(await processState(pid, daemon.start)).toBe('runs');
    expect((await processTable())?.find((row) => row.pid === pid)?.start).toBe(daemon.start);
  });

  test.each([
    ['UTC', 'Asia/Tokyo'],
    ['Asia/Tokyo', 'Asia/Tokyo'],
    ['America/New_York', 'Asia/Kolkata'],
  ])('a live owner of a v4 record keeps its lock: v4 text of %s, reader in %s', async (text, reader) => {
    const { pid } = await hold('UTC');
    await record({ daemon: { pid, start: await v4Text(pid, text) }, session: null });
    process.env.TZ = reader;
    expect(await lockHolder(main, lock)).toBe(String(pid));
    expect(await createLockOwner(main).take(lock)).toBe(String(pid));
  });

  test('an ended owner frees its lock', async () => {
    const holder = await hold('UTC');
    const start = await v4Text(holder.pid, 'America/New_York');
    process.env.TZ = 'Asia/Tokyo';
    expect(await lockHolder(main, lock)).toBe(String(holder.pid));
    await end(holder);
    expect(await lockHolder(main, lock)).toBe('');
    await record({ daemon: { pid: holder.pid, start }, session: null });
    expect(await lockHolder(main, lock)).toBe('');
  });

  test('a start of another process does not match', async () => {
    const { pid } = await hold('UTC');
    const start = await v4Text(pid, 'UTC');
    const moved = new Date(Date.parse(`${start} UTC`) + 1000).toISOString().slice(11, 19);
    const other = start.replace(/\d{2}:\d{2}:\d{2}/, moved);
    expect(other).not.toBe(start);
    expect(await processState(pid, other)).toBe('gone');
  });

  test('adopt joins the texts of two zones', async () => {
    const { pid } = await hold('UTC');
    const session = { pid, start: await v4Text(pid, 'UTC') };
    await record({ daemon: null, session });
    const claimed = { pid, start: await v4Text(pid, 'Asia/Tokyo') };
    process.env.TZ = 'UTC';
    expect(await createLockOwner(main).adopt(lock, claimed)).toEqual({ kind: 'taken' });
    expect((await lockRecord()).session).toEqual(session);
  });

  test('a v4 barrier still ends its host', async () => {
    const { pid, child } = await hold('UTC');
    const start = await v4Text(pid, 'America/New_York');
    process.env.TZ = 'Asia/Tokyo';
    expect(await terminateChild({ pid, start })).toBe(child);
    const deadline = Date.now() + 10_000;
    while ((await processAlive(child)) !== 'gone' && Date.now() < deadline) await Bun.sleep(50);
    expect(await processAlive(child)).toBe('gone');
  });

  test('no signal goes to the child of a process that is no barrier', async () => {
    const { pid, child } = await hold('UTC', 'other.ts');
    expect(await terminateChild({ pid, start: await v4Text(pid, 'America/New_York') })).toBeNull();
    expect(await processAlive(child)).toBe('runs');
    expect(await terminateChild({ pid, start: await processStart(pid) })).toBe(child);
  });

  test('a live migration owner of v4 keeps its file', async () => {
    const holder = await hold('UTC');
    const { file, fragment, commit } = await interruptedMigration(holder.pid);
    process.env.TZ = 'Asia/Tokyo';
    await expect(commit()).rejects.toThrow('cannot establish an interrupted migration owner; preserved');
    expect(existsSync(fragment)).toBe(true);
    await end(holder);
    await commit();
    expect(existsSync(fragment)).toBe(false);
    expect(await Bun.file(file).json()).toEqual({ schema: 2 });
  });

  test('a failed read of the start keeps the file of a live migration owner', async () => {
    const { fragment, commit } = await interruptedMigration((await hold('UTC')).pid);
    failRead('lstart=');
    await expect(commit()).rejects.toThrow('cannot establish an interrupted migration owner; preserved');
    expect(existsSync(fragment)).toBe(true);
  });

  test('a failed read of the command ends no attempt of a live v4 barrier', async () => {
    const { pid, child } = await hold('UTC');
    const start = await v4Text(pid, 'America/New_York');
    failRead('command=');
    const attempt = { id: randomUUID(), host: 'claude' as const, main, startedAt: 0, sessionId: null };
    const owned = { pid, start, terminal: 'none', shell: 999_999, tty: 'ttys999', folder: null };
    expect(await endOwnedAttempt(attempt, owned)).toEqual({
      kind: 'unverified',
      reason: 'the session process could not be read',
      running: [],
      signalled: [],
    });
    expect(await terminateChild({ pid, start })).toBeNull();
    expect(await processAlive(child)).toBe('runs');
  });
});
