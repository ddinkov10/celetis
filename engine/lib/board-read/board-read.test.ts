import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import { association } from './board-read.ts';

const key = (value: string) => value as IssueKey;
const sha = 'a'.repeat(40);
const pull = (body: string) => ({
  baseRepository: { nameWithOwner: 'o/r' },
  headRepository: { nameWithOwner: 'o/r' },
  baseRefName: 'main',
  headRefName: 'feat/8-change',
  body,
  mergedAt: '2026-12-15T00:00:00Z',
  mergeCommit: { oid: sha },
});

test.each([
  ['Closes #8', '8'],
  ['Refs #8', '8'],
  ['Refs #9', null],
  ['Fixes #8', null],
] as const)('a merged lane PR with the body %j gives %j', (body, issue) =>
  expect(association('main', 'o/r', sha, [pull(body)], 'feat: change')).toBe(issue === null ? null : key(issue)),
);
