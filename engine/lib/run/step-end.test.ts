import { expect, test } from 'bun:test';
import type { Next } from '../resolver/lines.ts';
import { heldBy, verdictOf } from './step-end.ts';

const unread: Next = { kind: 'observed', reason: 'unread-tree', path: '/w', cause: 'fatal: x' };

test('a step end waits on a tree that Git cannot read, and reports it once', () => {
  expect(verdictOf(unread, false)).toBe('waiting');
  expect(heldBy(unread, null)).toEqual({ path: '/w', report: true });
  expect(heldBy(unread, '/w')).toEqual({ path: '/w', report: false });
});
