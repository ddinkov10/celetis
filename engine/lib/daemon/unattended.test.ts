import { describe, expect, test } from 'bun:test';
import { attendedOf, type Control, carriedOf, endTime, refusalOf, timeOn } from './unattended.ts';

const control = (fields: Partial<Control> = {}): Control => ({
  active: true,
  leaving: false,
  ending: null,
  unattended: false,
  ...fields,
});
const selection = { explicit: 'claude' } as const;
const due = { kind: 'auto', on: true, selection } as const;

test('the time is on while a control or the due request holds it', () => {
  expect(timeOn([control(), control({ unattended: true })], null)).toBe(true);
  expect(timeOn([], { ...due, unattended: true })).toBe(true);
  expect(timeOn([control()], due)).toBe(false);
  expect(timeOn([], null)).toBe(false);
});

test('the end of the time keeps the first cause', () => {
  const held = control({ unattended: true });
  endTime(held, 'run');
  endTime(held, 'error');
  expect(held).toEqual(control({ ending: 'run' }));
});

describe('the refusal of an unattended request', () => {
  const run =
    'daemon: auto mode ends because a run failed; when daemon status says auto mode off, run the command again';
  const error =
    'daemon: auto mode ends because of an error; when daemon status says auto mode off, run the command again';
  const hold =
    'daemon: .celetis.yaml sets holdLanding: true, which asks for a person at each landing; auto mode does not run unattended';

  test.each([
    [control({ ending: 'run' }), true, run],
    [control({ ending: 'error' }), true, error],
    [control(), true, hold],
    [null, true, hold],
    [control({ ending: 'run' }), false, run],
    [control(), false, null],
    [null, false, null],
  ])('%j with holdLanding %p', (kept, holdLanding, line) => {
    expect(refusalOf(kept, holdLanding)).toBe(line);
  });
});

test('a restart carries the kept loop, else the due request', () => {
  const asked = { ...due, unattended: true } as const;
  expect(carriedOf({ control: control({ unattended: true }), selection }, null)).toEqual({
    selection,
    unattended: true,
  });
  expect(carriedOf({ control: control({ ending: 'run' }), selection }, asked)).toEqual({ selection });
  expect(carriedOf(null, asked)).toEqual({ selection, unattended: true });
  expect(carriedOf(null, due)).toEqual({ selection });
  expect(carriedOf(null, null)).toBeNull();
});

test('an end of the time after the claim of a restart leaves only the selection', () => {
  expect(attendedOf({ selection, unattended: true })).toEqual({ selection });
  expect(attendedOf(null)).toBeNull();
});
