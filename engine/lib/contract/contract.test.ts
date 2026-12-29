import { expect, test } from 'bun:test';
import { type IssueKey, parseKey } from '../tracker/key.ts';
import { acceptHeader, stepHeader } from './contract.ts';

const facts = {
  issue: parseKey('1') as IssueKey,
  step: 'plan',
  host: 'claude',
  main: '/main',
  pluginRoot: '/plugin',
  landing: 'merge',
};

test('the chief line follows the landing line and precedes the recovery line', () => {
  const lines = stepHeader({ ...facts, chief: true, recovery: true }).split('\n');
  const at = lines.indexOf('- chief: yes');
  expect(lines[at - 1]).toBe('- landing: merge');
  expect(lines[at + 1]).toBe('- recovery: yes');
});

test('an absent or false chief value leaves the header as it was', () => {
  const plain = stepHeader(facts);
  expect(stepHeader({ ...facts, chief: false })).toBe(plain);
  expect(plain).not.toContain('chief');
});

test('the header of an acceptance has the chief line and no step line', () => {
  expect(acceptHeader(facts)).toBe(
    [
      'Celetis acceptance session',
      '- issue: #1',
      '- host: claude',
      '- main checkout: /main',
      '- plugin root: /plugin',
      '- chief: yes',
    ].join('\n'),
  );
});
