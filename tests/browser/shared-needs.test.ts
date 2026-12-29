import type { Board, ChatEntry, CoordinatorView, IssueView } from '../../engine/board/types.ts';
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
const homeRow = (page: Page, number: string) => page.locator(`#area-home li[data-number="${number}"]`);
const css = (locator: Locator, ...names: string[]) =>
  locator.evaluate((element, wanted) => {
    const style = (
      element.ownerDocument as unknown as {
        defaultView: { getComputedStyle(node: unknown): { getPropertyValue(name: string): string } };
      }
    ).defaultView.getComputedStyle(element);
    return wanted.map((name) => style.getPropertyValue(name));
  }, names);
const token = (page: Page, name: string) =>
  page.evaluate<string>(
    `(()=>{const i=document.createElement("i");i.style.color="var(${name})";document.body.append(i);const c=getComputedStyle(i).color;i.remove();return c})()`,
  );
const queueRow = (page: Page, number: string) => page.locator(`#queue li[data-number="${number}"]`);
const agents = async (page: Page) => {
  await area(page, 'Board');
  await page.locator('#tab-agents').click();
};
const cardOf = (page: Page, number: string) => page.locator(`#tp-board .card[data-key="k-${number}"]`);
const queueFrame = (page: Page, name: string) =>
  page.locator('#queue section').filter({ has: page.getByRole('heading', { level: 3, name }) });
const uncounted = async (page: Page, name: string) => {
  const frame = queueFrame(page, name);
  await expect(frame.locator(':scope > div').first()).toHaveText(name);
  await expect(frame.getByText('Not read yet', { exact: true })).toBeVisible();
};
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

const BOOM = 'the tracker gives no answer';
const look = async (line: Locator) => {
  const [size, background, radius, edge] = await css(
    line,
    'font-size',
    'background-color',
    'border-top-left-radius',
    'border-top-width',
  );
  return { size, background, radius, edge };
};
const failed = (next: Board): Board =>
  ({
    ...next,
    history: null,
    picker: { ...next.picker, error: BOOM },
    queue: { ...next.queue, error: BOOM },
    slots: { ...next.slots, error: BOOM },
    source: { ...next.source, error: BOOM },
    trends: { ...next.trends, delivery: { ...next.trends.delivery, windows: null, error: BOOM } },
  }) as unknown as Board;
const openFailed = async (page: Page, board: string) => {
  await open(page, board, failed);
  await page.route('**/api/issue*', (route) => route.fulfill({ status: 502, json: { error: BOOM } }));
  await page.route('**/api/coordinator*', (route) =>
    route.fulfill({
      json: {
        view: coordinator(),
        chat: { session: 's-1', revision: '1', entries: chat },
        dialog: null,
        readAt: new Date().toISOString(),
        error: BOOM,
      },
    }),
  );
};

test('1 a failed read has one form and one start of its words', async ({ page, board }) => {
  await openFailed(page, board);
  const lines: Record<string, Locator> = {
    shell: page.locator('#stale'),
    slots: page.locator('#area-home').getByText(BOOM),
  };
  const looks: Record<string, unknown> = {};
  const words: Record<string, string> = {};
  const roles: Record<string, string | null> = {};
  const take = async (name: string, line: Locator) => {
    await expect(line).toBeVisible();
    roles[name] = await line.getAttribute('role');
    looks[name] = await look(line);
    words[name] = (await line.innerText()).replace(/^(Cannot read the ).*/s, '$1');
  };
  for (const [name, line] of Object.entries(lines)) await take(name, line);
  await openQueue(page);
  await take('queue', page.locator('#queue').getByText(/^The queue state is unavailable|^Cannot read/));
  await page.locator('#tab-history').click();
  await take('history', page.locator('#history-pane').getByText(BOOM));
  await area(page, 'Coordinator');
  await take('coordinator', page.locator('#coordinator-banner'));
  expect(await css(page.locator('#coordinator-banner').locator('..'), 'padding')).toEqual(['16px']);
  await area(page, 'Control');
  const agents = page.locator('#agent-picker p:not(.sr-only)').getByText(BOOM);
  await take('agents', agents);
  await expect(agents).toHaveText(`Cannot read the agent state: ${BOOM}. This is the last good read.`);
  expect(await css(agents, 'margin')).toEqual(['16px']);
  await area(page, 'Throughput');
  await take(
    'throughput',
    page
      .locator('#area-throughput')
      .getByText(/^The history read failed|^Cannot read/)
      .first(),
  );
  await area(page, 'Home');
  await homeRow(page, '904').locator('[data-slot="title"], button').first().click();
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  await take('issue', page.getByRole('dialog').getByText(BOOM));
  expect(roles).toEqual({
    shell: 'alert',
    queue: 'alert',
    slots: 'status',
    history: 'status',
    coordinator: 'status',
    agents: null,
    throughput: 'status',
    issue: 'status',
  });
  expect({ looks, words }).toEqual({
    looks: Object.fromEntries(Object.keys(looks).map((name) => [name, looks.issue])),
    words: Object.fromEntries(Object.keys(words).map((name) => [name, 'Cannot read the '])),
  });
});

test('1b a failed read gives the time of the last good read', async ({ page, board }) => {
  await open(page, board, (next) => ({
    ...next,
    queue: { ...next.queue, error: BOOM } as Board['queue'],
    source: { readAt: ago(5), error: BOOM },
  }));
  const dated = /This is the last good read, from \d\d:\d\d\.$/;
  await expect(page.locator('#stale')).toHaveText(dated);
  await openQueue(page);
  await expect(page.locator('#queue').getByText(/^Cannot read the queue/)).toHaveText(dated);
  await page.locator('#tab-history').click();
  await expect(page.locator('#history-pane').getByText(/^Cannot read the history/)).toHaveText(dated);
});

test('2 a read that runs has one start of its words', async ({ page, board }) => {
  await open(
    page,
    board,
    (next) =>
      ({
        ...next,
        history: null,
        trends: { ...next.trends, delivery: { ...next.trends.delivery, windows: null, error: null } },
      }) as unknown as Board,
  );
  await page.route('**/api/issue*', () => {});
  const words: Record<string, string> = {};
  const looks: Record<string, string[]> = {};
  const take = async (name: string, line: Locator) => {
    await expect(line).toBeVisible();
    words[name] = await line.innerText();
    looks[name] = await css(line, 'font-size', 'font-weight', 'color');
  };
  await area(page, 'Board');
  await page.locator('#tab-history').click();
  await take('history', page.locator('#history-pane').getByText(/the history$/));
  await area(page, 'Throughput');
  await take(
    'throughput',
    page
      .locator('#area-throughput')
      .getByText(/history$/)
      .first(),
  );
  await area(page, 'Home');
  await homeRow(page, '904').locator('[data-slot="title"], button').first().click();
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  await take('issue', page.getByRole('dialog').getByText(/the issue/));
  expect({ words, looks }).toEqual({
    words: { history: 'Reading the history', throughput: 'Reading the history', issue: 'Reading the issue' },
    looks: { history: looks.issue, throughput: looks.issue, issue: looks.issue },
  });

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.route('**/api/board*', () => {});
  await page.goto(board);
  await area(page, 'Home');
  await expect(page.locator('#area-home').getByText('Reading the board', { exact: true })).toBeVisible();
  await area(page, 'Board');
  await page.locator('#tab-queue').click();
  await expect(page.locator('#queue').getByText('Reading the board', { exact: true })).toBeVisible();
  const title = page.locator('#queue').getByRole('heading', { level: 2, name: 'Issue queue' });
  await expect(title).toBeVisible();
  const waiting = page.locator('#queue').getByText('Reading the board', { exact: true });
  const [inset = ''] = await css(waiting, 'padding-left');
  expect((await boxOf(waiting)).x + Number.parseFloat(inset)).toBe((await boxOf(title)).x);
  await area(page, 'Throughput');
  await expect(page.locator('#area-throughput').getByText('Reading the board', { exact: true })).toBeVisible();
});

test('3 an arrow key opens the next tab', async ({ page, board }) => {
  await open(page, board);
  await page.route('**/api/issue*', (route) => route.fulfill({ json: issue }));
  const next = async (list: Locator) => {
    await list.getByRole('tab', { selected: true }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(list.getByRole('tab').nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(list.getByRole('tab').nth(1)).toBeFocused();
  };
  await next(page.getByRole('tablist', { name: 'Show' }));
  await agents(page);
  await next(page.getByRole('tablist', { name: 'Work views' }));
  await agents(page);
  await cardOf(page, '904').focus();
  await page.keyboard.press('Space');
  await next(page.getByRole('tablist', { name: 'Card details' }));
});

test('4 the count of a tab shows 0', async ({ page, board }) => {
  await open(page, board, (next) => ({
    ...next,
    queue: { record: null, error: BOOM, actions: { add: false, edit: false }, items: [] },
  }));
  await area(page, 'Board');
  await expect(page.locator('#tab-queue')).toHaveText('Queue ');
  await area(page, 'Home');
  await page.unrouteAll({ behavior: 'ignoreErrors' });

  await open(page, board, (next) => ({ ...next, queue: queueOf([], 1) }));
  await page.route('**/api/issue*', (route) => route.fulfill({ json: issue }));
  const home = page.locator('#area-home').getByRole('tab', { name: 'Failed 0 issues', exact: true });
  await expect(home.getByText(/^0/)).toBeVisible();
  await area(page, 'Board');
  await expect(page.locator('#tab-queue').getByText(/^0/)).toBeVisible();
  await agents(page);
  await cardOf(page, '904').focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('tab', { name: /^Conversation \d+$/ })).toBeVisible();

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.route('**/api/board*', () => {});
  await page.goto(board);
  await area(page, 'Home');
  await expect(page.locator('#area-home').getByRole('tab', { name: 'Failed', exact: true })).toBeVisible();
  await area(page, 'Board');
  await expect(page.locator('#tab-queue')).toHaveText('Queue ');
});

test('7 the chevron of a fold stands before its label at one size', async ({ page, board }) => {
  await open(page, board, (next) => {
    const epic = { number: key('950'), title: 'an epic' };
    const rowHold = { place: 'waiting', group: '901', open: [{ ref: '#901', title: 'title of 901' }], closed: [] };
    next.columns.idle = [
      card(key('907'), { step: 'plan', epic } as never),
      card(key('908'), { step: 'plan', epic } as never),
    ];
    next.columns.waiting = [
      card(key('905'), { step: 'plan', state: 'blocked', reason: 'waits for #901', rowHold } as never),
    ];
    next.columns.running = [
      card(key('911'), {
        sessionId: 's-911',
        agent: 'claude',
        step: 'implement',
        state: 'works',
        since: ago(2),
        screen: ['the last line'],
      }),
    ];
    return next;
  });
  const form = async (fold: Locator) => {
    const chevron = await boxOf(fold.locator('.i-chevron'));
    const box = await boxOf(fold);
    return { size: chevron.width, isFirst: chevron.x - box.x < 24 };
  };
  const slots = await form(page.getByRole('button', { name: /slots in use/ }));
  await agents(page);
  const waiting = await form(page.locator('#tp-board summary').first());
  const epic = await form(page.locator('#tp-board .epic-row').first());
  await cardOf(page, '911').focus();
  await page.keyboard.press('Space');
  const lines = await form(page.getByRole('button', { name: 'Show the last terminal lines', exact: true }));
  await page.locator('#details-close').click();
  await openQueue(page);
  const add = await form(page.getByRole('button', { name: /^Add from the board/ }));
  await area(page, 'Coordinator');
  const run = page.getByRole('button', { name: /^Ran 1 step/ }).first();
  const steps = await form(run);
  await run.click();
  const call = await form(page.getByRole('button', { name: /^Used Bash/ }).first());
  same({ waiting, epic, add, slots, lines, steps, call });
  expect(waiting).toEqual({ size: 14, isFirst: true });
});

const withLanding = (commitUrl: string | null) => (next: Board) => ({
  ...next,
  history: {
    ...next.history,
    head: 'a'.repeat(40),
    entries: [{ ...landed(key('903'), ago(60)), commitUrl }],
  } as Board['history'],
});

test('8 the commit of a landing is a link', async ({ page, board }) => {
  await open(page, board, withLanding('http://127.0.0.1/commit'));
  await page.route('**/api/issue*', (route) => route.fulfill({ json: issue }));
  const link = { name: `Commit ${'a'.repeat(40)}`, exact: true };
  const short = 'a'.repeat(7);
  await expect(homeRow(page, '903').getByRole('link', link).getByText(short)).toBeVisible();
  const home = await homeRow(page, '903').getByRole('link', link).count();
  await homeRow(page, '903').locator('button').first().click();
  await expect(page.getByRole('dialog').getByRole('link', link).getByText(short)).toBeVisible();
  const inline = page.getByRole('dialog').getByRole('link', link);
  expect(await css(inline, 'text-decoration-line', 'font-size')).toEqual([
    'underline',
    ...(await css(inline.locator('..'), 'font-size')),
  ]);
  const details = await page.getByRole('dialog').getByRole('link', link).count();
  await page.keyboard.press('Escape');
  await area(page, 'Board');
  await page.locator('#tab-history').click();
  await expect(page.locator('#history-pane').getByRole('link', link).getByText(short)).toBeVisible();
  const history = await page.locator('#history-pane').getByRole('link', link).count();
  expect({ history, home, details }).toEqual({ history: 1, home: 1, details: 1 });
});

test('8b a commit with no URL is plain text', async ({ page, board }) => {
  await open(page, board, withLanding(null));
  await page.route('**/api/issue*', (route) => route.fulfill({ json: issue }));
  const short = 'a'.repeat(7);
  const seen = async (line: Locator) => {
    await expect(line).toContainText(short);
    return line.getByRole('link', { name: /^Commit / }).count();
  };
  const home = await seen(homeRow(page, '903'));
  await homeRow(page, '903').locator('button').first().click();
  const details = await seen(page.getByRole('dialog'));
  await page.keyboard.press('Escape');
  await area(page, 'Board');
  await page.locator('#tab-history').click();
  expect({ history: await seen(page.locator('#history-pane')), home, details }).toEqual({
    history: 0,
    home: 0,
    details: 0,
  });
});

test('9 a press on the title of an issue opens its details', async ({ page, board }) => {
  await open(page, board, (next) => {
    for (const each of Object.values(next.columns).flat()) each.url = 'http://127.0.0.1/issue';
    const history = { ...next.history, head: 'a'.repeat(40), entries: [landed(key('904'), ago(60))] };
    return { ...next, history: history as Board['history'] };
  });
  await page.route('**/api/issue*', (route) => route.fulfill({ json: issue }));
  const opens = async (row: Locator, number: string) => {
    await row.getByRole('button', { name: `title of ${number}`, exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  };
  await opens(homeRow(page, '904'), '904');
  await area(page, 'Board');
  await page.locator('#tab-history').click();
  await expect(page.locator('#history-pane li[data-number="904"]')).toBeVisible();
  await openQueue(page);
  for (const number of ['904', '911']) {
    await opens(queueRow(page, number), number);
    await expect(page.locator('#tab-queue')).toHaveAttribute('aria-selected', 'true');
    await expect(queueRow(page, number).getByRole('button', { name: `title of ${number}` })).toBeFocused();
  }
  await page.locator('#tab-history').click();
  const landing = page.locator('#history-pane li[data-number="904"]');
  await opens(landing, '904');
  await expect(landing.getByRole('button', { name: 'title of 904' })).toBeFocused();
});

test('9b a queue row with no card has a plain title', async ({ page, board }) => {
  await open(page, board, (next) => ({ ...next, queue: queueOf([key('999')], 1) }));
  await openQueue(page);
  await expect(queueRow(page, '999').getByText('Issue #999', { exact: true })).toBeVisible();
  await expect(queueRow(page, '999').getByRole('button', { name: 'Issue #999' })).toHaveCount(0);
});

test('11 the act that opens the details has one name', async ({ page, board }) => {
  await open(page, board);
  const act = homeRow(page, '904').getByRole('button', { name: 'Show the details: title of 904', exact: true });
  await expect(act).toHaveText('Show the details');
  await agents(page);
  await cardOf(page, '904')
    .getByRole('button', { name: /^More actions/ })
    .click();
  await expect(page.getByRole('menu').getByText('Show the details', { exact: true })).toBeVisible();
});

test('15 a busy act that is also disabled has the busy look', async ({ page, board }) => {
  await open(page, board);
  await page.route('**/api/go', () => {});
  await page.route('**/api/coordinator/say', () => {});
  const looks: Record<string, string[]> = {};
  const take = async (name: string, act: Locator) => {
    await act.click();
    await expect(act).toHaveAttribute('aria-busy', 'true');
    await expect(act).toHaveAttribute('aria-disabled', 'true');
    await act.evaluate((element) =>
      Promise.all(
        (element as unknown as { getAnimations(): { finished: Promise<unknown> }[] })
          .getAnimations()
          .map((each) => each.finished),
      ),
    );
    looks[name] = await css(act, 'opacity', 'cursor');
  };
  await area(page, 'Coordinator');
  await page.locator('#coordinator-field').fill('go on');
  await take('send', page.locator('#coordinator').getByRole('button', { name: /^Send/ }));
  await agents(page);
  await take(
    'card',
    cardOf(page, '911')
      .locator('[data-slot="button"]')
      .filter({ hasText: /^(Go|Focusing)$/ }),
  );
  expect(looks).toEqual({ send: ['0.7', 'progress'], card: ['0.7', 'progress'] });
});

test('5 the gap between two frames', async ({ page, board }) => {
  await open(page, board);
  const gap = async (frames: Locator, axis: 'x' | 'y') => {
    const [first, second] = [await boxOf(frames.nth(0)), await boxOf(frames.nth(1))];
    return Math.round(axis === 'y' ? second.y - first.y - first.height : second.x - first.x - first.width);
  };
  const home = await gap(page.locator('#area-home .shadow-raise.bg-card'), 'x');
  await openQueue(page);
  const queue = await gap(page.locator('#queue .shadow-raise.bg-card'), 'y');
  await area(page, 'Control');
  const control = await gap(page.locator('#area-control section.shadow-raise'), 'y');
  await area(page, 'Throughput');
  same({ throughput: await gap(page.locator('#area-throughput').getByRole('group'), 'x'), control, home, queue });
});

test('6 the state beside a title', async ({ page, board }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, board);
  const form = async (label: Locator) => {
    const icon = await boxOf(label.locator('.icon'));
    return { size: (await css(label, 'font-size'))[0], icon: icon.width };
  };
  await area(page, 'Coordinator');
  const session = await form(page.locator('#coordinator-head-state > span').first());
  await openQueue(page);
  const word = page.locator('#queue header').getByText('The queue runs', { exact: true });
  same({ session, queue: await form(word.locator('xpath=ancestor-or-self::span[.//*[contains(@class,"icon")]][1]')) });
});

test('10 a value beside its name', async ({ page, board }) => {
  await open(page, board);
  await page.route('**/api/issue*', (route) => route.fulfill({ json: issue }));
  const form = (value: Locator) => css(value, 'color', 'font-weight', 'font-size');
  const engine = await form(page.locator('#area-home').getByRole('region', { name: 'Engine' }).locator('dd').first());
  await area(page, 'Throughput');
  const throughput = await form(page.locator('#area-throughput dd').first());
  await agents(page);
  await cardOf(page, '904').focus();
  await page.keyboard.press('Space');
  same({ details: await form(page.getByRole('dialog').locator('dd').first()), engine, throughput });
});

test('12 the space around the separator of two facts', async ({ page, board }) => {
  await open(page, board, (next) => ({
    ...next,
    history: { ...next.history, head: 'a'.repeat(40), entries: [landed(key('903'), ago(60))] } as Board['history'],
  }));
  const width = async (line: Locator) => {
    const text = (await line.innerText()).replace(/\s+/g, ' ');
    return line
      .evaluate((node) => {
        const view = node.ownerDocument as unknown as {
          createRange(): { selectNodeContents(at: unknown): void; getClientRects(): { left: number; right: number }[] };
        };
        const kids = [...(node as unknown as { children: unknown[] }).children] as { textContent: string }[];
        const facts = kids.filter((kid) => kid.textContent.trim() !== '·');
        const edge = (at: unknown) => {
          const range = view.createRange();
          range.selectNodeContents(at);
          const rects = [...range.getClientRects()];
          return {
            left: Math.min(...rects.map((rect) => rect.left)),
            right: Math.max(...rects.map((rect) => rect.right)),
          };
        };
        return Math.round(edge(facts[1]).left - edge(facts[0]).right);
      })
      .then((gap) => ({ gap, text }));
  };
  const home = await width(homeRow(page, '904').locator('[data-slot="meta"] > span').first());
  const panel = await width(page.locator('#area-home [data-list="agents"] [data-slot="meta"] > span').first());
  await agents(page);
  const shown = await width(cardOf(page, '904').locator('[data-slot="meta"] > span'));
  await area(page, 'Board');
  await page.locator('#tab-history').click();
  const history = await width(page.locator('#history-pane li [data-slot="meta"] > span').first());
  same({ card: shown.gap, home: home.gap, panel: panel.gap, history: history.gap });
});

test('13 the head of a frame has one height', async ({ page, board }) => {
  await open(page, board, (next) => ({
    ...next,
    history: { ...next.history, head: 'a'.repeat(40), entries: [landed(key('903'), ago(60))] } as Board['history'],
  }));
  const height = async (line: Locator) => Math.round((await boxOf(line)).height);
  const home = page.locator('#area-home');
  const needs = await height(home.locator('section[aria-label="Needs you"] > header'));
  const done = await height(home.locator('section[aria-label="Done"] > header'));
  await openQueue(page);
  const queue = await height(page.locator('#queue').getByRole('heading', { level: 3, name: 'Started' }).locator('..'));
  const add = await height(page.getByRole('button', { name: /^Add from the board/ }));
  await area(page, 'Control');
  const control = (id: string) => height(page.locator(`#${id}-title`).locator('..'));
  same({
    add,
    queue,
    done,
    needs,
    auto: await control('ctl-auto'),
    status: await control('ctl-status'),
    prefs: await control('ctl-prefs'),
    updates: await control('ctl-updates'),
  });
});

test('14 the words for the size of the queue', async ({ page, board }) => {
  await open(page, board);
  const sizes = async () => {
    const home = await page.locator('#area-home dl > div').filter({ hasText: 'Queue' }).locator('dd').innerText();
    await openQueue(page);
    return { home, queue: await page.locator('#queue header > .ml-auto').innerText() };
  };
  expect(await sizes()).toEqual({ home: '2 issues', queue: '2 issues' });
});

test('14b an empty queue reads Empty', async ({ page, board }) => {
  await open(page, board, (next) => ({ ...next, queue: queueOf([], 1) }));
  await expect(page.locator('#area-home dl > div').filter({ hasText: 'Queue' }).locator('dd')).toHaveText('Empty');
  await openQueue(page);
  await expect(page.locator('#queue header > .ml-auto')).toHaveText('Empty');
  await expect(queueFrame(page, 'Started').locator(':scope > div').first()).toHaveText('Started0 issues');
  await expect(queueFrame(page, 'Started').getByText('No issue is running', { exact: true })).toBeVisible();
  await expect(queueFrame(page, 'Up next').locator(':scope > div').first()).toHaveText('Up next0 issues');
  await expect(queueFrame(page, 'Up next').getByText('No issue waits', { exact: true })).toBeVisible();
});

test('14c a queue of unknown size reads no count', async ({ page, board }) => {
  await open(page, board, (next) => ({
    ...next,
    queue: { ...queueOf([], 1), record: null, error: 'no queue' } as Board['queue'],
  }));
  await expect(page.locator('#area-home dl > div').filter({ hasText: 'Queue' }).locator('dd')).toHaveText(
    'Not read yet',
  );
  await openQueue(page);
  await expect(page.locator('#queue header > .ml-auto')).toHaveText('Not read yet');
  for (const name of ['Started', 'Up next']) await uncounted(page, name);
});

test('14d a board with no queue view reads no count', async ({ page, board }) => {
  await open(page, board, (next) => ({ ...next, queue: null }));
  await expect(page.locator('#area-home dl > div').filter({ hasText: 'Queue' }).locator('dd')).toHaveText(
    'Not read yet',
  );
  await openQueue(page);
  await expect(page.locator('#queue header > .ml-auto')).toHaveText('Not read yet');
  await expect(page.locator('#tab-queue')).toHaveText('Queue');
  for (const name of ['Started', 'Up next']) await uncounted(page, name);
});

const none = { needs: [], waiting: [], running: [], idle: [], human: [] };
const homeTab = (page: Page, name: string) => page.locator('#area-home').getByRole('tab', { name, exact: true });
const openHome = async (page: Page, board: string, patch: (next: Board) => Board) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await arrange(page, (next) => patch({ ...shape(next), columns: none }));
  await page.goto(board);
  await area(page, 'Home');
};

test('16 Home gives no count and no claim for data that was not read', async ({ page, board }) => {
  const home = page.locator('#area-home');
  const needs = home.locator('section[aria-label="Needs you"]');
  const done = home.locator('section[aria-label="Done"]');
  const agentsPanel = home.getByRole('region', { name: 'Agents' });

  await openHome(page, board, (next) => ({ ...next, history: null, source: { readAt: null, error: BOOM } }));
  await expect(homeTab(page, 'Running 0 issues')).toBeVisible();
  for (const name of ['All', 'Needs you', 'Failed', 'Done']) await expect(homeTab(page, name)).toBeVisible();
  await expect(needs.getByText('Not read yet', { exact: true })).toBeVisible();
  await expect(agentsPanel.getByText('No agent runs', { exact: true })).toBeVisible();
  await homeTab(page, 'Failed').click();
  await expect(home.locator('section[aria-label="Failed"]').getByText('Not read yet', { exact: true })).toBeVisible();
  await homeTab(page, 'Done').click();
  await expect(done.getByText('Not read yet', { exact: true })).toBeVisible();

  await openHome(page, board, (next) => ({ ...next, terminal: { ok: false, error: BOOM } }));
  await expect(agentsPanel.getByText('Not read yet', { exact: true })).toBeVisible();
  for (const name of ['All', 'Running', 'Needs you', 'Failed']) await expect(homeTab(page, name)).toBeVisible();
  await expect(homeTab(page, 'Done 0 issues')).toBeVisible();
  await expect(needs.getByText('Not read yet', { exact: true })).toBeVisible();
  await expect(needs).not.toContainText('Nothing waits for you');
  await homeTab(page, 'Failed').click();
  await expect(home.locator('section[aria-label="Failed"]').getByText('Not read yet', { exact: true })).toBeVisible();

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await open(page, board, (next) => ({ ...next, terminal: { ok: false, error: BOOM } }));
  await area(page, 'Home');
  await expect(homeRow(page, '901')).toBeVisible();
  await expect(homeTab(page, 'Needs you')).toBeVisible();

  await openHome(page, board, (next) => ({ ...next, source: { readAt: ago(5), error: BOOM } }));
  for (const name of ['All', 'Running', 'Needs you', 'Failed', 'Done'])
    await expect(homeTab(page, `${name} 0 issues`)).toBeVisible();
  await expect(needs.getByText('Nothing waits for you', { exact: true })).toBeVisible();
  await expect(needs.getByText('No agent runs', { exact: true })).toBeVisible();
  await homeTab(page, 'Done 0 issues').click();
  await expect(done.getByText('Nothing finished since you looked', { exact: true })).toBeVisible();
});

test('17 a failed read keeps the chat Ink, and an old chat turns its Ink text Ink Muted', async ({ page, board }) => {
  const log = page.locator('#coordinator-log');
  await openFailed(page, board);
  await area(page, 'Coordinator');
  await expect(page.locator('#coordinator-banner')).toContainText('Cannot read the');
  const ink = ['1', await token(page, '--fg')];
  const muted = ['1', await token(page, '--fg2')];
  expect(muted).not.toEqual(ink);
  expect(await css(log, 'opacity', 'color')).toEqual(ink);

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  let view = coordinator();
  await arrange(page, (next) => ({ ...shape(next), coordinator: view }));
  await page.route('**/api/coordinator*', (route) =>
    route.fulfill({
      json: {
        view,
        chat: view.sessionId ? { session: 's-1', revision: '1', entries: chat } : null,
        dialog: null,
        readAt: new Date().toISOString(),
        error: null,
      },
    }),
  );
  await page.goto(board);
  await area(page, 'Coordinator');
  await expect.poll(() => css(log, 'opacity', 'color')).toEqual(ink);
  view = coordinator('starting');
  await expect.poll(() => css(log, 'opacity', 'color'), { timeout: 15_000 }).toEqual(muted);
  view = coordinator();
  await expect.poll(() => css(log, 'opacity', 'color')).toEqual(ink);
  view = { ...coordinator('none'), sessionId: null };
  await expect(page.getByRole('button', { name: 'Start a new session', exact: true })).toBeVisible();
  await expect.poll(() => css(log, 'opacity', 'color')).toEqual(muted);
});

test('18 a long fact in a row of Home is not cut', async ({ page, board }) => {
  const label = `${'usage '.repeat(30)}${'x'.repeat(200)}`;
  await open(page, board, (next) => {
    next.columns.needs.push(
      card(key('905'), {
        step: 'plan',
        state: 'failed',
        since: ago(3),
        failure: { cause: 'provider-fault', label },
      } as never),
    );
    return next;
  });
  const meta = homeRow(page, '905').locator('[data-slot="meta"]');
  await expect(meta).toContainText('x'.repeat(200));
  const past = await meta.evaluate((node) => {
    const element = node as unknown as {
      parentElement: { getBoundingClientRect(): { right: number } };
      ownerDocument: {
        createRange(): { selectNodeContents(at: unknown): void; getClientRects(): { right: number }[] };
      };
    };
    const range = element.ownerDocument.createRange();
    range.selectNodeContents(element);
    const text = Math.max(...[...range.getClientRects()].map((rect) => rect.right));
    return text - element.parentElement.getBoundingClientRect().right;
  });
  expect(past).toBeLessThanOrEqual(1);
});

test('19 Add from the board gives no count and no claim before the tracker was read', async ({ page, board }) => {
  const trigger = page.locator('#queue').getByRole('button', { name: /^Add from the board/ });
  const frame = page
    .locator('#queue section')
    .filter({ has: page.getByRole('button', { name: /^Add from the board/ }) });
  const read = async (readAt: string | null) => {
    await openHome(page, board, (next) => ({ ...next, source: { readAt, error: BOOM } }));
    await openQueue(page);
    if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
  };

  await read(null);
  await expect(trigger).toHaveText('Add from the board');
  await expect(frame.getByText('Not read yet', { exact: true })).toBeVisible();

  await read(ago(5));
  await expect(trigger).toHaveText('Add from the board0 issues');
  await expect(frame.getByText('No runnable issues are available', { exact: true })).toBeVisible();
});

test('20 a first read that failed shows the error and no reading line', async ({ page, board }) => {
  let reads = 0;
  await page.route('**/api/board*', (route) => (reads++ ? undefined : route.fulfill({ status: 500 })));
  await page.goto(board);
  const failure = page.locator('#stale');
  const down = 'The board server does not answer';
  const unread = async () => {
    await expect(failure).toHaveText(`Cannot read the board: ${down}`);
    await expect(failure).toBeVisible();
    for (const name of ['Home', 'Throughput', 'Queue']) {
      if (name === 'Queue') await openQueue(page);
      else await area(page, name);
      const screen = page.locator(name === 'Queue' ? '#queue' : `#area-${name.toLowerCase()}`);
      await expect(screen.getByRole('heading', { level: 2 }).first()).toBeVisible();
      await expect(screen.getByText('Reading the board', { exact: true })).toHaveCount(0);
    }
    await area(page, 'Board');
    await page.locator('#tab-history').click();
    const history = page.locator('#history-pane');
    await expect(history.getByText(`Cannot read the history: ${down}`, { exact: true })).toBeVisible();
    await expect(history.getByText('Reading the history', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: `Control, Issues: ${down}` })).toBeVisible();
    await area(page, 'Control');
    await expect(page.locator('#ctl-auto').getByText(down, { exact: true })).toBeVisible();
  };
  await unread();
  await expect.poll(() => reads, { timeout: 15_000 }).toBeGreaterThan(1);
  await unread();
});
