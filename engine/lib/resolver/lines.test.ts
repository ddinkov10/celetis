import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import { describe, type Next } from './lines.ts';
import type { ActKind } from './types.ts';

const n = '11' as IssueKey;

test('an epic that waits for its acceptance has a line and an Accept row', () => {
  expect(
    describe(n, {
      kind: 'stop',
      reason: 'epic-waits',
      why: 'combined acceptance requires a current submission',
      closed: 4,
      total: 4,
    }),
  ).toEqual({
    line: 'stop #11 waits for its acceptance: combined acceptance requires a current submission; run /celetis:accept-epic #11',
    row: { state: 'blocked', reason: 'waits for its acceptance', act: 'Accept', actKind: 'accept' },
  });
});

test('an epic with children in progress keeps its line and has no row', () => {
  expect(describe(n, { kind: 'stop', reason: 'epic' })).toEqual({
    line: 'stop #11 is an epic. Each child runs its own flow.',
    row: null,
  });
});

test('a tree that Git cannot read has a line and a blocked row', () => {
  expect(describe(n, { kind: 'observed', reason: 'unread-tree', path: '/w', cause: 'fatal: x' })).toEqual({
    line: 'stop cannot read the working tree: /w: fatal: x; repair or remove it first',
    row: {
      state: 'blocked',
      reason: 'cannot read the working tree',
      act: 'Repair or remove the worktree /w: fatal: x',
      actKind: 'sentence',
    },
  });
});

const stop = <T extends object>(rest: T) => ({ kind: 'stop', ...rest }) as unknown as Next;

test.each<[string, Next, ActKind | null]>([
  ['deferred', stop({ reason: 'deferred' }), 'undefer'],
  ['land-by-hand', stop({ reason: 'land-by-hand' }), 'land'],
  ['needs-info', stop({ reason: 'needs-info' }), 'sentence'],
  ['ready-for-human, landing refused', stop({ reason: 'ready-for-human', variant: 'landing-refused' }), 'sentence'],
  ['ready-for-human, your step', stop({ reason: 'ready-for-human', variant: 'your-step' }), 'sentence'],
  ['human-step, evidence', stop({ reason: 'human-step', variant: 'evidence' }), 'sentence'],
  ['human-step, report', stop({ reason: 'human-step', variant: 'report' }), 'sentence'],
  ['human-step, removal', stop({ reason: 'human-step', variant: 'removal' }), 'sentence'],
  ['held', stop({ reason: 'held' }), 'sentence'],
  ['released', stop({ reason: 'released' }), 'sentence'],
  ['several-lanes', stop({ reason: 'several-lanes', labels: ['bug', 'chore'] }), 'sentence'],
  ['unread-tree', { kind: 'observed', reason: 'unread-tree', path: '/w', cause: 'c' }, 'sentence'],
  ['finished', stop({ reason: 'finished' }), null],
  ['a run', { kind: 'run', step: 'triage' } as unknown as Next, null],
])('the act kind of %s', (_, next, actKind) => {
  const row = describe(n, next).row;
  expect(row?.actKind).toBe(actKind);
  expect(row?.act === null).toBe(actKind === null);
});

test.each<[string, Next]>([
  ['wontfix', stop({ reason: 'wontfix' })],
  ['an epic', stop({ reason: 'epic' })],
  ['a dirty tree', { kind: 'observed', reason: 'dirty', path: '/w' }],
  ['a landing', { kind: 'observed', reason: 'landing' }],
  ['an unreadable issue', { kind: 'observed', reason: 'unreadable' }],
])('%s has no row', (_, next) => {
  expect(describe(n, next).row).toBeNull();
});

test('the act sentences of a deferred issue and of a landing by hand stay', () => {
  expect(describe(n, stop({ reason: 'deferred' })).row?.act).toBe(
    'Run celetis --agent <host> issue 11 undefer to bring it back.',
  );
  expect(describe(n, stop({ reason: 'land-by-hand' })).row?.act).toBe(
    "Run celetis --agent <host> land 11 '<subject>' in your own shell, from the main checkout.",
  );
});
