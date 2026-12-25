import type { Board } from '../../engine/board/types.ts';
import type { Page } from '../../engine/node_modules/@playwright/test/index.js';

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
