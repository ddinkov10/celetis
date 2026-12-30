import { afterEach, beforeEach, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createQuestions } from '../../engine/lib/channel/questions.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';

const end = (run: string) => ({ issue: '412' as IssueKey, run });
let folder = '';
let path = '';

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'celetis-questions-'));
  path = join(folder, 'questions.json');
});
afterEach(() => rm(folder, { recursive: true, force: true }));

test('a missing file is an empty record, and each update stays', async () => {
  const store = createQuestions(path);
  expect(await store.read()).toEqual({ schema: 1, rows: [], ends: [], notes: [], freed: [], opens: {} });
  await store.update((q) => ({ ...q }));
  expect(existsSync(path)).toBe(false);
  await Promise.all(['a', 'b'].map((run) => store.update((q) => ({ ...q, ends: [...q.ends, end(run)] }))));
  expect((await createQuestions(path).read()).ends).toEqual([end('a'), end('b')]);
  if (process.platform !== 'win32') expect((await stat(path)).mode & 0o777).toBe(0o600);
});

test.each(['{', '{"schema":1}', '{"schema":2,"rows":[],"ends":[],"notes":[],"freed":[],"opens":{}}'])(
  'a damaged file stops each read and each write: %j',
  async (text) => {
    await writeFile(path, text);
    const store = createQuestions(path);
    await expect(store.read()).rejects.toThrow(path);
    await expect(store.update((q) => ({ ...q, ends: [end('a')] }))).rejects.toThrow(path);
    expect(await readFile(path, 'utf8')).toBe(text);
  },
);
