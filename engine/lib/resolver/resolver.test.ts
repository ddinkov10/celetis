import { expect, test } from 'bun:test';
import type { EpicChild } from '../epic/schemas.ts';
import type { IssueKey } from '../tracker/key.ts';
import { type Issue, issueData, type Tracker } from '../tracker/tracker.ts';
import { heldComment } from '../workflow/hold.ts';
import type { Decision, EpicSnapshot } from '../workflow/workflow.ts';
import { selectedIssues, settleEpic, shownRow, treeStopOf } from './resolver.ts';

const key = (value: string) => value as IssueKey;
const epicStop: Decision = { kind: 'stop', reason: 'epic' };

const child = (n: number, state: 'open' | 'closed' = 'closed'): EpicChild => ({
  url: `https://github.com/o/r/issues/${n}`,
  id: `id${n}`,
  number: key(String(n)),
  state,
  stateReason: state === 'closed' ? 'completed' : null,
  closedAt: state === 'closed' ? '2026-12-01T00:00:00Z' : null,
});

const snapshot = (children: readonly EpicChild[]): EpicSnapshot => ({
  repository: 'https://github.com/o/r',
  parent: key('9'),
  data: { state: 'open', labels: ['epic'], body: null, history: [] },
  declaration: {
    kind: 'valid',
    acceptance: { mode: 'independent', rationale: 'Each child stands alone.' },
    definitionHash: 'h',
  },
  children,
});

function fake(children: () => Promise<readonly EpicChild[]>, epic?: () => Promise<EpicSnapshot>) {
  const calls: string[] = [];
  const tracker: Pick<Tracker, 'epicChildren' | 'epic'> = {
    epicChildren: (n) => {
      calls.push(`children ${n}`);
      return children();
    },
    epic: async (n, known) => {
      calls.push(`epic ${n} ${known?.length ?? 'unread'}`);
      return epic ? epic() : snapshot(known ?? []);
    },
  };
  return { tracker, calls };
}

test('an epic with an open child makes no read', async () => {
  const { tracker, calls } = fake(async () => [child(1)]);
  expect(await settleEpic(tracker, key('9'), epicStop, true)).toEqual(epicStop);
  expect(calls).toEqual([]);
});

test('an epic with no children makes one read', async () => {
  const { tracker, calls } = fake(async () => []);
  expect(await settleEpic(tracker, key('9'), epicStop, false)).toEqual(epicStop);
  expect(calls).toEqual(['children 9']);
});

test('an epic with all children closed waits, and its snapshot reuses the children', async () => {
  const { tracker, calls } = fake(async () => [child(1), child(2)]);
  expect(await settleEpic(tracker, key('9'), epicStop, false)).toEqual({
    kind: 'stop',
    reason: 'epic-waits',
    why: 'the close of the epic did not run',
    closed: 2,
    total: 2,
  });
  expect(calls).toEqual(['children 9', 'epic 9 2']);
});

test('an epic with an open child that the list does not show makes no snapshot read', async () => {
  const { tracker, calls } = fake(async () => [child(1), child(2, 'open')]);
  expect(await settleEpic(tracker, key('9'), epicStop, false)).toEqual(epicStop);
  expect(calls).toEqual(['children 9']);
});

test('a run decision makes no read', async () => {
  const { tracker, calls } = fake(async () => [child(1)]);
  const run: Decision = { kind: 'run', step: 'triage', lane: null, state: 'unrouted' };
  expect(await settleEpic(tracker, key('9'), run, false)).toEqual(run);
  expect(calls).toEqual([]);
});

test('a failed children read rejects', async () => {
  const { tracker } = fake(async () => {
    throw new Error('HTTP 502');
  });
  await expect(settleEpic(tracker, key('9'), epicStop, false)).rejects.toThrow('HTTP 502');
});

test('a failed snapshot read rejects', async () => {
  const { tracker, calls } = fake(
    async () => [child(1)],
    async () => {
      throw new Error('HTTP 503');
    },
  );
  await expect(settleEpic(tracker, key('9'), epicStop, false)).rejects.toThrow('HTTP 503');
  expect(calls).toEqual(['children 9', 'epic 9 1']);
});

const issue = (n: string, parent: string | null, labels: readonly string[]): Issue => ({
  key: key(n),
  title: `Issue ${n}`,
  url: `https://github.com/o/r/issues/${n}`,
  parent: parent === null ? null : key(parent),
  state: 'open',
  labels,
  body: null,
  comments: 0,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  closedAt: null,
  pull: false,
  blockerCount: 0,
  openBlockerCount: 0,
  priority: null,
});

function issues(...listed: readonly Issue[]) {
  const reads: string[] = [];
  const tracker: Pick<Tracker, 'read'> = {
    read: async (n) => {
      reads.push(n);
      const found = listed.find((i) => i.key === n);
      if (found === undefined) throw new Error('HTTP 502');
      return { issue: found, data: issueData(found, []) };
    },
  };
  return { tracker, reads };
}

async function select(tracker: Pick<Tracker, 'read'>, ...targets: string[]) {
  const replaced = new Set(targets.map(key));
  const failed: string[] = [];
  const { open } = await selectedIssues(tracker, new Set(replaced), replaced, failed, new AbortController().signal);
  return { open: open.map((f) => String(f.issue.key)), replaced: [...replaced].map(String), failed };
}

test('a selected open child gives its held epic parent its row again', async () => {
  const { tracker } = issues(issue('9', null, ['epic', 'deferred']), issue('10', '9', ['feature']));
  expect(await select(tracker, '10')).toEqual({ open: ['10', '9'], replaced: ['10', '9'], failed: [] });
});

test('a selected reopened child gives its epic parent a row that counts that child', async () => {
  const { tracker } = issues(issue('9', null, ['epic']), issue('10', '9', ['feature']));
  expect((await select(tracker, '10')).open).toEqual(['10', '9']);
});

test('a selected open child keeps the row of a parent that is not an epic', async () => {
  const { tracker } = issues(issue('9', null, ['feature']), issue('10', '9', ['feature']));
  expect(await select(tracker, '10')).toEqual({ open: ['10'], replaced: ['10'], failed: [] });
});

test('a failed read of the epic parent of a selected open child drops its row and names it', async () => {
  const { tracker } = issues(issue('10', '9', ['feature']));
  expect(await select(tracker, '10')).toEqual({
    open: ['10'],
    replaced: ['10', '9'],
    failed: ['cannot read epic #9: HTTP 502'],
  });
});

test('a selected epic and its selected child read each issue once', async () => {
  const { tracker, reads } = issues(issue('9', null, ['epic', 'deferred']), issue('10', '9', ['feature']));
  expect((await select(tracker, '9', '10')).open).toEqual(['9', '10']);
  expect(reads).toEqual(['9', '10']);
});

test.each([
  ['clean', { code: 0, stdout: '', stderr: '' }, null],
  ['dirty', { code: 0, stdout: '?? a\n', stderr: '' }, { kind: 'observed', reason: 'dirty', path: '/w' }],
  [
    'unread',
    { code: 128, stdout: '', stderr: 'fatal: not a git repository: /x\nmore' },
    { kind: 'observed', reason: 'unread-tree', path: '/w', cause: 'fatal: not a git repository: /x' },
  ],
  [
    'no text',
    { code: 128, stdout: '', stderr: '' },
    { kind: 'observed', reason: 'unread-tree', path: '/w', cause: 'git status failed (exit 128)' },
  ],
] as const)('a tree: %s', (_name, status, stop) => expect(treeStopOf('/w', status)).toEqual(stop));

const id = 'a'.repeat(40);
const waiting = { why: 'the close of the epic did not run', closed: 2, total: 2 };

function rowOf(next: Decision, unread: boolean) {
  const found = issue('7', null, ['feature']);
  const body = heldComment({ head: id, patch: id, subject: 'feat: x' });
  const data = issueData(found, [{ kind: 'comment', id: '1', at: found.createdAt, body, own: true }]);
  const stop = treeStopOf('/w/7-x', { code: unread ? 128 : 0, stdout: '', stderr: 'fatal: x' });
  return shownRow({ issue: found, data }, next, [], stop ? [stop] : [], null, null, [])?.row;
}

test('a row of a stop carries the fields of that stop', () => {
  expect(rowOf({ kind: 'stop', reason: 'epic-waits', ...waiting }, false)).toMatchObject({ epicWait: waiting });
  expect(rowOf({ kind: 'stop', reason: 'held' }, false)).toMatchObject({ state: 'held', held: { subject: 'feat: x' } });
});

test('a row with a tree that Git cannot read carries no field of the stop below it', () => {
  const row = { state: 'blocked', reason: 'cannot read the working tree', epicWait: null, held: null };
  expect(rowOf({ kind: 'stop', reason: 'epic-waits', ...waiting }, true)).toMatchObject(row);
  expect(rowOf({ kind: 'stop', reason: 'held' }, true)).toMatchObject(row);
});
