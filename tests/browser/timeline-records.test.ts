import { join } from 'node:path';
import type { Locator, Page } from '../../engine/node_modules/@playwright/test/index.js';
import { writeAttempts } from './attempts.ts';
import { boardTest, titles } from './fixture.ts';
import { expect } from './scene.ts';

const test = boardTest(async (lab, numbers) => {
  await writeAttempts(join(lab.project, '.git'), numbers, Date.now());
  return '';
});

const chartOf = (page: Page) => page.getByRole('region', { name: 'What ran when' });
const rowOf = (chart: Locator, title: string) => chart.locator('[data-key]').filter({ hasText: title });
const nameOf = (row: Locator) => row.getByRole('button');
const costOf = (row: Locator) => row.locator('[data-cost]');
const steps = (sheet: Locator) => sheet.getByRole('list', { name: 'Steps' }).getByRole('button');
const total = (sheet: Locator, name: string) =>
  sheet.locator('dl div', { has: sheet.page().getByText(name, { exact: true }) }).locator('dd');

async function openChart(page: Page, board: string) {
  await page.goto(board);
  await page.getByRole('button', { name: 'Throughput' }).filter({ visible: true }).click();
  const chart = chartOf(page);
  await expect(chart).toBeVisible();
  await expect(rowOf(chart, titles[0])).toHaveCount(1, { timeout: 60_000 });
  await expect(rowOf(chart, titles[1])).toHaveCount(1);
  return chart;
}

async function openTimeline(page: Page, board: string, title: string) {
  const chart = await openChart(page, board);
  await nameOf(rowOf(chart, title)).click();
  const sheet = page.locator('#panel');
  await expect(sheet.getByRole('tab', { name: 'Timeline' })).toHaveAttribute('aria-selected', 'true');
  return { chart, sheet };
}

test('the chart shows the records of each issue', async ({ page, board }) => {
  const chart = await openChart(page, board);
  await expect(chart.locator('[data-key]')).toHaveCount(2);
  const first = rowOf(chart, titles[0]);
  const second = rowOf(chart, titles[1]);
  await expect(costOf(first)).toHaveText('$10.90');
  await expect(costOf(second)).toHaveText('$0.95 in part');
  await expect(chart.getByText(/2 issues · \$11\.85 in part$/)).toBeVisible();
});

test('the tab shows the steps of one issue after its session file is gone', async ({ page, board }) => {
  const { sheet } = await openTimeline(page, board, titles[0]);
  await expect(steps(sheet)).toHaveCount(4);
  const expected = [
    ['specify', '35m', '$3.20'],
    ['plan', '30m', '$1.45'],
    ['implement', '40m', '$4.10'],
    ['implement, resumed', '50m', '$5.35'],
  ] as const;
  for (const [at, [name, time, cost]] of expected.entries()) {
    await expect(steps(sheet).nth(at).getByText(name, { exact: true })).toBeVisible();
    await expect(steps(sheet).nth(at).getByText(time, { exact: true })).toBeVisible();
    await expect(steps(sheet).nth(at).getByText(cost, { exact: true })).toBeVisible();
  }
  await expect(total(sheet, 'Agent work')).toHaveText('2h 35m');
  await expect(total(sheet, 'Cost')).toHaveText('$14.10');
  await expect(total(sheet, 'Waited for you')).toHaveText('35m');
  await steps(sheet).nth(0).click();
  const children = sheet.getByRole('list', { name: 'Child agents of specify' }).getByRole('listitem');
  await expect(children).toHaveCount(2);
  await expect(children.getByText('read the board', { exact: true })).toBeVisible();
  await expect(children.getByText('read the tests', { exact: true })).toBeVisible();
});

test('an attempt with no end shows end not recorded', async ({ page, board }) => {
  const { sheet } = await openTimeline(page, board, titles[1]);
  await expect(steps(sheet)).toHaveCount(4);
  await expect(sheet.getByText('end not recorded', { exact: true })).toBeVisible();
  await expect(total(sheet, 'Agent work')).toHaveText('55m');
  await expect(total(sheet, 'Cost')).toHaveText('$0.95 in part');
  await expect(total(sheet, 'Waited for you')).toHaveText('none in part');
});

test('a record of an earlier release shows its time and a dash', async ({ page, board }) => {
  const { sheet } = await openTimeline(page, board, titles[1]);
  const release = steps(sheet).nth(1);
  await expect(release.getByText('20m', { exact: true })).toBeVisible();
  await expect(release.locator('span').filter({ hasText: /^–$/ })).toBeVisible();
});
