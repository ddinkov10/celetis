import { expect, test } from 'bun:test';
import { HostError } from '../command/errors.ts';
import type { Next } from '../resolver/lines.ts';
import { type IssueKey, parseKey } from '../tracker/key.ts';
import {
  convertQueue,
  entryOf,
  parseQueueAction,
  parseQueueReceipt,
  parseQueueView,
  type QueueEntry,
  type QueueRecord,
  queueItem,
  queueSelection,
  queueView,
  requireQueueChoice,
} from './queue.ts';

const file = '/repo/.git/celetis/queue.json';
const id = '11111111-1111-4111-8111-111111111111';
const otherId = '22222222-2222-4222-8222-222222222222';
const token = '33333333-3333-4333-8333-333333333333';
const claude = { kind: 'explicit', host: 'claude' } as const;
const codex = { kind: 'explicit', host: 'codex' } as const;
const [seven, eight, nine] = ['7', '8', '9'].map((text) => parseKey(text) as IssueKey) as [
  IssueKey,
  IssueKey,
  IssueKey,
];
const run = { kind: 'run', step: 'implement', lane: 'feature', state: 'planned' } as const;

const shared = { id, revision: 4, current: run, last: null, reason: null, act: null };
const gate = { activeHost: 'claude', state: 'me-gate', waitId: null, launch: null };
const schema4 = { ...shared, ...gate, schema: 4, choice: claude, numbers: ['7', '8', '9'] };
const schema3 = { ...schema4, schema: 3, numbers: [7, 8, 9] };
const schema2 = { ...shared, schema: 2, host: 'claude', state: 'me-gate', numbers: [7, 8, 9], launch: null };
const schema1 = {
  ...shared,
  schema: 1,
  host: 'claude',
  state: 'me-gate',
  numbers: [7, 8, 9],
  position: 1,
  results: ['finished'],
};

const entry: QueueEntry = {
  number: seven,
  state: 'me-gate',
  activeHost: 'claude',
  waitId: null,
  current: run,
  last: null,
  reason: null,
  act: null,
  request: null,
  launch: null,
};
const record: QueueRecord = {
  schema: 5,
  id,
  revision: 4,
  choice: claude,
  numbers: [seven, eight, nine],
  entries: [entry],
};

test.each([
  ['schema 4', schema4],
  ['schema 3 with number issues', schema3],
])('convertQueue keeps the revision, the choice, and the active host of %s', (_name, old) => {
  expect(convertQueue(old, file)).toEqual(record);
});

test('convertQueue advances a schema 2 record and drops its active host', () => {
  expect(convertQueue(schema2, file)).toEqual({ ...record, revision: 5, entries: [{ ...entry, activeHost: null }] });
});

test('convertQueue drops the finished issues of a schema 1 record', () => {
  expect(convertQueue(schema1, file)).toEqual({
    ...record,
    revision: 5,
    numbers: [eight, nine],
    entries: [{ ...entry, number: eight, activeHost: null }],
  });
});

test.each([
  ['a complete schema 1', { ...schema1, state: 'complete', position: 3, results: ['finished', 'wontfix', 'finished'] }],
  ['an empty schema 2', { ...schema2, host: null, state: 'empty', numbers: [], current: null }],
])('convertQueue makes an empty queue with no agent choice from %s record', (_name, old) => {
  expect(convertQueue(old, file)).toEqual({ schema: 5, id, revision: 5, choice: null, numbers: [], entries: [] });
});

test('convertQueue splits a launch authorization into the request and the launch token', () => {
  const launch = { token, authorization: { number: 7, step: 'implement', retry: true } };
  const converted = convertQueue({ ...schema3, state: 'starting', current: null, launch }, file);
  expect(converted.entries[0]).toMatchObject({
    state: 'starting',
    request: { step: 'implement', retry: true },
    launch: { token },
  });
});

test.each([
  ['null', null, 'unsupported schema'],
  ['schema 6', { ...schema4, schema: 6 }, 'unsupported schema'],
  ['a repeated number', { ...schema4, numbers: ['7', '7'] }, 'schema-4'],
  [
    'a launch for another issue',
    {
      ...schema3,
      state: 'starting',
      launch: { token, authorization: { number: 8, step: 'implement', retry: false } },
    },
    'schema-3',
  ],
  ['schema 1 results that do not match the position', { ...schema1, results: [] }, 'position'],
  ['an unknown host', { ...schema2, host: 'gemini' }, 'schema-2 state'],
  ['an extra field', { ...schema2, extra: true }, 'historical fields'],
  ['a revision that cannot advance', { ...schema2, revision: Number.MAX_SAFE_INTEGER }, 'revision'],
])('convertQueue refuses %s and names the file', (_name, old, rule) => {
  const convert = () => convertQueue(old, file);
  expect(convert).toThrow(HostError);
  expect(convert).toThrow(file);
  expect(convert).toThrow(rule);
});

test.each([
  ['add', record],
  ['add', null],
  ['act', null],
  ['read', null],
] as const)('queueSelection of %s keeps the selection of the caller when no choice binds it', (use, queue) => {
  expect(queueSelection(queue, use, { explicit: 'codex' })).toEqual({ explicit: 'codex' });
});

test('queueSelection gives the recorded choice to a read and refuses another agent for an act', () => {
  expect(queueSelection(record, 'read', { explicit: 'codex' })).toEqual({ saved: 'claude' });
  expect(() => queueSelection(record, 'act', { explicit: 'codex' })).toThrow(HostError);
  expect(() => queueSelection(record, 'act', { explicit: 'codex' })).toThrow('recorded agent choice is claude');
});

test('queueSelection of a record with the default choice names no agent', () => {
  expect(queueSelection({ ...record, choice: { kind: 'default' } }, 'read', { explicit: 'codex' })).toEqual({});
});

test('requireQueueChoice accepts only the recorded choice', () => {
  expect(() => requireQueueChoice(claude, { ...claude })).not.toThrow();
  expect(() => requireQueueChoice(claude, codex)).toThrow(HostError);
  expect(() => requireQueueChoice(claude, codex)).toThrow('recorded agent choice is claude');
});

const move = { expected: { id: null }, kind: 'move', number: '7', direction: 'up' };

test('parseQueueAction returns a valid move', () => {
  expect(parseQueueAction(move)).toEqual<unknown>(move);
});

test.each([
  ['a number issue', { ...move, number: 7 }],
  ['an unknown direction', { ...move, direction: 'left' }],
  ['an unknown kind', { ...move, kind: 'jump' }],
  ['an extra field', { ...move, extra: true }],
])('parseQueueAction refuses %s', (_name, action) => {
  expect(() => parseQueueAction(action)).toThrow(HostError);
  expect(() => parseQueueAction(action)).toThrow('invalid action');
});

const view = queueView(record, [queueItem(entry, seven, null, run)]);
const receipt = { view, wake: { id, choice: claude } };

test('parseQueueView and parseQueueReceipt return what queueView and queueItem make', () => {
  expect(parseQueueView(view)).toEqual(view);
  expect(parseQueueReceipt(receipt)).toEqual(receipt);
});

test('parseQueueView refuses items that are not a list and an obsolete record', () => {
  expect(() => parseQueueView({ ...view, items: {} })).toThrow('invalid view');
  expect(() => parseQueueView({ ...view, record: schema4 })).toThrow('obsolete record');
});

test.each([
  ['a wake with another record ID', { view, wake: { id: otherId, choice: claude } }, 'receipt wake'],
  ['a wake with another choice', { view, wake: { id, choice: codex } }, 'receipt wake'],
  ['no wake field', { view }, 'receipt'],
])('parseQueueReceipt refuses %s', (_name, value, rule) => {
  expect(() => parseQueueReceipt(value)).toThrow(rule);
});

test('entryOf gives the entry of the number, or null', () => {
  expect(entryOf(record, seven)).toEqual(entry);
  expect(entryOf(record, eight)).toBeNull();
  expect(entryOf(null, seven)).toBeNull();
});

const stop = (reason: 'finished' | 'deferred'): Next => ({ kind: 'stop', reason });
const dirty: Next = { kind: 'observed', reason: 'dirty', path: '/lane' };
const unread: Next = { kind: 'observed', reason: 'unread-tree', path: '/lane', cause: 'boom' };
const observed = (reason: 'landing' | 'unreadable'): Next => ({ kind: 'observed', reason });

test.each([
  ['a waiting gate', 'me-gate', null, run, true, false, null],
  ['a waiting gate with an owner', 'me-gate', 'daemon', run, false, false, null],
  ['a running entry with no owner', 'running', null, run, false, true, 'interrupted'],
  ['a quota wait with no owner', 'quota-wait', null, run, false, true, 'interrupted'],
  ['a failed entry', 'error', null, run, false, true, 'boom'],
  ['a finished issue', 'me-gate', null, stop('finished'), false, true, null],
  ['a deferred issue', 'me-gate', null, stop('deferred'), false, false, 'deferred'],
  ['a live run with a dirty lane', 'running', 'daemon', dirty, false, false, null],
  ['a live run in its landing', 'running', 'daemon', observed('landing'), false, false, null],
  ['a live quota wait with a dirty lane', 'quota-wait', 'daemon', dirty, false, false, null],
  ['a dirty lane with no live run', 'running', null, dirty, false, false, 'the working tree is dirty: /lane'],
  ['a landing with no live run', 'running', null, observed('landing'), false, false, 'the landing of #7 runs'],
  ['a live run with an unread lane', 'running', 'daemon', unread, false, false, 'cannot read the working tree: /lane'],
  ['a live run of an unreadable issue', 'running', 'daemon', observed('unreadable'), false, false, 'cannot read'],
] as const)('queueItem offers the acts of %s', (_name, state, owner, next, canContinue, canRetry, error) => {
  const item = queueItem({ ...entry, state, reason: state === 'error' ? 'boom' : null }, seven, owner, next);
  expect(item.actions).toEqual({ continue: canContinue, retry: canRetry });
  if (error === null) expect(item.error).toBeNull();
  else expect(item.error).toContain(error);
});

test('queueView stops the add act when an issue is unreadable', () => {
  const unreadable = queueItem(entry, seven, null, { kind: 'observed', reason: 'unreadable' });
  expect(queueView(record, [unreadable]).actions.add).toBe(false);
  expect(view.actions.add).toBe(true);
});

test('queueView offers no edit with no record', () => {
  expect(queueView(null, []).actions.edit).toBe(false);
});
