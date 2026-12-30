import { afterEach, beforeEach, expect, test } from 'bun:test';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const engine = resolve(import.meta.dir, '../../engine');
const flags = ['--no-env-file', '--no-install', '--config=/dev/null', '--no-macros'];
const id = '00000000-0000-4000-8000-000000000001';
const use = "{ sessionId: 'session', costUsd: 1, tokens: null, waits: null, children: null }";

let dir: string;
let repository: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'celetis-attempt-use-'));
  repository = join(dir, 'repository');
  mkdirSync(repository);
  Bun.spawnSync(['git', 'init', '-q'], { cwd: repository });
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function bun(args: string[]) {
  const result = Bun.spawnSync([process.execPath, ...flags, ...args], {
    cwd: repository,
    env: { ...process.env, CELETIS_HOME: join(dir, 'home'), CLAUDE_CONFIG_DIR: join(dir, 'claude') },
  });
  expect(result.stderr.toString()).toBe('');
  expect(result.exitCode).toBe(0);
  return result.stdout.toString();
}

function script(body: string): string {
  const path = join(dir, 'script.ts');
  writeFileSync(
    path,
    `const lib = (name: string) => import(${JSON.stringify(`${engine}/lib/`)} + name);
const events = await lib('state/events.ts');
const { recordAttemptStart, recordAttemptEnd, recordAttemptUse } = await lib('attempt/attempt.ts');
events.installRecorder('daemon');
const common = ${JSON.stringify(join(repository, '.git'))};
const id = '${id}';
${body}`,
  );
  return bun([path]);
}

const start = `await recordAttemptStart(common, {
  id, issue: '1', work: 'implement', start: 'new', host: 'claude', model: 'sonnet', effort: null, startedAt: 0,
});`;
const end = "await recordAttemptEnd(common, '1', id, { outcome: 'exited', code: 0, reason: null });";
const add = (read: string) => `await recordAttemptUse(common, '1', id, ${read});`;

function record(): string {
  const files = readdirSync(join(repository, '.git'), { recursive: true, encoding: 'utf8' });
  return join(repository, '.git', files.find((file) => file.endsWith(`${id}.json`)) as string);
}

const bytes = () => readFileSync(record(), 'utf8');

function events(): Record<string, unknown>[] {
  const path = join(dir, 'home', '.local/state/celetis/events.jsonl');
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
}

test('the use is added after the end', () => {
  script(`${start}\n${end}`);
  const before = JSON.parse(bytes());
  script(add(`async () => (${use})`));
  expect(JSON.parse(bytes())).toEqual({
    ...before,
    use: { sessionId: 'session', costUsd: 1, tokens: null, waits: null, children: null },
  });
  expect(statSync(record()).mode & 0o777).toBe(0o600);
  expect(events()).toEqual([]);
});

test('each text of the host is cleaned and cut', () => {
  const child = (name: string) => `{ name: ${name}, model: null, startedAt: at, endedAt: at, tokens: 1 }`;
  const children = [child("'a\\x07' + 'b'.repeat(600)"), child("'\\x07 '")].join(', ');
  script(`${start}\n${end}
const at = new Date(0).toISOString();
${add(`async () => ({ ...(${use}), children: [${children}] })`)}`);
  const [long, empty] = JSON.parse(bytes()).use.children;
  expect(long.name).toBe(`a ${'b'.repeat(510)}`);
  expect(empty.name).toBe('child agent');
});

test('a read that throws leaves the end', () => {
  script(`${start}\n${end}`);
  const before = bytes();
  script(add("async () => { throw new Error('no session file'); }"));
  expect(bytes()).toBe(before);
  expect(events()).toEqual([expect.objectContaining({ message: 'attempt-record: no session file' })]);
});

test('a read whose result fails the schema leaves the end', () => {
  script(`${start}\n${end}`);
  const before = bytes();
  script(add(`async () => ({ ...(${use}), costUsd: -1 })`));
  expect(bytes()).toBe(before);
  expect(events()).toEqual([
    expect.objectContaining({ message: expect.stringContaining('the use of the session is not valid') }),
  ]);
});

test('a read that gives null leaves the end', () => {
  script(`${start}\n${end}`);
  const before = bytes();
  script(add('async () => null'));
  expect(bytes()).toBe(before);
  expect(events()).toEqual([]);
});

test('a record with a use is not written again', () => {
  script(`${start}\n${end}\n${add(`async () => (${use})`)}`);
  const before = bytes();
  expect(script(add("async () => { console.log('read'); return null; }"))).toBe('');
  expect(bytes()).toBe(before);
});

test('a record with no end gets no use', () => {
  script(start);
  const before = bytes();
  expect(script(add("async () => { console.log('read'); return null; }"))).toBe('');
  expect(bytes()).toBe(before);
});

test('the attempts table does not change', () => {
  script(`${start}\n${end}`);
  const table = () => bun([join(engine, 'attempts.ts'), '1']);
  const before = table();
  expect(before).toContain('exited');
  script(add(`async () => (${use})`));
  expect(JSON.parse(bytes()).use).toBeDefined();
  expect(table()).toBe(before);
});

const second = (at: number) => new Date(at * 1000).toISOString();
const user = (at: number) => ({
  type: 'user',
  sessionId: id,
  timestamp: second(at),
  origin: { kind: 'human' },
  message: { role: 'user', content: 'text' },
});
const answer = (at: number) => ({
  type: 'assistant',
  sessionId: id,
  timestamp: second(at),
  message: {
    id: `message-${at}`,
    stop_reason: 'end_turn',
    content: [{ type: 'text', text: 'line\u{2028}text' }],
    usage: { input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 30, cache_creation_input_tokens: 40 },
  },
});
const cost = (total: number) => ({
  type: 'cost-state',
  sessionId: id,
  totalCostUSD: total,
  startTime: 1000,
  hasUnknownModelCost: false,
  modelUsage: { m: { inputTokens: 1, outputTokens: 2, cacheReadInputTokens: 3, cacheCreationInputTokens: 4 } },
});
const lines = (rows: unknown[]) => rows.map((row) => `${JSON.stringify(row)}\n`).join('');

function session(project: string, path: string, text: string) {
  const file = join(dir, 'claude/projects', project, path);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}

function read(sessionId = id, signal = 'new AbortController().signal') {
  const output = script(`const { claude } = await lib('host/claude/adapter.ts');
const window = { main: '/main', sessionId: ${JSON.stringify(sessionId)}, startedMs: 0, endedMs: 100_000 };
const result = await claude.readSessionUse(window, ${signal}).catch((error) => ({ error: error.message }));
console.log(JSON.stringify(result));`);
  return JSON.parse(output);
}

const whole = lines([user(1), answer(2), cost(1.5)]);

test('a session gives its cost and each child at any depth', () => {
  const folder = `${id}/subagents`;
  session('a', `${id}.jsonl`, whole);
  session('a', `${folder}/agent-1.jsonl`, lines([answer(3)]));
  session('a', `${folder}/agent-1.meta.json`, JSON.stringify({ description: 'review', model: 'opus' }));
  session('a', `${folder}/workflows/wf_x/agent-2.jsonl`, lines([answer(4)]));
  session('a', `${folder}/workflows/wf_x/journal.jsonl`, lines([answer(5)]));
  session('a', `${folder}/agent-1.prefix.json`, '{}');
  expect(read()).toEqual({
    sessionId: id,
    costUsd: 1.5,
    tokens: { input: 1, output: 2, cacheRead: 3, cacheWrite: 4 },
    waits: [{ from: second(2), to: second(100) }],
    children: [
      { name: 'review', model: 'opus', startedAt: second(3), endedAt: second(3), tokens: 100 },
      { name: 'child agent', model: null, startedAt: second(4), endedAt: second(4), tokens: 100 },
    ],
  });
});

test('a session with no child folder has an empty list', () => {
  session('a', `${id}.jsonl`, whole);
  expect(read().children).toEqual([]);
});

test('a child folder that cannot be read gives null', () => {
  session('a', `${id}.jsonl`, whole);
  session('a', `${id}/subagents`, 'a file');
  expect(read()).toMatchObject({ costUsd: 1.5, children: null });
});

test('a missing session file rejects', () => {
  session('a', 'other.jsonl', whole);
  expect(read()).toEqual({ error: 'the Claude Code session has no file' });
});

test('a session file that is a folder is not read', () => {
  mkdirSync(join(dir, 'claude/projects/a', `${id}.jsonl`), { recursive: true });
  expect(read()).toEqual({ error: 'the Claude Code session has no file' });
});

test('a session ID that is a path rejects before a read', () => {
  session('a', 'other.jsonl', whole);
  expect(read('../a/other')).toEqual({ error: 'the Claude Code session ID is not valid' });
});

test('a file with no row in the window rejects', () => {
  session('a', `${id}.jsonl`, lines([user(200), answer(201), cost(1)]));
  expect(read()).toEqual({ error: 'the Claude Code session has no row in the time of the attempt' });
});

test('a file cut in the middle of its last line gives the result of the whole lines', () => {
  session('a', `${id}.jsonl`, whole);
  const expected = read();
  session('a', `${id}.jsonl`, whole + JSON.stringify(answer(3)).slice(0, 80));
  expect(read()).toEqual(expected);
});

test('of two files with one name, the file with rows in the window is used', () => {
  const other = lines(Array.from({ length: 50 }, (_, index) => user(200 + index)));
  for (const [first, last] of [
    [whole, other],
    [other, whole],
  ] as const) {
    session('a', `${id}.jsonl`, first);
    session('b', `${id}.jsonl`, last);
    expect(read().costUsd).toBe(1.5);
  }
});

test('of two copies of one session, the longer file is used', () => {
  const longer = whole + lines([answer(3), cost(2)]);
  for (const [first, last] of [
    [whole, longer],
    [longer, whole],
  ] as const) {
    session('a', `${id}.jsonl`, first);
    session('b', `${id}.jsonl`, last);
    expect(read().costUsd).toBe(2);
  }
});

test('the children of each copy of one session are read one time', () => {
  const longer = whole + lines([answer(3)]);
  for (const [large, small] of [
    ['a', 'b'],
    ['b', 'a'],
  ] as const) {
    rmSync(join(dir, 'claude'), { recursive: true, force: true });
    const child = (project: string, name: string, at: number[], description: string) => {
      session(project, `${id}/subagents/${name}.jsonl`, lines(at.map(answer)));
      session(project, `${id}/subagents/${name}.meta.json`, JSON.stringify({ description, model: 'opus' }));
    };
    session(large, `${id}.jsonl`, longer);
    session(small, `${id}.jsonl`, whole);
    child(small, 'agent-1', [3], 'only in the smaller copy');
    child(large, 'agent-2', [4], 'the short file');
    child(small, 'agent-2', [4, 5], 'the long file');
    child(large, 'workflows/agent-2', [6], 'another path');
    const children = (read().children as { name: string; tokens: number }[]).map(({ name, tokens }) => [name, tokens]);
    expect(children.sort()).toEqual([
      ['another path', 100],
      ['only in the smaller copy', 100],
      ['the long file', 200],
    ]);
  }
});

test('a child folder of one copy that cannot be read gives null', () => {
  session('a', `${id}.jsonl`, whole + lines([user(3)]));
  session('b', `${id}.jsonl`, whole);
  session('b', `${id}/subagents`, 'a file');
  expect(read()).toMatchObject({ costUsd: 1.5, children: null });
});

test('an OpenCode session with no export rejects', () => {
  const output = script(`const { opencode } = await lib('host/opencode/adapter.ts');
process.env.PATH = '/nonexistent';
const window = { main: '/nonexistent', sessionId: opencode.startId(), startedMs: 0, endedMs: 1 };
const read = opencode.readSessionUse(window, new AbortController().signal);
console.log(await read.catch((error) => error.message));`);
  expect(output.trim()).toBe('the OpenCode session has no export');
});

test('an aborted signal rejects', () => {
  session('a', `${id}.jsonl`, whole);
  expect(read(id, 'AbortSignal.abort()')).toEqual({ error: expect.stringContaining('aborted') });
});

test('a signal that aborts during the read rejects', () => {
  session('a', `${id}.jsonl`, whole + lines(Array.from({ length: 200_000 }, () => user(3))));
  expect(read(id, 'AbortSignal.timeout(20)')).toEqual({ error: 'The operation was aborted' });
});
