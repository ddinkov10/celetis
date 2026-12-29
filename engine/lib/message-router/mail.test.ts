import { expect, test } from 'bun:test';
import { mailFile } from './mail.ts';

const entry = {
  kind: 'landed',
  commit: 'abcdef0'.padEnd(40, '0'),
  issue: '12',
  subject: 'fix: a (#12)',
  places: [
    {
      path: 'docs/example.md',
      line: 12,
      old: ['The old line, as the session read it.'],
      new: ['The new line, as it is on the trunk.'],
    },
  ],
  morePlaces: 0,
  moreIn: [],
  files: [],
  viewed: false,
};
const accepts = (value: unknown) => mailFile.safeParse({ schema: 1, entries: [value] }).success;

test('an unknown kind is refused', () => {
  expect(accepts(entry)).toBe(true);
  expect(accepts({ ...entry, kind: 'chat' })).toBe(false);
});
