import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import { validRunRecord } from './record.ts';

const identity = { pid: 1, start: 's' };
const uuid = '6f2b7f0e-3f0a-4c38-9f0e-6c1c0a2f1b11';
const number = '490' as IssueKey;
const wait = { why: 'combined acceptance requires a current submission', closed: 2, total: 2 };

const record = (input: object, step: string, line: object = { at: 1, next: false, step }) => ({
  schema: 5,
  id: uuid,
  daemon: identity,
  input,
  issue: number,
  lock: 'issue-490',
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
    owned: { host: 'claude', id: uuid, sessionId: null, startedAt: 1 },
    record: null,
    startedMs: null,
    step,
    tab: 'tab',
    terminal: null,
    ticket: null,
  },
  state: 'running',
  changedMs: 1,
  line,
});

const accept = { kind: 'accept', number, selection: {}, wait };

test('the run record of an acceptance is valid with its wait and its step', () => {
  expect(validRunRecord(record(accept, 'accept-epic'))).toBe(true);
  expect(validRunRecord(record({ kind: 'assist', number, selection: {} }, 'assist', { at: 1, next: false }))).toBe(
    true,
  );
});

test('the run record of an acceptance is refused with no wait or with the step of another run', () => {
  const { wait: _, ...bare } = accept;
  expect(validRunRecord(record(bare, 'accept-epic'))).toBe(false);
  expect(validRunRecord(record(accept, 'assist', { at: 1, next: false }))).toBe(false);
  expect(validRunRecord(record({ kind: 'assist', number, selection: {} }, 'accept-epic'))).toBe(false);
});
