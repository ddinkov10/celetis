import { afterEach, beforeEach, expect, jest, test } from 'bun:test';
import type { IssueKey } from '../lib/tracker/key.ts';
import { createReads } from './reads.ts';
import type { Document } from './types.ts';

const limited = 'the Plane server limits the requests (HTTP 429); set a higher API_KEY_RATE_LIMIT on it';

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

async function slowRead(wait: string | null): Promise<string | null> {
  const started = Promise.withResolvers<void>();
  let open = wait;
  const reads = createReads({
    read: (signal) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          open = null;
          reject(signal.reason);
        });
        started.resolve();
      }),
    readTargets: () => Promise.reject(new Error('no selected read')),
    hints: async () => null,
    revisions: async () => new Map(),
    delay: () => open,
    now: () => 0,
  });
  reads.start();
  const ended = reads.refresh();
  await started.promise;
  jest.advanceTimersByTime(60_000);
  await ended;
  reads.stop();
  return reads.readError();
}

test('a read that ends during the 429 wait names the limit', async () => {
  expect(await slowRead(limited)).toContain(limited);
});

test('another slow read keeps its line', async () => {
  expect(await slowRead(null)).toBe('the issue read did not end in 60 seconds');
});

const doc = {} as Document;

function selectedReads(failing: Set<string>, calls: string[][]) {
  return createReads({
    read: async () => doc,
    readTargets: async (keys) => {
      calls.push([...keys]);
      const bad = keys.find((key) => failing.has(key));
      if (bad !== undefined) throw new Error(`no ${bad}`);
      return doc;
    },
    hints: async () => null,
    revisions: async () => new Map(),
    delay: () => null,
    now: () => 0,
  });
}

async function started(reads: ReturnType<typeof selectedReads>) {
  reads.start();
  await reads.refresh();
}

async function selected(reads: ReturnType<typeof selectedReads>, key: string) {
  reads.target([key] as IssueKey[]);
  await reads.pending;
}

test('a good read of one key keeps the error of another failed key', async () => {
  const reads = selectedReads(new Set(['5']), []);
  await started(reads);
  await selected(reads, '5');
  await selected(reads, '6');
  expect(reads.readError()).toBe('no 5');
  reads.stop();
});

test('a failure of one key keeps the error of an earlier failed key', async () => {
  const failing = new Set(['5', '6']);
  const reads = selectedReads(failing, []);
  await started(reads);
  await selected(reads, '5');
  await selected(reads, '6');
  failing.delete('6');
  await selected(reads, '6');
  expect(reads.readError()).toBe('no 5');
  reads.stop();
});

test('the error line is the newest failure', async () => {
  const reads = selectedReads(new Set(['5', '6']), []);
  await started(reads);
  await selected(reads, '5');
  await selected(reads, '6');
  expect(reads.readError()).toBe('no 6');
  reads.stop();
});

test('a good read of one key of a failed batch keeps the error of the other key', async () => {
  const failing = new Set(['5', '6']);
  const reads = selectedReads(failing, []);
  await started(reads);
  reads.target(['5', '6'] as IssueKey[]);
  await reads.pending;
  failing.delete('5');
  await selected(reads, '5');
  expect(reads.readError()).toBe('no 5');
  failing.delete('6');
  await selected(reads, '6');
  expect(reads.readError()).toBeNull();
  reads.stop();
});

test('a repeated failure moves the key to the newest line', async () => {
  const reads = selectedReads(new Set(['5', '6']), []);
  await started(reads);
  await selected(reads, '5');
  await selected(reads, '6');
  await selected(reads, '5');
  expect(reads.readError()).toBe('no 5');
  reads.stop();
});

test('a good selected read clears the error of its own key', async () => {
  const failing = new Set(['5']);
  const reads = selectedReads(failing, []);
  await started(reads);
  await selected(reads, '5');
  failing.clear();
  await selected(reads, '5');
  expect(reads.readError()).toBeNull();
  reads.stop();
});

test('a good full read clears the error of a selected read', async () => {
  const failing = new Set(['5']);
  const reads = selectedReads(failing, []);
  await started(reads);
  await selected(reads, '5');
  expect(reads.readError()).toBe('no 5');
  failing.clear();
  await reads.refresh();
  expect(reads.readError()).toBeNull();
  reads.stop();
});

test('a failed selected read starts no new read', async () => {
  const calls: string[][] = [];
  const reads = selectedReads(new Set(['5']), calls);
  await started(reads);
  await selected(reads, '5');
  expect(calls).toEqual([['5']]);
  expect(reads.pending).toBeNull();
  reads.stop();
});
