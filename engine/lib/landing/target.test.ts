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
  updateArguments,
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

describe('updateArguments', () => {
  test.each([
    ['--update develop', 'develop'],
    ['--update team/a', 'team/a'],
    ['', null],
    ['--update', null],
    ['--update --branch', null],
    ['--update develop --branch develop', null],
    ['--branch develop --update develop', null],
    ['--update develop --remove', null],
    ['--update develop --update main', null],
    ['--update --remove', null],
    ['--update=develop', null],
    ['7 --update develop', null],
  ])('%p', (line, expected) => {
    expect(updateArguments(line.split(' ').filter(Boolean))).toBe(expected);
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
    const folders = branches.map((branch) => temporaryNames(branch, 'land').folder);
    const refs = branches.map((branch) => temporaryNames(branch, 'land').ref);
    for (const names of [locks, folders, refs]) expect(new Set(names).size).toBe(branches.length);
    for (const name of [...locks, ...folders]) expect(name).toMatch(/^[a-z0-9-]{1,40}$/);
    for (const ref of refs) expect(issueBranch(ref)).toBe(false);
  });

  test('of an update differ from those of a landing of the branch', () => {
    for (const branch of ['develop', ...branches]) {
      const land = temporaryNames(branch, 'land');
      const update = temporaryNames(branch, 'update');
      expect(update.folder).not.toBe(land.folder);
      expect(update.ref).not.toBe(land.ref);
      expect(update.folder).toMatch(/^[a-z0-9-]{1,40}$/);
      for (const name of [update.folder, update.ref]) expect(issueBranch(name)).toBe(false);
      expect(targetLock({ update: branch })).not.toBe(targetLock({ branch }));
      expect(targetLock({ update: branch })).toMatch(/^[a-z0-9-]{1,40}$/);
    }
  });

  test('of a repair differ from the others and name no issue', () => {
    for (const branch of ['develop', ...branches]) {
      const repair = temporaryNames(branch, 'repair');
      const others = [temporaryNames(branch, 'land'), temporaryNames(branch, 'update')];
      expect(others.map(({ folder }) => folder)).not.toContain(repair.folder);
      expect(others.map(({ ref }) => ref)).not.toContain(repair.ref);
      expect(repair.folder).toMatch(/^[a-z][a-z0-9-]{0,39}$/);
      for (const name of [repair.folder, repair.ref]) expect(issueBranch(name)).toBe(false);
    }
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
  const update = { update: 'develop', selection, from: '/p' };

  test('names its target', () => {
    expect(targetOf(issue)).toEqual({ issue: '7' as IssueKey });
    expect(targetOf(branch)).toEqual({ branch: 'develop' });
    expect(targetOf(update)).toEqual({ update: 'develop' });
  });

  test('names the command that lands again', () => {
    expect(againCommand(branch)).toBe('celetis land --branch develop --remove');
    expect(againCommand({ ...branch, remove: false })).toBe('celetis land --branch develop');
    expect(againCommand(issue)).toBe('celetis --agent <host> land 7');
    expect(againCommand(update)).toBe('celetis land --update develop');
  });
});
