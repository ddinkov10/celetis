import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { encodeOp, encodePack, sha256 } from '../../engine/lib/local/format.ts';
import { openStore } from '../../engine/lib/local/store.ts';
import { runGit } from '../../engine/lib/process/git.ts';

let main: string;

async function git(args: string[], input?: string): Promise<string> {
  const result = await runGit(args, { cwd: main, input });
  if (result.code !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}

beforeEach(async () => {
  main = mkdtempSync(join(tmpdir(), 'celetis-local-clock-'));
  await git(['init', '-q']);
  await git(['config', 'user.name', 'Test']);
  await git(['config', 'user.email', 'test@example.invalid']);
});

afterEach(() => rmSync(main, { recursive: true, force: true }));

const first = (title: string) => ({ type: 1, fields: { title, message: '', files: null } });
const note = { type: 3, fields: { message: 'note', files: null } };
const refs = () => git(['for-each-ref']);

async function forge(author: string, clock: number, id?: string): Promise<string> {
  const op = encodeOp(1, first('forged').fields, 1);
  const blob = async (text: string) => git(['hash-object', '-w', '--stdin'], text);
  const empty = await blob('');
  const entries = [
    ['version-4', empty],
    ['ops', await blob(encodePack(author, [op]))],
    [`edit-clock-${clock}`, empty],
    [`create-clock-${clock}`, empty],
  ];
  const tree = await git(['mktree'], entries.map(([name, hash]) => `100644 blob ${hash}\t${name}\n`).join(''));
  const ref = id ?? sha256(op);
  await git(['update-ref', `refs/bugs/${ref}`, await git(['commit-tree', tree, '-m', 'forged'])]);
  return ref;
}

async function breakHistory(tip: string): Promise<void> {
  const parent = await git(['rev-parse', `${tip}^`]);
  rmSync(join(main, '.git', 'objects', parent.slice(0, 2), parent.slice(2)));
}

test('a write skips the forged clocks and does not follow a clock above the limit', async () => {
  const store = openStore(main);
  const a = await store.create(first('a'), [note]);
  const b = await store.create(first('b'), []);
  expect(await store.bug(b.id)).toMatchObject({ createClock: 2, editClock: 3 });

  const author = await store.author();
  for (const [i, digit] of ['c', 'd', 'e'].entries()) await forge(author, 900_000 + i, digit.repeat(64));
  await store.append(a.id, [note]);
  expect((await store.bug(a.id)).editClock).toBe(4);
  const c = await store.create(first('c'), []);
  expect(await store.bug(c.id)).toMatchObject({ createClock: 3, editClock: 5 });

  const high = await forge(author, 2 ** 52 + 9);
  expect((await store.bug(high)).editClock).toBe(2 ** 52 + 9);
  const d = await store.create(first('d'), []);
  expect(await store.bug(d.id)).toMatchObject({ createClock: 2 ** 52 + 1, editClock: 2 ** 52 + 1 });
  await store.append(a.id, [note]);
  expect((await store.bug(a.id)).editClock).toBe(4 + 1_000_000);
});

test('an unreadable history stops a write only when the clock depends on it', async () => {
  const store = openStore(main);
  const a = await store.create(first('a'), []);
  const b = await store.create(first('b'), [note]);
  await store.append(a.id, [note]);
  await breakHistory((await store.bug(b.id)).tip);

  await store.append(a.id, [note]);
  expect((await store.bug(a.id)).editClock).toBe(5);
  const before = await refs();
  await expect(store.create(first('c'), [])).rejects.toThrow('rev-list');
  expect(await refs()).toBe(before);
});

test('an unreadable history with the highest clock stops a write and moves no ref', async () => {
  const store = openStore(main);
  const a = await store.create(first('a'), []);
  const b = await store.create(first('b'), [note]);
  await breakHistory((await store.bug(b.id)).tip);
  const before = await refs();
  await expect(store.append(a.id, [note])).rejects.toThrow('rev-list');
  expect(await refs()).toBe(before);
});
