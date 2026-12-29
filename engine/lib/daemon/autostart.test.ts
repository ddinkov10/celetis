import { expect, test } from 'bun:test';
import { autoAtStart, type Control, carriedOf, endingAfter, endLine, turnOf } from './autostart.ts';

const on = { kind: 'auto', on: true, selection: { explicit: 'claude' } } as const;
const own = { kind: 'auto', on: true, selection: {} } as const;
const control = (fields: Partial<Control> = {}): Control => ({
  active: true,
  leaving: false,
  ending: null,
  ...fields,
});

test('a start turns auto mode on only when a restart carries it', () => {
  expect(autoAtStart(on)).toEqual(on);
  expect(autoAtStart(null)).toBeNull();
  expect(autoAtStart({ refused: 'x' })).toBeNull();
});

test('an earlier request waits for the latest one and acts when that one is refused', () => {
  const earlier = { ...on };
  const latest = { ...own };
  expect(turnOf([earlier, latest], latest)).toBe('act');
  expect(turnOf([earlier, latest], earlier)).toBe('wait');
  expect(turnOf([earlier], earlier)).toBe('act');
});

test('a request that another one or an auto off replaced does not act', () => {
  expect(turnOf([], { ...on })).toBe('replaced');
  expect(turnOf([{ ...on }], { ...on })).toBe('replaced');
});

test('auto mode refuses a request while it ends, and names the cause', () => {
  const line = (why: string) =>
    `daemon: auto mode ends ${why}; when daemon status says auto mode off, run the command again`;
  expect(endLine(control({ ending: 'run' }))).toBe(line('because a run failed'));
  expect(endLine(control({ ending: 'error' }))).toBe(line('because of an error'));
  expect(endLine(control())).toBeNull();
  expect(endLine(null)).toBeNull();
});

test('an internal error takes the place of a failed run, and no other cause does', () => {
  expect(endingAfter(null, 'run')).toBe('run');
  expect(endingAfter('run', 'error')).toBe('error');
  expect(endingAfter('error', 'run')).toBe('error');
  expect(endingAfter('run', 'run')).toBe('run');
});

test('a restart carries the kept loop, else the due request', () => {
  const { selection } = on;
  expect(carriedOf({ selection }, own)).toEqual({ selection });
  expect(carriedOf(null, on)).toEqual({ selection });
  expect(carriedOf(null, null)).toBeNull();
});
