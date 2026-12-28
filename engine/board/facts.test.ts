import { expect, test } from 'bun:test';
import { cardFacts, stepsForYou } from './facts.ts';
import { cardSign } from './tones.ts';
import type { Card, RowHold } from './types.ts';

const card = (patch: Partial<Card>) =>
  ({ state: null, step: 'plan', gate: 'me', reason: null, rowHold: null, type: 'feature', ...patch }) as Card;
const hold = (group: string, text: string) =>
  ({
    state: 'blocked',
    step: null,
    reason: text,
    rowHold: { place: 'waiting', group, text, reason: null, open: [], closed: [] } as RowHold,
  }) as const;
const dialog = card({ state: 'waits', waitFor: 'dialog' });
const works = card({ state: 'works', step: 'implement' });
const starts = card({ state: 'starts', step: 'implement' });
const deferred = card(hold('deferred', 'deferred by you'));
const blocker = card(hold('blockers:#12', 'blocked by #12'));
const facts = (of: Card, isGrouped = false, isAutoOn = true) => {
  const { sign, note, step, hasAge } = cardFacts(of, { isGrouped, isAutoOn });
  return [sign?.word ?? null, note, step, hasAge];
};

test('a group heading takes the place of the state that it says', () => {
  expect(facts(dialog, true)).toEqual([null, null, 'plan', true]);
  expect(facts(dialog)).toEqual(['Waits for your answer', null, 'plan', true]);
  expect(facts(card({ state: 'waits', waitFor: 'turn' }), true)).toEqual(['Turn ended', null, 'plan', true]);
  expect(facts(deferred, true)).toEqual([null, null, null, true]);
  expect(facts(blocker, true)).toEqual([null, null, null, true]);
  expect(facts(deferred)).toEqual(['Deferred by you', null, null, true]);
});

test('a card with a state shows its state and its step, and a starting card has no age', () => {
  expect(facts(works)).toEqual([cardSign(works).word, null, 'implement', true]);
  expect(facts(starts)).toEqual([cardSign(starts).word, null, 'implement', false]);
});

test('a next step waits for your Run only in auto mode with a gate that is not auto', () => {
  expect(facts(card({}))).toEqual(['Next: plan', 'waits for your Run', null, true]);
  expect(facts(card({ gate: 'auto' }))).toEqual(['Next: plan', null, null, true]);
  expect(facts(card({}), false, false)).toEqual(['Next: plan', null, null, true]);
});

test('the steps for you are the later steps of the lane whose gate is not auto', () => {
  const flow = {
    lanes: { feature: ['specify', 'plan', 'implement', 'verify'] },
    gates: { feature: { specify: 'me', plan: 'me', implement: 'auto', verify: 'me' } },
  } as never;
  expect(stepsForYou({ type: 'feature', step: 'specify' }, flow)).toEqual(['plan', 'verify']);
  expect(stepsForYou({ type: 'feature', step: 'verify' }, flow)).toEqual([]);
  expect(stepsForYou({ type: null, step: 'specify' }, flow)).toEqual([]);
  expect(stepsForYou({ type: 'feature', step: 'specify' }, null)).toEqual([]);
});
