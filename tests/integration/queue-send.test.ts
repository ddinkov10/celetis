import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { type ChildProcess, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createCoordinator } from '../../engine/lib/coordinator/coordinator.ts';
import { runGit } from '../../engine/lib/process/git.ts';
import { processStart } from '../../engine/lib/process/identity.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { emptyQueue, failQueueLaunch, startQueue } from '../../engine/lib/queue/actions.ts';
import { readQueue, updateQueue } from '../../engine/lib/queue/queue.ts';
import type { RunView } from '../../engine/lib/run/engine.ts';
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

const locks = resolve(import.meta.dir, '../../engine/lib/state/locks.ts');
const ONE = '1' as IssueKey;
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

let main: string;
let common: string;
let holders: ChildProcess[];

beforeEach(async () => {
  holders = [];
  main = mkdtempSync(join(tmpdir(), 'celetis-queue-send-'));
  await runGit(['init', '-q'], { cwd: main });
  common = join(main, '.git');
});

afterEach(async () => {
  for (const holder of holders) {
    holder.kill();
    await new Promise((done) => holder.once('close', done));
  }
  rmSync(main, { recursive: true, force: true });
});

async function queueWith(numbers: IssueKey[]) {
  await updateQueue(main, async () => ({ ...emptyQueue(), choice: { kind: 'default' }, numbers }), common);
  return startQueue(main, common, { owned: () => false, restart: false, admit: true });
}

async function holdLock(issue: string): Promise<void> {
  const program = join(main, 'daemon.ts');
  writeFileSync(
    program,
    `import { createLockOwner } from ${JSON.stringify(locks)};
if ((await createLockOwner(${JSON.stringify(main)}).take('${issue}')) !== null) throw new Error('the lock is held');
console.log('held');
setInterval(() => {}, 1000);
`,
  );
  const holder = spawn(process.execPath, bunArgs(program, []), { stdio: ['ignore', 'pipe', 'inherit'] });
  holders.push(holder);
  await new Promise((report) => holder.stdout.once('data', report));
}

describe('a failed queue launch', () => {
  test('writes its reason when another owner holds the issue', async () => {
    const started = await queueWith([ONE]);
    const start = started?.starts[0];
    if (!start || !started) throw new Error('the queue did not start');
    await holdLock('issue-1');
    await failQueueLaunch(
      main,
      common,
      { id: started.id, number: ONE, token: start.token },
      'queue: a run owns this work',
    );
    const entry = (await readQueue(main, common))?.entries[0];
    expect([entry?.state, entry?.reason, entry?.launch]).toEqual(['error', 'queue: a run owns this work', null]);
  });

  test('changes nothing for a token of another launch', async () => {
    const started = await queueWith([ONE]);
    if (!started) throw new Error('the queue did not start');
    const before = await readQueue(main, common);
    await failQueueLaunch(main, common, { id: started.id, number: ONE, token: uuid(9) }, 'queue: a stale launch');
    expect(await readQueue(main, common)).toEqual(before);
  });
});

describe('a send of the coordinator to a run', () => {
  test('waits for a draft of up to 90 seconds', async () => {
    const state = repositoryLayout(common);
    ensureFolder(state.root);
    mkdirSync(state.coordinator.replace(/\/[^/]+$/, ''), { recursive: true, mode: 0o700 });
    writeFileSync(
      state.coordinator,
      JSON.stringify({
        schema: 2,
        host: 'claude',
        terminal: 't1',
        barrier: { pid: process.pid, start: await processStart(process.pid) },
        folder: `${state.startPrefix}x`,
        token: uuid(1),
        session: null,
        prompt: '/celetis:coordinate',
        startedAt: 1,
      }),
    );
    const calls: unknown[][] = [];
    const exec = async (_file: string, args: string[], options: { timeout?: number }) => {
      calls.push(args[0] === 'send' ? ['send', options.timeout] : [args[0]]);
      return {
        code: 0,
        stderr: '',
        stdout: JSON.stringify({
          address: args[1],
          state: 'live',
          status: { app: 'claude-code', state: 'idle', kind: null },
          status_ms: 1,
          turn: 1,
          cwd: main,
          foreground: { argv: ['claude'], cwd: main },
          labels: {},
        }),
      };
    };
    const view = {
      issue: '7' as IssueKey,
      step: 'plan',
      state: 'running',
      terminal: 't2',
      tab: 'T',
      turn: null,
    } as RunView;
    const coordinator = createCoordinator(
      { main, top: main, common, state, root: resolve(import.meta.dir, '../../') },
      { cwd: main, main, active: main, mainTop: main, activeTop: main, folder: null, common },
      () => [{ id: 'r', kind: 'number', refused: false, outcome: null, view }],
      exec as never,
    );
    await coordinator.adopt();
    const answer = await coordinator.send({
      number: '7' as IssueKey,
      authority: 'maintainer',
      text: 'hello',
      token: uuid(1),
    });
    await coordinator.close();
    expect(answer.status).toBe(200);
    expect(calls).toContainEqual(['send', 90000]);
  });
});
