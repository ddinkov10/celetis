import { expect, test } from 'bun:test';
import { foreignTips } from './pushes.ts';

const none = '0'.repeat(40);
const [base, first, second, third] = ['a', 'b', 'c', 'd'].map((digit) => digit.repeat(40)) as [
  string,
  string,
  string,
  string,
];
const line = (before: string, after: string, message: string, who = 'A Person <a@example.com>') =>
  `${before} ${after} ${who} 1798406430 +0200${message && `\t${message}`}\n`;
const pushed = (before: string, after: string) => line(before, after, 'update by push');
const fetched = (before: string, after: string) => line(before, after, 'fetch -q origin: fast-forward');

test.each<[string, string, string, string[] | null]>([
  ['one push', pushed(none, first), first, []],
  ['a chain of pushes', pushed(none, first) + pushed(first, second), first, []],
  ['a tip with only a fetch entry', fetched(none, first), first, null],
  ['a push on top of a fetch', fetched(none, first) + pushed(first, second), second, [first]],
  ['the first push of a clone', pushed(base, first), first, [base]],
  ['a gap after an expired entry', pushed(none, first) + pushed(second, third), third, [second]],
  ['one foreign tip two times', fetched(none, first) + fetched(first, first) + pushed(first, second), second, [first]],
  ['an old value that only a later push made', pushed(base, first) + pushed(first, base), base, [base]],
  [
    'a tip that a push made and a fetch brought back',
    pushed(none, first) + fetched(second, first),
    first,
    [second, first],
  ],
  ['a fetch message that ends with the words of a push', line(none, first, 'fetch: update by push'), first, null],
  ['the words of a push in the name of a person', line(none, first, '', 'A\tupdate by push'), first, null],
  ['an entry with no message', line(none, first, '') + pushed(first, second), second, [first]],
  ['a line that is no entry', `${pushed(none, first)}no entry\n`, first, null],
  ['an empty log', '', first, null],
])('%s', (_, log, tip, foreign) => {
  expect(foreignTips(log, tip)).toEqual(foreign);
});
