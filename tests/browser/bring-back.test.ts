import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Board } from '../../engine/board/types.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import { expect, type Page } from '../../engine/node_modules/@playwright/test/index.js';
import { boardTest, titles } from './fixture.ts';

const revision = 'a'.repeat(40);

const installEngine = (home: string) => {
  const data = join(home, '.local/share/celetis');
  const versions = join(data, 'versions', revision);
  mkdirSync(versions, { recursive: true });
  symlinkSync(resolve(import.meta.dirname, '../../engine'), join(versions, 'engine'));
  const bin = join(home, '.local/bin');
  mkdirSync(bin, { recursive: true });
  if (process.platform !== 'win32') {
    symlinkSync(`../share/celetis/versions/${revision}/engine/celetis`, join(bin, 'celetis'));
    return;
  }
  writeFileSync(join(data, 'current'), `${revision}\n`);
  writeFileSync(join(bin, 'celetis'), '"$base/.local/share/celetis/versions/$revision/engine/celetis"');
  writeFileSync(
    join(bin, 'celetis.cmd'),
    String.raw`"%CELETIS_HOME%\.local\share\celetis\versions\%revision%\engine\celetis"`,
  );
};

const test = boardTest(async (lab, numbers) => {
  const [first] = numbers as [string];
  installEngine(join(lab.fixture, 'home'));
  const note = join(lab.fixture, 'defer.md');
  writeFileSync(note, 'Wait for the spec.\n');
  await lab.celetis(lab.project, 'issue', first, 'route', 'chore');
  await lab.celetis(lab.project, 'issue', first, 'defer', note);
  return '';
});

const deferredNumber = async (page: Page, board: string): Promise<IssueKey> => {
  const read = (await (await page.request.get(new URL('/api/board', board).href)).json()) as Board;
  const card = read.columns.waiting.find((each) => each.title.includes(titles[0]));
  if (!card?.number) throw new Error(`no waiting card for: ${titles[0]}`);
  return card.number;
};

test('Bring back moves a deferred issue to Idle, and a second press is refused', async ({ page, board }) => {
  await page.goto(board);
  await page.getByRole('button', { name: 'Board', exact: true }).click();
  const number = await deferredNumber(page, board);
  await page.locator('details.wait-fold > summary').click();
  const wait = page.locator('details.wait-fold');
  await wait.getByRole('button', { name: `Bring back #${number}` }).click();
  await expect(wait.getByRole('article', { name: titles[0], exact: true })).toHaveCount(0);
  const idle = page.getByRole('region', { name: 'Idle', exact: true }).getByRole('article', {
    name: titles[0],
    exact: true,
  });
  await expect(idle.getByText(/^Next: /)).toBeVisible();
  await expect(idle.getByRole('button', { name: /^Run / })).toBeVisible();
  const read = (await (await page.request.get(new URL('/api/board', board).href)).json()) as Board;
  const card = Object.values(read.columns)
    .flat()
    .find((each) => each.number === number);
  expect(card).toMatchObject({ rowHold: null });
  const again = await page.request.post(new URL('/api/undefer', board).href, {
    headers: { Origin: new URL(board).origin, 'Content-Type': 'application/json' },
    data: { number },
  });
  expect(again.status()).toBe(409);
  expect(await again.json()).toEqual({ error: `#${number} is not deferred` });
});
