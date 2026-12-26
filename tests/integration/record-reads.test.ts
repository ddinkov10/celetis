import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type ChildProcess, spawn } from 'node:child_process';
import { chmodSync, linkSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { readUsage } from '../../engine/lib/agent/usage.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { readRecovery } from '../../engine/lib/run/quota-recovery.ts';
import { readLocalRecord } from '../../engine/lib/state/migration.ts';
import { ensureFolder, repositoryLayout } from '../../engine/lib/state/state.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';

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

const state = resolve(import.meta.dir, '../../engine/lib/state/state.ts');
const quotaRecovery = resolve(import.meta.dir, '../../engine/lib/run/quota-recovery.ts');
const agentUsage = resolve(import.meta.dir, '../../engine/lib/agent/usage.ts');
const migration = resolve(import.meta.dir, '../../engine/lib/state/migration.ts');
const usageText = `${JSON.stringify({ schema: 1, nextOrdinal: 1, ordinal: 0, attemptId: null, sequence: 0, block: null })}\n`;

const issue = '7' as IssueKey;

let common: string;
let writers: ChildProcess[];

beforeEach(() => {
  common = mkdtempSync(join(tmpdir(), 'celetis-record-reads-'));
  writers = [];
});

afterEach(async () => {
  for (const writer of writers) await end(writer);
  rmSync(common, { recursive: true, force: true });
});

async function end(writer: ChildProcess): Promise<void> {
  if (writer.exitCode !== null || writer.signalCode !== null) return;
  const ended = new Promise((done) => writer.once('close', done));
  writer.kill('SIGKILL');
  await ended;
}

function records() {
  const layout = repositoryLayout(common);
  ensureFolder(layout.root);
  ensureFolder(layout.limits);
  const usage = layout.limit('claude');
  const queue = join(layout.root.path, 'queue.json');
  writeFileSync(usage, usageText, { mode: 0o600 });
  writeFileSync(queue, '{"numbers":["1","2"]}\n', { mode: 0o600 });
  const read = (tries?: number) => readLocalRecord(queue, [common, layout.root.path], 'shared', tries);
  return { usage, queue, read };
}

function recoveryRecord(): string {
  const init = Bun.spawnSync(['git', 'init', '-q', common]);
  if (init.exitCode !== 0) throw new Error(String(init.stderr));
  const layout = repositoryLayout(join(realpathSync(common), '.git'));
  ensureFolder(layout.root);
  ensureFolder(layout.recovery);
  const path = layout.recoveryRecord(issue);
  const record = {
    schema: 4,
    id: '00000000-0000-4000-8000-000000000002',
    revision: 1,
    issue,
    authority: { step: 'plan', spec: null, plan: null },
    main: common,
    common: join(common, '.git'),
    lane: null,
    choice: { kind: 'default' },
    attempt: null,
    prior: [],
    daemon: { pid: 1, start: 's' },
    lock: 'issue-7',
    attempted: [],
    state: 'recovering',
    waitId: null,
    wake: null,
    blocked: [],
    nextResetAt: null,
  };
  writeFileSync(path, `${JSON.stringify(record)}\n`, { mode: 0o600 });
  return path;
}

async function startWriter(path: string, loop: string): Promise<ReturnType<typeof spawnWriter>> {
  const program = join(common, 'writer.ts');
  writeFileSync(
    program,
    `import { readFileSync } from 'node:fs';
import { writeAtomic } from ${JSON.stringify(state)};
const text = readFileSync(${JSON.stringify(path)}, 'utf8');
const replace = () => writeAtomic(${JSON.stringify(path)}, text);
console.log('ready');
${loop}
`,
  );
  const writer = spawnWriter(program);
  writers.push(writer);
  await new Promise((ready, fail) => {
    writer.stdout.once('data', ready);
    writer.once('exit', () => fail(new Error('the writer ended before its report')));
  });
  return writer;
}

const spawnWriter = (program: string) =>
  spawn(process.execPath, bunArgs(program, []), { stdio: ['pipe', 'pipe', 'inherit'] });

function readWithReplacedLooks(reader: 'readUsage' | 'readLocalRecord', replacedLooks: number) {
  const { usage, queue } = records();
  const layout = repositoryLayout(common);
  const [path, fs, name, module, call] =
    reader === 'readUsage'
      ? [usage, 'node:fs', 'lstatSync', agentUsage, `readUsage(${JSON.stringify(common)})`]
      : [
          queue,
          'node:fs/promises',
          'lstat',
          migration,
          `readLocalRecord(${JSON.stringify(queue)}, ${JSON.stringify([common, layout.root.path])}, 'shared')`,
        ];
  const program = join(common, 'reader.ts');
  writeFileSync(
    program,
    `import { mock } from 'bun:test';
import { closeSync, fstatSync, openSync, unlinkSync } from 'node:fs';
import * as fs from '${fs}';
const real = { ...fs };
const replaced = ${JSON.stringify(`${path}.replaced`)};
const fd = openSync(replaced, 'wx', 0o600);
unlinkSync(replaced);
const stat = fstatSync(fd, { bigint: true });
closeSync(fd);
let looks = 0;
const fake = (path, ...rest) =>
  path === ${JSON.stringify(path)} && ++looks <= ${replacedLooks}
    ? ${reader === 'readUsage' ? 'stat' : 'Promise.resolve(stat)'}
    : real.${name}(path, ...rest);
mock.module('${fs}', () => ({ ...real, ${name}: fake, default: { ...real, ${name}: fake } }));
const { ${reader} } = await import(${JSON.stringify(module)});
let result;
try {
  result = (await ${call}) ? 'value' : 'none';
} catch (error) {
  result = error.message;
}
console.log(JSON.stringify({ links: Number(stat.nlink), looks, result }));
`,
  );
  const child = Bun.spawnSync([process.execPath, ...bunArgs(program, [])]);
  expect(String(child.stderr)).toBe('');
  const seen: { links: number; looks: number; result: string } = JSON.parse(String(child.stdout));
  expect(seen.links).toBe(0);
  expect(seen.looks).toBeGreaterThan(0);
  return seen;
}

// At most one replace is open during a read, so the load of the machine cannot use up the tries.
async function readBeside(path: string, read: () => Promise<unknown>) {
  const writer = await startWriter(
    path,
    "for await (const _ of console) {\n  await replace();\n  console.log('done');\n}",
  );
  let reads = 0;
  let replaces = 0;
  let open = false;
  writer.stdout.on('data', () => {
    open = false;
    replaces++;
  });
  const errors: string[] = [];
  const until = Date.now() + 3000;
  while (writer.exitCode === null && (reads < 1000 || replaces < 30 || Date.now() < until)) {
    if (!open) {
      open = true;
      writer.stdin.write('\n');
    }
    reads++;
    await read().catch((error: Error) => errors.push(error.message));
    if (reads % 20 === 0) await new Promise(setImmediate);
  }
  expect(writer.exitCode).toBeNull();
  return { reads, replaces, errors };
}

describe('a record read beside a replace', () => {
  test('readUsage beside a writer', async () => {
    const { usage } = records();
    const seen = await readBeside(usage, () => readUsage(common));
    expect(seen.reads).toBeGreaterThanOrEqual(1000);
    expect(seen.replaces).toBeGreaterThanOrEqual(30);
    expect(seen.errors).toEqual([]);
  });

  test('readLocalRecord beside a writer', async () => {
    const { queue, read } = records();
    const seen = await readBeside(queue, () => read());
    expect(seen.reads).toBeGreaterThanOrEqual(1000);
    expect(seen.replaces).toBeGreaterThanOrEqual(30);
    expect(seen.errors).toEqual([]);
  });

  test('readRecovery reads again after the first look finds a replaced record', async () => {
    const path = recoveryRecord();
    const program = join(common, 'reader.ts');
    writeFileSync(
      program,
      `import { mock } from 'bun:test';
import * as fs from 'node:fs/promises';
const real = { ...fs };
const replaced = ${JSON.stringify(`${path}.replaced`)};
const handle = await real.open(replaced, 'wx', 0o600);
await real.unlink(replaced);
const stat = await handle.stat();
await handle.close();
let looks = 0;
const lstat = (path, ...rest) =>
  path === ${JSON.stringify(path)} && ++looks === 1 ? Promise.resolve(stat) : real.lstat(path, ...rest);
mock.module('node:fs/promises', () => ({ ...real, lstat, default: { ...real, lstat } }));
const { readRecovery } = await import(${JSON.stringify(quotaRecovery)});
const result = await readRecovery(${JSON.stringify(common)}, '7').then((record) => record?.issue, (error) => error.message);
console.log(JSON.stringify({ links: stat.nlink, faked: looks > 0, result }));
`,
    );
    const reader = Bun.spawnSync([process.execPath, ...bunArgs(program, [])]);
    expect(String(reader.stderr)).toBe('');
    expect(JSON.parse(String(reader.stdout))).toEqual({ links: 0, faked: true, result: '7' });
  });

  test.each([
    ['readUsage', 'the first 5 looks', 5],
    ['readLocalRecord', 'the first 5 looks', 5],
    ['readLocalRecord', 'the first 5 reads, two looks each', 10],
  ] as const)('%s reads again when %s find a replaced record', (reader, _name, looks) => {
    expect(readWithReplacedLooks(reader, looks).result).toBe('value');
  });

  test.each([
    ['readUsage', 'record changed during read'],
    ['readLocalRecord', 'the record changed during open'],
  ] as const)('%s ends in an error when each look finds a replaced record', (reader, message) => {
    const seen = readWithReplacedLooks(reader, Number.MAX_SAFE_INTEGER);
    expect(seen.result).toContain(message);
    expect(seen.looks).toBeLessThan(100);
  });

  test.each([
    ['mode 0644', (path: string) => chmodSync(path, 0o644)],
    ['a second hard link', (path: string) => linkSync(path, `${path}.other`)],
  ])('an unsafe record is refused: %s', async (_name, spoil) => {
    const { usage, queue, read } = records();
    const recovery = recoveryRecord();
    spoil(usage);
    spoil(queue);
    spoil(recovery);
    await expect(read()).rejects.toThrow(
      'unsafe storage; need a private regular file owned by the current user with no extra links',
    );
    await expect(readUsage(common)).rejects.toThrow(
      'need a private regular file owned by the current user (mode 0600)',
    );
    await expect(readRecovery(common, issue)).rejects.toThrow(
      'need a private regular file owned by the current user (mode 0600)',
    );
  });

  test('a record that changes on each read ends in an error', async () => {
    const { queue, read } = records();
    await startWriter(queue, 'const end = Date.now() + 60000;\nwhile (Date.now() < end) await replace();');
    const deadline = Date.now() + 10000;
    let failure = '';
    while (!failure && Date.now() < deadline)
      await read(1).catch((error: Error) => {
        failure = error.message;
      });
    expect(failure).toContain('the record changed during');
  });
});
