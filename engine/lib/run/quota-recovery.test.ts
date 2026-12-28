import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import type { RunState } from './engine.ts';
import { retryOwner } from './quota-recovery.ts';

const issue = '1' as IssueKey;
const expected: Record<RunState, 'runs' | 'gone'> = {
  starting: 'runs',
  running: 'runs',
  checking: 'runs',
  waiting: 'runs',
  exiting: 'runs',
  'quota-wait': 'runs',
  'slot-wait': 'runs',
  stopping: 'runs',
  'taken-over': 'runs',
  ending: 'gone',
  finished: 'gone',
};

test.each(Object.entries(expected) as [RunState, 'runs' | 'gone'][])(
  'a Retry of a run in %s answers %s',
  (state, answer) => {
    expect(retryOwner(issue, [{ issue, state }])).toBe(answer);
  },
);

test('no view answers gone', () => {
  expect(retryOwner(issue, [])).toBe('gone');
});

test('a live view of another issue answers gone', () => {
  expect(retryOwner(issue, [{ issue: '2' as IssueKey, state: 'running' }])).toBe('gone');
});

test('an ended view and a live view of the issue answer runs', () => {
  expect(
    retryOwner(issue, [
      { issue, state: 'finished' },
      { issue, state: 'running' },
    ]),
  ).toBe('runs');
});
