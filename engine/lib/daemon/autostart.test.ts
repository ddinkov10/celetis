import { expect, test } from 'bun:test';
import { autoAtStart, turnOf } from './autostart.ts';

const on = { kind: 'auto', on: true, selection: { explicit: 'claude' } } as const;
const own = { kind: 'auto', on: true, selection: {} } as const;

test('a start turns auto mode on when the project is unattended', () => {
  expect(autoAtStart(null, true)).toEqual(own);
  expect(autoAtStart({ refused: 'x' }, true)).toEqual(own);
  expect(autoAtStart(on, true)).toEqual(on);
  expect(autoAtStart(null, false)).toBeNull();
  expect(autoAtStart({ refused: 'x' }, false)).toBeNull();
  expect(autoAtStart(on, false)).toEqual(on);
});

test('the field of the project replaces the unattended time that a restart carries', () => {
  const carried = { ...on, unattended: true } as const;
  expect(autoAtStart(carried, false)).toEqual(carried);
  expect(autoAtStart(carried, true)).toEqual(on);
});

test('an earlier request waits for the latest one and acts when that one is refused', () => {
  const earlier = { ...on };
  const latest = { ...own, unattended: true } as const;
  expect(turnOf([earlier, latest], latest)).toBe('act');
  expect(turnOf([earlier, latest], earlier)).toBe('wait');
  expect(turnOf([earlier], earlier)).toBe('act');
});

test('a request that another one or an auto off replaced does not act', () => {
  expect(turnOf([], { ...on })).toBe('replaced');
  expect(turnOf([{ ...on }], { ...on })).toBe('replaced');
});
