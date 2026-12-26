import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page } from '../../engine/node_modules/@playwright/test/index.js';
import { boardTest, titles } from './fixture.ts';

const test = boardTest(async (lab, numbers) => {
  const [first, second] = numbers as [string, string];
  const stopped = join(lab.fixture, 'stopped.md');
  writeFileSync(stopped, '1. Restart the runner.\n');
  for (const n of [first, second]) await lab.celetis(lab.project, 'issue', n, 'route', 'chore');
  await lab.celetis(lab.project, 'issue', first, 'stopped', stopped);
  const lane = await lab.celetis(lab.project, 'worktree', second);
  writeFileSync(join(lane, '.git'), 'gitdir: /nowhere\n');
  return lane;
});

const needsYou = (page: Page) => page.getByRole('region', { name: 'Needs you', exact: true });

test('a stop shows the first sentence of its comment, with no list marker', async ({ page, board }) => {
  await page.goto(board);
  await page.getByRole('button', { name: 'Board', exact: true }).click();
  const card = needsYou(page).getByRole('article', { name: `Intent: ${titles[0]}`, exact: true });
  await expect(card.getByText('Restart the runner.', { exact: true })).toBeVisible();
  await expect(card.getByText('1.', { exact: true })).toHaveCount(0);
});

test('an unreadable worktree is a stop of its own, with its path', async ({ page, board, lane }) => {
  await page.goto(board);
  await page.getByRole('button', { name: 'Board', exact: true }).click();
  const card = needsYou(page).getByRole('article', { name: `Intent: ${titles[1]}`, exact: true });
  await expect(card.getByText('cannot read the working tree', { exact: true })).toBeVisible();
  await expect(card).toContainText(lane);
  await expect(
    page
      .getByRole('region', { name: 'Idle', exact: true })
      .getByRole('article', { name: `Intent: ${titles[1]}`, exact: true }),
  ).toHaveCount(0);
});
