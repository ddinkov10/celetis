import { describe, expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import { issueBranch } from '../workflow/workflow.ts';
import {
  againCommand,
  branchArguments,
  shownTarget,
  targetLock,
  targetOf,
  targetTag,
  temporaryNames,
} from './target.ts';

describe('branchArguments', () => {
  test.each([
    ['--branch develop', { branch: 'develop', remove: false }],
    ['--branch develop --remove', { branch: 'develop', remove: true }],
    ['--remove --branch develop', { branch: 'develop', remove: true }],
    ['', null],
    ['--remove', null],
    ['--branch', null],
    ['--branch a --branch b', null],
    ['--branch a --remove --remove', null],
    ['7 --branch a', null],
    ['--branch=a', null],
    ['--branch --remove', null],
  ])('%p', (line, expected) => {
    expect(branchArguments(line.split(' ').filter(Boolean))).toEqual(expected);
  });
});

describe('issueBranch', () => {
  test.each(['feat/7-x', 'bugfix/7-x', 'hotfix/7-x', 'chore/7-x', 'prototype/7-x'])('%s belongs to an issue', (ref) => {
    expect(issueBranch(ref)).toBe(true);
  });

  test.each(['develop', 'feat/login', 'release/7-x'])('%s belongs to no issue', (ref) => {
    expect(issueBranch(ref)).toBe(false);
  });
});

describe('the names of a target', () => {
  const branches = ['a/b', 'a-b', 'b'.repeat(240)];

  test('are short and distinct for each branch', () => {
    const locks = branches.map((branch) => targetLock({ branch }));
    const folders = branches.map((branch) => temporaryNames(branch).folder);
    const refs = branches.map((branch) => temporaryNames(branch).ref);
    for (const names of [locks, folders, refs]) expect(new Set(names).size).toBe(branches.length);
    for (const name of [...locks, ...folders]) expect(name).toMatch(/^[a-z0-9-]{1,40}$/);
    for (const ref of refs) expect(issueBranch(ref)).toBe(false);
  });

  test('keep the lock of an issue', () => {
    expect(targetLock({ issue: '7' as IssueKey })).toBe('land-7');
  });

  test('tag the log lines of a landing', () => {
    expect(targetTag({ issue: '7' as IssueKey })).toBe('land-7');
    expect(targetTag({ branch: 'dev/a\x07b' })).toBe('land-dev/a\\u0007b');
  });

  test('show an issue by its number and a branch with no control character', () => {
    expect(shownTarget({ issue: '7' as IssueKey })).toBe('#7');
    expect(shownTarget({ branch: 'a\x07b' })).not.toContain('\x07');
  });
});

describe('a landing', () => {
  const selection = { saved: undefined, explicit: undefined, environment: undefined };
  const issue = { number: '7' as IssueKey, subject: 'feat: x', selection, from: '/p' };
  const branch = { branch: 'develop', remove: true, selection, from: '/p' };

  test('names its target', () => {
    expect(targetOf(issue)).toEqual({ issue: '7' as IssueKey });
    expect(targetOf(branch)).toEqual({ branch: 'develop' });
  });

  test('names the command that lands again', () => {
    expect(againCommand(branch)).toBe('celetis land --branch develop --remove');
    expect(againCommand({ ...branch, remove: false })).toBe('celetis land --branch develop');
    expect(againCommand(issue)).toBe('celetis --agent <host> land 7');
  });
});
