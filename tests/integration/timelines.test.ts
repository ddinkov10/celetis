import { afterEach, beforeEach, expect, test } from 'bun:test';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Adapter } from '../../engine/board/adapter.ts';
import { createBoard } from '../../engine/board/perimeter.ts';
import type { UpdateController } from '../../engine/board/update/updates.ts';
import {
  type AttemptUse,
  readAttempt,
  recordAttemptEnd,
  recordAttemptStart,
  recordAttemptUse,
} from '../../engine/lib/attempt/attempt.ts';
import { createTimelineReads } from '../../engine/lib/board-read/timelines.ts';
import { readRunRecords } from '../../engine/lib/run/record.ts';
import { repositoryLayout } from '../../engine/lib/state/state.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';

const day = 86_400_000;
const key = (text: string) => text as IssueKey;
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const use: AttemptUse = {
  sessionId: 'session',
  costUsd: 1.5,
  tokens: { input: 1, output: 2, cacheRead: 3, cacheWrite: 4 },
  waits: [],
  children: [
    {
      name: 'review',
      model: null,
      startedAt: new Date(0).toISOString(),
      endedAt: new Date(0).toISOString(),
      tokens: 5,
    },
  ],
};

let common: string;

beforeEach(() => {
  common = mkdtempSync(join(tmpdir(), 'celetis-timelines-'));
});

afterEach(() => {
  rmSync(common, { recursive: true, force: true });
});

const start = (issue: string, n: number, startedAt = Date.now()) =>
  recordAttemptStart(common, {
    id: uuid(n),
    issue: key(issue),
    work: 'implement',
    start: 'new',
    host: 'claude',
    model: 'sonnet',
    effort: null,
    startedAt,
  });
const end = (issue: string, n: number) =>
  recordAttemptEnd(common, key(issue), uuid(n), { outcome: 'exited', code: 0, reason: null });
const entry = (issue: string, n: number) => repositoryLayout(common).attemptEntry(key(issue), uuid(n));
const ids = async (now: number, issue: IssueKey | null = null) =>
  (await createTimelineReads(common)(now, issue)).issues.flatMap((each) => each.attempts.map((a) => a.id));

test('the week', async () => {
  const now = Date.now();
  await start('1', 1, now - 8 * day);
  await end('1', 1);
  await start('1', 2, now - 8 * day);
  expect(await ids(now + 6 * day)).toEqual([uuid(1)]);
  expect(await ids(Date.now() + 7 * day + 60_000)).toEqual([]);
});

test('the answer for all issues has no children', async () => {
  await start('1', 1);
  await end('1', 1);
  await recordAttemptUse(common, key('1'), uuid(1), async () => use);
  const read = createTimelineReads(common);
  const all = await read(Date.now(), null);
  expect(all.issues[0]?.attempts[0]).toMatchObject({
    state: 'ended',
    costUsd: 1.5,
    tokens: 10,
    waits: [],
    children: null,
  });
  const one = await read(Date.now() + 30 * day, key('1'));
  expect(one.issues[0]?.attempts[0]?.children).toEqual([...(use.children ?? [])]);
  expect((await read(Date.now(), key('2'))).issues).toEqual([]);
});

test('running and unknown', async () => {
  await start('1', 1, Date.now() - 8 * day);
  await start('1', 2);
  const runs = repositoryLayout(common).runs.path;
  mkdirSync(runs, { recursive: true, mode: 0o700 });
  const run = {
    schema: 5,
    id: uuid(9),
    daemon: { pid: 1, start: 's' },
    input: { kind: 'assist', number: '1', selection: {} },
    issue: '1',
    lock: 'issue-1',
    queue: null,
    request: null,
    loop: {
      attempted: [],
      exitCode: null,
      finished: null,
      first: 'any',
      last: null,
      lastHost: 'claude',
      retryBlocked: false,
      retrying: false,
      started: false,
    },
    wait: null,
    session: {
      announced: '',
      authority: null,
      barrier: null,
      capture: null,
      choice: null,
      folder: '/state/start',
      host: 'claude',
      next: null,
      owned: { host: 'claude', id: uuid(1), sessionId: null, startedAt: 1 },
      record: null,
      startedMs: null,
      step: 'assist',
      tab: 'tab',
      terminal: null,
      ticket: null,
    },
    state: 'running',
    changedMs: 1,
    line: { at: 1, next: false },
  };
  writeFileSync(join(runs, `${run.id}.json`), JSON.stringify(run));
  const answer = await createTimelineReads(common)(Date.now(), null);
  expect(answer.issues[0]?.attempts.map(({ state, endedAt }) => [state, endedAt])).toEqual([
    ['running', null],
    ['unknown', null],
  ]);
});

test('a run record of an older schema stays as it is', async () => {
  await start('1', 1);
  const runs = repositoryLayout(common).runs.path;
  mkdirSync(runs, { recursive: true, mode: 0o700 });
  const path = join(runs, `${uuid(9)}.json`);
  const older = JSON.stringify({
    schema: 3,
    id: uuid(9),
    daemon: { pid: 1, start: 'start' },
    input: { kind: 'queue', id: uuid(8), token: uuid(7), selection: {} },
    issue: null,
    lock: null,
    queue: { id: uuid(8) },
    request: null,
    loop: {
      attempted: [],
      exitCode: null,
      finished: null,
      first: 'any',
      last: null,
      lastHost: 'claude',
      retryBlocked: false,
      retrying: false,
      started: false,
    },
    wait: null,
    session: null,
    state: 'running',
    changedMs: 1,
  });
  writeFileSync(path, older, { mode: 0o600 });
  await createTimelineReads(common)(Date.now(), null);
  expect(await Bun.file(path).text()).toBe(older);
  expect((await readRunRecords(runs)).map(({ kind }) => kind)).toEqual(['taken']);
});

test('a not-started attempt is not in an answer', async () => {
  await start('1', 1);
  await recordAttemptEnd(common, key('1'), uuid(1), { outcome: 'not-started', code: null, reason: null });
  expect(await ids(Date.now())).toEqual([]);
  expect(await ids(Date.now(), key('1'))).toEqual([]);
});

test('an invalid record is skipped, and so is a folder that names no issue', async () => {
  await start('1', 1);
  writeFileSync(entry('1', 2), '{');
  writeFileSync(entry('1', 3), await Bun.file(entry('1', 1)).text());
  const stray = join(repositoryLayout(common).attempts.path, 'not an issue');
  mkdirSync(stray, { mode: 0o700 });
  writeFileSync(join(stray, `${uuid(4)}.json`), await Bun.file(entry('1', 1)).text());
  expect(await ids(Date.now())).toEqual([uuid(1)]);
});

test('a v4.0.0 record has no values of a use', async () => {
  await start('1', 1);
  await end('1', 1);
  const [attempt] = (await createTimelineReads(common)(Date.now(), key('1'))).issues[0]?.attempts ?? [];
  expect(attempt).toMatchObject({ costUsd: null, tokens: null, waits: null, children: null, failure: null });
});

test('the order', async () => {
  const at = Date.now();
  await start('10', 1, at);
  await start('9', 3, at);
  await start('9', 2, at);
  await start('9', 4, at - 1);
  const { issues } = await createTimelineReads(common)(at, null);
  expect(issues.map(({ number, attempts }) => [number, attempts.map(({ id }) => id)])).toEqual([
    [key('9'), [uuid(4), uuid(2), uuid(3)]],
    [key('10'), [uuid(1)]],
  ]);
});

test('an unchanged file is not opened again, a changed one is, and a removed one goes', async () => {
  await start('1', 1);
  let opened = 0;
  const read = createTimelineReads(common, (...args) => {
    opened += 1;
    return readAttempt(...args);
  });
  const models = async () =>
    (await read(Date.now(), null)).issues.flatMap((each) => each.attempts.map(({ model }) => model));
  expect(await models()).toEqual(['sonnet']);
  expect(await models()).toEqual(['sonnet']);
  expect(opened).toBe(1);
  writeFileSync(entry('1', 1), (await Bun.file(entry('1', 1)).text()).replace('sonnet', 'sonne2'));
  utimesSync(entry('1', 1), new Date(0), new Date(0));
  expect(await models()).toEqual(['sonne2']);
  expect(opened).toBe(2);
  rmSync(entry('1', 1));
  expect(await models()).toEqual([]);
});

test.each([
  ['cross-site', 403],
  ['same-site', 403],
  ['same-origin', 200],
])('a request with Sec-Fetch-Site %s gets %i', async (site, status) => {
  await start('1', 1);
  const pending = () => new Promise<never>(() => {});
  const server = createBoard({
    main: common,
    top: common,
    common,
    read: pending,
    readTargets: pending,
    hints: pending,
    revisions: pending,
    delay: () => null,
    readDelivery: pending,
    adapter: {} as Adapter,
    updates: () => ({}) as UpdateController,
    runtime: { revision: 'revision', instance: 'instance' },
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const { port } = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${port}/api/timelines`, { headers: { 'Sec-Fetch-Site': site } });
    expect(response.status).toBe(status);
    const body = await response.json();
    if (status === 403) expect(body).toEqual({ error: 'the request is not from this page' });
    else expect(body).toMatchObject({ issues: [{ number: '1', title: null }] });
  } finally {
    server.stopReads();
    server.closeAllConnections();
    await new Promise((closed) => server.close(closed));
    await server.closeCoordinator();
  }
});
