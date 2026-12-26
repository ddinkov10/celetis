import { expect, test } from 'bun:test';
import { rowCache } from './rows.ts';

const refs = (bugs: Record<string, string>, identity = 'i1') => ({
  bugs: Object.entries(bugs).map(([id, tip]) => ({ id, tip, commit: true })),
  identities: [{ id: 'me', tip: identity, commit: true }],
});

function reader() {
  const rows = rowCache<string>();
  const parsed: string[][] = [];
  const read = (at: ReturnType<typeof refs>, again: readonly string[] = [], main = '/a', fail = -1) =>
    rows(
      main,
      at,
      (id) => again.includes(id),
      async (part) => {
        if (parsed.length === fail) throw new Error('git failed');
        parsed.push(part.map(({ id }) => id));
        return new Map(part.map(({ id, tip }) => [id, `${id}@${tip}`]));
      },
    );
  return { read, parsed };
}

test('a read parses only the changed issues and drops the removed issues', async () => {
  const { read, parsed } = reader();
  expect(await read(refs({ a: '1', b: '1', c: '1' }))).toEqual(['a@1', 'b@1', 'c@1']);
  expect((await read(refs({ a: '1', b: '2' }))).sort()).toEqual(['a@1', 'b@2']);
  expect(await read(refs({ a: '1', b: '2' }), ['a'])).toEqual(['a@1', 'b@2']);
  expect(parsed).toEqual([['a', 'b', 'c'], ['b'], ['a']]);
});

test('a changed identity or another project parses each issue again', async () => {
  const { read, parsed } = reader();
  await read(refs({ a: '1' }));
  await read(refs({ a: '1' }, 'i2'));
  await read(refs({ a: '1' }, 'i2'), [], '/b');
  expect(parsed).toEqual([['a'], ['a'], ['a']]);
});

test('a read that fails in a later group keeps the last complete rows', async () => {
  const { read, parsed } = reader();
  await read(refs({ a: '1' }));
  const many = refs({ a: '2', ...Object.fromEntries(Array.from({ length: 300 }, (_, i) => [`n${i}`, '1'])) });
  await expect(read(many, [], '/a', 2)).rejects.toThrow('git failed');
  expect(await read(refs({ a: '1' }))).toEqual(['a@1']);
  expect(parsed.map((part) => part.length)).toEqual([1, 250]);
  expect((await read(many)).length).toBe(301);
});
