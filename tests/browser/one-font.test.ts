import type { Board, Card, IssueView } from '../../engine/board/types.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import type { Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import {
  A,
  B,
  card,
  coordinatorView,
  EPIC,
  emptyScene,
  expect,
  fontsOutsidePre,
  go,
  landed,
  queueOf,
} from './scene.ts';

const AREAS = ['Home', 'Board', 'Coordinator', 'Control', 'Throughput'];
const TABS = ['Pipeline', 'Queue', 'History'] as const;
const C = 'c000003' as IssueKey;
const D = 'd000004' as IssueKey;
const E = 'e000005' as IssueKey;
const F = 'f000006' as IssueKey;
const G = 'g000007' as IssueKey;
const H = 'h000008' as IssueKey;
const I = 'i000010' as IssueKey;
const J = 'j000011' as IssueKey;
const K = 'k000012' as IssueKey;
const L = 'l000013' as IssueKey;
const M = 'm000014' as IssueKey;
const N = 'n000015' as IssueKey;
const O = 'o000016' as IssueKey;
const P = 'p000017' as IssueKey;
const Q = 'q000018' as IssueKey;
const R = 'r000019' as IssueKey;
const S = 's000020' as IssueKey;
const V = 'v000021' as IssueKey;
const TABULAR = 'tabular-nums';
const SLOT_WAIT = 'The agents that work fill the maximum. The step starts when a slot is free.';
const HELD: NonNullable<Card['held']> = {
  state: 'held',
  head: 'a'.repeat(40),
  patch: 'b'.repeat(40),
  subject: 'Land the change',
  tip: null,
};

const everything = (next: Board) => {
  next.columns.needs.push(
    card(A, { state: 'failed' }),
    card(C, { state: 'waits', waitFor: 'dialog' }),
    card(G, { state: 'waits', waitFor: 'turn', sessionId: 'g-1' }),
    card(H, { state: 'blocked', reason: 'Waits for a blocker', act: 'Remove the label', actKind: 'sentence' }),
    card(N, { state: 'dirty-tree', act: 'Commit or discard the changes', actKind: 'path' }),
    card(P, { state: 'no-progress', act: 'Run the step again', actKind: 'sentence', run: true, resume: true }),
    card(S, { state: 'held', reason: 'Waits for the landing', held: HELD, landing: 'waits' }),
    card(EPIC, { epicWait: { why: 'its child issues are open', closed: 1, total: 2 } }),
  );
  next.columns.waiting.push(
    card(Q, {
      state: 'blocked',
      reason: 'Deferred by you',
      rowHold: { place: 'waiting', group: 'deferred', text: 'Deferred by you', reason: null, open: [], closed: [] },
    }),
    card(R, {
      state: 'blocked',
      reason: 'Waits for a blocker',
      rowHold: {
        place: 'waiting',
        group: `blockers:#${A}`,
        text: `Waits for #${A}`,
        reason: null,
        open: [{ ref: `#${A}`, title: `title of ${A}` }],
        closed: [],
      },
    }),
  );
  next.columns.running.push(
    card(B, { state: 'runs' }),
    card(I, { state: 'starts' }),
    card(K, { state: 'stopping', stop: { reason: null } }),
    card(L, { state: 'checks-step', sessionId: 'l-1' }),
    card(M, { state: 'slot-wait', reason: SLOT_WAIT }),
  );
  next.columns.idle.push(card(D, { state: 'done' }), card(J), card(O, { state: 'set-aside', run: true, resume: true }));
  next.columns.human.push(card(E, { gate: 'human' }), {
    ...card(V, { state: 'works', sessionId: 'v-1' }),
    number: null,
  });
  next.queue = queueOf([D], 1);
  next.history = {
    trunk: 'main',
    url: 'http://127.0.0.1/history',
    head: 'a'.repeat(40),
    entries: [landed(F, '2026-12-20T00:00:00Z')],
  } as Board['history'];
  next.coordinator = coordinatorView({ state: 'turn-ended' });
};

const issue: IssueView = {
  number: A,
  title: `title of ${A}`,
  url: 'http://127.0.0.1/issue',
  state: 'open',
  labels: [],
  body: 'Body text.',
  updatedAt: '2026-12-20T00:00:00Z',
  closedAt: null,
  images: {},
  items: [
    {
      kind: 'comment',
      id: 'c1',
      at: '2026-12-20T00:00:00Z',
      author: 'maintainer',
      body: 'Run `npm test` first:\n\n```\nnpm test\n```',
    },
  ],
};

const mockIssue = (page: Page) => page.route('**/api/issue*', (route) => route.fulfill({ json: issue }));

const expectMonoBlock = async (page: Page) => {
  const block = page.locator('pre').first();
  await expect(block).toBeVisible();
  await expect(block).toHaveCSS('font-family', /^"Geist Mono"/);
  await expect(page.locator('code').first()).toHaveCSS('font-family', /^"?Geist"?,/);
};

const fromPalette = async (page: Page, number: IssueKey) => {
  await page.keyboard.press('/');
  await page.getByRole('combobox').fill(`#${number}`);
  await page.getByRole('option').first().click();
};

const openWaiting = (page: Page) => page.locator('details.wait-fold > summary').click();

test('the text of each area is set in Geist outside a pre block', async ({ page, board }) => {
  await emptyScene(page, board, everything);
  await page.goto(board);
  for (const area of AREAS) {
    await go(page, area);
    if (area === 'Board') {
      await openWaiting(page);
      await expect(page.locator('details.wait-fold')).toContainText(`#${R}`);
      await expect(page.getByText(`#${I}`, { exact: true }).first()).toBeVisible();
    }
    expect(await fontsOutsidePre(page), area).toEqual([]);
  }
});

test('the open search sets its text in Geist', async ({ page, board }) => {
  await emptyScene(page, board, everything);
  await page.goto(board);
  await go(page, 'Board');
  await page.keyboard.press('/');
  await page.getByRole('combobox').fill('title of');
  await expect(page.getByRole('option').first()).toBeVisible();
  expect(await fontsOutsidePre(page)).toEqual([]);
});

test('the text of each Board tab and of its details sheet is set in Geist', async ({ page, board }) => {
  await emptyScene(page, board, everything);
  await mockIssue(page);
  await page.goto(board);
  await go(page, 'Board');
  const openers: Record<(typeof TABS)[number], () => Promise<void>> = {
    Pipeline: () => fromPalette(page, A),
    Queue: () => fromPalette(page, D),
    History: () => page.locator(`[data-history-key="${F}"]`).first().click(),
  };
  for (const tab of TABS) {
    await page.getByRole('tab', { name: tab }).click();
    expect(await fontsOutsidePre(page), tab).toEqual([]);
    await openers[tab]();
    await page.getByRole('tab', { name: 'Status' }).click();
    expect(await fontsOutsidePre(page), `${tab} sheet status`).toEqual([]);
    await page.getByRole('tab', { name: /^Conversation/ }).click();
    await expectMonoBlock(page);
    expect(await fontsOutsidePre(page), `${tab} sheet conversation`).toEqual([]);
    await page.keyboard.press('Escape');
  }
});

test('the issue number and the age of a card set tabular digits', async ({ page, board }) => {
  await emptyScene(page, board, everything);
  await page.goto(board);
  await go(page, 'Board');
  const node = page.locator(`#tp-board [data-key="k-${A}"]`);
  const figures = [node.getByText(`#${A}`, { exact: true }), node.getByText(/^\d+[dhms]$/).first()];
  for (const figure of figures) {
    await expect(figure).toBeVisible();
    await expect(figure).toHaveCSS('font-variant-numeric', TABULAR);
  }
});

test('the numbers of the other areas set tabular digits', async ({ page, board }) => {
  await emptyScene(page, board, (next) => {
    everything(next);
    next.domains = ['x', 'y'];
    next.columns.running = [card(B, { state: 'runs', domains: ['x'] })];
    next.slots = { ...next.slots, max: 2, working: 1 };
  });
  await page.goto(board);
  await go(page, 'Home');
  await expect(page.locator(`#area-home li[data-key="k-${A}"] time`).first()).toHaveCSS(
    'font-variant-numeric',
    TABULAR,
  );
  await expect(page.getByRole('button', { name: /slots in use/ })).toHaveCSS('font-variant-numeric', TABULAR);
  await fromPalette(page, A);
  await expect(page.getByRole('button', { name: /^\d+ of \d+ on Home$/ })).toHaveCSS('font-variant-numeric', TABULAR);
  await page.keyboard.press('Escape');
  await page.keyboard.press('/');
  await page.getByRole('combobox').fill('title of');
  await expect(page.getByRole('option').getByText(`#${A}`, { exact: true })).toHaveCSS('font-variant-numeric', TABULAR);
  await page.keyboard.press('Escape');
  await go(page, 'Board');
  await page.locator('#domain-trigger').click();
  const count = page
    .locator('label', { has: page.getByRole('checkbox', { name: /^x\b/ }) })
    .locator('span')
    .last();
  await expect(count).toHaveCSS('font-variant-numeric', TABULAR);
  await page.keyboard.press('Escape');
  await go(page, 'Throughput');
  await expect(page.locator('#area-throughput dd').first()).toHaveCSS('font-variant-numeric', TABULAR);
});

test('the key list sets its text in Geist', async ({ page, board }) => {
  await emptyScene(page, board, everything);
  await page.goto(board);
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  expect(await fontsOutsidePre(page)).toEqual([]);
});

test('a refused press shows its error in Geist', async ({ page, board }) => {
  await emptyScene(page, board, everything);
  await page.route('**/api/run', (route) => route.fulfill({ status: 409, json: { error: 'refused' } }));
  await page.goto(board);
  await go(page, 'Board');
  const node = page.locator(`#tp-board [data-key="k-${A}"]`);
  await node.getByRole('button', { name: 'More actions (m)' }).click();
  await page
    .getByRole('menuitem', { name: /^Run again/ })
    .first()
    .click();
  await expect(page.getByRole('region', { name: 'Notifications' }).getByText('refused', { exact: true })).toBeVisible();
  expect(await fontsOutsidePre(page)).toEqual([]);
});

test('a block of preformatted text is set in Geist Mono', async ({ page, board }) => {
  await emptyScene(page, board, everything);
  await mockIssue(page);
  await page.goto(`${board}#issue=${A}&tab=conversation`);
  await expectMonoBlock(page);
});
