import type { Board } from '../../engine/board/types.ts';
import { expect, type Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { arrange } from './scene.ts';

const week = (landed: number, medianDays: number | null) => ({ landed, medianDays });
const windows = [
  week(10, 3),
  week(12, null),
  week(14, 3),
  week(16, 3),
  week(18, 3),
  week(20, 3),
  week(55, 3.4),
  week(31, 2.1),
];

async function open(page: Page, board: string, delivery: Board['trends']['delivery']) {
  const { errors } = await arrange(page, (read) => ({ ...read, trends: { ...read.trends, delivery } }));
  await page.goto(board);
  await page.getByRole('button', { name: 'Throughput' }).filter({ visible: true }).click();
  return errors;
}

const tiles = (page: Page) => page.locator('#area-throughput [role="group"]');

test('a tile shows the change, the two weeks, and the history', async ({ page, board }, info) => {
  const errors = await open(page, board, { windows, error: null, readAt: null });
  const landed = tiles(page).first();
  const lead = landed.getByText('24 fewer', { exact: true });
  await expect(lead).toBeVisible();
  await expect(lead).toHaveCSS('font-size', '28px');
  await expect(landed.getByText('than the 7 days before', { exact: true })).toBeVisible();
  await expect(landed.locator('dd')).toHaveText(['31', '55']);
  for (const value of await landed.locator('dd').all()) await expect(value).toBeVisible();
  const bars = landed.locator('[aria-hidden="true"] > i');
  await expect(bars).toHaveCount(8);
  expect((await bars.first().locator('..').boundingBox())?.height).toBe(64);
  await expect(landed.getByRole('listitem')).toHaveText(windows.map((each) => `${each.landed} landed`));
  const median = tiles(page).nth(1);
  await expect(median.getByRole('listitem').nth(1)).toHaveText('no landing');
  const flat = await median.locator('[aria-hidden="true"] > i').nth(1).boundingBox();
  expect(flat?.height).toBe(2);
  const [a, b] = await Promise.all([landed.boundingBox(), median.boundingBox()]);
  if (!a || !b) throw new Error('a tile has no box');
  if (info.project.name === 'desktop') {
    expect(b.y).toBe(a.y);
    expect(b.x - (a.x + a.width)).toBe(16);
  } else {
    expect(b.x).toBe(a.x);
    expect(b.y - (a.y + a.height)).toBe(16);
  }
  expect(await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true);
  await page.screenshot({ path: info.outputPath('throughput.png') });
  expect(errors).toEqual([]);
});

test('the parts of the two tiles keep their order and their place', async ({ page, board }, info) => {
  const quiet = [...Array.from({ length: 6 }, () => week(20, null)), week(0, null), week(0, null)];
  const errors = await open(page, board, { windows: quiet, error: null, readAt: null });
  const parts = ['h3 + div', 'dl', 'dl + div'];
  const box = async (at: number, part: string) => {
    const found = await tiles(page).nth(at).locator(part).boundingBox();
    if (!found) throw new Error(`no box: tile ${at} ${part}`);
    return found;
  };
  for (const at of [0, 1]) {
    let above = -Infinity;
    for (const part of parts) {
      const { y } = await box(at, part);
      expect(y).toBeGreaterThan(above);
      above = y;
    }
  }
  if (info.project.name === 'desktop') {
    for (const part of parts) expect((await box(1, part)).y).toBe((await box(0, part)).y);
  } else {
    const [first, second] = [await tiles(page).nth(0).boundingBox(), await tiles(page).nth(1).boundingBox()];
    if (!first || !second) throw new Error('a tile has no box');
    expect(second.y - (first.y + first.height)).toBe(16);
  }
  expect(errors).toEqual([]);
});

test('a tile with no data has no bars', async ({ page, board }) => {
  await open(page, board, { windows: null, error: 'boom', readAt: null });
  const landed = tiles(page).first();
  await expect(page.locator('#area-throughput').getByRole('status')).toHaveText('Cannot read the history: boom');
  await expect(landed.locator('dd')).toHaveText(['–', '–']);
  await expect(landed.locator('i')).toHaveCount(0);
  await expect(landed.getByRole('listitem')).toHaveCount(0);
});
