import { describe, expect, test } from 'bun:test';
import { branchName, laneStart, setupTrunk, trunkOf } from './trunk.ts';

describe('trunkOf', () => {
  test('falls back to the default branch', () => {
    expect(trunkOf(undefined, 'main')).toBe('main');
    expect(trunkOf(null, 'main')).toBe('main');
    expect(trunkOf({}, 'main')).toBe('main');
  });

  test('prefers the field', () => {
    expect(trunkOf({ trunk: 'celetis-trial' }, 'main')).toBe('celetis-trial');
    expect(trunkOf({ trunk: 'main' }, 'main')).toBe('main');
  });
});

describe('laneStart', () => {
  const base = { field: 'celetis-trial', trunk: 'celetis-trial', checkout: 'celetis-trial', wired: true };

  test('starts on the trunk that the field names', () => {
    expect(laneStart(base)).toEqual({ kind: 'start' });
  });

  test('refuses a checkout off the named trunk before the wiring', () => {
    const line =
      'the main checkout is on main, and the trunk is celetis-trial; run celetis land --branch main, then switch the main checkout to celetis-trial';
    expect(laneStart({ ...base, checkout: 'main' })).toEqual({ kind: 'refused', line });
    expect(laneStart({ ...base, checkout: 'main', wired: false })).toEqual({ kind: 'refused', line });
    expect(laneStart({ ...base, checkout: '' })).toEqual({
      kind: 'refused',
      line: line.replace('is on main', 'is on HEAD').replace('--branch main', '--branch HEAD'),
    });
  });

  test('refuses a trunk with no wiring', () => {
    expect(laneStart({ field: null, trunk: 'main', checkout: 'develop', wired: false })).toEqual({
      kind: 'refused',
      line: 'main has no wiring; land develop on main first',
    });
    expect(laneStart({ ...base, wired: false })).toEqual({
      kind: 'refused',
      line: 'celetis-trial has no wiring on origin; push the setup commit to origin/celetis-trial first',
    });
  });

  test('starts with no field from another branch that has wiring', () => {
    expect(laneStart({ field: null, trunk: 'main', checkout: 'develop', wired: true })).toEqual({ kind: 'start' });
  });
});

describe('branchName', () => {
  test.each(['main', 'celetis-trial', 'release/2.0', 'a.b', 'ä'])('accepts %s', (name) => {
    expect(branchName(name)).toBe(true);
  });

  test.each([
    '-x',
    'a..b',
    'x.lock',
    'a/.b',
    '.a',
    'a.',
    'a b',
    'a~b',
    'a^b',
    'a:b',
    'a?b',
    'a*b',
    'a[b',
    'a\\b',
    'a@{b',
    '@',
    '/a',
    'a/',
    'a//b',
    'a/b.lock/c',
    'a\tb',
    'a\x7fb',
    '',
  ])('refuses %j', (name) => {
    expect(branchName(name)).toBe(false);
  });
});

describe('setupTrunk', () => {
  const base = {
    branch: 'celetis-trial',
    defaultBranch: 'main',
    named: null,
    answer: null,
    onOrigin: true,
    form: 'check',
  } as const;

  test('refuses a branch that is not the named trunk', () => {
    expect(setupTrunk({ ...base, branch: 'main', named: 'celetis-trial' })).toEqual({
      kind: 'refused',
      line: 'the main checkout is on main, not on celetis-trial; switch to celetis-trial first',
      exit: 'prerequisite',
    });
  });

  test('keeps the named trunk on that branch', () => {
    for (const form of ['check', 'write'] as const)
      expect(setupTrunk({ ...base, named: 'celetis-trial', form })).toEqual({
        kind: 'wired',
        trunk: 'celetis-trial',
        write: true,
      });
  });

  test('wires the default branch with no field and no answer', () => {
    for (const form of ['check', 'write'] as const)
      expect(setupTrunk({ ...base, branch: 'main', form })).toEqual({ kind: 'wired', trunk: 'main', write: false });
  });

  test('refuses an answer that is not the current branch', () => {
    for (const branch of ['celetis-trial', 'main'])
      expect(setupTrunk({ ...base, branch, answer: 'other', form: 'write' })).toEqual({
        kind: 'refused',
        line: `--trunk other: not the current branch ${branch}`,
        exit: 'usage',
      });
  });

  test('refuses a branch that is not on origin', () => {
    for (const answer of [null, 'celetis-trial'])
      expect(setupTrunk({ ...base, answer, onOrigin: false, form: 'write' })).toEqual({
        kind: 'refused',
        line: 'celetis-trial is not on origin; push celetis-trial first, or switch to main',
        exit: 'prerequisite',
      });
  });

  test('asks on a branch of origin with no answer', () => {
    expect(setupTrunk(base)).toEqual({ kind: 'ask', branch: 'celetis-trial' });
  });

  test('refuses a write with no answer on a branch of origin', () => {
    expect(setupTrunk({ ...base, form: 'write' })).toEqual({
      kind: 'refused',
      line: 'the main checkout is on celetis-trial, not on main; switch to main first',
      exit: 'prerequisite',
    });
  });

  test('wires the current branch after a yes', () => {
    for (const form of ['check', 'write'] as const)
      expect(setupTrunk({ ...base, answer: 'celetis-trial', form })).toEqual({
        kind: 'wired',
        trunk: 'celetis-trial',
        write: true,
      });
    expect(setupTrunk({ ...base, branch: 'main', answer: 'main', form: 'write' })).toEqual({
      kind: 'wired',
      trunk: 'main',
      write: true,
    });
  });

  test('refuses a lane branch form with no question', () => {
    for (const branch of ['feat/12-x', 'prototype/12-x'])
      for (const [form, answer] of [
        ['check', null],
        ['write', branch],
      ] as const)
        expect(setupTrunk({ ...base, branch, answer, form })).toEqual({
          kind: 'refused',
          line: `the main checkout is on ${branch}, not on main; switch to main first`,
          exit: 'prerequisite',
        });
  });

  test('refuses a detached HEAD before each other row', () => {
    expect(setupTrunk({ ...base, branch: '' })).toEqual({
      kind: 'refused',
      line: 'the main checkout is on a detached HEAD, not on main; switch to main first',
      exit: 'prerequisite',
    });
    expect(setupTrunk({ ...base, branch: '', named: 'celetis-trial', answer: 'x', onOrigin: false })).toEqual({
      kind: 'refused',
      line: 'the main checkout is on a detached HEAD, not on celetis-trial; switch to celetis-trial first',
      exit: 'prerequisite',
    });
  });
});
