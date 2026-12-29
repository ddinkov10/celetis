import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readChange } from '../../engine/lib/message-router/change.ts';
import { openLab } from '../lab.ts';

let lab: ReturnType<typeof openLab>;

beforeAll(async () => {
  lab = openLab({ herdr: false, celetis: true });
  await lab.createProject('');
}, 120_000);

afterAll(() => lab.close(), 120_000);

test('a commit becomes a change', async () => {
  const put = (path: string, text: string) => writeFileSync(join(lab.project, path), text);
  const commit = async (subject: string) => {
    await lab.git(lab.project, 'add', '-A');
    await lab.git(lab.project, 'commit', '-m', subject);
  };
  const body = (last: string) => `one\ntwo\nthree\nfour\nfive\nsix\n${last}\n`;
  mkdirSync(join(lab.project, 'a dir'));
  put('.gitattributes', 'made.txt linguist-generated=true\n');
  put('old.txt', body('seven'));
  put('gone.txt', 'gone\n');
  put('a dir/é file.txt', 'before\n');
  put('made.txt', 'made\n');
  put('kind.txt', 'file\n');
  await commit('chore: start');
  rmSync(join(lab.project, 'old.txt'));
  put('new.txt', body('eight'));
  rmSync(join(lab.project, 'gone.txt'));
  put('a dir/é file.txt', 'after\n');
  put('made.txt', 'made again\n');
  rmSync(join(lab.project, 'kind.txt'));
  symlinkSync('new.txt', join(lab.project, 'kind.txt'));
  await commit('fix: change files (#12)');
  const head = await lab.git(lab.project, 'rev-parse', 'HEAD');

  const change = await readChange(head, { main: lab.project, root: lab.project });

  expect(change).toMatchObject({ commit: head, subject: 'fix: change files (#12)', issue: '12' });
  expect([...change.files].sort()).toEqual(['a dir/é file.txt', 'gone.txt', 'kind.txt', 'new.txt', 'old.txt']);
  expect(change.hunks).toEqual([
    { path: 'a dir/é file.txt', line: 1, old: ['before'], new: ['after'] },
    { path: 'gone.txt', line: 1, old: ['gone'], new: [] },
    { path: 'kind.txt', line: 1, old: ['file'], new: [] },
    { path: 'kind.txt', line: 0, old: [], new: ['new.txt'] },
    { path: 'new.txt', from: 'old.txt', line: 7, old: ['seven'], new: ['eight'] },
  ]);
}, 120_000);
