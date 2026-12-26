import type { Board } from '../../engine/board/types.ts';
import { expect, type Locator, type Page } from '../../engine/node_modules/@playwright/test/index.js';

export async function arrange(page: Page, shape: (board: Board) => Board): Promise<{ errors: string[] }> {
  await page.route('**/api/board', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: shape((await response.json()) as Board) });
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return { errors };
}

export async function tabTo(page: Page, control: Locator) {
  await expect(control).toBeVisible();
  for (let at = 0; at < 60; at++) {
    if (await control.evaluate((element) => element === element.ownerDocument.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab does not reach ${control}`);
}
