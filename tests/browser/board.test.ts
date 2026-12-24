import { test as base, expect } from '../../engine/node_modules/@playwright/test/index.js';
import { openLab } from '../lab.ts';

const title = 'show a card on the board';
const intent = `Intent: ${title}`;

const test = base.extend<{ board: string }>({
  board: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright reads the fixtures of a fixture from this pattern
    async ({}, use) => {
      const lab = openLab();
      try {
        await lab.createProject('');
        await lab.createIssue(title);
        const started = await lab.celetis(lab.project, 'daemon', 'start');
        const url = /daemon: board (http:\S+)/.exec(started)?.[1];
        if (!url) throw new Error(`no board URL in: ${started}`);
        await use(url);
        await lab.celetis(lab.project, 'daemon', 'stop');
        const down = await lab.down();
        expect(down.code, down.stdout + down.stderr).toBe(0);
      } finally {
        await lab.close();
      }
    },
    { timeout: 200_000 },
  ],
});

test('the board shows the card of an issue', async ({ page, board, viewport }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto(board);
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Board', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Board', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Agents', exact: true, selected: true })).toBeVisible();
  for (const name of ['Needs you', 'Running', 'Idle'])
    await expect(page.getByRole('region', { name, exact: true })).toBeVisible();
  const card = page
    .getByRole('region', { name: 'Idle', exact: true })
    .getByRole('article', { name: intent, exact: true });
  await expect(card).toBeVisible();
  await expect(card.getByText('Next: triage', { exact: true })).toBeVisible();
  await expect(card.getByText(intent, { exact: true })).toBeVisible();
  expect(await page.evaluate<number>('document.documentElement.scrollWidth')).toBeLessThanOrEqual(viewport?.width ?? 0);
  expect(errors).toEqual([]);
});
