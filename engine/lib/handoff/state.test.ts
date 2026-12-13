import { describe, expect, test } from 'bun:test';
import type { Entry } from '../capability/dispatch-record.ts';
import { answered, begin, causeOf, packaged, StateError, taskState } from './state.ts';

const gate = (result: 'pass' | 'fail', name = 'verify', report = '/w/gate-2-1.log'): Entry => ({
  kind: 'gate',
  result,
  name,
  report,
  time: 't',
});
const review = (result: 'findings' | 'blocked'): Entry => ({ kind: 'review', result, time: 't' });
const dispatch: Entry = { kind: 'dispatch', id: '00000000-0000-4000-8000-000000000000' };

describe('range state', () => {
  test('begins at the base', () => {
    expect(begin('a')).toEqual({ base: 'a', start: 'a', reviewed: null, findings: null });
  });

  test('packaging twice gives the same range', () => {
    const once = packaged(begin('a'), 'b');
    expect(packaged(once, 'b')).toEqual(once);
    expect(once).toEqual({ base: 'a', start: 'a', reviewed: 'b', findings: null });
  });

  test('accepted findings move the start to the reviewed head', () => {
    const state = answered(packaged(begin('a'), 'b'), 'f.md');
    expect(state).toEqual({ base: 'a', start: 'b', reviewed: 'b', findings: 'f.md' });
    expect(packaged(state, 'c')).toEqual({ base: 'a', start: 'b', reviewed: 'c', findings: 'f.md' });
  });

  test('findings before any package are refused', () => {
    expect(() => answered(begin('a'), 'f.md')).toThrow(StateError);
  });

  test('does not change its input', () => {
    const state = begin('a');
    packaged(state, 'b');
    expect(state.reviewed).toBeNull();
  });

  test('parses its file and refuses a key or a value of the wrong kind', () => {
    const state = packaged(begin('a'), 'b');
    expect(taskState.parse(JSON.parse(JSON.stringify(state)))).toEqual(state);
    expect(taskState.safeParse({ ...state, extra: 1 }).success).toBe(false);
    expect(taskState.safeParse({ ...state, base: '' }).success).toBe(false);
    expect(taskState.safeParse({ ...state, reviewed: 3 }).success).toBe(false);
  });
});

describe('causeOf', () => {
  test('gives the start for a task with no adverse entry and no findings', () => {
    expect(causeOf([], null)).toEqual({ kind: 'start' });
    expect(causeOf([dispatch, gate('pass')], null)).toEqual({ kind: 'start' });
  });

  test('gives the findings file when no entry is adverse', () => {
    expect(causeOf([dispatch], 'f.md')).toEqual({ kind: 'findings', file: 'f.md' });
  });

  test('uses the last adverse entry', () => {
    expect(causeOf([gate('fail', 'g1'), dispatch, gate('pass')], null)).toEqual({
      kind: 'gate',
      name: 'g1',
      log: '/w/gate-2-1.log',
    });
    expect(causeOf([review('findings'), gate('fail', 'g2', '/w/g2.log'), gate('pass')], 'f.md')).toEqual({
      kind: 'gate',
      name: 'g2',
      log: '/w/g2.log',
    });
    expect(causeOf([gate('fail'), review('findings'), gate('pass')], 'f.md')).toEqual({
      kind: 'findings',
      file: 'f.md',
    });
    expect(causeOf([review('findings'), review('blocked')], 'f.md')).toEqual({ kind: 'blocked' });
  });

  test('gives its own cause for a findings review whose findings file is lost', () => {
    expect(causeOf([review('findings')], null)).toEqual({ kind: 'lost-findings' });
    expect(causeOf([review('findings'), gate('pass')], null)).toEqual({ kind: 'lost-findings' });
  });
});
