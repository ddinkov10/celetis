import { expect, test } from 'bun:test';
import { ownFact, type ProcessState } from './identity.ts';

const reader = (...states: ProcessState[]) => {
  const reads = { count: 0 };
  return { reads, read: async () => states[reads.count++] as ProcessState };
};

test('a fact of the own process is read until it is proven, and then kept', async () => {
  const { reads, read } = reader('unknown', 'gone', 'runs', 'gone');
  const seen: ProcessState[] = [];
  for (let call = 0; call < 5; call++) seen.push(await ownFact(process.pid, 'start a', read));
  expect(seen).toEqual(['unknown', 'gone', 'runs', 'runs', 'runs']);
  expect(reads.count).toBe(3);
});

test('a proven fact proves no other fact of the own process', async () => {
  await ownFact(process.pid, 'start b', reader('runs').read);
  expect(await ownFact(process.pid, 'start c', reader('gone').read)).toBe('gone');
});

test('a failed read of the own process rejects and is not kept', async () => {
  const failed = ownFact(process.pid, 'start d', () => Promise.reject(new Error('spawn')));
  await expect(failed).rejects.toThrow('spawn');
  expect(await ownFact(process.pid, 'start d', reader('gone').read)).toBe('gone');
});

test('each call for another process reads again', async () => {
  const { reads, read } = reader('runs', 'gone');
  expect(await ownFact(process.pid + 1, 'start e', read)).toBe('runs');
  expect(await ownFact(process.pid + 1, 'start e', read)).toBe('gone');
  expect(reads.count).toBe(2);
});
