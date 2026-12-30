// PROTOTYPE of #573, throwaway: bun engine/board/page/prototype/capture.ts <dev url> <out folder>
import { chromium } from '../../../node_modules/@playwright/test/index.mjs';

const [url, out] = process.argv.slice(2);
const browser = await chromium.launch();
const errors: string[] = [];
const NAMES = ['r2-0', 'r2-1', 'r2-2', 'r2-3'];
for (const theme of ['dark', 'light'] as const)
  for (const v of [0, 1, 2, 3]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: theme });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(`${v}: ${error}`));
    page.on('console', (message) => message.type() === 'error' && errors.push(`${v}: ${message.text()}`));
    await page.route('**/api/board', async (route) => {
      const response = await route.fetch();
      const board = await response.json();
      board.columns.human = [];
      await route.fulfill({ response, json: board });
    });
    await page.goto(`${url}/?v=${v}`);
    await page.locator('.proto-picker').waitFor();
    await page.waitForTimeout(2500);
    const shot = async (name: string) => {
      await page.locator('.proto-picker').evaluate((element) => {
        (element as HTMLElement).style.display = 'none';
      });
      await page.mouse.move(5, 895);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/${name}${theme === 'light' ? '-light' : ''}-1440x900.png` });
    };
    await shot(`${NAMES[v]}-closed`);
    if (v > 0) {
      await page.getByRole('button', { name: /^(Waits for )?Maria/ }).click();
      await page.waitForTimeout(400);
      await shot(NAMES[v] ?? '');
    }
    if (v === 3) {
      await page.getByRole('button', { name: /^In work/ }).click();
      await page.waitForTimeout(400);
      await shot('r2-3-work');
      console.log('overflow', await page.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    }
    if (v === 2) {
      await page.locator('[data-area="board"]').first().click();
      await page.waitForTimeout(800);
      await shot('r2-board');
    }
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await context.close();
  }
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${url}/?v=3`);
  await page.locator('.proto-picker').waitFor();
  await page.waitForTimeout(2000);
  for (const key of ['1', '0', '2', 'ArrowRight']) {
    await page.keyboard.press(key);
    console.log(key, await page.evaluate(() => document.querySelector('.proto-picker [data-active]')?.textContent));
  }
  for (const name of [/^Waits for Maria/, /^In work/]) {
    let found: unknown = 'not reached';
    for (let n = 0; n < 80; n++) {
      await page.keyboard.press('Tab');
      const at = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement;
        return [element.textContent ?? '', getComputedStyle(element).outlineStyle, element.getAttribute('aria-expanded')];
      });
      if (name.test(String(at[0]))) {
        found = at;
        break;
      }
    }
    console.log(found);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
  }
  console.log('open', await page.getByText('Return the opening hours of each shop').isVisible());
}
await browser.close();
console.log(errors.length ? [...new Set(errors)].join('\n') : 'no console error');
