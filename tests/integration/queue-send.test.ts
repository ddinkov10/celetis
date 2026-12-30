import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { type ChildProcess, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { type Chief, createChief } from '../../engine/lib/chief/chief.ts';
import { createDecisions } from '../../engine/lib/chief/decisions.ts';
import { createDuty } from '../../engine/lib/chief/duty.ts';
import { exits } from '../../engine/lib/contract/contract.ts';
import { type Coordinator, createCoordinator } from '../../engine/lib/coordinator/coordinator.ts';
import { createSession, sessionKinds } from '../../engine/lib/coordinator/session.ts';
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
const SEVEN = '7' as IssueKey;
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

async function sessionsOfDaemon(): Promise<{
  coordinator: Coordinator;
  chief: Chief;
  calls: string[][];
  waits: unknown[];
}> {
  const state = repositoryLayout(common);
  ensureFolder(state.root);
  mkdirSync(dirname(state.coordinator), { recursive: true, mode: 0o700 });
  const start = await processStart(process.pid);
  const kinds = sessionKinds(state);
  for (const [kind, schema, terminal, token] of [
    [kinds.coordinator, 2, 'co', uuid(1)],
    [kinds.chief, 1, 'ch', uuid(2)],
  ] as const)
    writeFileSync(
      kind.path,
      JSON.stringify({
        schema,
        host: 'claude',
        terminal,
        barrier: { pid: process.pid, start },
        folder: `${state.startPrefix}x`,
        token,
        session: uuid(9),
        prompt: `/celetis:${kind.skill}`,
        startedAt: 1,
      }),
    );
  const calls: string[][] = [];
  const waits: unknown[] = [];
  const exec = (async (_file: string, args: string[], options: { timeout?: number }) => {
    if (args[0] === 'send') {
      calls.push(args.slice(1).filter((each) => !each.startsWith('--')));
      waits.push(options.timeout);
    }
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
  }) as never;
  const view = { issue: SEVEN, step: 'plan', state: 'waiting', terminal: 't2', tab: 'T', turn: 1 } as RunView;
  const runs = () => [{ id: 'r', kind: 'number', refused: false, outcome: null, view }] as const;
  const place = { main, top: main, common, state, root: resolve(import.meta.dir, '../../') };
  const checkout = { cwd: main, main, active: main, mainTop: main, activeTop: main, folder: null, common };
  const sessions = {
    coordinator: createSession(kinds.coordinator, place, checkout, exec),
    chief: createSession(kinds.chief, place, checkout, exec),
  };
  const decisions = createDecisions(state.decisions);
  const noDesk = async () => {
    throw new Error('no channel');
  };
  const desk = {
    question: () => null,
    delivered: async () => {},
    comment: noDesk,
    comments: noDesk,
    items: () => [],
    busy: () => [],
    complete: () => true,
    countOpen: async () => false,
  };
  const chief = createChief({
    sessions,
    runs,
    decisions,
    duty: createDuty(state.duty),
    desk,
    auto: () => 'off',
    turnOn: async () => ({ status: 200, answer: { accepted: true, run: null } }),
    exec,
  });
  const coordinator = createCoordinator({
    session: sessions.coordinator,
    runs,
    chief: sessions.chief,
    decisions,
    desk,
    exec,
  });
  await chief.adopt(true);
  await coordinator.adopt();
  return { coordinator, chief, calls, waits };
}

describe('the texts of the sessions of the daemon', () => {
  test('a send to a run waits for a draft of up to 90 seconds', async () => {
    const { coordinator, waits } = await sessionsOfDaemon();
    const answer = await coordinator.send({ number: SEVEN, authority: 'maintainer', text: 'hello', token: uuid(1) });
    await coordinator.close();
    expect(answer.status).toBe(200);
    expect(waits).toEqual([90000]);
  });

  test('no text and no note goes into a session that has its exit request, until 10 seconds pass', async () => {
    const { coordinator, chief, calls } = await sessionsOfDaemon();
    await coordinator.act({ kind: 'end' });
    const late = { number: SEVEN, authority: 'chief', text: 'late', token: uuid(2) } as const;
    expect(await chief.answer(late)).toEqual({
      status: 409,
      answer: {
        accepted: false,
        code: exits.prerequisite,
        line: 'chief: the daemon ends the coordinator session with its exit request; nothing was sent',
      },
    });
    expect(await chief.status()).toMatchObject({ status: 200, answer: { entries: [] } });
    const errors = spyOn(console, 'error').mockImplementation(() => {});
    const now = performance.now();
    const clock = spyOn(performance, 'now').mockReturnValue(now + 5_000);
    try {
      coordinator.watch();
      await sleep(500);
      expect(calls).toEqual([['co', '/exit']]);
      clock.mockReturnValue(now + 60_000);
      await sleep(2_500);
      expect(errors.mock.calls).toEqual([
        ['daemon: coordinator: the claude session did not exit within 10 seconds of its exit request; the notes go on'],
      ]);
      expect(calls[1]).toEqual(['co', expect.stringContaining('[celetis daemon note]')]);
      expect((await chief.answer(late)).status).toBe(200);
    } finally {
      clock.mockRestore();
      errors.mockRestore();
      await coordinator.close();
    }
  });
});
