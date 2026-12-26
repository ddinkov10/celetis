import { expect, test } from 'bun:test';
import { treeStopOf } from '../resolver/resolver.ts';
import { queueItem } from './types.ts';

const item = (next: unknown) => ({
  number: '7',
  owner: null,
  next,
  error: null,
  actions: { continue: false, retry: false },
});
const unread = treeStopOf('/w', { code: 128, stdout: '', stderr: 'fatal: x' });

test('a queue item carries a tree that Git cannot read, with its cause', () => {
  expect(queueItem.safeParse(item(unread)).success).toBe(true);
  expect(queueItem.safeParse(item({ ...unread, cause: undefined })).success).toBe(false);
});
