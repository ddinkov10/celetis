import type { Card } from '../../engine/board/types.ts';
import { test } from './fixture.ts';
import { A, B, card, coordinatorView, EPIC, emptyScene, expect, go, nextPoll } from './scene.ts';

test('an override of a failed step does not say that the step made no progress', async ({ page, board }) => {
  await emptyScene(page, board, (next) => next.columns.needs.push(card(A, { state: 'failed' })));
  await page.goto(board);
  await go(page, 'Board');
  await page.locator(`[data-key="k-${A}"]`).getByRole('button', { name: 'Run with another agent' }).click();
  const entry = page.getByRole('menuitem', { name: /Codex/ }).first();
  await expect(entry).toBeVisible();
  expect(await entry.getAttribute('title')).toBe('Start the triage step again');
});

test('the bottom bar shows the unseen dot of the coordinator', async ({ page, board }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'the bottom bar is of the phone width');
  await emptyScene(page, board, (next) => {
    next.coordinator = coordinatorView({ state: 'turn-ended' });
  });
  await page.goto(board);
  const item = page.locator('#pb-coordinator');
  await expect(item).toHaveAttribute('data-new', '');
  await expect(item.locator('i[class*="shadow-"]')).toHaveCount(1);
  await expect(item.locator('i[class*="shadow-"]')).toBeVisible();
});

test('a card whose press is open has no actions', async ({ page, board }) => {
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(
      card(A, {
        state: 'failed',
        failure: {
          cause: 'unknown',
          label: 'Host error',
          detail: 'It stopped.',
          fix: null,
          retry: null,
          actions: ['resume', 'fresh'],
        } as unknown as NonNullable<Card['failure']>,
      }),
    ),
  );
  await page.route('**/api/run', () => {});
  await page.goto(board);
  await go(page, 'Board');
  const node = page.locator(`#tp-board [data-key="k-${A}"]`);
  const again = node.getByRole('button', { name: /Run again/ });
  if (await again.count()) await again.click();
  else {
    await node.getByRole('button', { name: 'More actions (m)' }).click();
    await page
      .getByRole('menuitem', { name: /^Run again/ })
      .first()
      .click();
  }
  await expect(node).toHaveAttribute('data-state', 'starts');
  await expect(node.getByRole('button', { name: /session of #/ })).toHaveCount(0);
});

test('v from Home opens the Pipeline view that is not on screen', async ({ page, board }) => {
  await emptyScene(page, board, (next) => next.columns.idle.push(card(A)));
  await page.goto(board);
  await go(page, 'Board');
  await page.getByRole('tab', { name: 'Pipeline' }).click();
  await go(page, 'Home');
  await page.keyboard.press('v');
  await expect(page.locator('#work')).toHaveAttribute('data-area', 'board');
  await expect(page.getByRole('tab', { name: 'Pipeline' })).toHaveAttribute('aria-selected', 'true');
});

test('Board focuses the first card that the count holds', async ({ page, board }) => {
  await emptyScene(page, board, (next) => next.columns.needs.push(card(A), card(B)));
  await page.goto(board);
  await page.getByRole('button', { name: `Done: title of ${A}`, exact: true }).click();
  await go(page, 'Board');
  await expect.poll(() => page.evaluate('document.activeElement?.dataset.key ?? null')).toBe(`k-${B}`);
});

test('a domain filter gives the focus to a card that the filter shows', async ({ page, board }) => {
  await emptyScene(page, board, (next) => {
    next.domains = ['x', 'y'];
    next.columns.needs.push(card(A, { domains: ['x'] }), card(B, { domains: ['y'] }));
  });
  await page.goto(board);
  await go(page, 'Board');
  await page.locator('#domain-trigger').click();
  await page.getByRole('checkbox', { name: /^y\b/ }).check();
  await page.keyboard.press('Escape');
  await go(page, 'Home');
  await go(page, 'Board');
  await expect.poll(() => page.evaluate('document.activeElement?.dataset.key ?? null')).toBe(`k-${B}`);
});

test('no Go to epic without an epic row', async ({ page, board }) => {
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(card(A, { epic: { number: EPIC, title: 'the epic' } as Card['epic'] })),
  );
  await page.goto(board);
  await go(page, 'Board');
  await expect(page.locator(`#tp-board [data-key="k-${A}"]`)).toBeAttached();
  await page.keyboard.press('/');
  await page.getByRole('combobox').fill(`#${EPIC}`);
  await expect(page.getByText('No card or command matches.')).toBeVisible();
});

test('a failure of a card whose press is open shows no session actions', async ({ page, board }) => {
  const failure = {
    cause: 'unknown',
    label: 'Host error',
    detail: 'It stopped.',
    fix: null,
    retry: null,
    actions: ['resume', 'fresh'],
  } as unknown as NonNullable<Card['failure']>;
  const scene = await emptyScene(page, board, (next) => next.columns.needs.push(card(A, { state: 'failed', failure })));
  await page.route('**/api/run', () => {});
  await page.goto(board);
  await go(page, 'Board');
  const node = page.locator(`#tp-board [data-key="k-${A}"]`);
  const again = node.getByRole('button', { name: /Run again/ });
  if (await again.count()) await again.click();
  else {
    await node.getByRole('button', { name: 'More actions (m)' }).click();
    await page
      .getByRole('menuitem', { name: /^Run again/ })
      .first()
      .click();
  }
  scene.shape = (next) => next.columns.needs.push(card(A, { state: 'failed', step: 'plan', failure }));
  await nextPoll(page);
  await expect(node.getByText('Host error', { exact: true })).toBeVisible();
  await expect(node.getByRole('button', { name: /session of #/ })).toHaveCount(0);
});

test('a refused press gives the failure actions back', async ({ page, board }) => {
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(
      card(A, {
        state: 'failed',
        failure: {
          cause: 'unknown',
          label: 'Host error',
          detail: 'It stopped.',
          fix: null,
          retry: null,
          actions: ['resume', 'fresh'],
        } as unknown as NonNullable<Card['failure']>,
      }),
    ),
  );
  await page.route('**/api/run', (route) => route.fulfill({ status: 409, json: { error: 'refused' } }));
  await page.goto(board);
  await go(page, 'Board');
  const node = page.locator(`#tp-board [data-key="k-${A}"]`);
  const again = node.getByRole('button', { name: /Run again/ });
  if (await again.count()) await again.click();
  else {
    await node.getByRole('button', { name: 'More actions (m)' }).click();
    await page
      .getByRole('menuitem', { name: /^Run again/ })
      .first()
      .click();
  }
  await nextPoll(page);
  await expect(node.getByRole('button', { name: /session of #/ })).toHaveCount(2);
});

test('a held card whose lane branch moved lets the daemon check the press', async ({ page, board }) => {
  const [head, tip, patch] = ['a', 'b', 'c'].map((digit) => digit.repeat(40)) as [string, string, string];
  const held = { state: 'held' as const, head, patch, subject: 'fix: a change' };
  await emptyScene(page, board, (next) => {
    next.columns.needs.push(card(A, { state: 'held', held: { ...held, tip } }));
    next.columns.needs.push(card(B, { state: 'held', held: { ...held, tip: null } }));
  });
  const refusal = `press: the change of #${A} differs from the card; run the named command`;
  const pressed: unknown[] = [];
  await page.route('**/api/held/land', (route) => {
    pressed.push(route.request().postDataJSON());
    return route.fulfill({ status: 409, json: { error: refusal } });
  });
  await page.goto(board);
  await go(page, 'Board');
  const moved = page.locator(`#tp-board [data-key="k-${A}"]`);
  await expect(moved).toContainText(`git diff ${head}..${tip}`);
  const land = moved.getByRole('button', { name: 'Land', exact: true });
  await expect(land).toHaveAccessibleDescription(/The lane branch moved from head/);
  await land.click();
  await expect(moved).toContainText(refusal);
  expect(pressed).toEqual([{ number: A, head, patch }]);
  await expect(
    page.locator(`#tp-board [data-key="k-${B}"]`).getByRole('button', { name: 'Land', exact: true }),
  ).toHaveAttribute('aria-disabled', 'true');
});
