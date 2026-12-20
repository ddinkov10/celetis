import { expect, test } from 'bun:test';
import { autoAtStart } from './autostart.ts';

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
