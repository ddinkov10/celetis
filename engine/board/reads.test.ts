import { afterEach, beforeEach, expect, jest, test } from 'bun:test';
import { createReads } from './reads.ts';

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
