import type { Board, ChatEntry } from '../../engine/board/types.ts';
import { permittedOf } from '../../engine/lib/coordinator/types.ts';
import { expect, type Locator, type Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { A, card, coordinatorView, emptyScene, go, landed, openQueue, queueOf } from './scene.ts';

const B = '920' as typeof A;
const DOWN = 'The board server does not answer';
const css = (locator: Locator, ...names: string[]) =>
  locator.evaluate((element, wanted) => {
    const style = (
      element.ownerDocument as unknown as {
        defaultView: { getComputedStyle(node: unknown): { getPropertyValue(name: string): string } };
      }
    ).defaultView.getComputedStyle(element);
    return wanted.map((name) => style.getPropertyValue(name));
  }, names);
const same = (values: Record<string, unknown>) =>
  expect(values).toEqual(Object.fromEntries(Object.keys(values).map((name) => [name, Object.values(values)[0]])));

const chat: ChatEntry[] = [
  {
    kind: 'agent',
    id: 'a1',
    at: null,
    blocks: [
      {
        k: 'p',
        c: [
          'See ',
          { k: 'link', href: 'http://127.0.0.1/x', c: ['the page'] },
          ' and ',
          { k: 'code', c: ['celetis run'] },
        ],
      },
      {
        k: 'list',
        ordered: false,
        items: [
          [{ k: 'p', c: ['one'] }],
          [
            { k: 'p', c: ['two'] },
            { k: 'list', ordered: false, items: [[{ k: 'p', c: ['deeper'] }]] },
          ],
        ],
      },
    ],
  } as unknown as ChatEntry,
];
const body = 'See [the page](http://127.0.0.1/x) and `celetis run`\n\n- one\n- two\n\n```sh\nbun test\n```\n';

async function open(page: Page, board: string, patch: (next: Board) => void = () => {}, isEmpty = false) {
  const view = isEmpty
    ? coordinatorView({ state: 'none', sessionId: null, host: null, since: null, turn: null })
    : { ...coordinatorView({ state: 'turn-ended', sessionId: 's-1' }), ...permittedOf('turn-ended') };
  const scene = await emptyScene(page, board, (next) => {
    next.coordinator = view;
    next.history = {
      ...next.history,
      trunk: 'main',
      url: 'http://127.0.0.1/main',
      entries: [landed(B, '2026-12-27T16:32:00Z')],
    } as Board['history'];
    patch(next);
  });
  await page.route('**/api/coordinator*', (route) =>
    route.fulfill({
      json: {
        view,
        chat: isEmpty ? null : { session: 's-1', revision: '1', entries: chat },
        dialog: null,
        readAt: new Date().toISOString(),
        error: null,
      },
    }),
  );
  await page.route('**/api/issue*', (route) =>
    route.fulfill({
      json: {
        number: B,
        title: `title of ${B}`,
        url: 'http://127.0.0.1/issue',
        state: 'closed',
        labels: [],
        body,
        updatedAt: '2026-12-20T00:00:00Z',
        closedAt: null,
        images: {},
        items: [],
      },
    }),
  );
  await page.goto(board);
  return scene;
}
const history = async (page: Page) => {
  await go(page, 'Board');
  await page.locator('#tab-history').click();
  return page.locator('#history-pane');
};
const conversation = async (page: Page) => {
  const pane = await history(page);
  await pane.getByRole('button', { name: `title of ${B}` }).click();
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('link', { name: 'the page' })).toBeVisible();
  return sheet;
};
const log = async (page: Page) => {
  await go(page, 'Coordinator');
  const list = page.locator('#coordinator-log');
  await expect(list.getByRole('link', { name: 'the page' })).toBeVisible();
  return list;
};

const line = async (page: Page, name: string) => {
  const frame = page
    .locator('#area-home section')
    .filter({ has: page.getByRole('heading', { level: 3, name }) })
    .last();
  await expect(frame).toBeVisible();
  const [below] = await css(frame.locator(':scope > header'), 'border-bottom-width');
  const [above] = await css(frame.locator(':scope > header + *'), 'border-top-width');
  return Number.parseFloat(below as string) + Number.parseFloat(above as string);
};

const waiting = (next: Board) => {
  next.picker = {
    ...next.picker,
    waits: [{ waitId: 'w1', number: A, step: 'plan', nextResetAt: null }],
  } as unknown as Board['picker'];
};

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('2 a list has one bullet in the chat and in Conversation', async ({ page, board }) => {
  await open(page, board);
  const list = await log(page);
  const chatList = await css(list.locator('ul').first(), 'list-style-type');
  const nestedList = await css(list.locator('ul ul'), 'list-style-type');
  const issueList = await css((await conversation(page)).locator('ul').last(), 'list-style-type');
  same({ issueList, chatList, nestedList });
  expect(chatList).toEqual(['disc']);
});

test('4 inline code has one form', async ({ page, board }) => {
  await open(page, board);
  const look = (code: Locator) =>
    css(
      code,
      'background-color',
      'border-top-left-radius',
      'padding-left',
      'font-size',
      'line-height',
      'padding-top',
      'font-weight',
    );
  const chatCode = await look((await log(page)).locator('code').first());
  await page.route('**/api/visual', (route) =>
    route.fulfill({ status: 409, json: { error: 'run `celetis doctor` first' } }),
  );
  await (await history(page)).getByRole('button', { name: /^Make visual/ }).click();
  const toast = await look(page.locator('code', { hasText: 'celetis doctor' }));
  const issue = await look((await conversation(page)).locator('code', { hasText: 'celetis run' }));
  await page.keyboard.press('Escape');
  await go(page, 'Home');
  await page.getByRole('button', { name: /slots in use/ }).click();
  const slots = await look(page.locator('code', { hasText: 'maxAgents' }));
  same({ issue, chatCode, toast, slots });
  expect(issue).toEqual(['rgba(0, 0, 0, 0.04)', '4px', '4px', '12px', '16px', '1px', '400']);
});

test('4b a code block keeps its own form', async ({ page, board }) => {
  await open(page, board);
  const code = (await conversation(page)).locator('pre > code');
  await expect(code).toHaveText(/bun test/);
  expect(await css(code, 'padding-left', 'background-color')).toEqual(['0px', 'rgba(0, 0, 0, 0)']);
});

test('5 a link has one underline offset', async ({ page, board }) => {
  await open(page, board);
  const offset = (link: Locator) => css(link, 'text-underline-offset');
  const chatLink = await offset((await log(page)).getByRole('link', { name: 'the page' }));
  const pane = await history(page);
  const commit = await offset(pane.getByRole('link', { name: /^Commit/ }));
  const trunk = await offset(pane.getByRole('link', { name: 'View main' }));
  const issue = await offset((await conversation(page)).getByRole('link', { name: 'the page' }));
  same({ commit, trunk, chatLink, issue });
  expect(commit).toEqual(['3px']);
});

test('1 a History row shows the state word of a landing', async ({ page, board }) => {
  await open(page, board);
  const row = (await history(page)).locator(`li[data-number="${B}"]`);
  await expect(row).toBeVisible();
  await expect(row.getByText('Landed', { exact: true })).toBeVisible();
  await expect(row.locator('[data-slot="meta"]')).toHaveText(/^Landed/);
});

test('3 a dialog and an empty view have the letter spacing of a title', async ({ page, board }) => {
  await open(page, board, undefined, true);
  await go(page, 'Coordinator');
  const empty = await css(page.locator('#coordinator-empty h3'), 'letter-spacing');
  await go(page, 'Control');
  const frame = await css(page.locator('#area-control h3').first(), 'letter-spacing');
  await page.getByRole('button', { name: /^All shortcuts/ }).click();
  const dialog = await css(page.locator('[data-slot="dialog-content"] h2'), 'letter-spacing');
  same({ frame, empty, dialog });
  expect(frame).toEqual(['-0.168px']);
});

test('6 a popover and a menu have one edge', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.domains = ['x', 'y'];
    next.columns.needs.push(card('901' as typeof A, { domains: ['x'] }));
  });
  await go(page, 'Board');
  await page.locator('[data-key="k-901"]').getByRole('button', { name: 'More actions (m)' }).click();
  const menu = await css(page.locator('[data-slot="dropdown-menu-content"]'), 'border-top-width', 'box-shadow');
  await page.keyboard.press('Escape');
  await page
    .getByRole('button', { name: /^Domain/ })
    .first()
    .click();
  const popover = await css(page.locator('[data-slot="popover-content"]'), 'border-top-width', 'box-shadow');
  same({ menu, popover });
  expect(popover[0]).toBe('0px');
  expect(popover[1]).not.toBe('none');
});

test('9 an empty frame has a line below its head', async ({ page, board }) => {
  await open(page, board);
  await go(page, 'Home');
  const needs = await line(page, 'Needs you');
  await page.locator('#area-home').getByRole('tab', { name: /^Done/ }).click();
  same({ needs, done: await line(page, 'Done since you looked') });
  expect(needs).toBe(1);
});

test('9b a frame with done rows has one line below its head', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.history = {
      ...next.history,
      head: 'a'.repeat(40),
      entries: [landed('903' as typeof A, new Date(Date.now() - 60 * 60_000).toISOString())],
    } as Board['history'];
  });
  await go(page, 'Home');
  await page.locator('#area-home').getByRole('tab', { name: /^Done/ }).click();
  await expect(page.locator('#area-home li[data-number="903"]')).toBeVisible();
  expect(await line(page, 'Done since you looked')).toBe(1);
});

test('7 a new try has one name in Queue and in Control', async ({ page, board }) => {
  await open(page, board, (next) => {
    waiting(next);
    const queue = queueOf([A], 1) as NonNullable<Board['queue']>;
    Object.assign(queue.record as object, {
      entries: [
        {
          number: A,
          state: 'error',
          activeHost: null,
          waitId: null,
          current: { kind: 'run', step: 'plan', lane: null, state: 'planned' },
          last: null,
          reason: null,
          act: null,
          request: null,
          launch: null,
        },
      ],
    });
    Object.assign(queue.items[0] as object, {
      next: { kind: 'run', step: 'plan', lane: null, state: 'planned' },
      actions: { continue: false, retry: true },
    });
    next.queue = queue;
  });
  await openQueue(page);
  const inQueue = page.locator(`[data-control="retry-${A}"]`);
  await expect(inQueue).toBeVisible();
  const queued = [await inQueue.innerText(), await inQueue.getAttribute('aria-label')];
  await go(page, 'Control');
  const inControl = page.locator('[data-wait="w1"]');
  await expect(inControl).toBeVisible();
  same({ queued, control: [await inControl.innerText(), await inControl.getAttribute('aria-label')] });
  expect(queued).toEqual(['Try again', `Try again #${A}`]);
});

test('7b a new try that runs says so and sends one request', async ({ page, board }) => {
  await open(page, board, waiting);
  let requests = 0;
  await page.route('**/api/run', () => {
    requests += 1;
  });
  await go(page, 'Control');
  const button = page.locator('[data-wait="w1"]');
  await button.click();
  await button.click();
  await expect(button).toHaveText('Trying again');
  await expect(button).toHaveAccessibleName(`Trying again #${A}`);
  await expect(button).toHaveAttribute('aria-busy', 'true');
  expect(requests).toBe(1);
});

test('8 a board server that does not answer has one text on Control', async ({ page, board }) => {
  const scene = await open(page, board);
  await go(page, 'Control');
  scene.isDown = true;
  await expect(async () => {
    await page.clock.fastForward(5_000);
    await expect(page.locator('#fresh')).toContainText(DOWN, { timeout: 500 });
  }).toPass();
  await expect.soft(page.locator('#daemon')).toContainText(DOWN, { timeout: 1_000 });
  await expect.soft(page.locator('#ctl-auto')).toContainText(DOWN, { timeout: 1_000 });
  for (const row of ['#daemon', '#ctl-auto'])
    await expect(page.locator(row)).not.toContainText(/Not running|No daemon answers/);
  await expect(page.locator('#ctl-auto')).toContainText('celetis daemon start');
});

test('8b an issue read that gets no answer has the same text', async ({ page, board }) => {
  await open(page, board);
  await page.route('**/api/issue*', (route) => route.abort());
  const pane = await history(page);
  await pane.getByRole('button', { name: `title of ${B}` }).click();
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  await expect(page.getByRole('dialog')).toContainText(`Cannot read the issue: ${DOWN}`);
});

test('8c a queue act that gets no answer gives the toast of a silent server', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.columns.idle.push(card(A), card(B));
    next.queue = queueOf([A, B], 1);
  });
  await page.route('**/api/queue', (route) => route.abort());
  await openQueue(page);
  await page.locator(`[data-control="down-${A}"]`).click();
  const notice = page.getByRole('region', { name: 'Notifications' });
  await expect(notice).toContainText(DOWN);
  await expect(notice).toContainText('celetis daemon start');
});
