import { expect, test } from 'bun:test';
import { type IssueKey, parseKey } from '../tracker/key.ts';
import { stepHeader } from './contract.ts';

const facts = {
  issue: parseKey('1') as IssueKey,
  step: 'plan',
  host: 'claude',
  main: '/main',
  pluginRoot: '/plugin',
  landing: 'merge',
};

test('the unattended line follows the landing line and precedes the recovery line', () => {
  const lines = stepHeader({ ...facts, unattended: true, recovery: true }).split('\n');
  const at = lines.indexOf('- unattended: yes');
  expect(lines[at - 1]).toBe('- landing: merge');
  expect(lines[at + 1]).toBe('- recovery: yes');
});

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

test('an absent or false unattended value leaves the header as it was', () => {
  const plain = stepHeader(facts);
  expect(stepHeader({ ...facts, unattended: false })).toBe(plain);
  expect(plain).not.toContain('unattended');
});
