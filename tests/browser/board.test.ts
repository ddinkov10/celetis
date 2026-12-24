import { expect } from '../../engine/node_modules/@playwright/test/index.js';
import { test, titles } from './fixture.ts';

const title = titles[0];
const intent = `Intent: ${title}`;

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
