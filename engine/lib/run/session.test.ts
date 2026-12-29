import { expect, test } from 'bun:test';
import { HostError } from '../command/errors.ts';
import type { IssueKey } from '../tracker/key.ts';
import {
  convertSession,
  matchesSession,
  type SessionRecord,
  serializeSession,
  startLine,
  validateSession,
} from './session.ts';

const main = '/repo';
const file = '/repo/.git/celetis/sessions/7.json';
const seven = '7' as IssueKey;
const eight = '8' as IssueKey;
const uuid = '6f2b7f0e-3f0a-4c38-9f0e-6c1c0a2f1b11';
const openCode = 'ses_abcdefghijklmnopqrstuvwxyz';
const old = { schema: 1, issue: 7, host: 'claude', step: 'plan', checkout: main, session_id: uuid };
const current: SessionRecord = {
  schema: 3,
  issue: seven,
  host: 'claude',
  step: 'plan',
  checkout: main,
  session_id: uuid,
  effort: 'low',
};

function refusal(work: () => unknown) {
  expect(work).toThrow(HostError);
  expect(work).toThrow(file);
}

test('schema 1 becomes schema 3 with a text issue and the effort high', () => {
  expect(convertSession(old, main, seven, file)).toEqual({ ...current, effort: 'high' });
});

test('schema 2 keeps its effort', () => {
  expect(convertSession({ ...old, schema: 2, effort: 'low' }, main, seven, file)).toEqual(current);
});

test('a null session ID stays null', () => {
  expect(convertSession({ ...old, session_id: null }, main, seven, file).session_id).toBeNull();
});

test.each([
  ['a null effort', { ...old, schema: 2, effort: null }, main, seven],
  ['another issue', old, main, eight],
  ['another checkout', old, '/other', seven],
  ['an invalid session ID', { ...old, session_id: 'x' }, main, seven],
  ['schema 3', current, main, seven],
  ['null', null, main, seven],
  ['an extra field', { ...old, extra: 1 }, main, seven],
])('the conversion refuses %s', (_name, value, checkout, issue) => {
  refusal(() => convertSession(value, checkout, issue, file));
});

test.each([
  ['claude', uuid],
  ['opencode', openCode],
] as const)('a %s record accepts its session ID', (host, session_id) => {
  const record = { ...current, host, session_id };
  expect(validateSession(record, main, seven, file)).toEqual(record);
});

test.each([
  ['a UUID for OpenCode', { ...current, host: 'opencode' }, main, seven],
  ['a ses_ ID for Claude', { ...current, session_id: openCode }, main, seven],
  ['another issue', current, main, eight],
  ['another checkout', current, '/other', seven],
  ['a null effort', { ...current, effort: null }, main, seven],
])('validation refuses %s', (_name, value, checkout, issue) => {
  refusal(() => validateSession(value, checkout, issue, file));
});

test.each([
  ['the same checkout and issue', main, seven, true],
  ['another checkout', '/other', seven, false],
  ['another issue', main, eight, false],
])('the match for %s', (_name, checkout, issue, expected) => {
  expect(matchesSession(current, checkout, issue)).toBe(expected);
});

test('a record keeps the chief of its start, and a conversion adds none', () => {
  const record = { ...current, chief: true } as const;
  expect(validateSession(record, main, seven, file)).toEqual(record);
  expect(JSON.parse(serializeSession(record))).toEqual(record);
  expect(convertSession(old, main, seven, file)).not.toHaveProperty('chief');
  refusal(() => validateSession({ ...current, chief: false }, main, seven, file));
});

test('two key orders give one text that parses to the record', () => {
  const reversed = Object.fromEntries(Object.entries(current).toReversed()) as SessionRecord;
  const text = serializeSession(current);
  expect(serializeSession(reversed)).toBe(text);
  expect(JSON.parse(text)).toEqual(current);
});

const pair = {
  model: 'opus',
  level: 'high',
  source: { model: 'decided', level: 'pinned' },
  decision: null,
} as const;

test('the start line names the model, the level, and their sources', () => {
  expect(startLine('/x #7', pair, 'claude', 'high', null)).toBe('start: /x #7 on opus (decided) at high (pinned)');
});

test('the start line names a kept model and the applied level', () => {
  expect(startLine('/x #7', pair, 'codex', 'xhigh', 'gpt-x')).toBe(
    'start: /x #7 on opus (decided) at high (pinned); codex keeps its configured model gpt-x and applies xhigh',
  );
});
