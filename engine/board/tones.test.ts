import { expect, test } from 'bun:test';
import type { QueueEntry } from '../lib/queue/types.ts';
import { cardSign, entrySign, homeSign, queueSign, type Sign, startedSign, type Tone, toneOf } from './tones.ts';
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

const cards: [string, object, boolean, Sign][] = [
  ['failed', { state: 'failed' }, false, { tone: 'danger', icon: 'alert', word: 'Failed' }],
  [
    'a dialog',
    { state: 'waits', waitFor: 'dialog' },
    false,
    { tone: 'needs', icon: 'target', word: 'Waits for your answer' },
  ],
  ['an ended turn', { state: 'waits', waitFor: 'turn' }, false, { tone: 'needs', icon: 'target', word: 'Turn ended' }],
  ['works', { state: 'works' }, false, { tone: 'working', icon: 'works', word: 'Works' }],
  ['a block', { state: 'blocked', reason: 'a decision' }, false, { tone: 'needs', icon: 'person', word: 'A decision' }],
  [
    'a block with no reason',
    { state: 'blocked', reason: null },
    false,
    { tone: 'needs', icon: 'person', word: 'Blocked' },
  ],
  ['a step', { state: null, step: 'plan' }, false, { tone: 'neutral', icon: 'pending', word: 'Next: plan' }],
  ['no step', { state: null, step: null }, false, { tone: 'neutral', icon: 'pending', word: 'No step' }],
  ['a muted card', { state: 'failed' }, true, { tone: 'neutral', icon: 'alert', word: 'Failed' }],
  [
    'a block landed by hand',
    { state: 'blocked', reason: 'Land by hand' },
    false,
    { tone: 'needs', icon: 'person', word: 'Land by hand' },
  ],
];
test.each(cards)('cardSign of %s', (_name, card, isMuted, sign) =>
  expect(cardSign(card as Card, isMuted)).toEqual(sign),
);

const started: [string, object | undefined, QueueEntry['state'], Sign][] = [
  ['a card with a state', { state: 'works' }, 'error', { tone: 'working', icon: 'works', word: 'Works' }],
  [
    'a card with no state',
    { state: null, step: 'plan' },
    'me-gate',
    { tone: 'needs', icon: 'person', word: 'Waits for your approval' },
  ],
  ['no card', undefined, 'error', { tone: 'danger', icon: 'alert', word: 'Stopped' }],
];
test.each(started)('startedSign of %s', (_name, card, state, sign) =>
  expect(startedSign(card as Card | undefined, state, false)).toEqual(sign),
);

const entries: [QueueEntry['state'], boolean, Sign][] = [
  ['starting', false, { tone: 'working', icon: 'works', word: 'Starting' }],
  ['running', false, { tone: 'working', icon: 'works', word: 'Works' }],
  ['me-gate', false, { tone: 'needs', icon: 'person', word: 'Waits for your approval' }],
  ['me-gate', true, { tone: 'needs', icon: 'person', word: 'Waits for your approval' }],
  ['error', false, { tone: 'danger', icon: 'alert', word: 'Stopped' }],
  ['running', true, { tone: 'danger', icon: 'alert', word: 'Stopped' }],
  ['quota-wait', true, { tone: 'danger', icon: 'alert', word: 'Stopped' }],
  ['quota-wait', false, { tone: 'neutral', icon: 'clock', word: 'Waits for a usage limit' }],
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
    'a card',
    needs,
    { state: 'waits', waitFor: 'dialog' },
    { tone: 'needs', icon: 'target', word: 'Waits for your answer' },
  ],
  [
    'a card with no state',
    needs,
    { state: null, step: 'plan' },
    { tone: 'neutral', icon: 'pending', word: 'Next: plan' },
  ],
  [
    'a failed card',
    failed,
    { state: 'failed', failure: { label: 'usage limit' } },
    { tone: 'danger', icon: 'alert', word: 'Failed' },
  ],
  ['a step with no card', needs, undefined, { tone: 'needs', icon: 'target', word: 'Waits for your step' }],
  ['a failure with no card', failed, undefined, { tone: 'danger', icon: 'alert', word: 'Failed' }],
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
