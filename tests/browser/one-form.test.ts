import type { Board, ChatEntry, CoordinatorView, IssueView, UpdateResponse } from '../../engine/board/types.ts';
import { permittedOf } from '../../engine/lib/coordinator/types.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import { expect, type Locator, type Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { arrange, card, landed, openQueue, queueOf } from './scene.ts';

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const key = (number: string) => number as IssueKey;

const coordinator = (state: CoordinatorView['state'] = 'turn-ended'): CoordinatorView => ({
  ...permittedOf(state),
  kind: null,
  host: 'claude',
  since: ago(4),
  turn: 1,
  keys: [],
  sessionId: 's-1',
  readAt: new Date().toISOString(),
  error: null,
});

const chat: ChatEntry[] = [
  {
    kind: 'steps',
    id: 'r1',
    calls: [
      {
        id: 'c1',
        tool: 'Bash',
        state: 'done',
        summary: 'ls',
        input: { text: 'ls', cut: 0 },
        result: null,
        startedAt: '2026-12-20T00:00:00Z',
        endedAt: '2026-12-20T00:01:00Z',
      },
    ],
  } as unknown as ChatEntry,
  {
    kind: 'steps',
    id: 'r2',
    calls: [
      {
        id: 'c2',
        tool: 'Bash',
        state: 'done',
        summary: 'ls',
        input: { text: 'ls', cut: 0 },
        result: null,
        startedAt: '2026-12-20T00:00:00Z',
        endedAt: '2026-12-20T00:00:59Z',
      },
    ],
  } as unknown as ChatEntry,
];

const issue: IssueView = {
  number: key('904'),
  title: 'title of 904',
  url: 'http://127.0.0.1/issue',
  state: 'open',
  labels: [],
  body: '',
  updatedAt: '2026-12-20T00:00:00Z',
  closedAt: null,
  images: {},
  items: [],
};

const shape = (board: Board): Board => {
  const queue = queueOf([key('911'), key('904')], 1) as NonNullable<Board['queue']>;
  Object.assign(queue.record as object, {
    entries: [
      {
        number: '911',
        state: 'running',
        activeHost: 'claude',
        waitId: null,
        current: { kind: 'run', step: 'implement', lane: null, state: 'planned' },
        last: null,
        reason: null,
        act: null,
        request: null,
        launch: null,
      },
    ],
  });
  return {
    ...board,
    noRun: null,
    agents: { claude: { available: true, cause: null }, codex: { available: true, cause: null } } as Board['agents'],
    coordinator: coordinator(),
    columns: {
      needs: [
        card(key('901'), {
          type: null,
          step: 'plan',
          state: 'blocked',
          reason: 'a decision',
          since: ago(20),
        }),
        card(key('904'), { step: 'plan', since: ago(1500) }),
      ],
      waiting: [],
      running: [
        card(key('911'), { sessionId: 's-911', agent: 'claude', step: 'implement', state: 'works', since: ago(2) }),
      ],
      idle: [card(key('907'), { step: 'plan', since: ago(90) })],
      human: [],
    },
    queue,
  };
};

async function open(page: Page, board: string, patch = (next: Board) => next, view = coordinator()) {
  await arrange(page, (next) => patch({ ...shape(next), coordinator: view }));
  await page.route('**/api/coordinator*', (route) =>
    route.fulfill({
      json: {
        view,
        chat: { session: 's-1', revision: '1', entries: chat },
        dialog: null,
        readAt: new Date().toISOString(),
        error: null,
      },
    }),
  );
  await page.goto(board);
  await expect(page.locator('#area-home li[data-key]').first()).toBeVisible();
}

const area = (page: Page, name: string) =>
  page
    .getByRole('button', { name: new RegExp(`^${name}($|,)`) })
    .filter({ visible: true })
    .first()
    .click();
const agents = async (page: Page) => {
  await area(page, 'Board');
  await page.locator('#tab-agents').click();
};
const homeRow = (page: Page, number: string) => page.locator(`#area-home li[data-number="${number}"]`);
const cardOf = (page: Page, number: string) => page.locator(`#tp-board .card[data-key="k-${number}"]`);
const queueRow = (page: Page, number: string) => page.locator(`#queue li[data-number="${number}"]`);
const addRow = async (page: Page, number: string) => {
  await openQueue(page);
  await page.getByRole('button', { name: /^Add from the board/ }).click();
  await expect(queueRow(page, number)).toBeVisible();
  return queueRow(page, number);
};
const rowFacts = async (row: Locator) =>
  (await row.locator('.text-xs:not(.font-medium)').first().innerText()).split('·').map((fact) => fact.trim());
const cardFacts = async (item: Locator) =>
  (await item.locator('[data-slot="meta"] > span > span').allInnerTexts()).map((fact) => fact.trim());

const css = (locator: Locator, ...names: string[]) =>
  locator.evaluate((element, wanted) => {
    const style = (
      element.ownerDocument as unknown as {
        defaultView: { getComputedStyle(node: unknown): { getPropertyValue(name: string): string } };
      }
    ).defaultView.getComputedStyle(element);
    return wanted.map((name) => style.getPropertyValue(name));
  }, names);
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`no box: ${locator}`);
  return box;
};
const same = (values: Record<string, unknown>) =>
  expect(values).toEqual(Object.fromEntries(Object.keys(values).map((name) => [name, Object.values(values)[0]])));

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('1 the order of the facts', async ({ page, board }) => {
  await open(page, board);
  const home = (await rowFacts(homeRow(page, '901'))).slice(0, 3);
  await agents(page);
  const shown = (await cardFacts(cardOf(page, '904'))).slice(0, 2);
  await openQueue(page);
  expect({ home, queue: (await rowFacts(queueRow(page, '904'))).slice(0, 2) }).toEqual({
    home: ['A decision', 'plan', '#901'],
    queue: shown,
  });
});

test('2 the look of a neutral state', async ({ page, board }) => {
  await open(page, board);
  const look = (row: Locator) => css(row.getByText('Next: plan').last(), 'color', 'font-weight');
  const home = await look(homeRow(page, '904'));
  await agents(page);
  const shown = await look(cardOf(page, '904'));
  const add = await addRow(page, '907');
  same({ card: shown, home, waiting: await look(queueRow(page, '904')), add: await look(add) });
});

test('3 the age of one issue', async ({ page, board }) => {
  await open(page, board);
  const home = await homeRow(page, '904').locator('time').innerText();
  await agents(page);
  same({ card: await cardOf(page, '904').locator('time').innerText(), home });
});

test('4 the place of a frame heading', async ({ page, board }) => {
  await open(page, board);
  await openQueue(page);
  const frame = (name: string) =>
    page.locator('#queue .bg-card').filter({ has: page.getByRole('heading', { level: 3, name }) });
  expect({
    started: await frame('Started').count(),
    next: await frame('Up next').count(),
    add: await frame('Add from the board').count(),
  }).toEqual({ started: 1, next: 1, add: 1 });
});

test('4b an empty list keeps its heading in the frame', async ({ page, board }) => {
  await open(page, board, (next) => {
    Object.assign((next.queue as NonNullable<Board['queue']>).record as object, { numbers: ['911'] });
    return next;
  });
  await openQueue(page);
  const frame = page
    .locator('#queue .bg-card')
    .filter({ has: page.getByRole('heading', { level: 3, name: 'Up next' }) });
  await expect(frame).toContainText('No issue waits');
});

test('5 the divider of a row', async ({ page, board }) => {
  await open(page, board);
  const inset = async (row: Locator, frame: Locator) => Math.round((await boxOf(row)).x - (await boxOf(frame)).x);
  const home = await inset(
    homeRow(page, '904'),
    page.locator('#area-home').getByRole('region', { name: 'Needs you', exact: true }),
  );
  await area(page, 'Control');
  same({ home, control: await inset(page.locator('#daemon'), page.locator('#ctl-status')) });
});

test('6 the color of a group heading', async ({ page, board }) => {
  await open(page, board);
  await agents(page);
  const group = await css(page.locator('#tp-board h3[id^="g-"]').first(), 'color');
  await page.keyboard.press('ControlOrMeta+k');
  const search = await css(page.locator('[data-slot="palette"]').getByText('Needs you', { exact: true }), 'color');
  await page.keyboard.press('Escape');
  await area(page, 'Control');
  await page.getByRole('button', { name: /^All shortcuts/ }).click();
  same({ group, search, shortcuts: await css(page.getByRole('heading', { name: 'On the board' }), 'color') });
});

test('11 the unread dot', async ({ page, board }) => {
  await open(page, board);
  const look = async (row: Locator) => {
    const [width, shadow] = await css(row.getByTitle('Changed since you last looked'), 'width', 'box-shadow');
    return { width, isRinged: (shadow as string).includes('0px 0px 0px 3px') };
  };
  const row = homeRow(page, '904');
  const home = await look(row);
  const title = await boxOf(row.locator('[data-slot="title"], button').first());
  const facts = await boxOf(row.getByText('#904', { exact: true }).locator('xpath=..'));
  await agents(page);
  same({ card: await look(cardOf(page, '904')), home });
  expect(Math.round(title.x)).toBe(Math.round(facts.x));
});

test('3b the age of a live session', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.columns.needs.push(
      card(key('905'), { sessionId: 's-905', agent: 'claude', step: 'plan', state: 'waits', since: ago(65) }),
    );
    return next;
  });
  const home = await homeRow(page, '905').locator('time').innerText();
  expect(home).toMatch(/^1h \d\dm$/);
  await agents(page);
  expect(await cardOf(page, '905').locator('time').innerText()).toBe(home);
});

test('1b a waiting row with no step', async ({ page, board }) => {
  await open(page, board, (next) => {
    for (const each of next.columns.needs) if (each.number === '904') each.step = null;
    return next;
  });
  await openQueue(page);
  expect(await rowFacts(queueRow(page, '904'))).toEqual(['#904']);
});

test('1c a card with no state shows its step one time', async ({ page, board }) => {
  await open(page, board, (next) => {
    for (const each of next.columns.needs) if (each.number === '904') Object.assign(each, { state: null, type: null });
    return next;
  });
  const home = await rowFacts(homeRow(page, '904'));
  await agents(page);
  expect(home).toEqual(await cardFacts(cardOf(page, '904')));
});

test('1d the order of a session line of the Agents panel', async ({ page, board }) => {
  await open(page, board);
  await expect(page.locator('[data-list="agents"] li', { hasText: '#911' })).toContainText('implement · #911 · ');
});

test('7 the form of an empty text', async ({ page, board }) => {
  await open(page, board, (next) => ({ ...next, columns: { ...next.columns, running: [] } }));
  const look = async (line: Locator) => [
    (await line.innerText()).trim().endsWith('.') ? 'period' : 'no period',
    ...(await css(line, 'font-weight', 'color', 'font-size')),
  ];
  const panel = page.locator('#area-home').getByRole('region', { name: 'Agents', exact: true });
  const none = panel.getByText(/^No agent/);
  const words = await none.innerText();
  const home = await look(none);
  const curve = await look(page.getByText(/^Too few samples yet/));
  await agents(page);
  const column = page.locator('#tp-board').getByText('No agent runs', { exact: true });
  const shown = await look(column);
  await page.keyboard.press('ControlOrMeta+k');
  await page.getByRole('combobox').fill('zzzz');
  const search = await look(page.getByText(/^No card or command matches/));
  await page.keyboard.press('Escape');
  await area(page, 'Home');
  await page.route('**/api/issue*', (route) => route.fulfill({ json: issue }));
  await homeRow(page, '904').locator('[data-slot="title"], button').first().click();
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  const description = await look(page.getByText(/^No description/));
  same({ column: shown, home, curve, search, description });
  expect(words).toBe('No agent runs');
});

test('7b the title of the clear state has the form of an empty text', async ({ page, board }) => {
  await open(page, board, (next) => ({
    ...next,
    columns: { ...next.columns, needs: [], idle: [], running: [] },
    history: { ...next.history, head: 'a'.repeat(40), entries: [landed(key('903'), ago(60))] } as Board['history'],
  }));
  const home = page.locator('#area-home');
  const title = home.getByText('Nothing waits for you', { exact: true });
  await expect(title).toBeVisible();
  const none = home.getByRole('region', { name: 'Agents', exact: true }).getByText(/^No agent/);
  expect(await css(title, 'font-weight', 'color', 'font-size')).toEqual(
    await css(none, 'font-weight', 'color', 'font-size'),
  );
});

test('8 the labels on the rail', async ({ page, board }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await open(page, board);
  const size = (label: Locator) => css(label, 'font-size');
  same({
    destination: await size(page.locator('#dests .label').first()),
    intake: await size(page.locator('#intake .label')),
    search: await size(page.locator('#find').getByText('Search', { exact: true })),
    folder: await size(page.locator('#repo')),
  });
  expect(await size(page.locator('#repo'))).toEqual(['12px']);
});

test('9 the buttons of Queue', async ({ page, board }) => {
  await open(page, board);
  await openQueue(page);
  const up = page.locator('[data-control="up-904"]');
  await expect(up).toHaveAttribute('aria-disabled', 'true');
  expect(await css(up, 'opacity', 'cursor', 'width', 'height')).toEqual(['0.42', 'not-allowed', '26px', '26px']);
});

test('10 the neutral tag', async ({ page, board }) => {
  await open(page, board);
  const look = (tag: Locator) => css(tag, 'border-top-left-radius', 'font-size', 'color', 'background-color');
  await agents(page);
  await cardOf(page, '907')
    .getByRole('button', { name: /^More actions/ })
    .click();
  const chosen = await look(page.getByRole('menu').getByText('Default', { exact: true }));
  await page.keyboard.press('Escape');
  await area(page, 'Control');
  const first = await look(page.locator('#ctl-agents').getByText('First', { exact: true }));
  same({ chosen, first });
  expect(first.slice(0, 2)).toEqual(['6px', '12px']);
});

test('12 a state is no button label', async ({ page, board }) => {
  await page.route('**/api/update', async (route) => {
    const response = await route.fetch();
    const read = (await response.json()) as UpdateResponse;
    await route.fulfill({ response, json: { ...read, update: { ...read.update, phase: 'current' } } });
  });
  await open(page, board);
  await area(page, 'Control');
  await expect(page.locator('#ctl-updates').getByText('Up to date', { exact: true })).toBeVisible();
  await expect(page.locator('#update-open .label')).toHaveText('Check for updates');
  await expect(page.locator('#update-open')).toHaveAccessibleDescription('Up to date');
});

test('13 the form of a duration', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Coordinator');
  await expect(page.getByText(/^Ran 1 step/)).toHaveText(['Ran 1 step · 1m', 'Ran 1 step · 59s']);
});

test('14 the groups of the search', async ({ page, board }) => {
  await open(page, board);
  await page.keyboard.press('ControlOrMeta+k');
  const palette = page.locator('[data-slot="palette"]');
  await expect(palette.getByText('Needs you', { exact: true })).toBeVisible();
  const icon = (number: string) =>
    css(
      palette
        .getByRole('option', { name: new RegExp(`#${number},`) })
        .locator('.icon')
        .first(),
      'color',
    );
  const headings = await palette.getByText(/^(Idle|Run the next step)$/).allInnerTexts();
  expect({ headings, neutral: await icon('904') }).toEqual({ headings: ['Idle'], neutral: await icon('907') });
  const toned = await icon('901');
  expect(toned).not.toEqual(await icon('904'));
  await page.keyboard.press('Escape');
  expect(toned).toEqual(await css(homeRow(page, '901').getByText('A decision', { exact: true }), 'color'));
});

test('2b a waiting card is neutral in the search', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.columns.waiting.push(card(key('905'), { step: 'plan', state: 'blocked', reason: 'waits for #901' }));
    return next;
  });
  await page.keyboard.press('ControlOrMeta+k');
  const palette = page.locator('[data-slot="palette"]');
  const icon = (number: string) =>
    css(
      palette
        .getByRole('option', { name: new RegExp(`#${number},`) })
        .locator('.icon')
        .first(),
      'color',
    );
  expect(await icon('905')).toEqual(await icon('904'));
});

test('2c a done row on Home leads with its state word in the neutral look', async ({ page, board }) => {
  await open(page, board, (next) => ({
    ...next,
    history: { ...next.history, head: 'a'.repeat(40), entries: [landed(key('903'), ago(60))] } as Board['history'],
  }));
  const done = homeRow(page, '903');
  expect((await rowFacts(done)).slice(0, 2)).toEqual(['Landed', '#903']);
  const look = (locator: Locator) => css(locator, 'color', 'font-weight');
  same({
    done: await look(done.getByText('Landed', { exact: true })),
    neutral: await look(homeRow(page, '904').getByText('Next: plan')),
  });
});

test('2e a waiter in the Agents panel has the neutral state of a card', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.columns.running.push(card(key('912'), { step: 'plan', state: 'slot-wait' }));
    next.slots = {
      ...next.slots,
      line: [{ id: 'w1', issue: '907', step: 'plan', why: 'next', at: Date.now(), reason: 'a reason' }],
    } as unknown as Board['slots'];
    return next;
  });
  const look = (locator: Locator) => css(locator, 'color', 'font-weight');
  const waiter = await look(page.locator('[data-list="agents"]').getByText(/^Starts next/));
  await agents(page);
  same({ card: await look(cardOf(page, '912').getByText('waits for a free slot')), waiter });
});

test('3e a fine age of one issue', async ({ page, board }) => {
  const now = Date.now();
  await page.clock.setFixedTime(now);
  await open(page, board, (next) => {
    next.columns.needs.push(
      card(key('905'), {
        sessionId: 's-905',
        agent: 'claude',
        step: 'plan',
        state: 'waits',
        since: new Date(now - 119_000).toISOString(),
      }),
    );
    return next;
  });
  await expect(homeRow(page, '905').locator('time')).toHaveText('1m 59s');
  await agents(page);
  await expect(cardOf(page, '905').locator('time')).toHaveText('1m 59s');
});

test('3c the age of a live session in the Agents panel', async ({ page, board }) => {
  await open(page, board);
  await expect(page.locator('[data-list="agents"] li', { hasText: '#911' }).locator('time')).toHaveText(/^2m \d\ds$/);
});

test('2d a waiting card is neutral in Started', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.columns.waiting.push(card(key('905'), { step: 'plan', state: 'blocked', reason: 'waits for #901' }));
    const queue = queueOf([key('905')], 1) as NonNullable<Board['queue']>;
    Object.assign(queue.record as object, {
      entries: [
        {
          number: '905',
          state: 'running',
          activeHost: null,
          waitId: null,
          current: null,
          last: null,
          reason: null,
          act: null,
          request: null,
          launch: null,
        },
      ],
    });
    return { ...next, queue };
  });
  const add = await addRow(page, '907');
  same({
    started: await css(queueRow(page, '905').getByText('Waits for #901'), 'color'),
    neutral: await css(add.getByText('Next: plan'), 'color'),
  });
});

test('3d a starting session shows no age in the Agents panel', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.columns.running.push(card(key('912'), { sessionId: 's-912', step: 'implement', state: 'starts' }));
    return next;
  });
  await expect(page.locator('[data-list="agents"] li', { hasText: '#912' }).locator('.text-xs')).toHaveText(
    'implement · #912 · no changes yet',
  );
});

test('16 the grip stays at its place at the start of a drag', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Control');
  const grip = page.locator('#agent-picker li [data-handle]').first();
  const before = await boxOf(grip.locator('svg'));
  const x = before.x + before.width / 2;
  const y = before.y + before.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 8);
  const during = await boxOf(page.locator('#agent-picker > [aria-hidden="true"] svg').first());
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect({ x: during.x, y: during.y }).toEqual({ x: before.x, y: before.y + 8 });
});

test('1e a Started row shows the step of its card when its entry has none', async ({ page, board }) => {
  await open(page, board, (next) => {
    next.columns.waiting.push(card(key('905'), { step: 'plan', state: 'blocked', reason: 'waits for #901' }));
    const queue = queueOf([key('905')], 1) as NonNullable<Board['queue']>;
    Object.assign(queue.record as object, {
      entries: [
        {
          number: '905',
          state: 'running',
          activeHost: null,
          waitId: null,
          current: null,
          last: null,
          reason: null,
          act: null,
          request: null,
          launch: null,
        },
      ],
    });
    return { ...next, queue };
  });
  await openQueue(page);
  await expect(queueRow(page, '905').getByRole('img', { name: /: plan$/ })).toHaveCount(1);
});

test('17 the issue state has no fill', async ({ page, board }) => {
  await open(page, board);
  await page.route('**/api/issue*', (route) => route.fulfill({ json: issue }));
  await homeRow(page, '904').locator('[data-slot="title"], button').first().click();
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  const word = page.getByRole('dialog').getByText('Open', { exact: true });
  expect(await css(word.locator('..'), 'background-color')).toEqual(['rgba(0, 0, 0, 0)']);
});

test('4c the head of each Queue frame is 44px high', async ({ page, board }) => {
  await open(page, board);
  await openQueue(page);
  const height = async (line: Locator) => (await boxOf(line)).height;
  const heading = (name: string | RegExp) => page.locator('#queue').getByRole('heading', { level: 3, name });
  expect({
    started: await height(heading('Started').locator('..')),
    next: await height(heading('Up next').locator('..')),
    add: await height(heading(/^Add from the board/)),
  }).toEqual({ started: 44, next: 44, add: 44 });
});

test('15b the icon of a starting session turns at the fast speed', async ({ page, board }) => {
  await open(page, board, undefined, coordinator('starting'));
  await area(page, 'Coordinator');
  expect(await css(page.locator('#coordinator-head-state .icon'), 'animation-duration')).toEqual(['0.9s']);
});

test('15 the state of the coordinator session', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Coordinator');
  expect(await css(page.locator('#coordinator-head-state'), 'background-color')).toEqual(['rgba(0, 0, 0, 0)']);
});
