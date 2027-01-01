import { afterEach, beforeEach, expect, test } from 'bun:test';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const engine = resolve(import.meta.dir, '../../engine');
const flags = ['--no-env-file', '--no-install', '--config=/dev/null', '--no-macros'];

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'celetis-failure-records-'));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function bun(args: string[], cwd = dir) {
  const result = Bun.spawnSync([process.execPath, ...flags, ...args], {
    cwd,
    env: { ...process.env, CELETIS_HOME: join(dir, 'home') },
  });
  return { code: result.exitCode, out: result.stdout.toString(), err: result.stderr.toString() };
}

function events(): Record<string, unknown>[] {
  const path = join(dir, 'home', '.local/state/celetis/events.jsonl');
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
}

function repository(): string {
  const path = join(dir, 'repository');
  mkdirSync(path);
  const git = (...args: string[]) => Bun.spawnSync(['git', ...args], { cwd: path });
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 't@example.invalid');
  writeFileSync(
    join(path, '.celetis.yaml'),
    'schema: 9\ntracker: local\nlanding: merge\nsuite: verify.ts\nagents:\n  order: [claude]\n',
  );
  writeFileSync(join(path, 'verify.ts'), '');
  git('add', '-A');
  git('commit', '-qm', 'i');
  return path;
}

function script(body: string) {
  const path = join(dir, 'script.ts');
  writeFileSync(
    path,
    `const lib = (name: string) => import(${JSON.stringify(`${engine}/lib/`)} + name);
const events = await lib('state/events.ts');
events.installRecorder('daemon');
${body}`,
  );
  return bun([path]);
}

test('attempts records a refusal', () => {
  const result = bun([join(engine, 'attempts.ts'), 'abc'], repository());
  expect(result.code).toBe(2);
  expect(events()).toEqual([expect.objectContaining({ kind: 'refusal', command: 'attempts', code: 2 })]);
});

test('agents records an unexpected error as a defect', () => {
  const top = realpathSync(repository());
  // The path limit also holds for root: the order file fits, and the longer name of its temporary file does not.
  const length = (process.platform === 'darwin' ? 1024 : 4096) - 32;
  const path = join(top, `${'d'.repeat(99)}/`.repeat(41).slice(0, length - top.length));
  mkdirSync(path, { recursive: true });
  renameSync(join(top, '.celetis.yaml'), join(path, '.celetis.yaml'));
  const agents = (...args: string[]) => bun([join(engine, 'agents.ts'), '--agent', 'claude', ...args], path);
  const { version } = JSON.parse(agents('read').out);
  const result = agents('replace', JSON.stringify({ order: ['claude', 'opencode'], expectedVersion: version }));
  expect(result.code).toBe(1);
  expect(events()).toEqual([
    expect.objectContaining({ kind: 'defect', 'exception.stacktrace': expect.stringContaining('at ') }),
  ]);
});

test('a session end does not hide a later crash', () => {
  const result = script(`const { activities } = await lib('run/activities/activities.ts');
const session = { folder: '/x', barrier: { pid: 1, start: 's' }, step: 'assist', owned: null, ticket: null, capture: null, host: 'claude' };
await activities.ended(
  { kind: 'ended', scope: 'unwatched', number: '7', terminal: 't', session },
  { claimStop: () => null, sessionExit: async () => 1, input: { kind: 'assist' }, recorded: null, place: { main: '/', common: '/' } },
);
setTimeout(() => {
  throw new Error('the daemon crashed');
}, 10);
`);
  expect(result.code).toBe(1);
  expect(events()).toEqual([expect.objectContaining({ kind: 'defect', code: 1, message: 'the daemon crashed' })]);
});

test('an old failure of a run is not the cause of the daemon exit', () => {
  const result = script(`const { perform } = await lib('run/effects.ts');
const { on } = await lib('run/machine/machine.ts');
const step = on.advancing.failed(
  { kind: 'advancing', number: '7' },
  { kind: 'failed', failure: { detached: false, queueWritable: true, storageFailed: true, error: new Error('old queue error') }, dropped: null },
  { input: { kind: 'queue', id: 'q', token: 't', selection: {} }, shared: false },
);
for (const effect of step.effects) await perform(effect, {});
await Bun.sleep(5);
console.error('daemon: version removed');
process.exit(3);
`);
  expect(result.code).toBe(3);
  expect(events()).toEqual([
    expect.objectContaining({ kind: 'defect', name: 'run-defect', message: 'old queue error', issue: '7' }),
    expect.objectContaining({ kind: 'refusal', code: 3 }),
  ]);
});
