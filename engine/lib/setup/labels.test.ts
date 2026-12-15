import { expect, test } from 'bun:test';
import { github, local, plane } from '../tracker/grammar.ts';
import type { NewLabel } from '../tracker/tracker.ts';
import { clashingLabel, clashRefusal, ensureLabels } from './labels.ts';

const trackerOf = (
  found: readonly string[],
  create: () => Promise<boolean> = async () => true,
  name: string = github.tracker,
) => {
  const made: NewLabel[] = [];
  return {
    made,
    name,
    labels: async () => found,
    createLabel: async (label: NewLabel) => {
      made.push(label);
      return create();
    },
  };
};

test('makes only the missing labels, with their style', async () => {
  const tracker = trackerOf(['bug']);
  await ensureLabels(tracker, ['bug', 'deferred']);
  expect(tracker.made).toEqual([
    { name: 'deferred', description: 'the maintainer put this issue off', color: 'D4C5F9' },
  ]);
});

test.each([
  [github.tracker, []],
  [local.tracker, []],
  [plane.tracker, ['bug']],
])('a case variant on %s: makes %j', async (name, made) => {
  const tracker = trackerOf(['Bug'], undefined, name);
  await ensureLabels(tracker, ['bug']);
  expect(tracker.made.map((label) => label.name)).toEqual(made);
});

test('makes no label that Plane has with the exact name', async () => {
  const tracker = trackerOf(['Bug', 'bug'], undefined, plane.tracker);
  await ensureLabels(tracker, ['bug']);
  expect(tracker.made).toEqual([]);
});

test('goes on when another process made the label first', async () => {
  await ensureLabels(
    trackerOf([], async () => false),
    ['epic'],
  );
});

test('passes on a refused create', async () => {
  const refused = trackerOf([], () => Promise.reject(new Error('HTTP 403')));
  await expect(ensureLabels(refused, ['epic'])).rejects.toThrow('HTTP 403');
});

test('a base label gets one style', async () => {
  const tracker = trackerOf([]);
  await ensureLabels(tracker, ['base:develop']);
  expect(tracker.made).toEqual([
    { name: 'base:develop', description: 'the branch that the lane starts from and lands on', color: '5319E7' },
  ]);
});

test('makes the label of a mark', async () => {
  const tracker = trackerOf([]);
  await ensureLabels(tracker, ['also:develop']);
  expect(tracker.made.map(({ name }) => name)).toEqual(['also:develop']);
  expect(clashingLabel({ name: github.tracker }, ['also:Develop'], 'also:develop')).toBe('also:Develop');
});

test('on GitHub, another letter case of the branch clashes', () => {
  const tracker = { name: github.tracker };
  expect(clashingLabel(tracker, ['base:Develop'], 'base:develop')).toBe('base:Develop');
  expect(clashingLabel(tracker, ['Base:develop', 'base:main'], 'base:develop')).toBeNull();
  expect(clashingLabel({ name: plane.tracker }, ['base:Develop'], 'base:develop')).toBeNull();
});

test('the refusal of a clash prints each label with no control character', () => {
  const tracker = { name: github.tracker };
  const shown = (code: string) => `\\u${code}`;
  const controls = `${String.fromCharCode(0x1b)}${String.fromCharCode(0x202e)}`;
  const clash = `also:Dev${controls}`;
  const wanted = `also:dev${controls}` as const;
  const escaped = `${shown('001b')}${shown('202e')}`;
  expect(clashRefusal(tracker, [clash], wanted)).toBe(
    `${github.tracker} reads also:Dev${escaped} and also:dev${escaped} as one label; rename or delete also:Dev${escaped} first`,
  );
  expect(clashRefusal(tracker, ['also:main'], 'also:develop')).toBeNull();
});
