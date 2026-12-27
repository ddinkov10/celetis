import type { Board } from '../../engine/board/types.ts';
import type { Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { A, B, card, coordinatorView, EPIC, emptyScene, expect, go, landed, nextPoll } from './scene.ts';

test('an issue that the URL opens is read in the Inbox', async ({ page, board }) => {
  await emptyScene(page, board, (next) => next.columns.needs.push(card(A)));
  await page.goto(board);
  const row = page.locator(`#area-home li[data-key="k-${A}"]`);
  await expect(row.getByTitle('Changed since you last looked')).toBeVisible();
  await page.goto('about:blank');
  await page.goto(`${board}#issue=${A}&tab=status`);
  await expect(page.locator('#panel-title')).toBeVisible();
  await go(page, 'Home');
  await expect(row).toBeVisible();
  await expect(row.getByTitle('Changed since you last looked')).toHaveCount(0);
});

test('a chat read that is older than the view stores nothing', async ({ page, board }) => {
  let view = coordinatorView({ sessionId: 'S1', readAt: '2026-12-20T00:00:01Z' });
  await emptyScene(page, board, (next) => {
    next.coordinator = view;
  });
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let reads = 0;
  await page.route('**/api/coordinator*', async (route) => {
    reads += 1;
    if (reads > 1) return;
    await gate;
    await route.fulfill({
      json: {
        view: coordinatorView({ sessionId: 'S1', readAt: '2026-12-20T00:00:02Z' }),
        chat: {
          session: 'S1',
          revision: 'r1',
          entries: [{ kind: 'you', id: 'y1', at: null, text: 'old session text' }],
        },
        dialog: null,
        readAt: '2026-12-20T00:00:02Z',
        error: null,
      },
    });
  });
  await page.goto(board);
  await go(page, 'Coordinator');
  await expect.poll(() => reads).toBe(1);
  view = coordinatorView({ sessionId: 'S2', state: 'starting', readAt: '2026-12-20T00:00:09Z' });
  const polled = page.waitForResponse('**/api/board');
  await nextPoll(page);
  await polled;
  release();
  await page.waitForResponse('**/api/coordinator*');
  await page.clock.fastForward(1_000);
  await expect(page.getByText('old session text')).toHaveCount(0);
});

test('a first board with no history keeps the first-use rule', async ({ page, board }) => {
  const scene = await emptyScene(page, board, (next) => {
    next.history = null;
    next.source.error = 'gh has no network';
    next.columns.running.push(card(A, { sessionId: 'T1', state: 'works', run: false }));
  });
  await page.goto(board);
  await expect(page.locator('#area-home')).toBeVisible();
  await expect.poll(() => page.evaluate('Object.keys(localStorage).some((key) => key.includes("inbox"))')).toBe(true);
  scene.shape = (next) => {
    next.source.error = null;
    next.history = {
      trunk: 'main',
      url: 'http://127.0.0.1',
      head: 'a'.repeat(40),
      entries: [landed(A, '2026-01-01T00:00:00Z')],
    } as Board['history'];
    next.columns.running.push(card(A, { sessionId: 'T1', state: 'works', run: false }));
    next.columns.needs.push(card(B));
  };
  await nextPoll(page);
  await expect(page.locator(`#area-home li[data-key="k-${B}"]`)).toBeVisible();
  await expect.soft(page.locator('#announce')).not.toContainText('is ready to run');
  await page.locator('#area-home').getByRole('tab', { name: /^Done/ }).click();
  await expect(page.locator(`#area-home li[data-key="k-${A}"]`)).toHaveCount(0);
});

test('a new issue after the first history gives a notification', async ({ page, board }) => {
  const history = { trunk: 'main', url: 'http://127.0.0.1', head: 'a'.repeat(40), entries: [] } as Board['history'];
  const scene = await emptyScene(page, board, (next) => {
    next.history = null;
    next.source.error = 'gh has no network';
  });
  await page.goto(board);
  await expect.poll(() => page.evaluate('Object.keys(localStorage).some((key) => key.includes("inbox"))')).toBe(true);
  scene.shape = (next) => {
    next.source.error = null;
    next.history = history;
    next.columns.needs.push(card(B));
  };
  await nextPoll(page);
  await expect(page.locator(`#area-home li[data-key="k-${B}"]`)).toBeVisible();
  scene.shape = (next) => {
    next.source.error = null;
    next.history = history;
    next.columns.needs.push(card(B), card(EPIC));
  };
  await nextPoll(page);
  await expect(page.locator('#announce')).toContainText('is ready to run triage');
});

test('the timer of one refresh does not end the next one', async ({ page, board }) => {
  await emptyScene(page, board, () => {});
  let hold = false;
  await page.route('**/api/refresh', (route) => (hold ? undefined : route.fulfill({ json: { ok: true } })));
  await page.goto(board);
  await go(page, 'Control');
  const refresh = page.locator('#refresh');
  await refresh.click();
  await expect(refresh).toHaveAttribute('data-done', '');
  hold = true;
  await refresh.click();
  await expect(refresh).toHaveAttribute('aria-busy', 'true');
  await page.clock.fastForward(2_500);
  await expect(refresh).toHaveAttribute('aria-busy', 'true', { timeout: 2_000 });
});

test('a page load keeps the stored Inbox', async ({ page, board }) => {
  await emptyScene(page, board, (next) => next.columns.needs.push(card(A), card(B)));
  await page.goto(board);
  await page.getByRole('button', { name: `Done: title of ${A}`, exact: true }).click();
  const row = page.locator(`#area-home li[data-key="k-${A}"]`);
  await expect(row).toHaveCount(0);
  await page.reload();
  await expect(page.locator(`#area-home li[data-key="k-${B}"]`)).toBeVisible();
  await expect(row).toHaveCount(0);
});

const HISTORY = { trunk: 'main', url: 'http://127.0.0.1', head: 'a'.repeat(40), entries: [] } as Board['history'];

const gotItBeforeHistory = async (page: Page, board: string) => {
  const scene = await emptyScene(page, board, (next) => {
    next.history = null;
    next.source.error = 'gh has no network';
    next.columns.needs.push(card(A));
  });
  await page.goto(board);
  await page.locator('#area-home').getByRole('button', { name: 'Got it' }).click();
  scene.shape = (next) => {
    next.source.error = null;
    next.history = HISTORY;
    next.columns.needs.push(card(A), card(B));
  };
  await nextPoll(page);
  await expect(page.locator(`#area-home li[data-key="k-${B}"]`)).toBeVisible();
  return scene;
};

test('Got it before the first history keeps the first-use rule', async ({ page, board }) => {
  await gotItBeforeHistory(page, board);
  await expect(page.locator('#announce')).not.toContainText('is ready to run');
});

test('an undo of Got it after the first history does not start the first use again', async ({ page, board }) => {
  const scene = await gotItBeforeHistory(page, board);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator(`#area-home li[data-key="k-${A}"]`)).toBeVisible();
  scene.shape = (next) => {
    next.source.error = null;
    next.history = HISTORY;
    next.columns.needs.push(card(A), card(B), card(EPIC));
  };
  await nextPoll(page);
  await expect(page.locator('#announce')).toContainText(`#${EPIC} is ready to run triage`);
});
