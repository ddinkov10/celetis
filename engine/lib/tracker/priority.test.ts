import { describe, expect, test } from 'bun:test';
import { priorityOf } from './priority.ts';

describe('priorityOf', () => {
  test.each(['urgent', 'high', 'medium', 'low'])('%s is itself', (name) => {
    expect(priorityOf(name)).toBe(name as never);
  });

  test.each(['none', '', 'Urgent', 'p1', null, undefined, 3])('%p gives no priority', (value) => {
    expect(priorityOf(value)).toBeNull();
  });
});
