import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const engine = resolve(import.meta.dir, '../../engine');
const flags = ['--no-env-file', '--no-install', '--config=/dev/null', '--no-macros'];
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'celetis-run-ends-'));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function script(body: string, command: string[] = []) {
  const path = join(dir, 'script.ts');
  writeFileSync(
    path,
    `import { mock } from 'bun:test';
const lib = (name: string) => import(${JSON.stringify(`${engine}/lib/`)} + name);
const mockLib = async (name: string, exports: object) => {
  const real = { ...(await lib(name)) };
  mock.module(${JSON.stringify(`${engine}/lib/`)} + name, () => ({ ...real, ...exports }));
};
${body}
process.exit(0);
`,
  );
  const result = Bun.spawnSync([...command, process.execPath, ...flags, path], {
    cwd: dir,
    env: { ...process.env, CELETIS_HOME: join(dir, 'home') },
  });
  const out = result.stdout.toString().trim();
  if (result.exitCode !== 0 || out === '') throw new Error(`${result.exitCode}: ${out}\n${result.stderr}`);
  return JSON.parse(out.split('\n').at(-1) as string);
}

const liveIo = `ledger: { watch: {}, stepEnd: {} }, detach: new AbortController(), noteBarrier: async () => {},
  releaseBarrier: async () => {}, publish: async () => {}, clearStepEnd: async () => {}, say() {}, openStop() {},
  claimStop() {}, sessionEnd: async () => 0,`;

test('a failed start leaves no usage watch', () => {
  const result = script(`const { activities } = await lib('run/activities.ts');
let watched = 0;
const io = { ${liveIo}
  endWhenDone: async () => false, watchUsage: async () => { watched++; return null; }, watchFailure: async () => {},
  issueHooks: { beforeStart: async () => { throw new Error('the queue write failed'); } },
  issueOf: () => ({ endAttempt: async () => {} }) };
const at = { kind: 'live', scope: 'issue', fresh: true, issue: { number: '7' }, barrier: { pid: 1, start: 's' },
  exit: new Promise(() => {}), session: { host: 'claude', next: {}, record: {}, announced: '', ticket: {}, capture: '' },
  terminal: 't', tab: 'T' };
const end = await activities.live(at, io).then(() => 'ran', (e) => e.message);
console.log(JSON.stringify([end, watched]));`);
  expect(result).toEqual(['the queue write failed', 0]);
});

test('a failed acceptance watch leaves no failure watch', () => {
  const result = script(`const { activities } = await lib('run/activities.ts');
let watched = 0;
const io = { ${liveIo}
  input: { kind: 'accept' }, recorded: { session: { host: 'claude', owned: { id: 'a', sessionId: 's' }, startedMs: 1 } },
  publish: async () => { throw new Error('the step end cannot be written'); }, watchFailure: async () => { watched++; } };
const at = { kind: 'live', scope: 'unwatched', fresh: true, number: '7', work: 'assist', barrier: { pid: 1, start: 's' },
  exit: new Promise(() => {}), press: null, terminal: 't', usage: { ticket: {}, capture: '' } };
const end = await activities.live(at, io).then(() => 'ran', (e) => e.message);
console.log(JSON.stringify([end, watched]));`);
  expect(result).toEqual(['the step end cannot be written', 0]);
});

test('a gone barrier gets no exit request on Windows', () => {
  const result = script(`let state = 'gone';
let requests = 0;
await mockLib('process/identity.ts', { processState: async () => state });
await mockLib('terminal/terminal.ts', { requestExit: async () => { requests++; return false; } });
Object.defineProperty(process, 'platform', { value: 'win32' });
const { endOwnedAttempt } = await lib('run/attempt-end.ts');
const results = [];
for (state of ['gone', 'unknown', 'runs']) {
  requests = 0;
  let reads = 0;
  let terminated = 0;
  const job = { members: () => (++reads > 2 ? [] : [42]), terminate: () => ++terminated > 0,
    terminateOthers: () => { terminated++; return []; }, close() {} };
  const end = await endOwnedAttempt({ host: 'claude', id: 'a' },
    { pid: 7, start: 's', terminal: 't', shell: null, tty: null, folder: null }, null, () => job);
  results.push([state, requests, terminated, end.kind, end.reason ?? null]);
}
console.log(JSON.stringify(results));`);
  expect(result).toEqual([
    ['gone', 0, 0, 'quiescent', null],
    ['unknown', 1, 0, 'unverified', 'the exit request failed'],
    ['runs', 1, 0, 'unverified', 'the exit request failed'],
  ]);
});

function repository(): string {
  const path = join(dir, 'repository');
  mkdirSync(path);
  const git = (...args: string[]) => Bun.spawnSync(['git', ...args], { cwd: path });
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 't@example.invalid');
  writeFileSync(join(path, 'verify.ts'), '');
  git('add', '-A');
  git('commit', '-qm', 'i');
  return path;
}

const record = (path: string) =>
  JSON.stringify({
    schema: 3,
    issue: '7',
    host: 'claude',
    step: 'plan',
    checkout: path,
    session_id: uuid(9),
    effort: 'high',
  });

test('a failed write of the session names its cause', () => {
  const path = repository();
  const result = script(`await mockLib('host/hosts.ts', {
  hostAdapter: (host) => ({ recovery: 'claude --resume', verifySession: async () => true }) });
const { observeSession } = await lib('run/session.ts');
const { chmodSync } = await import('node:fs');
const record = { ...${record(path)}, session_id: null };
const claim = { kind: 'one', id: '${uuid(9)}' };
const saved = await observeSession(record, claim, 1);
chmodSync('${path}/.git/celetis/sessions', 0o770);
const failed = await observeSession(record, claim, 1);
const many = await observeSession(record, { kind: 'many' }, 1);
console.log(JSON.stringify([saved, failed, many]));`);
  expect(result[0]).toEqual({ kind: 'saved' });
  expect(result[1]).toMatchObject({ kind: 'refused', act: 'storage' });
  expect(result[1].detail).toStartWith('the session identity cannot be saved: ');
  expect(result[1].detail).toContain('unsafe storage');
  expect(result[2]).toEqual({ kind: 'refused', detail: 'no single session identity can be saved', act: 'prompts' });
});

test('the startup error names the act', () => {
  const [storage, prompts] = script(`await mockLib('terminal/terminal.ts', { readScreen: async () => null });
const { startupError } = await lib('run/session.ts');
const lines = [];
console.error = (line) => lines.push(line);
for (const act of ['storage', 'prompts']) await startupError('7', 'claude', { detail: 'd', act }, 't', 'T');
console.log(JSON.stringify(lines));`);
  expect(storage).toContain('Repair access to the session record, then start the step again.');
  expect(storage).not.toContain('sign-in prompts');
  expect(prompts).toStartWith(
    'daemon: #7 claude startup: d. Check the version, trust, and sign-in prompts in the tab T. Complete the required action, then start the step again. Manual recovery: ',
  );
});

test('an interrupted archive is completed', () => {
  const path = repository();
  const folder = join(path, '.git/celetis/sessions/7');
  const archive = (n: number, command: string[] = []) =>
    script(
      `const { archiveSession } = await lib('run/quota-recovery.ts');
console.log(JSON.stringify(await archiveSession('${path}', '7', '${uuid(n)}').then(() => 'archived', (e) => e.message)));`,
      command,
    );
  const file = (n: number) => join(folder, `${uuid(n)}.json`);
  script(`const { writeSession } = await lib('run/session.ts');
await writeSession('${path}', ${record(path)});
console.log(1);`);
  expect(archive(1)).toBe('archived');
  const whole = readFileSync(file(1), 'utf8');

  for (const [n, left] of [
    [2, ''],
    [3, whole.slice(0, 10)],
  ] as const) {
    writeFileSync(file(n), left, { mode: 0o600 });
    expect(archive(n)).toBe('archived');
    expect(archive(n)).toBe('archived');
    expect(readFileSync(file(n), 'utf8')).toBe(whole);
    expect(statSync(file(n)).mode & 0o777).toBe(0o600);
  }

  writeFileSync(file(4), '{"other":1}\n', { mode: 0o600 });
  expect(archive(4)).toContain('an archived session differs');
  expect(readFileSync(file(4), 'utf8')).toBe('{"other":1}\n');

  expect(archive(5, ['/bin/bash', '-c', `trap '' XFSZ; ulimit -f 0; exec "$@"`, 'bash'])).toContain('EFBIG');
  expect(Bun.spawnSync(['ls', '-A', folder]).stdout.toString()).not.toContain(uuid(5));
});

test('the record keeps the newest 64 identities', () => {
  const result = script(`const { quotaRecovery, withPrior } = await lib('run/quota-recovery.ts');
const identity = (n) => ({ attemptId: '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), host: 'claude', sessionId: null });
const prior = withPrior(Array.from({ length: 64 }, (_, n) => identity(n)), identity(64));
const record = { schema: 4, id: '${uuid(2)}', revision: 1, issue: '7', authority: { step: 'plan', spec: null, plan: null },
  main: '/m', common: '/c', lane: null, choice: { kind: 'default' }, attempt: null, prior, daemon: { pid: 1, start: 's' },
  lock: 'issue-7', attempted: [], state: 'recovering', waitId: null, wake: null, blocked: [], nextResetAt: null };
console.log(JSON.stringify([quotaRecovery.safeParse(record).success, prior.length, prior[0], prior.at(-1), identity(1), identity(64)]));`);
  expect(result.slice(0, 2)).toEqual([true, 64]);
  expect(result[2]).toEqual(result[4]);
  expect(result[3]).toEqual(result[5]);
});
