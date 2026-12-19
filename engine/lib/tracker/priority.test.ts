import { describe, expect, test } from 'bun:test';
import { missingLevels, priorityOf } from './priority.ts';

describe('priorityOf', () => {
  test.each(['urgent', 'high', 'medium', 'low'])('%s is itself', (name) => {
    expect(priorityOf(name)).toBe(name as never);
  });

  test.each(['none', '', 'Urgent', 'p1', null, undefined, 3])('%p gives no priority', (value) => {
    expect(priorityOf(value)).toBeNull();
  });
});

describe('missingLevels', () => {
  test.each([
    [
      ['urgent', 'LOW', 'P0'],
      ['High', 'Medium'],
    ],
    [['Low', 'Medium', 'High', 'Urgent'], []],
    [[], ['Urgent', 'High', 'Medium', 'Low']],
  ])('%j lacks %j', (options, missing) => {
    expect(missingLevels(options)).toEqual(missing);
  });
});
