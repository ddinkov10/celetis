import { chromium } from '../engine/node_modules/@playwright/test/index.mjs';

const [url, out] = process.argv.slice(2);
const browser = await chromium.launch();
for (const [width, height] of [[1440, 900], [375, 812]])
  for (const key of [0, 1]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: 'dark' });
    const page = await context.newPage();
    await page.goto(url + '/?v=' + key);
    await page.waitForTimeout(2500);
    await page.getByRole('button', { name: /^Board/ }).or(page.getByRole('link', { name: /^Board/ })).first().click();
    await page.waitForTimeout(700);
    await page.locator('.proto-picker').evaluate((element) => {
      element.style.display = 'none';
    });
    await page.screenshot({ path: out + '/' + key + '-' + width + 'x' + height + '.png' });
    await context.close();
  }
await browser.close();
