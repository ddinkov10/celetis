import { describe, expect, test } from 'bun:test';
import { repositoryLayout } from '../state/state.ts';
import { parseSessionRecord, promptOf, sessionKinds } from './session.ts';

const layout = repositoryLayout('/repo/.git');
const { chief, coordinator } = sessionKinds(layout);
const uuid = '6f2b7f0e-3f0a-4c38-9f0e-6c1c0a2f1b11';
const record = {
  host: 'claude',
  terminal: 't1',
  barrier: { pid: 1, start: 's' },
  folder: `${layout.startPrefix}aB3`,
  token: uuid,
  session: null,
  prompt: '/celetis:coordinate',
  startedAt: 1,
} as const;

const usage = { id: uuid, host: 'claude', main: '/repo', startedAt: 1, sessionId: uuid, model: null } as const;

test('a chief record parses with its own schema', () => {
  expect(parseSessionRecord(chief, { ...record, schema: 1 }, layout)).toEqual({ ...record, schema: 1 });
  expect(parseSessionRecord(chief, { ...record, schema: 2 }, layout)).toBeNull();
});

test('each kind has its own record file', () => {
  expect(chief.path).toBe(layout.chief);
  expect(coordinator.path).toBe(layout.coordinator);
  expect(chief.path).not.toBe(coordinator.path);
});

test('the prompt names the skill', () => {
  expect(promptOf(chief, 'claude', '/x')).toBe('/celetis:chief');
  expect(promptOf(coordinator, 'claude', '/x')).toBe('/celetis:coordinate');
});

describe.each([coordinator, chief])('a record of the kind $name', (kind) => {
  const own = { ...record, schema: kind === chief ? 1 : 2 };

  test.each([null, uuid])('with the session %p is accepted', (session) => {
    expect(parseSessionRecord(kind, { ...own, session }, layout)).toEqual({ ...own, session } as never);
  });

  test('with a start mode and a usage attempt is accepted', () => {
    const started = { ...own, mode: 'user', usage } as const;
    expect(parseSessionRecord(kind, JSON.parse(JSON.stringify(started)), layout)).toEqual(started as never);
  });

  test('with the mark of an open for one item is accepted, and the mark is only true', () => {
    expect(parseSessionRecord(kind, { ...own, errand: true }, layout)).toEqual({ ...own, errand: true } as never);
    expect(parseSessionRecord(kind, { ...own, errand: false }, layout)).toBeNull();
  });

  test.each([
    ['a folder outside the prefix', { folder: '/tmp/start.aB3' }],
    ['the bare prefix', { folder: layout.startPrefix }],
    ['a folder with ..', { folder: `${layout.startPrefix}aB3/..` }],
    ['an invalid session', { session: 'x' }],
    ['the schema of the other kind', { schema: kind === chief ? 2 : 1 }],
    ['an unknown start mode', { mode: 'plan' }],
    ['a usage attempt outside the captures', { usage: { ...usage, id: '../..' } }],
    ['an extra field', { extra: 1 }],
  ])('with %s is refused', (_name, change) => {
    expect(parseSessionRecord(kind, { ...own, ...change }, layout)).toBeNull();
  });
});
