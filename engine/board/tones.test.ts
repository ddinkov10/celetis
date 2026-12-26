import { expect, test } from 'bun:test';
import type { QueueEntry } from '../lib/queue/types.ts';
import { entrySign, homeSign, queueSign, type Sign, type Tone, toneOf } from './tones.ts';
import type { Card } from './types.ts';

const rows: [string | null, Tone, string][] = [
  ['waits', 'needs', 'target'],
  ['blocked', 'needs', 'person'],
  ['works', 'working', 'works'],
  ['starts', 'working', 'works'],
  ['failed', 'danger', 'alert'],
  ['no-progress', 'danger', 'alert'],
  ['dirty-tree', 'caution', 'diff'],
  ['set-aside', 'neutral', 'aside'],
  ['stopping', 'neutral', 'stop'],
  ['quota-wait', 'neutral', 'clock'],
  ['slot-wait', 'neutral', 'clock'],
  ['held', 'neutral', 'pending'],
  ['checks-step', 'neutral', 'pending'],
  ['some-new-state', 'neutral', 'pending'],
  [null, 'neutral', 'pending'],
];

test.each(rows)('toneOf %j', (state, tone, icon) => expect(toneOf(state, false)).toEqual({ tone, icon }));

test('toneOf keeps the icon of a muted card and makes it neutral', () => {
  expect(toneOf('blocked', true)).toEqual({ tone: 'neutral', icon: 'person' });
  expect(toneOf('failed', true)).toEqual({ tone: 'neutral', icon: 'alert' });
});

const entries: [QueueEntry['state'], boolean, Sign][] = [
  ['starting', false, { tone: 'working', icon: 'works', word: 'Starting' }],
  ['running', false, { tone: 'working', icon: 'works', word: 'Running' }],
  ['me-gate', false, { tone: 'needs', icon: 'person', word: 'Waiting for approval' }],
  ['me-gate', true, { tone: 'needs', icon: 'person', word: 'Waiting for approval' }],
  ['error', false, { tone: 'danger', icon: 'alert', word: 'Stopped' }],
  ['running', true, { tone: 'danger', icon: 'alert', word: 'Stopped' }],
  ['quota-wait', true, { tone: 'danger', icon: 'alert', word: 'Stopped' }],
  ['quota-wait', false, { tone: 'neutral', icon: 'clock', word: 'Waiting for quota' }],
];
test.each(entries)('entrySign %s, error %p', (state, hasError, sign) =>
  expect(entrySign(state, hasError)).toEqual(sign),
);

const queues: [Parameters<typeof queueSign>[0], boolean, Sign][] = [
  ['empty', false, { tone: 'neutral', icon: 'clear', word: 'Ready for work' }],
  ['running', false, { tone: 'working', icon: 'works', word: 'The queue runs' }],
  ['me-gate', false, { tone: 'needs', icon: 'person', word: 'Your approval is needed' }],
  ['error', false, { tone: 'danger', icon: 'alert', word: 'An issue of the queue stopped' }],
  ['error', true, { tone: 'neutral', icon: 'pending', word: 'Saving the queue' }],
];
test.each(queues)('queueSign %s, busy %p', (state, isBusy, sign) => expect(queueSign(state, isBusy)).toEqual(sign));

const needs = { kind: 'needs', ended: null } as const;
const failed = { kind: 'failed', ended: null } as const;
const home: [string, Parameters<typeof homeSign>[0], object | undefined, Sign][] = [
  [
    'a dialog',
    needs,
    { state: 'waits', waitFor: 'dialog' },
    { tone: 'needs', icon: 'target', word: 'Waits for your answer' },
  ],
  [
    'a block',
    needs,
    { state: 'blocked', reason: 'needs a decision' },
    { tone: 'needs', icon: 'target', word: 'Needs a decision' },
  ],
  ['no state', needs, { state: null, reason: null }, { tone: 'needs', icon: 'target', word: 'Waits for your step' }],
  ['a failure', failed, { failure: { label: 'usage limit' } }, { tone: 'danger', icon: 'alert', word: 'Usage limit' }],
  ['a failure with no card', failed, undefined, { tone: 'danger', icon: 'alert', word: 'The run failed' }],
  [
    'an ended step',
    { kind: 'done', ended: { step: 'specify' } },
    undefined,
    { tone: 'neutral', icon: 'check', word: 'Specify ended' },
  ],
  ['a landing', { kind: 'done', ended: null }, undefined, { tone: 'neutral', icon: 'check', word: 'Landed' }],
];
test.each(home)('homeSign of %s', (_name, row, card, sign) =>
  expect(homeSign(row, card as Card | undefined)).toEqual(sign),
);
