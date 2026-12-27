import { expect, test } from 'bun:test';
import { once } from './once.ts';

test('a failed read is read again, and a good read is kept', async () => {
  let reads = 0;
  const read = once(async () => {
    reads += 1;
    if (reads === 1) throw new Error('down');
    return reads;
  });
  await expect(read()).rejects.toThrow('down');
  expect(await Promise.all([read(), read()])).toEqual([2, 2]);
  expect(await read()).toBe(2);
  expect(reads).toBe(2);
});
