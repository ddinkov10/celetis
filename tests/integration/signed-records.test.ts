import { afterEach, expect, test } from 'bun:test';
import { appendFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { removeFixtures, setup } from '../fake-github.ts';

afterEach(removeFixtures);

const entry = resolve(import.meta.dir, '../../engine/celetis');
const body =
  '# Title\n\n## Epic acceptance\n\n```json\n{"mode":"independent","rationale":"Each child stands alone."}\n```\n';

test('an epic whose record the cloud signed closes with one record', async () => {
  const { act, store, update } = await setup('signed', ['epic'], body, {
    cloud: true,
    issues: { 2: { state: 'closed' } },
  });
  update({ children: [2] });
  const done = await act('complete-epic');
  expect(done.code, done.stderr).toBe(0);
  const closed = JSON.parse(store());
  expect(closed.state).toBe('closed');
  expect(closed.comments).toHaveLength(1);

  update({ state: 'open' });
  const again = await act('complete-epic');
  expect(again.code, again.stderr).toBe(0);
  expect(JSON.parse(store()).comments).toEqual(closed.comments);
  expect(JSON.parse(store()).state).toBe('closed');
});

test('a second landing of a held change finds the signed hold', async () => {
  const { project, git, celetis, exec, act, note, store } = await setup(
    'signed',
    ['enhancement'],
    'Spec: 2026-01-01\n\nThe spec.',
    { cloud: true },
  );
  appendFileSync(join(project, '.celetis.yaml'), 'holdLanding: true\n');
  await git('commit', '-am', 'hold each landing');
  await git('push', 'origin', 'main');
  writeFileSync(note, 'The text.\n');
  expect((await act('plan', note)).code).toBe(0);
  const lane = (await celetis('worktree', '1')).split('\n').at(-1) ?? '';
  writeFileSync(join(lane, 'change.txt'), 'change\n');
  await git('-C', lane, 'add', '.');
  await git('-C', lane, 'commit', '-m', 'test: change');
  expect((await act('built')).code).toBe(0);
  const args = bunArgs(entry, ['--agent', 'claude', 'land', '1', 'test: change']);
  const land = () => exec(project, process.execPath, ...args);
  const holds = () => JSON.parse(store()).comments.filter((body: string) => body.startsWith('## Held\n'));
  for (const turn of ['first', 'second']) {
    const held = await land();
    expect(held.code, `${turn}: ${held.stdout}${held.stderr}`).toBe(9);
    expect(holds(), turn).toHaveLength(1);
  }
});
