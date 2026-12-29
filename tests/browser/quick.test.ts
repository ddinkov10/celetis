import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from '../../engine/node_modules/@playwright/test/index.js';
import { boardTest, titles } from './fixture.ts';

const BOLT = 'path[d="M8.75 2 3 9.1h4.6L7.25 14 13 6.9H8.4Z"]';
const GATE = /^auto( off)?$/;

const test = boardTest(
  async (lab, numbers) => {
    appendFileSync(
      join(lab.project, '.celetis.yaml'),
      'gates:\n  chore: auto\nautoLanes: [triage, feature, bug, chore, hotfix]\n',
    );
    const [quick, chore] = numbers as [string, string];
    await lab.celetis(lab.project, 'issue', quick, 'route', 'quick');
    await lab.celetis(lab.project, 'issue', chore, 'route', 'chore');
    return 'quick';
  },
  (lab) => lab.celetis(lab.project, 'daemon', 'auto', 'on'),
);

test('a quick card waits for your Run and its details name the lane', async ({ page, board }, testInfo) => {
  const width = testInfo.project.name === 'phone' ? 375 : 1440;
  expect(page.viewportSize()?.width).toBe(width);
  await page.goto(board);
  await page.getByRole('button', { name: 'Board', exact: true }).click();
  const card = page.getByRole('article', { name: titles[0], exact: true });
  await expect(card.getByText('Next: quick, waits for your Run', { exact: true })).toBeVisible();
  await expect(card.locator(BOLT)).toHaveCount(0);
  await expect(card.getByText(GATE)).toHaveCount(0);
  const chore = page.getByRole('article', { name: titles[1], exact: true });
  await expect(chore.getByText('Next: chore', { exact: true })).toBeVisible();
  await expect(chore.locator(BOLT)).toHaveCount(0);
  await expect(chore.getByText(GATE)).toHaveCount(0);
  await card.focus();
  await page.keyboard.press('Space');
  await expect(
    page
      .getByRole('dialog')
      .getByRole('definition')
      .filter({ hasText: /^quick$/ }),
  ).toBeVisible();
});
