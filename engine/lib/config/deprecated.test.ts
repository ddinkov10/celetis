import { expect, test } from 'bun:test';
import type { Config } from './core.ts';
import { checkFieldMarks, fieldNotices } from './deprecated.ts';

const marks = { 'board.port': 'remove the field' };
const config = (value: object) => value as unknown as Config;

test('a present marked field gives a line', () => {
  expect(fieldNotices(config({ board: { port: 4000 } }), marks)).toEqual([
    '.celetis.yaml: board.port: remove the field; a later major version removes it',
  ]);
  expect(fieldNotices(config({ board: {} }), marks)).toEqual([]);
  expect(fieldNotices(config({}), marks)).toEqual([]);
});

test('an unknown path and a bad text are refused', () => {
  expect(checkFieldMarks({ 'board.x': 'remove it' }, ['board', 'board.port'])).toEqual([
    'verify: deprecated: "config board.x" is no field of .celetis.yaml',
  ]);
  expect(checkFieldMarks({ 'board.port': 'remove it.' }, ['board', 'board.port'])).toHaveLength(1);
  expect(checkFieldMarks(marks, ['board', 'board.port'])).toEqual([]);
  expect(checkFieldMarks({ 'a\nb': 'remove it' }, [])[0]).not.toMatch(/\p{Cc}/u);
});
