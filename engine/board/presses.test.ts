import { describe, expect, test } from 'bun:test';
import type { IssueKey } from '../lib/tracker/key.ts';
import { requireDeferred } from './presses.ts';
import { Refusal } from './requests.ts';
import type { Board, Card } from './types.ts';

const number = '490' as IssueKey;
const card = (state: string, group: string | null, of = number) =>
  ({ number: of, state, rowHold: group === null ? null : { group } }) as Card;
const columns = (...cards: Card[]) =>
  ({ needs: cards, running: [], waiting: [], idle: [] }) as unknown as Board['columns'];

describe('Bring back', () => {
  test('accepts a deferred issue', () => {
    expect(() => requireDeferred(columns(card('blocked', 'deferred')), number)).not.toThrow();
  });

  test('refuses an issue that is not deferred', () => {
    for (const cards of [
      [card('blocked', 'blockers:#12')],
      [card('set-aside', null)],
      [card('works', null)],
      [card('blocked', 'deferred', '491' as IssueKey)],
      [],
    ]) {
      let thrown: unknown;
      try {
        requireDeferred(columns(...cards), number);
      } catch (error) {
        thrown = error;
      }
      expect(thrown).toBeInstanceOf(Refusal);
      expect((thrown as Refusal).status).toBe(409);
      expect((thrown as Refusal).message).toBe('#490 is not deferred');
    }
  });
});
