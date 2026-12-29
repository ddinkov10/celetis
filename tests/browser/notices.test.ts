import { expect } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { A, B, card, emptyScene, go, nextPoll, openQueue, queueOf } from './scene.ts';

const status = (phase: string) => ({
  runtime: { revision: 'r'.repeat(12), instance: 'new' },
  update: {
    phase,
    offer: null,
    target: null,
    stage: null,
    completed: [],
    incomplete: [],
    error: null,
    recovery: null,
  },
});

test('a failed retry notice goes with its wait', async ({ page, board }) => {
  let isWaiting = true;
  await emptyScene(page, board, (next) => {
    if (!next.picker) throw new Error('the lab read has no picker');
    next.picker = {
      ...next.picker,
      waits: isWaiting
        ? ([{ waitId: 'w1', number: A, step: 'plan', nextResetAt: null }] as unknown as typeof next.picker.waits)
        : [],
    };
  });
  await page.route('**/api/run', (route) => route.fulfill({ status: 409, json: { error: 'the wait is gone' } }));
  await page.goto(board);
  await go(page, 'Control');
  await page.locator('[data-wait="w1"]').click();
  const notice = page.locator('#agent-picker p:not(.sr-only)', { hasText: `Try again of #${A} failed` });
  await expect(notice).toBeVisible();
  isWaiting = false;
  await nextPoll(page);
  await expect(page.locator('[data-wait="w1"]')).toHaveCount(0);
  await expect(page.locator('#agent-picker p:not(.sr-only)', { hasText: 'Try again of' })).toBeHidden();
});

test('a queue act is closed when the board read fails', async ({ page, board }) => {
  const scene = await emptyScene(page, board, (next) => {
    next.columns.idle.push(card(A), card(B));
    next.queue = queueOf([A, B], 1);
  });
  await page.goto(board);
  await openQueue(page);
  const down = page.locator(`[data-control="down-${A}"]`);
  await expect(down).toHaveAttribute('aria-disabled', 'false');
  scene.isDown = true;
  await nextPoll(page);
  await expect(page.locator('#stale')).toBeVisible();
  await expect(down).toHaveAttribute('aria-disabled', 'true');
});

test('a good status read ends a failed status read', async ({ page, board }) => {
  await emptyScene(page, board, () => {});
  let answer: unknown = status('checking');
  await page.route('**/api/update', (route) =>
    answer === null ? route.fulfill({ status: 500, body: 'no' }) : route.fulfill({ json: answer }),
  );
  await page.goto(board);
  await go(page, 'Control');
  const label = page.locator('#update-open .label');
  await expect(label).toHaveText('Checking');
  await expect(page.locator('#update-value')).toHaveCount(0);
  answer = null;
  await nextPoll(page);
  await expect(label).toHaveText('Update check failed');
  answer = status('current');
  await nextPoll(page);
  await expect(label).toHaveText('Check for updates');
  await expect(page.locator('#update-value')).toHaveText('Up to date');
});

test('a load after the update deadline reads the new daemon', async ({ page, board }) => {
  await emptyScene(page, board, (next) => next.columns.idle.push(card(A)));
  let asks = 0;
  await page.route('**/api/update', (route) => {
    asks += 1;
    return route.fulfill({ json: status('current') });
  });
  await page.addInitScript(
    (pending) => sessionStorage.setItem('celetis:update-pending', pending),
    JSON.stringify({
      kind: 'update',
      target: 'r'.repeat(12),
      instance: 'old',
      recovery: null,
      deadline: 1,
      reloaded: true,
    }),
  );
  await page.goto(board);
  await go(page, 'Board');
  await expect.poll(() => asks).toBeGreaterThan(0);
  await expect(page.locator(`#tp-board [data-key="k-${A}"]`)).toBeAttached();
});

test('a load before the update deadline still waits for the new daemon', async ({ page, board }) => {
  await emptyScene(page, board, () => {});
  await page.route('**/api/update', (route) =>
    route.fulfill({ json: { ...status('current'), runtime: { revision: 'r'.repeat(12), instance: 'old' } } }),
  );
  await page.addInitScript(
    (pending) => sessionStorage.setItem('celetis:update-pending', pending),
    JSON.stringify({
      kind: 'update',
      target: 'r'.repeat(12),
      instance: 'old',
      recovery: null,
      deadline: Date.now() + 60_000,
      reloaded: false,
    }),
  );
  await page.goto(board);
  await go(page, 'Control');
  await expect(page.locator('#update-open .label')).toHaveText('Update in progress');
  await expect(page.locator('#update-value')).toHaveCount(0);
});

test('one issue left in the queue is singular', async ({ page, board }) => {
  let queue = queueOf([A, B], 1);
  await emptyScene(page, board, (next) => {
    next.columns.idle.push(card(A), card(B));
    next.queue = queue;
  });
  await page.goto(board);
  await openQueue(page);
  queue = queueOf([B], 2);
  await nextPoll(page);
  await expect(page.locator('#announce')).toHaveText('1 issue remains in the queue');
});

test('a queue failure with no JSON body names the status', async ({ page, board }) => {
  await emptyScene(page, board, (next) => {
    next.columns.idle.push(card(A), card(B));
    next.queue = queueOf([A, B], 1);
  });
  await page.route('**/api/queue', (route) => route.fulfill({ status: 500, contentType: 'text/plain', body: 'boom' }));
  await page.goto(board);
  await openQueue(page);
  await page.locator(`[data-control="down-${A}"]`).click();
  const notice = page.getByRole('region', { name: 'Notifications' });
  await expect(notice).toContainText('Queue action needs a refresh');
  await expect(notice).toContainText('the server answered 500');
});

test('a queue failure shows the line of the server', async ({ page, board }) => {
  await emptyScene(page, board, (next) => {
    next.columns.idle.push(card(A), card(B));
    next.queue = queueOf([A, B], 1);
  });
  await page.route('**/api/queue', (route) => route.fulfill({ status: 409, json: { error: 'the queue changed' } }));
  await page.goto(board);
  await openQueue(page);
  await page.locator(`[data-control="down-${A}"]`).click();
  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText('the queue changed');
});

test('a failed order save keeps its notice until a new order version', async ({ page, board }) => {
  let version = 'v1';
  await emptyScene(page, board, (next) => {
    if (!next.picker) throw new Error('the lab read has no picker');
    next.picker = {
      ...next.picker,
      order: { schema: 1, order: ['claude', 'codex'], version },
    } as typeof next.picker;
  });
  await page.route('**/api/agent', (route) => route.fulfill({ status: 500, json: { error: 'the order is locked' } }));
  await page.goto(board);
  await go(page, 'Control');
  await page.locator('[aria-label="Agents in priority order"] [aria-haspopup="menu"]').first().click();
  await page.getByRole('menuitem', { name: 'Move down' }).click();
  const notice = page.locator('#agent-picker p:not(.sr-only)', {
    hasText: 'The order was not saved: the order is locked',
  });
  await expect(notice).toBeVisible();
  await nextPoll(page);
  await expect(notice).toBeVisible();
  version = 'v2';
  await nextPoll(page);
  await expect(notice).toBeHidden();
});
