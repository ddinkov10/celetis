import { expect, test } from 'bun:test';
import { checkProcessReads } from '../../scripts/verify/process-reads.ts';

const identity = `export type ProcessState = 'runs' | 'gone' | 'unknown';
export async function processState(pid: number, start: string): Promise<ProcessState> {
  return 'unknown';
}
export async function processScript(pid: number, script: string): Promise<ProcessState> {
  return 'unknown';
}
export async function field(pid: number, name: string): Promise<string | null> {
  const result = await run('ps', ['-p', String(pid), '-o', name]);
  return result.code === 0 ? result.stdout : null;
}
`;
const terminal = `export type TerminalState = 'live' | 'ended' | 'unknown';
export async function terminalState(id: string): Promise<TerminalState> {
  return 'unknown';
}
export async function readTerminal(id: string): Promise<string | null> {
  const result = await run('hc', ['get', id]);
  return result.code === 0 ? result.stdout : null;
}
`;

const check = (source: string, file = 'engine/lib/run/a.ts') =>
  checkProcessReads(
    new Map([
      ['engine/lib/process/identity.ts', identity],
      ['engine/lib/terminal/terminal.ts', terminal],
      [file, source],
    ]),
  );
const refused = (source: string) => check(source).map((line) => line.slice(0, line.indexOf(' reads ')));

const state = "import { field, processScript, processState } from '../process/identity.ts';\n";
const live = "import { readTerminal, terminalState } from '../terminal/terminal.ts';\n";

test('the line names the function, its type, the ways out, and the lesson', () => {
  expect(
    check(
      state +
        "export async function runsScript(pid: number): Promise<boolean> {\n  return (await processScript(pid, 'daemon.ts')) === 'runs';\n}",
    ),
  ).toEqual([
    "engine/lib/run/a.ts:2: runsScript reads a process or a terminal and returns boolean, so a failed read looks like an end. Return the state with its 'unknown' result, or name 'gone' or 'unknown' in the body (`.celetis/lessons/a-failed-process-read-is-not-an-exit.md`).",
  ]);
});

test('the recorded mistakes are refused', () => {
  const at = (name: string) => [`engine/lib/run/a.ts:2: ${name}`];
  expect(
    refused(
      state +
        "export async function processRuns(pid: number): Promise<boolean> {\n  const status = await field(pid, 'stat=');\n  return status !== null && !/[ZX]/.test(status);\n}",
    ),
  ).toEqual(at('processRuns'));
  expect(
    refused(
      "\nexport async function terminalLive(id: string): Promise<boolean> {\n  const result = await run('hc', ['get', id]);\n  return result.stdout === 'running';\n}",
    ),
  ).toEqual(at('terminalLive'));
  expect(
    refused(
      "\nexport async function terminalLive(id: string, exec: Exec): Promise<boolean> {\n  const value = await call(exec, 'hc', ['get', id, '--json']);\n  return value.state === 'live';\n}",
    ),
  ).toEqual(at('terminalLive'));
  expect(
    refused(
      live +
        "export async function terminalLive(id: string): Promise<boolean> {\n  return (await terminalState(id, exec)) === 'live';\n}",
    ),
  ).toEqual(at('terminalLive'));
  expect(
    refused(
      state +
        "export async function barrierRow(pid: number, script: string): Promise<ProcessRow | undefined> {\n  return (await processScript(pid, script)) === 'runs' ? row : undefined;\n}",
    ),
  ).toEqual(at('barrierRow'));
  expect(
    refused(
      state +
        "export async function runsScript(pid: number, script: string): Promise<boolean> {\n  return (await processScript(pid, script)) === 'runs';\n}\n" +
        'export async function barrierRow(pid: number): Promise<ProcessRow | undefined> {\n  return (await runsScript(pid, script)) ? row : undefined;\n}',
    ),
  ).toEqual(at('runsScript'));
});

test('other forms of the mistake are refused', () => {
  const at = (name: string, line = 2) => [`engine/lib/run/a.ts:${line}: ${name}`];
  expect(
    refused(
      state +
        "export async function row(p: P): Promise<ProcessRow | null> {\n  return (await processState(p.pid, p.start)) === 'runs' ? p : null;\n}",
    ),
  ).toEqual(at('row'));
  expect(
    refused(
      "\nfunction peek(pid: number): 'runs' | 'gone' | 'unknown' {\n  return 'unknown';\n}\nfunction alive(pid: number): boolean {\n  return peek(pid) === 'runs';\n}",
    ),
  ).toEqual(at('alive', 5));
  expect(
    refused(
      `${state}export const alive = async (p: P): Promise<boolean> => (await processState(p.pid, p.start)) === 'runs';`,
    ),
  ).toEqual(at('alive'));
  expect(
    refused(
      "import { processState as peek } from '../process/identity.ts';\nasync function alive(p: P): Promise<boolean> {\n  return (await peek(p.pid, p.start)) === 'runs';\n}",
    ),
  ).toEqual(at('alive'));
  expect(
    refused(
      state +
        "export async function owner<T extends { pid: number }>(\n  record: T,\n  read: (pid: number) => number = (pid) => pid,\n): Promise<\n  | T\n  | undefined\n> {\n  return (await processState(record.pid, '1')) === 'runs' ? record : undefined;\n}",
    ),
  ).toEqual(at('owner'));
  expect(
    refused(
      state +
        "async function outer(p: P): Promise<boolean> {\n  const inner = async (): Promise<boolean> => {\n    return (await processState(p.pid, p.start)) === 'runs';\n  };\n  return inner();\n}",
    ),
  ).toEqual(at('inner', 3));
  expect(
    refused(
      state +
        "export async function seen(pid: number): Promise<boolean> {\n  return (await run('hc', ['ls'])) !== '';\n}",
    ),
  ).toEqual(at('seen'));
  expect(
    refused(
      state +
        "export async function waited(id: string): Promise<boolean> {\n  return (await run('hc', ['wait', id])).code === 0;\n}",
    ),
  ).toEqual(at('waited'));
  expect(
    refused("\nasync function dotted(o: O): Promise<boolean> {\n  return (await call(o.exec, 'ps', [])) === '';\n}"),
  ).toEqual(at('dotted'));
  expect(
    refused("\nasync function listed(args: string[]): Promise<boolean> {\n  return (await run('ps', args)) === '';\n}"),
  ).toEqual(at('listed'));
  expect(
    refused(
      `${state}const paired = async (p: P): Promise<boolean> => new Set<Pair<a, b>>().has(await processState(p.pid));`,
    ),
  ).toEqual(at('paired'));
  expect(
    refused(
      "import d, { processState } from '../process/identity.ts';\nasync function alive(p: P): Promise<boolean> {\n  return (await processState(p.pid, p.start)) === 'runs';\n}",
    ),
  ).toEqual(at('alive'));
});

test('correct code passes', () => {
  expect(check("function has(dir: string): boolean {\n  return existsSync(join(dir, 'ps'));\n}")).toEqual([]);
  expect(check("function has(n: string): boolean {\n  return n.includes('ps');\n}")).toEqual([]);
  expect(
    check(
      `${state}const less = (n: number): boolean => n < 1,\n  other = processState(1) > (0);\nconst more = (n: number): boolean => n < 2;\nconst x = processState(2) > (1);`,
    ),
  ).toEqual([]);
  expect(
    check(
      state +
        "export async function next(due: D): Promise<D | null> {\n  return (await processState(due.pid, due.start)) !== 'gone' ? due : null;\n}",
    ),
  ).toEqual([]);
  expect(
    check(
      state +
        "async function alive(p: P): Promise<boolean> {\n  const read = await processState(p.pid, p.start);\n  return read === 'runs' || read === 'unknown';\n}\n" +
        'async function same(p: P): Promise<ProcessState> {\n  return processState(p.pid, p.start);\n}',
    ),
  ).toEqual([]);
  expect(
    check(
      'function readState(p: string): string {\n  return p;\n}\nfunction field(p: string): string {\n  return p;\n}\n' +
        'function ok(p: string): boolean {\n  return readState(p) === field(p);\n}',
    ),
  ).toEqual([]);
  expect(check(`${state}async function ok(x: X): Promise<boolean> {\n  return x.processState(1) === 1;\n}`)).toEqual(
    [],
  );
  const bodiless = [
    'export function read(a: string): Promise<boolean>;',
    'export interface Reader {\n  read(a: string): Promise<boolean>;\n}',
    'declare function read(a: string): Promise<boolean>;',
  ];
  for (const head of bodiless)
    expect(
      check(
        `${state}${head}\nexport async function same(p: P): Promise<ProcessState> {\n  return processState(p.pid, p.start);\n}`,
      ),
    ).toEqual([]);
  const mistake =
    state +
    "async function alive(p: P): Promise<boolean> {\n  return (await processState(p.pid, p.start)) === 'runs';\n}";
  expect(check(mistake)).toHaveLength(1);
  expect(check(mistake, 'engine/lib/run/a.test.ts')).toEqual([]);
  expect(check(mistake, 'scripts/a.ts')).toEqual([]);
});

test('each stated limit passes', () => {
  const read = 'await processState(p.pid, p.start)';
  const limits = [
    `${state}async function alive(p: P) {\n  return (${read}) === 'runs';\n}`,
    `${state}async function alive(p: P): Promise<boolean> {\n  const s = ${read};\n  return s !== 'gone' && s === 'runs';\n}`,
    `${live}async function alive(id: string): Promise<boolean> {\n  return (await terminalState(id)) !== 'ended';\n}`,
    `${state}async function alive(p: P): Promise<'live' | 'dead'> {\n  return (${read}) === 'runs' ? 'live' : 'dead';\n}`,
    `${live}async function screen(id: string): Promise<string | null> {\n  return readTerminal(id);\n}`,
    `${state}async function barrierRow(p: P): Promise<ProcessRow | 'gone' | 'unknown'> {\n  return (${read}) === 'runs' ? row : processScript(p.pid, 'a');\n}\nasync function wrapper(p: P): Promise<ProcessRow | undefined> {\n  const row = await barrierRow(p);\n  return typeof row === 'object' ? row : undefined;\n}`,
    `async function alive(p: P): Promise<boolean> {\n  const { processState } = await import('../process/identity.ts');\n  return (${read}) === 'runs';\n}`,
    "async function alive(p: P, processState: Read): Promise<boolean> {\n  return (await processState(p.pid)) === 'runs';\n}",
    'function alive(pid: number): boolean {\n  return process.kill(pid, 0);\n}',
    "async function alive(id: string): Promise<boolean> {\n  return (await run('tmux', ['ls', id])).code === 0;\n}",
    "async function alive(id: string): Promise<boolean> {\n  return (await run(program, ['get', id])).code === 0;\n}",
    `${state}const reader = {\n  async alive(p: P): Promise<boolean> {\n    return (${read}) === 'runs';\n  },\n};`,
  ];
  limits.push(
    "const reader = { row: (pid: number): Promise<string> => run('ps', []) };\nasync function alive(): Promise<boolean> {\n  return (await row(1)) === '';\n}",
    `${state}const alive = async function (p: P): Promise<boolean> {\n  return (${read}) === 'runs';\n};`,
    "async function peek<T>(p: P): Promise<'runs' | 'gone' | 'unknown'> {\n  return 'unknown';\n}\nasync function alive(p: P): Promise<boolean> {\n  return (await peek<P>(p)) === 'runs';\n}",
  );
  for (const source of limits) expect(check(source)).toEqual([]);
  expect(
    refused(
      `${state}async function helper(p: P): Promise<boolean> {\n  return (${read}) === 'runs';\n}\nasync function caller(p: P): Promise<boolean> {\n  return helper(p);\n}`,
    ),
  ).toEqual(['engine/lib/run/a.ts:2: helper']);
  const through = new Map([
    ['engine/lib/process/identity.ts', identity],
    ['engine/lib/process/again.ts', "export { processState } from './identity.ts';"],
    [
      'engine/lib/run/a.ts',
      "import { processState } from '../process/again.ts';\nasync function alive(p: P): Promise<boolean> {\n  return (await processState(p.pid)) === 'runs';\n}",
    ],
  ]);
  expect(checkProcessReads(through)).toEqual([]);
  const mistake = `${state}async function alive(p: P): Promise<boolean> {\n  return (${read}) === 'runs';\n}`;
  for (const file of ['scripts/a.ts', 'tests/a.ts', 'evals/a.ts', 'website/a.ts', 'docs/a.md'])
    expect(check(mistake, file)).toEqual([]);
});
