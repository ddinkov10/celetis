import { expect, test } from 'bun:test';
import {
  clampEffort,
  decisionOf,
  type EffortDecision,
  effortMarker,
  hostLevel,
  type Level,
  type Model,
  noOverride,
  startPair,
  tierRaise,
} from './effort.ts';
import type { Decision, IssueData, Lane, LaneStep, Step } from './workflow.ts';

const issue = (...bodies: string[]): IssueData => ({
  state: 'open',
  labels: [],
  body: null,
  history: bodies.map((body) => ({ kind: 'comment', body }) as IssueData['history'][number]),
});
const run = (step: LaneStep, lane: Lane) => ({ kind: 'run', step, lane }) as Decision;

test('the marker names the step, the model, and the level', () => {
  expect(effortMarker('plan', 'opus', 'high')).toBe('Effort: plan opus high');
});

test('the newest exact marker decides, and its text is the reason', () => {
  const data = issue('Effort: plan sonnet low\nOld.', 'Effort: plan opus high\n\nA hard plan.');
  expect(decisionOf(data, run('plan', 'feature'))).toEqual({
    model: 'opus',
    level: 'high',
    by: 'specify',
    reason: 'A hard plan.',
  });
});

test.each<[LaneStep, Lane, Step]>([
  ['plan', 'bug', 'bug'],
  ['specify', 'feature', 'triage'],
])('%s of the lane %s is decided by %s', (step, lane, by) => {
  expect(decisionOf(issue(`Effort: ${step} opus high`), run(step, lane))?.by).toBe(by);
});

test.each([
  ['an unknown model', 'Effort: plan gpt high'],
  ['the old form', 'Effort: plan high'],
  ['a marker of another step', 'Effort: implement opus high'],
  ['a marker below the first line', 'Note.\nEffort: plan opus high'],
])('%s is no decision', (_name, body) => {
  expect(decisionOf(issue(body), run('plan', 'feature'))).toBeNull();
});

test('a stop and an issue with no marker have no decision', () => {
  const data = issue('Effort: plan opus high');
  expect(decisionOf(data, { kind: 'stop', reason: 'held' })).toBeNull();
  expect(decisionOf(issue(), run('plan', 'feature'))).toBeNull();
});

const decided: EffortDecision = { model: 'sonnet', level: 'low', by: 'specify', reason: 'Small.' };

test('no input gives the default pair', () => {
  expect(startPair(null, undefined)).toEqual({
    model: 'opus',
    level: 'medium',
    source: { model: 'default', level: 'default' },
    decision: null,
  });
});

test('a decision comes before the default', () => {
  expect(startPair(decided, undefined)).toEqual({
    model: 'sonnet',
    level: 'low',
    source: { model: 'decided', level: 'decided' },
    decision: { by: 'specify', reason: 'Small.' },
  });
});

test('a pin and an override replace the model and the level one by one', () => {
  expect(startPair(decided, { model: 'fable' })).toMatchObject({
    model: 'fable',
    level: 'low',
    source: { model: 'pinned', level: 'decided' },
    decision: { by: 'specify', reason: 'Small.' },
  });
  expect(startPair(decided, { model: 'fable' }, { ...noOverride, model: 'haiku' })).toMatchObject({
    model: 'haiku',
    source: { model: 'override' },
  });
  expect(startPair(decided, { model: 'fable', effort: 'high' }, { ...noOverride, level: 'max' })).toMatchObject({
    model: 'fable',
    level: 'max',
    source: { model: 'pinned', level: 'override' },
    decision: null,
  });
  expect(startPair(decided, { effort: 'high' }, { ...noOverride, model: 'haiku' })).toMatchObject({
    model: 'haiku',
    level: 'high',
    source: { model: 'override', level: 'pinned' },
    decision: null,
  });
});

test.each<[Level, string[], Level | null]>([
  ['high', ['low', 'medium', 'max'], 'medium'],
  ['low', ['high', 'max'], 'high'],
  ['low', ['none'], null],
])('the effort %s with the support %j clamps to %s', (chosen, supported, expected) => {
  expect(clampEffort(chosen, supported)).toBe(expected);
});

test.each<[Level, Model, Level]>([
  ['medium', 'haiku', 'medium'],
  ['medium', 'sonnet', 'medium'],
  ['medium', 'opus', 'high'],
  ['medium', 'fable', 'xhigh'],
  ['xhigh', 'fable', 'max'],
])('the level %s of %s rises to %s', (level, model, expected) => {
  expect(tierRaise(level, model)).toBe(expected);
});

test.each([
  ['default', 'high'],
  ['decided', 'high'],
  ['pinned', 'medium'],
  ['override', 'medium'],
] as const)('the host level of opus/medium from %s is %s', (source, expected) => {
  const start = { model: 'opus', level: 'medium', source: { model: source, level: source }, decision: null } as const;
  expect(hostLevel(start)).toBe(expected);
});
