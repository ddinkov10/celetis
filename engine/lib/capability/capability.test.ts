import { expect, test } from 'bun:test';
import type { Host } from '../host/names.ts';
import {
  type Binding,
  bindingMode,
  pairText,
  profileRules,
  resolvePair,
  resolveScore,
  ScoreError,
  scoreLabel,
} from './capability.ts';

const models = ['haiku', 'sonnet', 'opus', 'fable'];
const efforts = ['low', 'medium', 'high', 'xhigh', 'max'];
const digits = (text: string) => [...text].map(Number);
const pair = (text: string, host: Host, bias = 0, attempt = 1) => {
  const score = resolveScore(digits(text), bias, attempt, host);
  return score && `${models[score.rank]}/${efforts[score.effort]}`;
};

test.each([
  ['000000', 'haiku/medium', 'haiku/low'],
  ['111000', 'haiku/medium', 'haiku/low'],
  ['111100', 'sonnet/medium', 'sonnet/medium'],
  ['111111', 'sonnet/medium', 'sonnet/medium'],
  ['211111', 'opus/medium', 'opus/high'],
  ['212211', 'opus/medium', 'opus/high'],
  ['212221', 'fable/medium', 'opus/xhigh'],
  ['212222', 'fable/high', 'opus/xhigh'],
  ['222222', 'fable/high', 'fable/max'],
])('the digits %s give %s on Claude and %s on Codex and OpenCode', (text, claude, other) => {
  expect(pair(text, 'claude')).toBe(claude);
  expect(pair(text, 'codex')).toBe(other);
  expect(pair(text, 'opencode')).toBe(other);
});

test.each([
  ['000002', 'opus/high'],
  ['020000', 'haiku/high'],
])('the floor of %s gives %s', (text, expected) => {
  expect(pair(text, 'claude')).toBe(expected);
  expect(pair(text, 'codex')).toBe(expected);
});

test.each([
  ['000000', 'haiku/high', 'sonnet/high'],
  ['222222', 'fable/xhigh', 'fable/max'],
  ['222220', 'fable/xhigh', 'fable/xhigh'],
])('the attempts of %s on Claude give %s, then %s', (text, second, third) => {
  expect(pair(text, 'claude', 0, 2)).toBe(second);
  expect(pair(text, 'claude', 0, 3)).toBe(third);
});

test('the first attempt of 222220 on Claude gives fable/high', () => {
  expect(pair('222220', 'claude')).toBe('fable/high');
});

test.each<Host>(['claude', 'codex', 'opencode'])('attempt 4 stops on %s', (host) => {
  expect(pair('000000', host, 0, 4)).toBeNull();
});

test.each([
  ['211111', 'opus/max'],
  ['212221', 'fable/xhigh'],
])('a bias raises only the effort of %s, to %s', (text, expected) => {
  expect(pair(text, 'claude', 9)).toBe(expected);
});

test.each([
  ['0', 'CAP: J1 V1 B1 N1 S1 X0 = 5'],
  ['2', 'CAP: J1 V1 B1 N1 S1 X0 = 5 +b2'],
])('the label with the bias %s is %s', (bias, label) => {
  expect(scoreLabel([...'111110'], bias)).toBe(label);
});

test.each<[Host, string | undefined, string | null, 'main' | 'host']>([
  ['claude', undefined, '/repo', 'host'],
  ['codex', undefined, '/repo', 'main'],
  ['codex', 'file', '/repo', 'host'],
  ['codex', undefined, null, 'host'],
])('%s with the profile %s and the checkout %s binds by %s', (host, profile, checkout, mode) => {
  expect(bindingMode(host, profile, checkout)).toBe(mode);
});

const claude: Binding = {
  host: 'claude',
  rule: null,
  slots: models,
  reviewerRank: 1,
  reviewerEffort: 2,
  runtime: null,
};

test('a reviewer gets at least its rank and effort', () => {
  expect(resolvePair(digits('000000'), 0, 1, false, claude)).toMatchObject({ model: 'haiku', effort: 'medium' });
  expect(resolvePair(digits('000000'), 0, 1, true, claude)).toMatchObject({ model: 'sonnet', effort: 'high' });
  expect(resolvePair(digits('000000'), 0, 4, false, claude)).toBeNull();
});

test('a reviewer at rank 3 below the sum 12 gets at most xhigh', () => {
  const binding = { ...claude, reviewerRank: 3, reviewerEffort: 4 };
  expect(resolvePair(digits('000000'), 0, 1, true, binding)).toMatchObject({ model: 'fable', effort: 'xhigh' });
});

test('a later attempt of the same model keeps the higher effort', () => {
  const binding: Binding = { ...claude, host: 'codex', rule: profileRules.codex, slots: ['m'], reviewerRank: 0 };
  expect(resolvePair(digits('211111'), 0, 2, false, binding)?.effort).toBe('xhigh');
  expect(resolvePair(digits('211111'), 0, 3, false, binding)?.effort).toBe('xhigh');
});

const oneModel = (host: 'codex' | 'opencode'): Binding => ({
  ...claude,
  host,
  rule: profileRules[host],
  slots: ['m'],
  runtime: { schema: 1, runtime: 'r', models: [{ id: 'm', efforts: ['low', 'high'] }] },
});

test('an exact profile refuses an effort that the runtime lacks', () => {
  const resolve = () => resolvePair(digits('111100'), 0, 1, false, oneModel('codex'));
  expect(resolve).toThrow(ScoreError);
  expect(resolve).toThrow('m/medium');
});

test('a nearest profile takes the effort below', () => {
  expect(resolvePair(digits('111100'), 0, 1, false, oneModel('opencode'))?.effort).toBe('low');
});

test('a pair with no model inherits', () => {
  expect(pairText({ rank: 0, model: null, effort: 'low', runtime: null, reviewer: false })).toBe('inherit/low');
});
