import { afterEach, expect, test } from 'bun:test';
import { grammar, useGrammar } from './grammar.ts';
import { parseHandle, parseKey } from './key.ts';

afterEach(() => useGrammar('github'));

test('plane reads the number keys of GitHub', () => {
  useGrammar('plane');
  expect(String(parseHandle('#12'))).toBe('12');
  expect(parseKey('012')).toBeNull();
  expect(grammar().tracker).toBe('Plane');
  expect(grammar().kind).toBe('plane');
});
