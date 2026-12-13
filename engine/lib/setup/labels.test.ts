import { expect, test } from 'bun:test';
import type { NewLabel } from '../tracker/tracker.ts';
import { ensureLabels } from './labels.ts';

const trackerOf = (found: readonly string[], create: () => Promise<boolean> = async () => true) => {
  const made: NewLabel[] = [];
  return {
    made,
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

test('takes a case variant as present', async () => {
  const tracker = trackerOf(['Bug']);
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
