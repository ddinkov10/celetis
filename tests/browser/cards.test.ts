import type { Card, CardPatch } from '../../engine/board/types.ts';
import { rowHoldOf } from '../../engine/lib/resolver/hold.ts';
import type { Next } from '../../engine/lib/resolver/lines.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import type { Blocker } from '../../engine/lib/tracker/tracker.ts';
import type { Locator, Page, Route } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { A, B, card, coordinatorView, EPIC, emptyScene, expect, go, nextPoll } from './scene.ts';

test('an override of a failed step does not say that the step made no progress', async ({ page, board }) => {
  await emptyScene(page, board, (next) => next.columns.needs.push(card(A, { state: 'failed' })));
  await page.goto(board);
  await go(page, 'Board');
  await page.locator(`[data-key="k-${A}"]`).getByRole('button', { name: 'More actions (m)' }).click();
  const entry = page.getByRole('menuitem', { name: /Codex/ }).first();
  await expect(entry).toBeVisible();
  expect(await entry.getAttribute('title')).toBe('Start the triage step again');
});

test('the bottom bar shows the unseen dot of the coordinator', { tag: '@phone' }, async ({ page, board }) => {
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

test('a press on the title of a card opens its details', async ({ page, board }) => {
  await emptyScene(page, board, (next) => {
    next.columns.needs.push(card(A, { url: 'http://127.0.0.1/issue' }));
    next.columns.idle.push(card(B, { url: null }), card(EPIC, { title: '' }));
  });
  const popups: Page[] = [];
  page.context().on('page', (popup) => popups.push(popup));
  await page.goto(board);
  await go(page, 'Board');
  const dialog = (key: IssueKey) => page.getByRole('dialog', { name: `title of ${key}` });
  for (const tab of ['#tab-agents', '#tab-pipeline']) {
    await page.locator(tab).click();
    for (const key of [A, B]) {
      const title = page
        .locator(`#tp-board [data-key="k-${key}"]`)
        .getByRole('button', { name: `title of ${key}`, exact: true });
      await expect(title).toHaveText(`title of ${key}`);
      await title.click();
      await expect(dialog(key)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog(key)).toBeHidden();
      await title.focus();
      await page.keyboard.press('Enter');
      await expect(dialog(key)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog(key)).toBeHidden();
    }
  }
  await page
    .locator(`#tp-board [data-key="k-${EPIC}"]`)
    .getByRole('button', { name: `Issue #${EPIC}` })
    .click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(popups).toHaveLength(0);
});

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
  await expect(node.getByRole('button')).toHaveCount(2);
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
  await expect(page.getByText('No card or command matches', { exact: true })).toBeVisible();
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
  const session = { state: 'failed', sessionId: 's-1', agent: 'claude', go: true, run: false } satisfies CardPatch;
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

const held = (decision: Next, blockers: Blocker[] = []) => {
  const found = rowHoldOf(A as IssueKey, decision, [], blockers.length ? { kind: 'read', blockers } : { kind: 'none' });
  if (!found) throw new Error('no hold');
  return { state: 'blocked', reason: found.rowHold.text, run: false, assist: true, ...found } as const;
};
const deferred = () => held({ kind: 'stop', reason: 'deferred' });
const url = 'http://127.0.0.1/issue';
const resume = { act: `celetis --agent <host> run resume ${A}`, actKind: 'resume' } as const;

const withCard = async (page: Page, board: string, patch: CardPatch, column: 'needs' | 'waiting' = 'needs') => {
  await page.addInitScript(`
    window.copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (text) => { window.copied.push(text); return Promise.resolve(); } },
    });
  `);
  await emptyScene(page, board, (next) => next.columns[column].push(card(A, patch)));
  await page.goto(board);
  await go(page, 'Board');
  if (column === 'waiting') await page.locator('details.wait-fold > summary').click();
  return page.locator(`#tp-board [data-key="k-${A}"]`);
};
const copied = (page: Page) => page.evaluate('window.copied');

test('a deferred card brings the issue back and shows no command', async ({ page, board }) => {
  const node = await withCard(page, board, deferred(), 'waiting');
  const back = node.getByRole('button', { name: `Bring back #${A}` });
  await expect(back).toHaveText('Bring back');
  await expect(back).toHaveAttribute(
    'title',
    'Remove the deferral. The issue gets its former state, and in auto mode its next step can start by itself.',
  );
  await expect(node).not.toContainText('celetis --agent');
  await node.getByRole('button', { name: 'More actions (m)' }).click();
  await expect(page.getByRole('menuitem', { name: /^Open agent/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await node.focus();
  await page.keyboard.press('Space');
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('button', { name: `Bring back #${A}` })).toBeVisible();
  await expect(sheet).not.toContainText('celetis --agent');
});

test('Enter two times on a deferred card sends one request', async ({ page, board }) => {
  const sent: unknown[] = [];
  await page.route('**/api/undefer', (route) => void sent.push(route.request().postDataJSON()));
  const node = await withCard(page, board, deferred(), 'waiting');
  await node.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect.poll(() => sent).toEqual([{ number: A }]);
  await nextPoll(page);
  expect(sent).toHaveLength(1);
});

test('a refused Bring back shows the line of the server', async ({ page, board }) => {
  await page.route('**/api/undefer', (route) =>
    route.fulfill({ status: 409, json: { error: `#${A} is not deferred` } }),
  );
  const node = await withCard(page, board, deferred(), 'waiting');
  await node.getByRole('button', { name: `Bring back #${A}` }).click();
  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText(`#${A} is not deferred`);
});

test('Bring back stays enabled when no run can start', async ({ page, board }) => {
  await emptyScene(page, board, (next) => {
    next.noRun = 'No run can start.';
    next.columns.waiting.push(card(A, { ...deferred(), assist: false }));
  });
  await page.goto(board);
  await go(page, 'Board');
  await page.locator('details.wait-fold > summary').click();
  await expect(page.getByRole('button', { name: `Bring back #${A}` })).toBeEnabled();
});

for (const state of ['set-aside', 'no-progress'] as const) {
  test(`a ${state} card resumes and shows no command to copy`, async ({ page, board }) => {
    const node = await withCard(page, board, { state, ...resume });
    await expect(node.getByRole('button', { name: /^Resume/ })).toBeVisible();
    await expect(node).not.toContainText('run resume');
    await node.focus();
    await page.keyboard.press('c');
    expect(await copied(page)).toEqual([]);
    await page.keyboard.press('Space');
    const sheet = page.getByRole('dialog');
    await expect(sheet.getByRole('button', { name: /^Resume/ })).toBeVisible();
    await expect(sheet).not.toContainText('run resume');
    await page.keyboard.press('Escape');
    await node.getByRole('button', { name: 'More actions (m)' }).click();
    await expect(page.getByRole('menuitem', { name: /^Resume/ })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /Copy the/ })).toHaveCount(0);
  });
}

test('a dirty-tree card keeps its path and copies it', async ({ page, board }) => {
  const path = '/tmp/lanes/fix-a';
  const node = await withCard(page, board, { state: 'dirty-tree', act: path, actKind: 'path' });
  await expect(node.locator(`code[title="${path}"]`)).toBeVisible();
  await expect(node.getByRole('button', { name: 'Copy the path' })).toBeVisible();
  await node.focus();
  await page.keyboard.press('c');
  await expect.poll(() => copied(page)).toEqual([path]);
});

test('a card that waits for a blocker has no main button, and Enter opens its details', async ({ page, board }) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') sent.push(request.url());
  });
  const node = await withCard(
    page,
    board,
    {
      ...held({ kind: 'stop', reason: 'ready-for-human', variant: 'your-step' } as Next, [
        { ref: '#12', key: null, title: 'the blocker', url: 'http://127.0.0.1/issue', state: 'open' },
      ]),
      url,
    },
    'waiting',
  );
  await expect(node.getByRole('button', { name: /^Open (agent|issue)/ })).toHaveCount(0);
  await node.focus();
  if ((page.viewportSize()?.width ?? 0) > 700) {
    await expect(page.locator('#hints')).toContainText(/Enter\s*Details/);
  }
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(sent).toEqual([]);
});

const onBoard = async (page: Page, board: string, shape: Parameters<typeof emptyScene>[2]) => {
  await emptyScene(page, board, shape);
  await page.goto(board);
  await go(page, 'Board');
  return (key: IssueKey) => page.locator(`#tp-board [data-key="k-${key}"]`);
};
const effort = {
  model: 'sonnet',
  level: 'high',
  source: { model: 'pinned', level: 'pinned' },
  decision: null,
} as const;

test('a running card shows the title, the facts line, and two buttons', async ({ page, board }) => {
  const cardOf = await onBoard(page, board, (next) =>
    next.columns.running.push(
      card(A, {
        state: 'works',
        step: 'implement',
        sessionId: 'S1',
        agent: 'claude',
        go: true,
        stop: { reason: null },
        effort,
        diff: { files: 2, added: 12, removed: 3 },
      }),
    ),
  );
  const node = cardOf(A);
  await expect(node).toHaveText(new RegExp(`title of ${A}.*Works.*implement.*#${A}.*\\d+[smhd]`));
  await expect(node.getByRole('button')).toHaveCount(3);
  await expect(node.getByRole('button').nth(1)).toHaveText('Go');
  await expect(node.getByRole('button').last()).toHaveAccessibleName('More actions (m)');
  await expect(node.locator('img, [data-track]')).toHaveCount(0);
  await expect(node).not.toContainText('+12');
});

test('an idle card keeps the choice of the agent and the level in its menu', async ({ page, board }) => {
  const cardOf = await onBoard(page, board, (next) => next.columns.idle.push(card(A, { gate: 'auto', effort })));
  const node = cardOf(A);
  await expect(node.getByRole('button')).toHaveCount(3);
  await expect(node.getByRole('button').nth(1)).toHaveText('Run');
  await expect(node).not.toContainText(/auto|sonnet|high/);
  await node.getByRole('button', { name: 'More actions (m)' }).click();
  await expect(page.getByRole('menuitem', { name: /^Run with / }).first()).toBeVisible();
  await expect(page.getByRole('menuitem', { name: /^Run at / }).first()).toBeVisible();
});

test('a deferred card says its state in Pipeline only', async ({ page, board }) => {
  const cardOf = await onBoard(page, board, (next) => next.columns.waiting.push(card(A, deferred())));
  await page.locator('details.wait-fold > summary').click();
  await expect(cardOf(A)).toContainText(`#${A}`);
  await expect(cardOf(A)).not.toContainText('Deferred by you');
  await page.getByRole('tab', { name: 'Pipeline' }).click();
  await expect(cardOf(A)).toContainText('Deferred by you');
});

test('a Pipeline card does not cut the text that says it waits for your Run', async ({ page, board }) => {
  const cardOf = await onBoard(page, board, (next) => {
    next.daemon = { ...next.daemon, auto: 'on' };
    for (const [number, step] of [
      [A, 'implement'],
      [B, 'plan'],
      [EPIC, 'specify'],
    ] as const) {
      next.columns.idle.push(card(number, { step }));
    }
  });
  await page.getByRole('tab', { name: 'Pipeline' }).click();
  const state = cardOf(A).locator('[title="Next: implement, waits for your Run"]');
  await expect(state).toHaveText('Next: implement, waits for your Run');
  expect(await state.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
});

test('a card shows its act sentence only where the person has an act', async ({ page, board }) => {
  const act = 'Remove the label of the hold.';
  const cardOf = await onBoard(page, board, (next) => {
    next.columns.needs.push(card(A, { state: 'blocked', reason: 'A decision', act, actKind: 'sentence' }));
    next.columns.waiting.push(
      card(B, {
        ...held({ kind: 'stop', reason: 'ready-for-human', variant: 'your-step' } as Next, [
          { ref: '#12', key: null, title: 'the blocker', url, state: 'open' },
        ]),
        act,
        actKind: 'sentence',
      }),
    );
    next.columns.needs.push(
      card(EPIC, {
        state: 'blocked',
        reason: 'land by hand',
        act: `Run celetis --agent <host> land ${EPIC} 'fix: a change' in your own shell, from the main checkout.`,
        actKind: 'land',
      }),
    );
  });
  await page.locator('details.wait-fold > summary').click();
  await expect(cardOf(A)).toContainText(act);
  await expect(cardOf(B)).toContainText(`#${B}`);
  await expect(cardOf(B)).not.toContainText(act);
  await expect(cardOf(EPIC)).toContainText('Its change waits for a landing by hand. Open the details for the command.');
  await expect(cardOf(EPIC)).not.toContainText('celetis');
});

test('the unread mark lies left of the title and does not move it', async ({ page, board }) => {
  const cardOf = await onBoard(page, board, (next) => {
    next.columns.needs.push(card(A, { state: 'failed' }));
    next.columns.idle.push(card(B));
  });
  const mark = cardOf(A).locator('[title="Changed since you last looked"]');
  await expect(mark).toHaveText('Changed since you last looked');
  await expect(cardOf(B).locator('[title="Changed since you last looked"]')).toHaveCount(0);
  const boxOf = async (locator: Locator) => {
    const box = await locator.boundingBox();
    if (!box) throw new Error(`no box: ${locator}`);
    return box;
  };
  const [dot, unread, unreadTitle, read, readTitle] = [
    await boxOf(mark),
    await boxOf(cardOf(A)),
    await boxOf(cardOf(A).getByRole('heading')),
    await boxOf(cardOf(B)),
    await boxOf(cardOf(B).getByRole('heading')),
  ];
  expect(dot.x).toBeGreaterThanOrEqual(unread.x + 1);
  expect(dot.x + dot.width).toBeLessThanOrEqual(unreadTitle.x);
  expect(unreadTitle.x - unread.x).toBe(readTitle.x - read.x);
});

test('long texts stay inside the card and no line starts with a separator', async ({ page, board }) => {
  const reason = `R${'r'.repeat(139)}`;
  const path = `/tmp/${'p'.repeat(195)}`;
  const cardOf = await onBoard(page, board, (next) => {
    next.columns.needs.push(card(A, { title: 'x'.repeat(300), state: 'dirty-tree', act: path, actKind: 'path' }));
    next.columns.needs.push(card(B, { state: 'blocked', reason }));
  });
  await expect(cardOf(B)).toContainText(reason);
  expect(await page.evaluate('document.documentElement.scrollWidth <= innerWidth')).toBe(true);
  expect((await cardOf(A).getByRole('heading').boundingBox())?.height).toBeLessThanOrEqual(40);
  expect((await cardOf(B).getByRole('heading').boundingBox())?.height).toBeLessThanOrEqual(20);
  const spacing = (node: Locator) =>
    node.evaluate((element) => {
      const view = element.ownerDocument.defaultView as unknown as {
        getComputedStyle(node: unknown): { letterSpacing: string };
      };
      return view.getComputedStyle(element).letterSpacing;
    });
  const heading = cardOf(B).getByRole('heading');
  expect(await spacing(heading.getByRole('button'))).toBe(await spacing(heading));
  const state = cardOf(B).locator(`[title="${reason}"]`);
  expect(await state.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  for (const key of [A, B]) {
    const lines = await cardOf(key)
      .locator('[data-slot="meta"]')
      .evaluate((clip) => {
        const view = clip.ownerDocument.defaultView as unknown as {
          getComputedStyle(node: unknown, pseudo: string): { left: string; width: string };
        };
        const edge = clip.getBoundingClientRect().left;
        const parts = [...(clip.firstElementChild?.children ?? [])];
        return parts.map((part) => {
          const box = part.getBoundingClientRect();
          const mark = view.getComputedStyle(part, '::before');
          return {
            isFirst: box.left < edge,
            paintsInside: box.left + Number.parseFloat(mark.left) + Number.parseFloat(mark.width) > edge,
          };
        });
      });
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.filter((part) => part.isFirst && part.paintsInside)).toEqual([]);
    expect(lines.some((part) => part.isFirst)).toBe(true);
  }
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
    await expect(node.getByRole('button')).toHaveCount(3);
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
  await expect(node.getByRole('button')).toHaveCount(3);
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
  await expect(node.getByRole('button')).toHaveCount(3);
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
        aside: false,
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
