import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import { linkedKeys, linkLine, referenceLine, relinkedBody } from './workflow.ts';

const key = (value: string) => value as IssueKey;

test.each([
  ['Closes #8', ['8']],
  ['Refs #8', ['8']],
  ['refs #8', ['8']],
  ['Fixes #8', []],
  ['Refs#8', []],
  ['Closes #8\nRefs #9', ['8', '9']],
])('the keys that %j links are %j', (body, keys) => expect(linkedKeys(body)).toEqual(keys.map(key)));

test('the reference line has no closing keyword', () => {
  expect(referenceLine(key('8'))).toBe('Refs #8');
  expect(linkLine(key('8'), true)).toBe('Refs #8');
  expect(linkLine(key('8'), false)).toBe('Closes #8');
});

test.each([
  ['Closes #8', false, null],
  ['A person wrote this PR.', false, null],
  ['Refs #8\n\nThe notes.', false, 'Closes #8\n\nThe notes.'],
  ['Closes #8\n\nThe notes.', true, 'Refs #8\n\nThe notes.'],
  ['The notes.\n\nfixes: #8', true, 'Refs #8\n\nThe notes.'],
  ['Resolved #8', true, 'Refs #8'],
  ['A person wrote this PR.', true, 'Refs #8\n\nA person wrote this PR.'],
  ['Refs #8', true, null],
  ['Closes #80', true, 'Refs #8\n\nCloses #80'],
  ['Closes #80', false, null],
  ['Refs #80', false, null],
])('the body %j with the mark %j becomes %j', (body, marked, next) =>
  expect(relinkedBody(body, key('8'), marked)).toBe(next),
);
