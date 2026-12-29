import { describe, expect, test } from 'bun:test';
import { landingOf, parseBoard, parseRequest, parseStatus } from './types.ts';

const from = process.platform === 'win32' ? 'C:\\main' : '/main';
const issue = { number: '7', subject: 'feat(x): add y', selection: {}, from };
const branch = { branch: 'develop', remove: false, selection: {}, from };
const update = { update: 'develop', selection: {}, from };

describe('the body of /land', () => {
  test('takes the landing of an issue', () => {
    expect(parseRequest('POST', '/land', issue)).toMatchObject({ kind: 'land', number: '7' });
  });

  test('takes the landing of a branch', () => {
    expect(parseRequest('POST', '/land', branch)).toMatchObject({ kind: 'land', branch: 'develop', remove: false });
    expect(parseRequest('POST', '/land', { ...branch, remove: true })).toMatchObject({ remove: true });
  });

  test('takes the update of a branch', () => {
    expect(parseRequest('POST', '/land', update)).toMatchObject({ kind: 'land', update: 'develop' });
  });

  test.each([
    ['both targets', { ...issue, branch: 'develop', remove: false }],
    ['no remove', { branch: 'develop', selection: {}, from }],
    ['an empty branch', { ...branch, branch: '' }],
    ['a branch with a newline', { ...branch, branch: 'dev\nelop' }],
    ['a branch with a carriage return', { ...branch, branch: 'dev\relop' }],
    ['no target', { selection: {}, from }],
    ['a relative path', { ...branch, from: 'main' }],
    ['an update with a branch', { ...update, branch: 'develop' }],
    ['an update with remove', { ...update, remove: false }],
    ['an update with a newline', { ...update, update: 'dev\nelop' }],
  ])('refuses %s with 400', (_, body) => {
    expect(parseRequest('POST', '/land', body)).toMatchObject({ status: 400 });
  });
});

describe('the body of /auto', () => {
  const on = { on: true, selection: {} };

  test('takes auto mode on, attended and unattended', () => {
    expect(parseRequest('POST', '/auto', on)).toEqual({ kind: 'auto', ...on });
    expect(parseRequest('POST', '/auto', { ...on, unattended: true })).toEqual({
      kind: 'auto',
      ...on,
      unattended: true,
    });
  });

  test.each([
    ['off with unattended', { on: false, selection: {}, unattended: true }],
    ['unattended: false', { ...on, unattended: false }],
    ['a text', { ...on, unattended: 'yes' }],
  ])('refuses %s with 400', (_, body) => {
    expect(parseRequest('POST', '/auto', body)).toMatchObject({ status: 400 });
  });
});

describe('the authorities of the sessions of the daemon', () => {
  const token = '00000000-0000-4000-8000-000000000001';
  const sent = { number: '7', text: 'yes', token };

  test('coordinator-send refuses the authority chief', () => {
    expect(parseRequest('POST', '/coordinator/send', { ...sent, authority: 'chief' })).toMatchObject({ status: 400 });
  });

  test('chief-answer and chief-order refuse the authority coordinator', () => {
    for (const authority of ['maintainer', 'chief'] as const) {
      expect(parseRequest('POST', '/chief/answer', { ...sent, authority })).toMatchObject({
        kind: 'chief-answer',
        ...sent,
        authority,
      });
      expect(parseRequest('POST', '/chief/order', { text: 'yes', token, authority })).toMatchObject({
        kind: 'chief-order',
      });
    }
    expect(parseRequest('POST', '/chief/answer', { ...sent, authority: 'coordinator' })).toMatchObject({ status: 400 });
    expect(parseRequest('POST', '/chief/order', { text: 'yes', token, authority: 'coordinator' })).toMatchObject({
      status: 400,
    });
  });

  test.each([
    ['/chief/open', { selection: {} }],
    ['/chief/status', {}],
    ['/chief/told', { id: 1, token }],
    ['/chief/unattended', { token }],
    ['/chief/coordinator', { selection: {}, token }],
    ['/coordinator/pass', { text: 'a', token }],
    ['/coordinator/deliver', { number: '7', token }],
  ])('%s takes its fields and no other', (path, body) => {
    expect(parseRequest('POST', path, body)).toMatchObject(body);
    expect(parseRequest('POST', path, { ...body, other: 1 })).toMatchObject({ status: 400 });
  });
});

const status = (landings: unknown[]) => ({
  schema: 1,
  daemon: { schema: 1, pid: 1, start: 's', revision: 'a'.repeat(40), main: from, common: from, socket: from },
  board: 'http://127.0.0.1:1',
  auto: 'off',
  runs: [],
  landings,
  coordinator: false,
  slots: { working: 0, max: null, error: null, line: [] },
});

test('a status can say that the unattended time is on', () => {
  expect(parseStatus({ ...status([]), unattended: true }).unattended).toBe(true);
  expect(parseStatus(status([])).unattended).toBeUndefined();
});

test('a status can hold the chief session', () => {
  const chief = { chief: true, chiefRevision: 'a'.repeat(40) };
  expect(parseStatus({ ...status([]), ...chief })).toMatchObject(chief);
  expect(parseStatus({ ...status([]), chief: false, chiefRevision: null }).chiefRevision).toBeNull();
  expect(parseStatus(status([])).chief).toBeUndefined();
});

describe('the landing rows of the status', () => {
  test('accepts a row of a branch, a row of an update, and a row of an issue', () => {
    const read = parseStatus(
      status([
        { branch: 'develop', state: 'waits', changedMs: 1 },
        { update: 'develop', state: 'waits', changedMs: 1 },
        { issue: '7', state: 'runs', changedMs: 2 },
      ]),
    );
    expect(read.landings).toHaveLength(3);
    expect(landingOf(read.landings, '7' as never)).toMatchObject({ state: 'runs' });
    expect(landingOf(read.landings, '8' as never)).toBeUndefined();
  });

  test.each([
    ['both', { issue: '7', branch: 'develop', state: 'runs', changedMs: 1 }],
    ['an update and a branch', { update: 'develop', branch: 'develop', state: 'runs', changedMs: 1 }],
    ['neither', { state: 'runs', changedMs: 1 }],
  ])('refuses a row with %s', (_, row) => {
    expect(() => parseStatus(status([row]))).toThrow('invalid landing');
  });
});

describe('the board of a status of another revision', () => {
  const board = 'http://127.0.0.1:4404';

  test('accepts a status with an unknown field', () => {
    expect(parseBoard({ schema: 1, board, later: true })).toBe(board);
  });

  test.each([
    ['schema 2', { schema: 2, board }],
    ['a missing board', { schema: 1 }],
  ])('refuses %s', (_, value) => {
    expect(() => parseBoard(value)).toThrow('invalid status');
  });

  test.each([
    ['a newline', `${board}\n`],
    ['another host', 'http://example.com:4404'],
    ['https', 'https://127.0.0.1:4404'],
    ['a number', 4404],
  ])('refuses a board with %s', (_, value) => {
    expect(() => parseBoard({ schema: 1, board: value })).toThrow('invalid status');
  });
});
