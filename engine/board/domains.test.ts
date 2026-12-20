import { expect, test } from 'bun:test';
import {
  filterColumns,
  hiddenNeeds,
  isShown,
  keepPicked,
  NO_DOMAIN,
  openCounts,
  openMatches,
  parseFilter,
} from './domains.ts';
import type { Card, Columns } from './types.ts';

const card = (number: string | null, domains: readonly string[] | null) => ({ number, domains }) as unknown as Card;
const columns = (c: Partial<Record<keyof Columns, Card[]>>): Columns => ({
  needs: [],
  waiting: [],
  running: [],
  idle: [],
  human: [],
  ...c,
});

test.each([
  [null, ['profile'], true],
  [['profile'], [], true],
  [['profile'], ['authorization'], false],
  [['profile'], ['authorization', 'profile'], true],
  [['authorization', 'profile'], ['profile'], true],
  [[], ['profile'], false],
  [[], [NO_DOMAIN], true],
  [['profile'], [NO_DOMAIN], false],
])('isShown %j %j', (domains, picked, shown) => expect(isShown(domains, picked)).toBe(shown));

test.each([
  [null, []],
  ['{broken', []],
  ['{"a":1}', []],
  ['["gone","profile",3,"authorization","profile"]', ['authorization', 'profile']],
  ['["none","profile"]', ['profile', NO_DOMAIN]],
])('parseFilter %s', (stored, picked) => expect(parseFilter(stored, ['authorization', 'profile'])).toEqual(picked));

test('parseFilter keeps nothing with no names', () => expect(parseFilter('["none"]', [])).toEqual([]));

test('filterColumns keeps the card objects and the human array', () => {
  const a = card('1', ['profile']);
  const b = card('2', ['billing']);
  const human = [card(null, null)];
  const out = filterColumns(columns({ needs: [a, b], idle: [b], human }), ['profile']);
  expect(out.needs).toEqual([a]);
  expect(out.needs[0]).toBe(a);
  expect(out.idle).toEqual([]);
  expect(out.human).toBe(human);
});

test('an issue on two cards counts once', () => {
  const cols = columns({
    needs: [card('1', ['profile'])],
    waiting: [card('1', ['profile'])],
    idle: [card('2', []), card('3', null)],
  });
  expect(openCounts(cols, ['profile', 'billing'])).toEqual(
    new Map([
      ['profile', 1],
      ['billing', 0],
      [NO_DOMAIN, 1],
    ]),
  );
  expect(openMatches(cols, ['profile'])).toBe(1);
  expect(openMatches(cols, ['profile', NO_DOMAIN])).toBe(2);
});

test('hiddenNeeds counts the cards that leave needs and not waiting', () => {
  const cols = columns({
    needs: [card('1', ['profile']), card('2', ['billing']), card('3', [])],
    waiting: [card('4', ['billing'])],
  });
  expect(hiddenNeeds(cols, ['profile'])).toBe(2);
  expect(hiddenNeeds(cols, [])).toBe(0);
});

test('keepPicked returns the old array while the names stay equal', () => {
  const prev = ['authorization', 'profile'];
  expect(keepPicked(prev, ['authorization', 'profile'])).toBe(prev);
});

test.each([
  [['profile'], ['authorization']],
  [['profile'], ['profile', NO_DOMAIN]],
  [
    ['profile', 'authorization'],
    ['authorization', 'profile'],
  ],
  [[], ['profile']],
])('keepPicked takes the new array for %j then %j', (prev, next) => expect(keepPicked(prev, next)).toBe(next));
