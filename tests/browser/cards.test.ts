import type { Card } from '../../engine/board/types.ts';
import type { Route } from '../../engine/node_modules/@playwright/test/index.js';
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

const unknownFailure = {
  cause: 'unknown',
  label: 'Unknown',
  summary: 'The session stopped before the step was done.',
  detail: 'exit status unknown: Implement task 3',
  fix: null,
  retry: null,
  actions: ['resume', 'fresh'],
} as unknown as NonNullable<Card['failure']>;

test('a card whose press is open has no actions', async ({ page, board }) => {
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(
      card(A, {
        state: 'failed',
        failure: {
          cause: 'unknown',
          label: 'Host error',
          summary: 'The session stopped before the step was done.',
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
  await expect(node.getByRole('button')).toHaveCount(1);
  await expect(node.getByRole('button', { name: 'More actions (m)' })).toHaveCount(1);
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
    summary: 'The session stopped before the step was done.',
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
  await expect(node.getByText('The session stopped before the step was done.', { exact: true })).toBeVisible();
  await expect(node.getByRole('button', { name: /session of #/ })).toHaveCount(0);
});

test('a failed card says that Set aside is pending', async ({ page, board }) => {
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(
      card(A, {
        state: 'failed',
        aside: true,
        failure: {
          cause: 'unknown',
          label: 'Host error',
          summary: 'The session stopped before the step was done.',
          detail: 'It stopped.',
          fix: null,
          retry: null,
          actions: ['resume', 'fresh'],
        } as unknown as NonNullable<Card['failure']>,
      }),
    ),
  );
  await page.route('**/api/aside', () => {});
  await page.goto(board);
  await go(page, 'Board');
  const node = page.locator(`#tp-board [data-key="k-${A}"]`);
  await node.getByRole('button', { name: 'More actions (m)' }).click();
  await page.getByRole('menuitem', { name: /^Set aside/ }).click();
  await expect(node.getByRole('status')).toHaveText('Setting aside');
});

test('a failed card says that an act from its menu is pending', async ({ page, board }) => {
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(card(A, { state: 'failed', failure: unknownFailure })),
  );
  const held: Route[] = [];
  await page.route('**/api/fresh', (route) => {
    held.push(route);
  });
  await page.goto(board);
  await go(page, 'Board');
  const node = page.locator(`#tp-board [data-key="k-${A}"]`);
  const startFresh = async () => {
    await node.getByRole('button', { name: 'More actions (m)' }).click();
    await page.getByRole('menuitem', { name: /^Start fresh/ }).click();
  };
  await startFresh();
  await expect(node.getByRole('status')).toHaveText('Starting');
  await startFresh();
  await nextPoll(page);
  expect(held).toHaveLength(1);
  await expect(node.getByRole('button', { name: /^Resume the/ })).not.toHaveAttribute('aria-disabled', 'true');
  await held[0]?.fulfill({ status: 409, json: { error: 'refused' } });
  await expect(node.getByRole('status', { includeHidden: true })).toHaveText('');
  await expect(node.getByText('refused', { exact: true })).toBeVisible();
});

test('a refused press gives the failure actions back', async ({ page, board }) => {
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(
      card(A, {
        state: 'failed',
        failure: {
          cause: 'unknown',
          label: 'Host error',
          summary: 'The session stopped before the step was done.',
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
  await expect(node.getByRole('button', { name: /session of #/ })).toHaveCount(1);
  await expect(node.getByRole('button', { name: /^Resume the .* session of #/ })).toHaveCount(1);
});

test('Go on a failed card is primary with no failure act or retry, secondary with a waiting retry', async ({
  page,
  board,
}) => {
  const failure = {
    cause: 'broken-session',
    label: 'Broken session',
    summary: 'This session cannot go on.',
    detail: 'It stopped.',
    fix: null,
    retry: null,
    actions: [],
  } as unknown as NonNullable<Card['failure']>;
  const session = { state: 'failed' as const, sessionId: 's-1', agent: 'claude', go: true, run: false };
  await emptyScene(page, board, (next) => {
    next.columns.needs.push(card(A, { ...session, failure }));
    next.columns.needs.push(card(B, { ...session, failure: { ...failure, retry: { index: 1, at: Date.now() } } }));
  });
  await page.goto(board);
  await go(page, 'Board');
  const goOf = (number: typeof A) =>
    page.locator(`#tp-board [data-key="k-${number}"]`).getByRole('button', { name: /^Go to the pane/ });
  await expect(goOf(A)).toHaveClass(/\bbg-primary\b/);
  await expect(goOf(B)).toHaveClass(/\bbg-secondary\b/);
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

test('a failed card shows one sentence and one act', async ({ page, board }, testInfo) => {
  const size = testInfo.project.name === 'phone' ? 44 : 24;
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(card(A, { state: 'failed', step: 'implement', aside: true, failure: unknownFailure })),
  );
  await page.goto(board);
  await go(page, 'Board');
  const node = page.locator(`#tp-board [data-key="k-${A}"]`);
  for (const view of ['Agents', 'Pipeline']) {
    if (view === 'Pipeline') await page.getByRole('tab', { name: 'Pipeline' }).click();
    await expect(node.getByText('The session stopped before the step was done.', { exact: true })).toBeVisible();
    await expect(node).not.toContainText('exit status');
    await expect(node.getByRole('button')).toHaveCount(2);
    const resume = node.getByRole('button', { name: /^Resume the implement session of #/ });
    const more = node.getByRole('button', { name: 'More actions (m)' });
    await expect(resume.getByText('Resume', { exact: true })).toBeVisible();
    await expect(resume).toHaveAttribute('title', /\(Enter\)$/);
    for (const target of [resume, more]) {
      const box = await target.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(size);
      expect(box?.height).toBeGreaterThanOrEqual(size);
    }
    await more.click();
    for (const name of [/^Start fresh/, /^Run again/, /^Set aside/]) {
      await expect(page.getByRole('menuitem', { name }).first()).toBeVisible();
    }
    await page.keyboard.press('Escape');
  }
});

test('Enter on a failed card resumes', async ({ page, board }) => {
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(card(A, { state: 'failed', step: 'implement', failure: unknownFailure })),
  );
  const posted: unknown[] = [];
  await page.route('**/api/continue', (route) => {
    posted.push(route.request().postDataJSON());
    return route.fulfill({ json: {} });
  });
  await page.goto(board);
  await go(page, 'Board');
  await page.locator(`#tp-board [data-key="k-${A}"]`).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => posted.length).toBe(1);
  expect(posted).toEqual([{ number: A, sessionId: null }]);
});

test('Enter on a failed session card resumes and does not go', async ({ page, board }) => {
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(
      card(A, {
        state: 'failed',
        step: 'implement',
        sessionId: 'S1',
        go: true,
        stop: { reason: null },
        failure: unknownFailure,
      }),
    ),
  );
  const requests: { path: string; body: unknown }[] = [];
  await page.route('**/api/continue', (route) => {
    requests.push({ path: 'continue', body: route.request().postDataJSON() });
    return route.fulfill({ json: {} });
  });
  await page.route('**/api/go', (route) => {
    requests.push({ path: 'go', body: route.request().postDataJSON() });
    return route.fulfill({ json: {} });
  });
  await page.goto(board);
  await go(page, 'Board');
  await page.locator(`#tp-board [data-key="k-${A}"]`).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => requests.length).toBe(1);
  expect(requests).toEqual([{ path: 'continue', body: { number: A, sessionId: 'S1' } }]);
  await page.keyboard.press('s');
  const dialog = page.getByRole('alertdialog', { name: `Stop the implement session of #${A}?` });
  await expect(dialog).toBeVisible();
  await page.route('**/api/stop', () => {});
  await dialog.getByRole('button', { name: 'Stop session' }).click();
  await expect(page.locator(`#tp-board [data-key="k-${A}"]`).getByRole('status')).toHaveText('Stopping');
});

test('a waiting retry shows Go', async ({ page, board }) => {
  const failure = {
    ...unknownFailure,
    cause: 'provider-fault',
    label: 'Provider fault',
    summary: 'The model provider stopped the session.',
    retry: { index: 1, at: Date.now() + 60_000 },
    actions: [],
  } as unknown as NonNullable<Card['failure']>;
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(card(A, { state: 'failed', step: 'implement', sessionId: 'S1', go: true, failure })),
  );
  await page.goto(board);
  await go(page, 'Board');
  const node = page.locator(`#tp-board [data-key="k-${A}"]`);
  const goButton = node.getByRole('button', { name: /^Go to the pane of/ });
  await expect(goButton.getByText('Go', { exact: true })).toBeVisible();
  await expect(goButton).toHaveClass(/\bbg-secondary\b/);
  await expect(node.getByRole('button')).toHaveCount(2);
  await expect(node.getByRole('status')).toContainText('Automatic retry 1 of 2 at');
});

test('the details sheet holds the raw detail', async ({ page, board }) => {
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(card(A, { state: 'failed', step: 'implement', failure: unknownFailure })),
  );
  await page.goto(board);
  await go(page, 'Board');
  await page.locator(`#tp-board [data-key="k-${A}"]`).focus();
  await page.keyboard.press(' ');
  const sheet = page.getByRole('dialog', { name: `title of ${A}` });
  await expect(sheet.getByText('exit status unknown: Implement task 3', { exact: true })).toBeVisible();
  await expect(sheet.getByText('Unknown', { exact: true })).toBeVisible();
});

test('a failed card with no failure act has Run again as its one act', async ({ page, board }) => {
  await emptyScene(page, board, (next) =>
    next.columns.needs.push(
      card(A, {
        state: 'failed',
        step: 'implement',
        failure: { ...unknownFailure, actions: [] } as unknown as NonNullable<Card['failure']>,
      }),
    ),
  );
  await page.goto(board);
  await go(page, 'Board');
  const node = page.locator(`#tp-board [data-key="k-${A}"]`);
  const run = node.getByRole('button', { name: /^Run again, #/ });
  await expect(run).toHaveCount(1);
  await expect(run.getByText('Run again', { exact: true })).toBeVisible();
  await expect(run).toHaveClass(/\bbg-secondary\b/);
  await expect(node.getByRole('button')).toHaveCount(2);
  await expect(node.getByRole('button', { name: 'Run with another agent' })).toHaveCount(0);
});

test('a failed card with no run possible shows the disabled Run', async ({ page, board }) => {
  await emptyScene(page, board, (next) => {
    next.noRun = 'no run';
    next.columns.needs.push(
      card(A, {
        state: 'failed',
        step: 'implement',
        run: false,
        failure: { ...unknownFailure, actions: [] } as unknown as NonNullable<Card['failure']>,
      }),
    );
  });
  await page.goto(board);
  await go(page, 'Board');
  const node = page.locator(`#tp-board [data-key="k-${A}"]`);
  const run = node.getByRole('button', { name: /^Run implement, #/ });
  await expect(run).toBeDisabled();
  await expect(run.getByText('Run', { exact: true })).toBeVisible();
  await expect(node.getByRole('button', { name: 'Run with another agent' })).toHaveCount(0);
});
