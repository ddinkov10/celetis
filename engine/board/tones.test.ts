import { expect, test } from 'bun:test';
import { type Tone, toneOf } from './tones.ts';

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
