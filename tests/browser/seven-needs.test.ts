import { markdownBlocks } from '../../engine/board/chat/chat.ts';
import type { Board, ChatEntry, UpdateResponse } from '../../engine/board/types.ts';
import { permittedOf } from '../../engine/lib/coordinator/types.ts';
import { expect, type Locator, type Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { A, card, coordinatorView, emptyScene, go, landed, openQueue, queueOf } from './scene.ts';

const B = '920' as typeof A;
const C = '921' as typeof A;
const css = (locator: Locator, name: string) =>
  locator.evaluate(
    (element, wanted) =>
      (
        element.ownerDocument as unknown as {
          defaultView: { getComputedStyle(node: unknown): { getPropertyValue(name: string): string } };
        }
      ).defaultView
        .getComputedStyle(element)
        .getPropertyValue(wanted),
    name,
  );
const fade = async (locator: Locator, name: string) => {
  const names = (await css(locator, 'transition-property')).split(', ');
  const times = (await css(locator, 'transition-duration')).split(', ');
  const at = names.findIndex((each) => each === name || each === 'all');
  return at < 0 ? 'none' : times[at % times.length];
};
const same = (values: Record<string, unknown>) =>
  expect(values).toEqual(Object.fromEntries(Object.keys(values).map((name) => [name, Object.values(values)[0]])));

const call = { id: 'c1', tool: 'Bash', summary: 'ls', input: { text: 'ls', cut: 0 }, result: { text: 'a', cut: 0 } };
const chat: ChatEntry[] = [
  { kind: 'steps', id: 's1', calls: [{ ...call, state: 'done', startedAt: null, endedAt: null }] },
];

async function open(
  page: Page,
  board: string,
  patch: (next: Board) => void = () => {},
  state: 'none' | 'turn-ended' = 'turn-ended',
  entries = chat,
) {
  const view =
    state === 'none'
      ? coordinatorView({ state, sessionId: null, host: null, since: null, turn: null })
      : { ...coordinatorView({ state, sessionId: 's-1' }), ...permittedOf(state) };
  await emptyScene(page, board, (next) => {
    next.coordinator = view;
    next.history = { ...next.history, trunk: 'main', entries: [landed(B, '2026-12-27T16:32:00Z')] } as Board['history'];
    patch(next);
  });
  await page.route('**/api/coordinator*', (route) =>
    route.fulfill({
      json: {
        view,
        chat: state === 'none' ? null : { session: 's-1', revision: '1', entries },
        dialog: null,
        readAt: new Date().toISOString(),
        error: null,
      },
    }),
  );
  await page.goto(board);
}
async function update(page: Page, board: string, patch: Partial<UpdateResponse['update']>) {
  const real = (await (await page.request.get(new URL('/api/update', board).href)).json()) as UpdateResponse;
  await page.route('**/api/update', (route) =>
    route.fulfill({ json: { ...real, update: { ...real.update, offer: null, error: null, ...patch } } }),
  );
}
const history = async (page: Page) => {
  await go(page, 'Board');
  await page.locator('#tab-history').click();
  return page.locator('#history-pane');
};
const search = async (page: Page, words: string) => {
  await page.locator('#find').click();
  await page.getByRole('combobox').fill(words);
};

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('1 a color changes in 0.15s in hover', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.domains = ['x', 'y'];
    next.columns.human.push(
      card('922' as typeof A, { sessionId: 'h1', title: 'A human session', state: 'waits', waitFor: 'turn' }),
    );
    next.columns.running.push(card(A, { state: 'works', step: 'plan', sessionId: 'S1', agent: 'claude' }));
    next.columns.waiting.push(
      card(C, {
        state: 'blocked',
        domains: ['x'],
        rowHold: { place: 'waiting', group: 'deferred', text: 'Deferred by you', reason: null, open: [], closed: [] },
      }),
    );
  });
  await go(page, 'Home');
  const values: Record<string, unknown> = {};
  values.agents = await fade(page.locator('[data-list="agents"] button').first(), 'background-color');
  await go(page, 'Control');
  values.order = await fade(page.locator('#area-control [data-host]').first(), 'background-color');
  values.handle = await fade(page.locator('#area-control [data-handle]').first(), 'background-color');
  values.shortcuts = await fade(page.getByRole('button', { name: /All shortcuts/ }).locator('.icon'), 'color');
  await go(page, 'Coordinator');
  values.steps = await fade(page.locator('#coordinator-log [data-row]').first(), 'color');
  values.row = await fade((await history(page)).locator('li[data-number]').first(), 'background-color');
  await page.locator('#tab-agents').click();
  values.pill = await fade(page.locator('.human-pill').first(), 'background-color');
  values.fold = await fade(page.locator('.wait-fold > summary'), 'background-color');
  values.icon = await fade(
    page.locator(`[data-key="k-${A}"]`).getByRole('button', { name: 'More actions (m)' }),
    'background-color',
  );
  await page.locator('#domain-trigger').click();
  values.domain = await fade(
    page.getByRole('group', { name: 'Filter by domain' }).locator('label').first(),
    'background-color',
  );
  expect(values).toEqual(Object.fromEntries(Object.keys(values).map((name) => [name, '0.15s'])));
});

test('1b the highlight of a menu row and of a search row moves at once', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.columns.idle.push(card(A));
  });
  await go(page, 'Board');
  await page.locator(`[data-key="k-${A}"]`).getByRole('button', { name: 'More actions (m)' }).click();
  const menu = await fade(page.getByRole('menuitem').first(), 'background-color');
  await page.keyboard.press('Escape');
  await search(page, 'queue');
  const option = await fade(page.getByRole('option').first(), 'background-color');
  expect({ menu: menu ?? 'none', option }).toEqual({
    menu: expect.stringMatching(/^(0s|none)$/),
    option: expect.stringMatching(/^(0s|none)$/),
  });
});

test('1c the underline of a card title has one color', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.columns.idle.push(card(A));
  });
  await go(page, 'Board');
  const title = page.locator(`#t-k-${A} button`);
  const rest = { color: await css(title, 'text-decoration-color'), line: await css(title, 'text-decoration-line') };
  await title.hover();
  const hover = { color: await css(title, 'text-decoration-color'), line: await css(title, 'text-decoration-line') };
  expect(hover.color).toBe(rest.color);
  expect(rest.line).toBe('none');
  expect(hover.line).toBe('underline');
  expect(hover.color).not.toBe(await css(title, 'color'));
});

test('2 a disabled secondary button keeps its look in hover', async ({ page, board }) => {
  await update(page, board, { phase: 'checking' });
  await open(page, board);
  await go(page, 'Control');
  const control = page.locator('#update-open');
  await expect(control).toHaveAttribute('aria-disabled', 'true');
  await page.mouse.move(0, 0);
  const rest = await css(control, 'background-color');
  await control.hover({ force: true });
  await page.waitForTimeout(400);
  same({ rest, hover: await css(control, 'background-color') });
});

test('2b a guard keeps the hover of each caller', async ({ page, board }) => {
  const long = Array.from(
    { length: 60 },
    (_, at): ChatEntry => ({
      kind: 'agent',
      id: `m${at}`,
      at: null,
      blocks: markdownBlocks(`message ${at}`),
    }),
  );
  await open(
    page,
    board,
    (next) => {
      next.columns.needs.push(card(B, { actKind: 'sentence', act: 'Read the comment.' }));
      next.columns.idle.push(card(A), card(C));
      next.queue = queueOf([A, C], 1);
    },
    'turn-ended',
    long,
  );
  const look = async (control: Locator) => `${await css(control, 'background-color')} ${await css(control, 'color')}`;
  const hovered = async (control: Locator) => {
    await control.hover({ force: true });
    await page.waitForTimeout(400);
    return look(control);
  };
  const still = async (control: Locator) => {
    await expect(control).toHaveAttribute('aria-disabled', 'true');
    await page.mouse.move(0, 0);
    await page.waitForTimeout(400);
    const rest = await look(control);
    same({ rest, hover: await hovered(control) });
  };

  await go(page, 'Home');
  const find = page.locator('#find');
  const rest = await css(find, 'background-color');
  await hovered(find);
  same({ rest, hover: await css(find, 'background-color') });

  await page
    .getByRole('button', { name: `title of ${B}` })
    .first()
    .click();
  await still(page.getByRole('dialog').getByRole('button', { name: '1 of 1 on Home' }));
  await page.keyboard.press('Escape');

  await openQueue(page);
  await still(page.locator(`[data-control="up-${A}"]`));

  await go(page, 'Coordinator');
  await expect(page.getByText('message 59', { exact: true })).toBeInViewport();
  await page.locator('#coordinator-log').hover();
  await page.mouse.wheel(0, -2000);
  const toEnd = page.locator('#coordinator-to-end');
  await expect(toEnd).toBeVisible();
  const card_ = await css(toEnd, 'background-color');
  await hovered(toEnd);
  const hover = await css(toEnd, 'background-color');
  expect(hover).not.toBe(card_);
  expect(hover, 'an opaque fill, so the log does not show through').not.toMatch(/^rgba|\//);
});

test('3a an unknown start is a sentence that names no other button', async ({ page, board }) => {
  await open(page, board, undefined, 'none');
  await page.route('**/api/coordinator/open', (route) => route.abort());
  await go(page, 'Coordinator');
  await page.locator('#coordinator-start').click();
  await expect(page.locator('#coordinator-start-text')).toHaveText(
    'The outcome of the start is unknown. Start the session again to open or show it.',
  );
});

test('3b an unknown message is a sentence', async ({ page, board }) => {
  await open(page, board);
  await page.route('**/api/coordinator/say', (route) => route.abort());
  await go(page, 'Coordinator');
  await page.locator('#coordinator-form textarea').fill('hello');
  await page.locator('#coordinator-form').getByRole('button', { name: /^Send/ }).click();
  await expect(page.locator('#coordinator-form').getByText(/outcome of the message/)).toHaveText(
    'The outcome of the message is unknown. Read the log of the panel before you send again.',
  );
});

test('3c a refusal of the engine is a sentence too', async ({ page, board }) => {
  await open(page, board);
  let error = '';
  await page.route('**/api/coordinator/say', (route) => route.fulfill({ status: 409, json: { ok: false, error } }));
  await go(page, 'Coordinator');
  const form = page.locator('#coordinator-form');
  await form.locator('textarea').fill('hello');
  for (const [line, sentence] of [
    [
      'coordinator: cannot read the hc status of the tab Coordinator; nothing was sent',
      'Cannot read the hc status of the tab Coordinator. Nothing was sent.',
    ],
    ['coordinator: another act is in flight', 'Another act is in flight.'],
  ] as const) {
    error = line;
    await form.getByRole('button', { name: /^Send/ }).click();
    await expect(form.getByText(/hc status|in flight/)).toHaveText(sentence);
  }
});

test('4a a command in a toast is inline code', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.columns.idle.push(card(A), card(C));
    next.queue = queueOf([A, C], 1);
  });
  await page.route('**/api/queue', (route) => route.abort());
  await openQueue(page);
  await page.locator(`[data-control="down-${A}"]`).click();
  const notice = page.getByRole('region', { name: 'Notifications' });
  await expect(notice).toContainText('celetis daemon start');
  await expect(notice.locator('code').first()).toHaveText('celetis daemon start');
  await expect(notice).not.toContainText('`');
});

test('4b a command in the update dialog is inline code', async ({ page, board }) => {
  await update(page, board, { phase: 'check-failed', error: 'The check failed.' });
  await open(page, board);
  await go(page, 'Control');
  await page.locator('#update-open').click();
  const recovery = page.locator('#update-recovery');
  await expect(recovery).toContainText('celetis daemon start');
  await expect(recovery.locator('code')).toHaveText(['celetis daemon status', 'celetis daemon start']);
  await expect(page.getByRole('dialog')).not.toContainText('`');
});

test('5 the chat draws a table', async ({ page, board }) => {
  const table = '| Tab | Shows |\n|---|--:|\n| Agents | cards |';
  await open(page, board, undefined, 'turn-ended', [
    { kind: 'agent', id: 't1', at: null, blocks: markdownBlocks(table) },
  ]);
  await page.route('**/api/issue*', (route) =>
    route.fulfill({
      json: {
        number: B,
        title: `title of ${B}`,
        url: 'http://127.0.0.1/issue',
        state: 'closed',
        labels: [],
        body: table,
        updatedAt: '2026-12-20T00:00:00Z',
        closedAt: null,
        images: {},
        items: [],
      },
    }),
  );
  const look = async (cell: Locator) =>
    `${await css(cell, 'border-top-width')} ${await css(cell, 'padding-left')} ${await css(cell, 'font-weight')}`;

  await go(page, 'Coordinator');
  const log = page.locator('#coordinator-log');
  await expect(log.getByText('Agents')).toBeVisible();
  const region = log.getByRole('region', { name: 'Table: Tab, Shows' });
  await expect(region.getByRole('columnheader')).toHaveText(['Tab', 'Shows']);
  await expect(region.getByRole('cell')).toHaveText(['Agents', 'cards']);
  await expect(region).toHaveAttribute('tabindex', '0');
  await expect(log).not.toContainText('|');
  const aligned = async (within: Locator) => {
    await expect(within.getByRole('columnheader', { name: 'Tab' })).toHaveCSS('text-align', 'left');
    await expect(within.getByRole('columnheader', { name: 'Shows' })).toHaveCSS('text-align', 'right');
  };
  await aligned(region);
  const chatCell = await look(region.getByRole('columnheader').first());

  await (await history(page)).getByRole('button', { name: `title of ${B}` }).click();
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  const issue = page.getByRole('dialog').getByRole('region', { name: 'Table: Tab, Shows' });
  same({ chatCell, issueCell: await look(issue.getByRole('columnheader').first()) });
  await aligned(issue);
});

test('6 a move in the search reads Go to', async ({ page, board }) => {
  await open(page, board);
  await go(page, 'Home');
  for (const name of ['History', 'Queue', 'Pipeline']) {
    await search(page, name.toLowerCase());
    await expect.soft(page.getByRole('option', { name: `Go to ${name}` })).toBeVisible({ timeout: 2_000 });
    await page.keyboard.press('Escape');
  }
});

test('6b the search names the way back', async ({ page, board }) => {
  await open(page, board);
  await go(page, 'Board');
  for (const tab of ['history', 'pipeline']) {
    await page.locator(`#tab-${tab}`).click();
    await search(page, 'go to agents');
    const back = page.getByRole('option', { name: 'Go to Agents' });
    await expect(back).toBeVisible();
    await back.click();
    await expect(page.locator('#tab-agents')).toHaveAttribute('aria-selected', 'true');
  }
});

test('7 the sentence of a closed issue has the color of a sentence', async ({ page, board }) => {
  const real = (await (await page.request.get(new URL('/api/board', board).href)).json()) as Board;
  const bare = Object.values(real.columns)
    .flat()
    .find((each) => each.number !== null)?.number;
  await open(page, board, (next) => {
    next.columns.idle.push(card(A, { actKind: 'sentence', act: 'Read the comment.' }));
  });
  await go(page, 'Board');
  await page
    .locator(`[data-key="k-${A}"]`)
    .getByRole('button', { name: `title of ${A}` })
    .click();
  const sentence = await css(page.getByRole('dialog').getByText('Read the comment.'), 'color');
  await page.keyboard.press('Escape');
  await (await history(page)).getByRole('button', { name: `title of ${B}` }).click();
  await page.getByRole('tab', { name: 'Status' }).click();
  const closed = await css(page.getByRole('dialog').getByText('This issue is closed. No run belongs to it.'), 'color');
  await page.goto('about:blank');
  await page.goto(`${board}#issue=${bare}&tab=status`);
  const noCard = page.getByRole('dialog').getByText('This issue has no card on the board. No run belongs to it.');
  same({ sentence, closed, noCard: await css(noCard, 'color') });
});

test('8 a session with no step has a name with no null', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.columns.running.push(
      card(A, { state: 'works', step: null, sessionId: 'S1', agent: 'claude', stop: { reason: null } }),
    );
  });
  await page.route('**/api/stop', (route) => route.fulfill({ json: {} }));
  await go(page, 'Board');
  await page.locator(`[data-key="k-${A}"]`).getByRole('button', { name: 'More actions (m)' }).click();
  const item = page.getByRole('menuitem', { name: /^Stop / });
  await expect.soft(item).toContainText(`Stop the session of #${A}`);
  await item.click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toHaveAccessibleName(`Stop the session of #${A}?`);
  await dialog.getByRole('button', { name: 'Stop session' }).click();
  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText(`Stopping the session of #${A}`);
});
