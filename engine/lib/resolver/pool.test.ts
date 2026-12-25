import { expect, test } from 'bun:test';
import { inPool } from './pool.ts';

const turns = async (count: number) => {
  for (let i = 0; i < count; i++) await Promise.resolve();
};

test('the pool keeps the order of the items and its width', async () => {
  let active = 0;
  let most = 0;
  const results = await inPool([9, 1, 5, 3, 7, 2], 3, async (item) => {
    most = Math.max(most, ++active);
    await turns(item);
    active--;
    return item * 10;
  });
  expect(results).toEqual([90, 10, 50, 30, 70, 20]);
  expect(most).toBe(3);
});

test('the pool starts no item after a failure', async () => {
  const started: number[] = [];
  const work = async (item: number) => {
    started.push(item);
    await turns(item === 2 ? 1 : 5);
    if (item === 2) throw new Error('dropped');
  };
  await expect(inPool([1, 2, 3, 4, 5], 2, work)).rejects.toThrow('dropped');
  await turns(20);
  expect(started).toEqual([1, 2]);
});

test('an empty pool starts nothing', async () => {
  expect(await inPool([], 4, async () => 1)).toEqual([]);
});
