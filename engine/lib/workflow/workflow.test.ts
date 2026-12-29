import { expect, test } from 'bun:test';
import type { EpicChild } from '../epic/schemas.ts';
import type { IssueKey } from '../tracker/key.ts';
import {
  acceptanceLine,
  asUnattended,
  autoLaneNames,
  autoTakes,
  autoWork,
  decide,
  type EpicDeclaration,
  type EpicSnapshot,
  factsOf,
  gateOf,
  type IssueData,
  labelOf,
  landable,
  linkedKeys,
  linkLine,
  prototypeKey,
  referenceLine,
  relinkedBody,
  type Stop,
  sameResult,
  sessionChief,
  sessionUnattended,
  tabLabel,
  waitingEpic,
} from './workflow.ts';

const key = (value: string) => value as IssueKey;

test.each([
  ['prototype/7-x', '7'],
  ['prototype/7-x/y', '7'],
  ['prototype/look', null],
  ['prototype/07-x', null],
  ['feat/7-x', null],
])('the prototype key of %j is %j', (ref, expected) =>
  expect(prototypeKey(ref)).toBe(expected === null ? null : key(expected)),
);

test.each([
  ['Closes #8', ['8']],
  ['Refs #8', ['8']],
  ['refs #8', ['8']],
  ['Fixes #8', []],
  ['Refs#8', []],
  ['Closes #8\nRefs #9', ['8', '9']],
])('the keys that %j links are %j', (body, keys) => expect(linkedKeys(body)).toEqual(keys.map(key)));

test('the reference line has no closing keyword', () => {
  expect(referenceLine(key('8'))).toBe('Refs #8');
  expect(linkLine(key('8'), true)).toBe('Refs #8');
  expect(linkLine(key('8'), false)).toBe('Closes #8');
});

test.each([
  ['Closes #8', false, null],
  ['A person wrote this PR.', false, null],
  ['Refs #8\n\nThe notes.', false, 'Closes #8\n\nThe notes.'],
  ['Closes #8\n\nThe notes.', true, 'Refs #8\n\nThe notes.'],
  ['The notes.\n\nfixes: #8', true, 'Refs #8\n\nThe notes.'],
  ['Resolved #8', true, 'Refs #8'],
  ['A person wrote this PR.', true, 'Refs #8\n\nA person wrote this PR.'],
  ['Refs #8', true, null],
  ['Closes #80', true, 'Refs #8\n\nCloses #80'],
  ['Closes #80', false, null],
  ['Refs #80', false, null],
])('the body %j with the mark %j becomes %j', (body, marked, next) =>
  expect(relinkedBody(body, key('8'), marked)).toBe(next),
);

const child = (n: number, over: Partial<EpicChild> = {}): EpicChild => ({
  url: `https://github.com/o/r/issues/${n}`,
  id: `id${n}`,
  number: key(String(n)),
  state: 'closed',
  stateReason: 'completed',
  closedAt: '2026-12-01T00:00:00Z',
  ...over,
});

const independent: EpicDeclaration = {
  kind: 'valid',
  acceptance: { mode: 'independent', rationale: 'Each child stands alone.' },
  definitionHash: 'h',
};

const combined: EpicDeclaration = {
  kind: 'valid',
  acceptance: {
    mode: 'combined',
    scenarios: [
      {
        name: 's',
        criterion: 'c',
        children: ['https://github.com/o/r/issues/1'],
        setup: 'a',
        preparation: 'a',
        target: 'a',
        expected: 'a',
        timing: 'a',
        sourceToFiles: 'a',
        filesToTarget: 'a',
        oracle: 'a',
      },
    ],
  },
  definitionHash: 'h',
};

function epic(
  declaration: EpicDeclaration,
  children: readonly EpicChild[],
  data: Partial<EpicSnapshot['data']> = {},
): EpicSnapshot {
  return {
    repository: 'https://github.com/o/r',
    parent: key('9'),
    data: { state: 'open', labels: ['epic'], body: null, history: [], ...data },
    declaration,
    children,
  };
}

const waits = (why: string, closed: number, total: number) =>
  ({ kind: 'stop', reason: 'epic-waits', why, closed, total }) as const;

test('a combined epic with all children closed waits for a submission', () => {
  const children = [1, 2, 3, 4].map((n) => child(n, n === 4 ? { stateReason: 'not_planned' } : {}));
  expect(waitingEpic(epic(combined, children))).toEqual(
    waits('combined acceptance requires a current submission', 4, 4),
  );
});

test('an independent epic with all children closed waits for its close', () => {
  expect(waitingEpic(epic(independent, [child(1), child(2)]))).toEqual(
    waits('the close of the epic did not run', 2, 2),
  );
});

test('an unresolved declaration names its detail', () => {
  const why = waitingEpic(epic({ kind: 'unresolved', reason: 'acceptance: missing' }, [child(1)]));
  expect(why).toMatchObject({ reason: 'epic-waits', why: 'unresolved epic acceptance: acceptance: missing' });
});

test('an open human precondition is the why', () => {
  const history = [{ kind: 'comment', id: 'c1', at: 't', body: '## Before landing\n\nDo it.', own: true }] as const;
  expect(waitingEpic(epic(independent, [child(1)], { history }))).toMatchObject({
    why: 'epic has an unresolved human precondition',
  });
});

test.each([
  ['an open child', epic(independent, [child(1), child(2, { state: 'open', closedAt: null })])],
  ['no children', epic(independent, [])],
  ['a closed state', epic(independent, [child(1)], { state: 'closed' })],
  ['no epic label', epic(independent, [child(1)], { labels: [] })],
])('an epic with %s does not wait', (_name, snapshot) => {
  expect(waitingEpic(snapshot)).toBeNull();
});

test('two waiting stops with another why are different results', () => {
  expect(sameResult(waits('a', 1, 1), waits('a', 1, 1))).toBe(true);
  expect(sameResult(waits('a', 1, 1), waits('b', 1, 1))).toBe(false);
  expect(sameResult(waits('a', 1, 1), waits('a', 2, 2))).toBe(false);
});

test('unattended makes each gate auto, whatever gates says', () => {
  const run = { lane: 'feature', step: 'plan' } as const;
  expect(gateOf({ unattended: true }, run)).toBe('auto');
  expect(gateOf({ unattended: true, gates: { feature: 'manual', triage: 'manual' } }, run)).toBe('auto');
  expect(gateOf({ unattended: true, gates: { triage: 'manual' } }, { lane: null, step: 'triage' })).toBe('auto');
  expect(gateOf({ unattended: false, gates: { feature: 'manual' } }, run)).toBe('manual');
  expect(gateOf({ gates: { feature: 'auto' } }, run)).toBe('auto');
  expect(gateOf({}, run)).toBe('manual');
  expect(gateOf(null, run)).toBe('manual');
});

test('the unattended time acts as the field for a gate and a pick', () => {
  const config = { gates: { feature: 'manual' }, autoLanes: ['bug'] } as const;
  const run = { lane: 'feature', step: 'plan' } as const;
  expect(gateOf(asUnattended(config, true), run)).toBe('auto');
  expect(gateOf(asUnattended(config, false), run)).toBe('manual');
  expect(asUnattended(config, false)).toBe(config);
  expect(asUnattended({ unattended: true }, false).unattended).toBe(true);
});

test('auto mode of an unattended project accepts a waiting epic, whatever names autoLanes has', () => {
  const next = waits('a', 1, 1);
  expect(autoWork({ unattended: true }, next)).toBe('acceptance');
  expect(autoWork({ unattended: true, autoLanes: ['bug'] }, next)).toBe('acceptance');
  expect(autoWork(asUnattended({ gates: {}, autoLanes: ['bug'] }, true), next)).toBe('acceptance');
  expect(autoWork({ gates: { feature: 'auto' } }, next)).toBeNull();
  expect(autoWork({ unattended: false }, next)).toBeNull();
});

test('auto mode takes a step with an auto gate in a lane of the list', () => {
  const next = { kind: 'run', step: 'plan', lane: 'feature', state: 'defined' } as const;
  expect(autoWork({ unattended: true }, next)).toBe('step');
  expect(autoWork({ gates: { feature: 'auto' } }, next)).toBe('step');
  expect(autoWork({ unattended: true, autoLanes: ['bug'] }, next)).toBeNull();
  expect(autoWork(asUnattended({ gates: {}, autoLanes: ['bug'] }, true), next)).toBeNull();
  expect(autoWork({}, next)).toBeNull();
});

test('an empty autoLanes gives auto mode no work', () => {
  const plan = { kind: 'run', step: 'plan', lane: 'feature', state: 'defined' } as const;
  const triage = { kind: 'run', step: 'triage', lane: null, state: 'unrouted' } as const;
  const configs = [
    { unattended: true, autoLanes: [] },
    asUnattended({ gates: {}, autoLanes: [] }, true),
    { gates: { triage: 'auto', feature: 'auto' }, autoLanes: [] },
  ] as const;
  for (const config of configs)
    for (const next of [plan, triage, waits('a', 1, 1)]) expect(autoWork(config, next)).toBeNull();
});

test('a list with names gives an unattended project only these lanes', () => {
  const config = { unattended: true, autoLanes: ['triage', 'bug'] } as const;
  expect(autoWork(config, { kind: 'run', step: 'triage', lane: null, state: 'unrouted' })).toBe('step');
  expect(autoWork(config, { kind: 'run', step: 'bug', lane: 'bug', state: 'undiagnosed' })).toBe('step');
  expect(autoWork(config, { kind: 'run', step: 'specify', lane: 'feature', state: 'unspecified' })).toBeNull();
});

const quick = { kind: 'run', step: 'quick', lane: 'quick', state: 'quick' } as const;

test('only a person starts quick', () => {
  const unattended = asUnattended({ gates: {} }, true);
  for (const config of [{}, { gates: { chore: 'auto' } }, { unattended: true }, unattended] as const) {
    expect(gateOf(config, quick)).toBe('manual');
    expect(autoWork(config, quick)).toBeNull();
  }
  expect(autoTakes(undefined, quick)).toBe(false);
  expect(autoTakes(['chore'], quick)).toBe(false);
  expect(autoLaneNames).toEqual(['triage', 'feature', 'bug', 'chore', 'hotfix']);
});

test('a quick session can always ask', () => {
  expect(sessionUnattended({ unattended: true }, 'quick')).toBe(false);
  expect(sessionUnattended({ unattended: true }, 'chore')).toBe(true);
  expect(sessionUnattended({ unattended: true }, null)).toBe(true);
  expect(sessionUnattended({}, 'chore')).toBe(false);
});

test('a session gets the chief only when the chief lives, a person can answer, and the lane is not quick', () => {
  expect(sessionChief(true, {}, 'chore')).toBe(true);
  expect(sessionChief(true, {}, null)).toBe(true);
  expect(sessionChief(false, {}, 'chore')).toBe(false);
  expect(sessionChief(true, { unattended: true }, 'chore')).toBe(false);
  expect(sessionChief(true, {}, 'quick')).toBe(false);
  expect(sessionChief(true, { unattended: true }, 'quick')).toBe(false);
});

const issue = (labels: readonly string[], ...bodies: string[]): IssueData => ({
  state: 'open',
  labels,
  body: null,
  history: bodies.map((body, n) => ({ kind: 'comment', id: `c${n}`, at: 't', body, own: true })),
});

test('the label quick-lane gives the step quick, which lands', () => {
  const decision = decide(issue(['quick-lane']));
  expect(decision).toEqual(quick);
  expect(landable(decision)).toBe(true);
});

test('the label quick of a project is no lane', () => {
  expect(decide(issue(['quick']))).toEqual(decide(issue([])));
});

test('the label quick-lane with another lane label stops', () => {
  expect(decide(issue(['quick-lane', 'bug']))).toEqual({
    kind: 'stop',
    reason: 'several-lanes',
    labels: ['quick-lane', 'bug'],
  });
});

test('a comment of quick keeps a refusal of the landing current', () => {
  const data = issue(['quick-lane'], '## Landing refused\n\nThe suite failed.', 'Quick check\n\nThe check.');
  expect(factsOf(data, 'quick').refusal).toBe(true);
});

test.each<Stop | Readonly<{ kind: 'observed' }>>([
  ...(['wontfix', 'finished', 'deferred', 'needs-info', 'epic', 'land-by-hand', 'held', 'released'] as const).map(
    (reason) => ({ kind: 'stop', reason }) as const,
  ),
  { kind: 'stop', reason: 'ready-for-human', variant: 'your-step' },
  { kind: 'stop', reason: 'several-lanes', labels: ['bug', 'chore'] },
  { kind: 'observed' },
])('auto mode starts nothing for %j', (next) => {
  expect(autoWork({ unattended: true }, next)).toBeNull();
});

test('each state of a waiting epic has its own acceptance line', () => {
  const line = (why: string, closed: number, total: number) => acceptanceLine(key('9'), { why, closed, total });
  expect(line('a', 1, 2)).toBe('accept-epic #9 1/2: a');
  expect(new Set([line('a', 1, 2), line('b', 1, 2), line('a', 2, 2), line('a', 1, 3)]).size).toBe(4);
});

test('the acceptance line stays one line when the text of the epic has line breaks', () => {
  const why = 'unresolved epic acceptance: body: unknown field a\r\n12\trun';
  expect(acceptanceLine(key('9'), { why, closed: 1, total: 2 })).toBe(
    'accept-epic #9 1/2: unresolved epic acceptance: body: unknown field a 12 run',
  );
});

test('the acceptance line holds the replacement character for an unpaired surrogate of the epic', () => {
  expect(acceptanceLine(key('9'), { why: 'unknown field a\u{d800}', closed: 1, total: 2 })).toBe(
    'accept-epic #9 1/2: unknown field a\u{fffd}',
  );
});

test('a tab label gives back each word, with its hyphen', () => {
  expect(labelOf(tabLabel(key('9'), 'accept-epic'))).toEqual({ key: key('9'), word: 'accept-epic' });
  expect(labelOf(tabLabel(key('9'), 'plan'))).toEqual({ key: key('9'), word: 'plan' });
});
