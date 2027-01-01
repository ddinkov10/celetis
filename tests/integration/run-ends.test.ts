import { afterEach, beforeEach, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { configSchema } from '../../engine/lib/config/core.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';

const engine = resolve(import.meta.dir, '../../engine');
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
  const result = Bun.spawnSync([...command, process.execPath, ...bunArgs(path, [])], {
    cwd: dir,
    env: { ...process.env, CELETIS_HOME: join(dir, 'home'), CLAUDE_CONFIG_DIR: join(dir, 'claude') },
  });
  const out = result.stdout.toString().trim();
  if (result.exitCode !== 0 || out === '') throw new Error(`${result.exitCode}: ${out}\n${result.stderr}`);
  return JSON.parse(out.split('\n').at(-1) as string);
}

const liveIo = `ledger: { watch: {}, stepEnd: {} }, detach: new AbortController(), noteBarrier: async () => {},
  releaseBarrier: async () => {}, publish: async () => {}, clearStepEnd: async () => {}, say() {}, openStop() {},
  claimStop() {}, sessionEnd: async () => 0,`;

test('a failed start leaves no usage watch', () => {
  const result = script(`const { activities } = await lib('run/activities/activities.ts');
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
  const result = script(`const { activities } = await lib('run/activities/activities.ts');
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
chmodSync(${JSON.stringify(join(path, '.git/celetis/sessions'))}, 0o770);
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
console.log(JSON.stringify(await archiveSession(${JSON.stringify(path)}, '7', '${uuid(n)}').then(() => 'archived', (e) => e.message)));`,
      command,
    );
  const file = (n: number) => join(folder, `${uuid(n)}.json`);
  script(`const { writeSession } = await lib('run/session.ts');
await writeSession(${JSON.stringify(path)}, ${record(path)});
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

const failedRead = `{ code: 1, stdout: '', stderr: 'x' }`;
const psStart = 'Mon Dec 28 00:00:00 2026';

test('a daemon read gives a failed read its own result', () => {
  const result = script(`let answers;
await mockLib('process/process.ts', { run: async (_file, args) => answers(args.at(-1)) });
const { daemonState } = await lib('process/identity.ts');
Object.defineProperty(process, 'platform', { value: 'linux' });
const failed = ${failedRead};
const state = { code: 0, stdout: 'S ${psStart}\\n', stderr: '' };
const command = (text) => ({ code: 0, stdout: text + '\\n', stderr: '' });
const daemon = command('bun /x/daemon.ts');
const results = [];
for (const [name, stateRead, commandRead, second] of [
  ['both reads succeed', state, daemon, '00'],
  ['the state read fails', failed, daemon, '00'],
  ['the command read fails', state, failed, '00'],
  ['another program has the PID', state, command('bash'), '00'],
  ['the start differs', state, daemon, '01'],
  ['the state read fails and another program has the PID', failed, command('bash'), '00'],
]) {
  answers = (last) => (last === 'command=' ? commandRead : stateRead);
  results.push([name, await daemonState({ pid: process.ppid, start: 'Mon Dec 28 00:00:' + second + ' 2026 UTC' })]);
}
console.log(JSON.stringify(results));`);
  expect(result).toEqual([
    ['both reads succeed', 'runs'],
    ['the state read fails', 'unknown'],
    ['the command read fails', 'unknown'],
    ['another program has the PID', 'gone'],
    ['the start differs', 'gone'],
    ['the state read fails and another program has the PID', 'gone'],
  ]);
});

function recoveries(path: string): string {
  writeFileSync(
    join(path, '.celetis.yaml'),
    `schema: ${configSchema}\nagents: {order: [claude]}\ntracker: local\nlanding: merge\nsuite: verify.ts\n`,
  );
  return `let state;
await mockLib('process/identity.ts', { daemonState: async () => state });
const { realpath } = await import('node:fs/promises');
const main = await realpath(${JSON.stringify(path)});
const common = await realpath(main + '/.git');
const { updateRecovery } = await lib('run/quota-recovery.ts');
const write = (change = {}, issue = '7') => updateRecovery(main, issue, () => ({ schema: 4, id: '${uuid(2)}',
  revision: 1, issue, authority: { step: 'plan', spec: null, plan: null }, main, common, lane: null,
  choice: { kind: 'default' }, attempt: { id: '${uuid(3)}', host: 'claude', startedAt: 1, sessionId: null }, prior: [],
  daemon: { pid: 1, start: 's' }, lock: 'issue-' + issue, attempted: [], state: 'waiting', waitId: '${uuid(4)}',
  wake: null, blocked: [], nextResetAt: null, ...change }));
`;
}

test('only a definite end shows a waiting recovery as orphaned', () => {
  const result = script(`${recoveries(repository())}
const { readAgentState } = await lib('board-read/board-read.ts');
await write();
await write({ state: 'recovering', waitId: null }, '8');
const waiting = [];
const recovering = [];
for (state of ['runs', 'gone', 'unknown']) {
  const { quota } = await readAgentState(main, 0, {});
  waiting.push([state, quota.get('7')?.kind ?? null]);
  recovering.push([state, quota.get('8')?.kind ?? null]);
}
console.log(JSON.stringify([waiting, recovering]));`);
  expect(result).toEqual([
    [
      ['runs', 'waiting'],
      ['gone', 'orphaned'],
      ['unknown', 'waiting'],
    ],
    [
      ['runs', null],
      ['gone', 'orphaned'],
      ['unknown', null],
    ],
  ]);
});

test('a Retry of a daemon that cannot be read is refused and writes nothing', () => {
  const result = script(`${recoveries(repository())}
const { readRecovery, retryQuota } = await lib('run/quota-recovery.ts');
const { daemonState } = await lib('process/identity.ts');
const results = [];
for (state of ['runs', 'gone', 'unknown']) {
  await write();
  const [end, code] = await retryQuota(main, '7', '${uuid(4)}', (record) => daemonState(record.daemon))
    .then(() => ['accepted', null], (e) => [e.message, e.code]);
  results.push([state, end, code, (await readRecovery(main, '7')).wake]);
}
console.log(JSON.stringify(results));`);
  expect(result).toEqual([
    ['runs', 'accepted', null, uuid(4)],
    ['gone', 'recovery: the run of #7 no longer runs; start the run again', 3, null],
    ['unknown', 'recovery: the daemon of the run of #7 could not be read; press Try again', 6, null],
  ]);
});

test('a recovery entry names a failed read of its daemon', () => {
  const result = script(`${recoveries(repository())}
const { validateRecovery } = await lib('run/quota-recovery.ts');
await write();
const results = [];
for (state of ['runs', 'gone', 'unknown']) {
  results.push([state, ...(await validateRecovery(main, '7', '${uuid(3)}')
    .then(() => ['permitted', null], (e) => [e.message, e.code]))]);
}
console.log(JSON.stringify(results));`);
  expect(result).toEqual([
    ['runs', 'recovery: #7: its daemon does not hold the issue lock', 3],
    ['gone', 'recovery: #7: its daemon no longer runs', 3],
    ['unknown', 'recovery: #7: its daemon could not be read', 3],
  ]);
});

test('a step end goes only with a definite end of its daemon', () => {
  const result = script(`let state;
await mockLib('process/identity.ts', { daemonState: async () => state });
const { readStepEnd, writeStepEnd } = await lib('run/step-end.ts');
const main = ${JSON.stringify(repository())};
await writeStepEnd(main, '7', { daemon: { pid: 7, start: 's' }, terminal: 't1', host: 'claude', state: 'checking', turn: null });
const results = [];
for (state of ['runs', 'gone', 'unknown']) results.push([state, (await readStepEnd(main, '7'))?.state ?? null]);
console.log(JSON.stringify(results));`);
  expect(result).toEqual([
    ['runs', 'checking'],
    ['gone', null],
    ['unknown', 'checking'],
  ]);
});

test('only a proven child gets SIGTERM', () => {
  const result = script(`let childRead;
const table = '100 1 ?? ${psStart}\\n101 100 ?? ${psStart}\\n';
await mockLib('process/process.ts', { run: async (_file, args) =>
  args.includes('-A') ? { code: 0, stdout: table, stderr: '' } : childRead });
const { terminateChild } = await lib('process/identity.ts');
Object.defineProperty(process, 'platform', { value: 'linux' });
let signals = [];
process.kill = (pid, signal) => { if (signal !== 0) signals.push([pid, signal]); return true; };
const results = [];
for (const [state, read] of [
  ['runs', { code: 0, stdout: 'S ${psStart}\\n', stderr: '' }],
  ['gone', { code: 0, stdout: 'Z ${psStart}\\n', stderr: '' }],
  ['unknown', ${failedRead}],
]) {
  childRead = read;
  signals = [];
  results.push([state, await terminateChild({ pid: 100, start: '${psStart} UTC' }), signals]);
}
console.log(JSON.stringify(results));`);
  expect(result).toEqual([
    ['runs', 101, [[101, 'SIGTERM']]],
    ['gone', null, []],
    ['unknown', null, []],
  ]);
});

test('only a proven starter leaves the member list of its job', () => {
  const result = script(`let state;
await mockLib('process/identity.ts', { processState: async () => state });
await mockLib('terminal/terminal.ts', { requestExit: async () => true });
Object.defineProperty(process, 'platform', { value: 'win32' });
const { endOwnedAttempt } = await lib('run/attempt-end.ts');
const results = [];
for (state of ['runs', 'gone', 'unknown']) {
  let reads = 0;
  const job = { members: () => (++reads > 1 ? [] : [7]), terminate: () => true, terminateOthers: () => [], close() {} };
  const end = await endOwnedAttempt({ host: 'claude', id: 'a' },
    { pid: 7, start: 's', terminal: 't', shell: null, tty: null, folder: null }, null, () => job);
  results.push([state, reads, end.kind]);
}
console.log(JSON.stringify(results));`);
  expect(result).toEqual([
    ['runs', 1, 'quiescent'],
    ['gone', 2, 'quiescent'],
    ['unknown', 2, 'quiescent'],
  ]);
});

const attemptId = uuid(1);

function claudeSession(sessionId: string, costUsd: number) {
  const folder = join(dir, 'claude/projects/p');
  mkdirSync(folder, { recursive: true });
  const row = (type: string, second: number, more: object) =>
    `${JSON.stringify({ type, sessionId, timestamp: new Date(second * 1000).toISOString(), ...more })}\n`;
  const answer = { id: 'message', stop_reason: 'end_turn', content: [], usage: { input_tokens: 1, output_tokens: 2 } };
  const tokens = { inputTokens: 1, outputTokens: 2, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 };
  const spent = { totalCostUSD: costUsd, startTime: 1000, hasUnknownModelCost: false, modelUsage: { m: tokens } };
  writeFileSync(
    join(folder, `${sessionId}.jsonl`),
    row('user', 1, { origin: { kind: 'human' }, message: { role: 'user', content: 'text' } }) +
      row('assistant', 2, { message: answer }) +
      row('cost-state', 3, spent),
  );
}

const useScript = (body: string) => {
  const main = existsSync(join(dir, 'repository')) ? join(dir, 'repository') : repository();
  return script(`const events = await lib('state/events.ts');
events.installRecorder('daemon');
const { recordAttemptStart, readAttempts } = await lib('attempt/attempt.ts');
const main = ${JSON.stringify(main)};
const common = main + '/.git';
const id = '${attemptId}';
const place = { main, common, top: main, root: ${JSON.stringify(resolve(engine, '..'))},
  state: { startPrefix: ${JSON.stringify(join(dir, 'start.'))} } };
const open = { id, issue: '7', work: 'plan', start: 'new', host: 'claude', model: null, effort: null, startedAt: 0 };
await recordAttemptStart(common, open);
const finish = { outcome: 'exited', code: 0, reason: null };
const end = (finish) => ({ kind: 'attempt-end', issue: '7', attempt: id, finish });
const entryOf = async () => (await readAttempts(common, '7')).entries[0];
${body}`);
};

const attemptEvents = () => {
  const path = join(dir, 'home', '.local/state/celetis/events.jsonl');
  if (!existsSync(path)) return [];
  const lines = readFileSync(path, 'utf8').trim().split('\n');
  return lines.map((line) => JSON.parse(line)).filter(({ name }) => name === 'attempt-record');
};

test.each([
  { outcome: 'exited', code: 0, reason: null },
  { outcome: 'failed', code: 1, reason: null, cause: 'unknown', detail: 'a detail', error: null },
  { outcome: 'stopped', code: null, reason: null },
  { outcome: 'usage-limit', code: null, reason: null },
])('an attempt that ends with $outcome gets its use', (finish) => {
  claudeSession(uuid(9), 1.5);
  const result = useScript(`const { perform } = await lib('run/effects.ts');
const io = { place, ledger: { sessions: new Map([[id, { host: 'claude', sessionId: '${uuid(9)}' }]]) } };
await perform(end(${JSON.stringify(finish)}), io);
console.log(JSON.stringify(await entryOf()));`);
  expect(result.end).toMatchObject(finish);
  expect(result.use).toMatchObject({ sessionId: uuid(9), costUsd: 1.5 });
  expect(attemptEvents()).toEqual([]);
});

test('an attempt with no session gets no use and no event', () => {
  claudeSession(uuid(9), 1.5);
  const result = useScript(`const { perform } = await lib('run/effects.ts');
await perform(end(finish), { place, ledger: { sessions: new Map() } });
const missing = { ...end({ outcome: 'not-started', code: null, reason: null }), attempt: '${uuid(2)}' };
await perform(missing, { place, ledger: { sessions: new Map([['${uuid(2)}', { host: 'claude', sessionId: '${uuid(9)}' }]]) } });
const { entries } = await readAttempts(common, '7');
console.log(JSON.stringify(entries));`);
  expect(result).toHaveLength(1);
  expect(result[0].end.outcome).toBe('exited');
  expect(result[0].use).toBeUndefined();
  expect(attemptEvents()).toEqual([]);
});

const recorded = (owned: string | null, ticket: string | null, step = 'plan') => `{
  schema: 5, id: '${uuid(3)}', issue: '7', lock: null, queue: null, input: { kind: '${step === 'assist' ? 'assist' : 'resume'}', number: '7' },
  loop: { finished: null }, session: { step: '${step}', host: 'claude', folder: ${JSON.stringify(dir)}, tab: 'T',
    terminal: 't', barrier: null, owned: { id, host: 'claude', startedAt: 0, sessionId: ${JSON.stringify(owned)} },
    ticket: ${ticket === null ? null : `{ attempt: { id, host: 'claude', sessionId: '${ticket}' }, ordinal: 1 }`} } }`;

test.each([
  ['the owned session', uuid(9), null, 'plan'],
  ['the usage ticket', null, uuid(9), 'plan'],
  ['an assist session', uuid(9), null, 'assist'],
])('an adopted session gets its use from %s', (_name, owned, ticket, step) => {
  claudeSession(uuid(9), 1.5);
  const result = useScript(`const { activities } = await lib('run/activities/activities.ts');
const { perform } = await lib('run/effects.ts');
const io = { place, input: { kind: 'resume' }, shown: {}, checkout: {}, tabs: { finished: '' }, note: async () => {},
  locks: {}, saveQueue: async () => {}, sessionPhase: async () => 'ended', ledger: { sessions: new Map() } };
await activities.observing({ record: ${recorded(owned, ticket, step)}, claimed: null, lock: null }, io);
await perform(end(finish), io);
console.log(JSON.stringify(await entryOf()));`);
  expect(result.use).toMatchObject({ sessionId: uuid(9), costUsd: 1.5 });
});

const realIo = `await mockLib('process/identity.ts', { processState: async () => 'runs', processScript: async () => 'runs' });
const { writeFileSync } = await import('node:fs');
await mockLib('terminal/terminal.ts', { openTab: async ({ argv }) => {
  writeFileSync(argv[argv.indexOf('--session-start') + 1] + '/pid', JSON.stringify({ pid: process.pid, start: 's' }));
  return 't';
} });
const { createIo } = await lib('run/io/io.ts');
const { perform } = await lib('run/effects.ts');
const io = createIo(place, { kind: 'number', number: '7', selection: {}, effort: null, model: null }, {
  hooks: {}, locks: { registerSession: async () => {} }, filter: { said: '', repeat: false }, tabs: { finished: '' },
  journal: async () => {}, lifecycle: { record: () => {} }, slots: {} }, undefined);
const session = { plugin: async () => place.root + '/plugins/celetis', stepText: null };
const facts = (sessionId) => ({ step: 'assist', host: 'claude', next: null, authority: null, choice: null, record: null,
  ticket: null, capture: null, announced: '', owned: { id, host: 'claude', startedAt: 0, sessionId } });`;

test('an assist session does not get the use of the saved step session', () => {
  claudeSession(uuid(9), 9);
  claudeSession(uuid(8), 1.5);
  const path = repository();
  const result = useScript(`await mockLib('run/session.ts', { readSession: async () => (${record(path)}) });
${realIo}
await io.startSession('7', 'assist', 'claude', [], facts('${uuid(8)}'), session, id);
await perform(end(finish), io);
console.log(JSON.stringify(await entryOf()));`);
  expect(result.use).toMatchObject({ sessionId: uuid(8), costUsd: 1.5 });
});

test('a session whose ID the usage watch finds gets its use', () => {
  claudeSession(uuid(9), 1.5);
  const path = repository();
  const result = useScript(`await mockLib('run/session.ts', { readSession: async () => (${record(path)}) });
${realIo}
const attempt = { id, host: 'claude', main, startedAt: 0, sessionId: null };
await io.observeUsage('7', { attempt, ordinal: 1 }, '${uuid(4)}', () => {}).catch(() => {});
await perform(end(finish), io);
console.log(JSON.stringify(await entryOf()));`);
  expect(result.use).toMatchObject({ sessionId: uuid(9), costUsd: 1.5 });
});

test.each([
  ['throws', "async () => { throw new Error('no session file'); }", 'attempt-record: no session file'],
  ['takes too long', '() => new Promise((done) => setTimeout(done, 5000))', 'attempt-record: The operation timed out.'],
])('a read that %s leaves the run unchanged', (_name, read, message) => {
  const result = useScript(`await mockLib('host/hosts.ts', { hostAdapter: () => ({ readSessionUse: ${read} }) });
const { perform } = await lib('run/effects.ts');
const marks = [];
const io = { place, mark: (label) => marks.push(label),
  ledger: { sessions: new Map([[id, { host: 'claude', sessionId: '${uuid(9)}' }]]) } };
const began = performance.now();
for (const effect of [end(finish), { kind: 'mark', label: 'ending' }]) await perform(effect, io, 50);
console.log(JSON.stringify([marks, performance.now() - began < 4000, await entryOf()]));`);
  expect(result[0]).toEqual(['ending']);
  expect(result[1]).toBe(true);
  expect(result[2].end.outcome).toBe('exited');
  expect(result[2].use).toBeUndefined();
  expect(attemptEvents()).toEqual([expect.objectContaining({ message })]);
});
