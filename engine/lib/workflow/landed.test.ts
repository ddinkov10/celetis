import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import { keyedCommit } from './landed.ts';

const key = (value: string) => value as IssueKey;

test('the commit with the key in its subject is the landing', async () =>
  expect(await keyedCommit(async () => 'b2\tfix: other (#8)\na1\tfix: this (#7)', key('7'), 'main')).toBe('a1'));
test('a commit with the key only in its body is no landing', async () =>
  expect(await keyedCommit(async () => 'b2\tfix: other (#8)', key('7'), 'main')).toBeNull());
test('no commit is no landing', async () => expect(await keyedCommit(async () => '', key('7'), 'main')).toBeNull());
