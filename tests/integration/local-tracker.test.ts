import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { noOp } from '../../engine/lib/local/format.ts';
import { localTracker } from '../../engine/lib/local/local.ts';
import { openStore } from '../../engine/lib/local/store.ts';
import { runGit } from '../../engine/lib/process/git.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';

let root: string;

async function git(cwd: string, ...args: string[]): Promise<string> {
  const result = await runGit(args, { cwd });
  if (result.code !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'celetis-local-tracker-'));
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

async function repo(name: string, ...args: string[]): Promise<string> {
  const path = join(root, name);
  await git(root, 'init', '-q', ...args, path);
  if (args.includes('--bare')) return path;
  await git(path, 'config', 'user.name', name);
  await git(path, 'config', 'user.email', `${name}@example.invalid`);
  await git(path, 'remote', 'add', 'origin', join(root, 'origin'));
  return path;
}

async function clones() {
  await repo('origin', '--bare');
  const one = await repo('one');
  const two = await repo('two');
  const first = localTracker(one);
  const second = localTracker(two);
  const issue = async (title: string) => (await first.createIssue({ title, body: '', labels: [] })).key;
  const [x, a, b, c] = [await issue('x'), await issue('a'), await issue('b'), await issue('c')];
  return { one, two, first, second, x, a, b, c };
}

type Clones = Awaited<ReturnType<typeof clones>>;

async function converge({ first, second }: Clones): Promise<void> {
  await first.sync();
  await second.sync();
  await first.sync();
}

async function expectBlockers({ first, second, x }: Clones, keys: IssueKey[]): Promise<void> {
  for (const tracker of [first, second])
    expect((await tracker.blockers(x)).map(({ key }) => key).sort()).toEqual([...keys].sort());
}

async function prepared(repos: string[], x: IssueKey): Promise<void> {
  for (const path of repos) {
    const store = openStore(path);
    await store.bug(await store.resolve(x));
  }
}

async function record(main: string, key: IssueKey, metadata: Record<string, string>): Promise<void> {
  const store = openStore(main);
  await store.append(await store.resolve(key), [{ type: noOp, fields: {}, metadata }]);
}

const idOf = (main: string, key: IssueKey) => openStore(main).resolve(key);

test('a blocker that each clone adds or removes before a sync counts', async () => {
  const at = await clones();
  const { one, two, first, second, x, a, b, c } = at;
  await first.addBlocker(x, c);
  await converge(at);
  await first.addBlocker(x, a);
  await second.addBlocker(x, b);
  await second.removeBlocker(x, c);
  await prepared([one, two], x);
  await converge(at);
  await expectBlockers(at, [a, b]);
});

test('a blocker that both clones add is gone after one removal', async () => {
  const at = await clones();
  const { one, two, first, second, x, a } = at;
  await converge(at);
  await first.addBlocker(x, a);
  await second.addBlocker(x, a);
  await prepared([one, two], x);
  await converge(at);
  await first.removeBlocker(x, a);
  await converge(at);
  await expectBlockers(at, []);
});

test('a list of an earlier release and a later change both count', async () => {
  const at = await clones();
  const { one, first, x, a, b, c } = at;
  await record(one, x, { 'celetis-blocked-by': `${await idOf(one, a)} ${await idOf(one, b)}` });
  await first.addBlocker(x, c);
  await first.removeBlocker(x, a);
  await converge(at);
  await expectBlockers(at, [b, c]);
});

test('an empty list of an earlier release removes each blocker', async () => {
  const at = await clones();
  const { one, first, x, a } = at;
  await first.addBlocker(x, a);
  await record(one, x, { 'celetis-blocked-by': '' });
  await converge(at);
  await expectBlockers(at, []);
});

test('a blocker write keeps the full list that an earlier release reads', async () => {
  const { one, first, x, a, b } = await clones();
  const listed = async () => {
    const store = openStore(one);
    const bug = await store.bug(await store.resolve(x));
    const ops = bug.packs.flatMap((pack) => pack.ops);
    return ops.findLast((op) => Object.hasOwn(op.metadata, 'celetis-blocked-by'))?.metadata['celetis-blocked-by'];
  };
  await first.addBlocker(x, a);
  await first.addBlocker(x, b);
  expect(await listed()).toBe(`${await idOf(one, a)} ${await idOf(one, b)}`);
  await first.removeBlocker(x, a);
  expect(await listed()).toBe(await idOf(one, b));
});

test('a blocker change of another form is refused', async () => {
  const { one, first, x } = await clones();
  await record(one, x, { 'celetis-blocked-by-change': '+x' });
  await expect(first.blockers(x)).rejects.toThrow('celetis-blocked-by-change');
});

test('the tracker works in a SHA-256 repository', async () => {
  const format = '--object-format=sha256';
  await repo('origin', '--bare', format);
  const one = await repo('one', format);
  const two = await repo('two', format);
  const first = localTracker(one);
  const second = localTracker(two);
  const { key } = await first.createIssue({ title: 'x', body: '', labels: [] });
  await first.comment(key, 'note');
  await first.sync();
  await second.sync();
  expect((await second.issues('all')).map((issue) => issue.key)).toEqual([key]);
});
