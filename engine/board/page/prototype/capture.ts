// PROTOTYPE of #573, throwaway: bun engine/board/page/prototype/capture.ts <dev url> <out folder>
import { chromium } from '../../../node_modules/@playwright/test/index.mjs';

const [url, out] = process.argv.slice(2);
const browser = await chromium.launch();
const errors: string[] = [];
const NAMES = ['today', 'by-person', 'one-table', 'on-home'];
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
    const shot = async (suffix: string) => {
      await page.locator('.proto-picker').evaluate((element) => {
        (element as HTMLElement).style.display = 'none';
      });
      await page.screenshot({ path: `${out}/${NAMES[v]}${suffix}${theme === 'light' ? '-light' : ''}-1440x900.png` });
    };
    await shot('-closed');
    if (v === 3) await page.getByRole('button', { name: /^Maria/ }).click();
    else await page.locator('.wait-fold summary').first().click();
    await page.waitForTimeout(600);
    if (v !== 3) await page.locator('.wait-fold').first().evaluate((element) => element.scrollIntoView({ block: 'start' }));
    await page.mouse.move(5, 895);
    await page.waitForTimeout(300);
    await shot('');
    await context.close();
  }
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${url}/?v=1`);
  await page.locator('.proto-picker').waitFor();
  await page.waitForTimeout(2000);
  const at = () => page.evaluate(() => [new URL(location.href).searchParams.get('v'), document.querySelector('.proto-picker [data-active]')?.textContent, document.activeElement?.tagName].join(' '));
  for (const key of ['3', '0', '2', 'ArrowRight', 'ArrowRight', 'ArrowLeft', '1']) {
    await page.keyboard.press(key);
    console.log(key, await at());
  }
  const tabTo = async (name: RegExp) => {
    for (let n = 0; n < 80; n++) {
      await page.keyboard.press('Tab');
      const found = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement;
        return [element.textContent ?? '', getComputedStyle(element).outlineStyle, getComputedStyle(element).outlineWidth, Math.round(element.getBoundingClientRect().height)];
      });
      if (name.test(String(found[0]))) return found;
    }
    return 'not reached';
  };
  console.log('fold', await tabTo(/^Waiting/));
  await page.keyboard.press('Enter');
  console.log('open', await page.locator('.wait-fold').first().getAttribute('open'));
  console.log('link', await tabTo(/^Open work item/));
  await page.keyboard.press('3');
  await page.waitForTimeout(300);
  console.log('person', await tabTo(/^Maria/));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  console.log('rows', await page.getByText('Which columns do you need').isVisible());
  console.log('overflow', await page.evaluate(() => document.documentElement.scrollWidth > innerWidth));
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'no console error');
