import { randomUUID } from 'node:crypto';
import type { Board, HistoryRow, VisualState } from '../../engine/board/types.ts';
import {
  type QueueAction,
  type QueueEntry,
  type QueueItem,
  type QueueView,
  queueAction,
  queueView,
} from '../../engine/lib/queue/types.ts';
import { useGrammar } from '../../engine/lib/tracker/grammar.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import type { APIRequestContext, Page } from '../../engine/node_modules/@playwright/test/index.js';
import { expect } from '../../engine/node_modules/@playwright/test/index.js';
import { test, titles } from './fixture.ts';
import { card } from './scene.ts';

useGrammar('local');
test.afterAll(() => useGrammar('github'));

type Run = NonNullable<QueueEntry['current']>;

const run = (step: string): Run => ({ kind: 'run', step, lane: null, state: 'planned' }) as Run;

const entry = (number: IssueKey, state: 'me-gate' | 'error', step: string): QueueEntry => ({
  number,
  state,
  activeHost: null,
  waitId: null,
  current: run(step),
  last: null,
  reason: null,
  act: null,
  request: null,
  launch: null,
});

const landed = (number: IssueKey, title: string, visual: VisualState, sha: string): HistoryRow => ({
  number,
  title,
  url: `http://127.0.0.1/issues/${number}`,
  domains: [],
  sha,
  commitUrl: `http://127.0.0.1/commit/${sha}`,
  committedAt: '2026-12-24T10:00:00Z',
  visual,
});

class Scene {
  readonly id = randomUUID();
  revision = 1;
  numbers: IssueKey[] = [];
  entries: QueueEntry[] = [];
  historyRows: HistoryRow[] | null = null;
  readonly renames = new Map<IssueKey, string>();
  readonly posts: QueueAction[] = [];
  gate: Promise<void> | null = null;

  constructor(readonly tracked: IssueKey[]) {}

  set(numbers: IssueKey[], entries: QueueEntry[]) {
    this.numbers = numbers;
    this.entries = entries;
    this.revision++;
  }

  hold() {
    let release = () => {};
    this.gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    return () => {
      this.gate = null;
      release();
    };
  }

  reduce(action: QueueAction) {
    if (action.kind === 'add') this.numbers = [...this.numbers, action.number];
    if (action.kind === 'move') {
      const at = this.numbers.indexOf(action.number);
      const to = action.direction === 'up' ? at - 1 : at + 1;
      const next = [...this.numbers];
      [next[at], next[to]] = [next[to] as IssueKey, next[at] as IssueKey];
      this.numbers = next;
    }
    if (action.kind === 'remove') {
      this.numbers = this.numbers.filter((number) => number !== action.number);
      this.entries = this.entries.filter((one) => one.number !== action.number);
    }
    if (action.kind === 'continue' || action.kind === 'retry')
      this.entries = this.entries.map((one) => (one.number === action.number ? { ...one, state: 'running' } : one));
    this.revision++;
  }

  item(number: IssueKey): QueueItem {
    const one = this.entries.find((entry) => entry.number === number);
    const step = one?.current?.kind === 'run' ? one.current.step : null;
    return {
      number,
      owner: null,
      next: one && step ? run(step) : null,
      error: one?.state === 'error' ? 'The verify gate failed.' : null,
      actions: { continue: one?.state === 'me-gate', retry: one?.state === 'error' },
    };
  }

  view(): QueueView {
    return queueView.parse({
      record: this.numbers.length
        ? {
            schema: 5,
            id: this.id,
            revision: this.revision,
            choice: { kind: 'default' },
            numbers: this.numbers,
            entries: this.entries,
          }
        : null,
      error: null,
      actions: { add: true, edit: true },
      items: this.numbers.map((number) => this.item(number)),
    });
  }

  shape(board: Board): Board {
    for (const column of Object.values(board.columns)) {
      for (const [at, one] of column.entries()) {
        const key = one.number;
        if (!key || !this.tracked.includes(key)) continue;
        column[at] = card(key, { step: 'triage', title: this.renames.get(key) ?? one.title });
      }
    }
    if (this.historyRows && !board.history) throw new Error('the lab read has no history');
    return {
      ...board,
      noRun: null,
      agents: { ...board.agents, claude: { available: true, cause: null } } as Board['agents'],
      queue: this.view(),
      history: this.historyRows && board.history ? { ...board.history, entries: this.historyRows } : board.history,
    };
  }
}

async function numbersOf(request: APIRequestContext, board: string): Promise<[IssueKey, IssueKey, IssueKey]> {
  const read = (await (await request.get(new URL('/api/board', board).href)).json()) as Board;
  const cards = Object.values(read.columns).flat();
  return titles.map((title) => {
    const number = cards.find((card) => card.title.includes(title))?.number;
    if (!number) throw new Error(`no card for: ${title}`);
    return number;
  }) as [IssueKey, IssueKey, IssueKey];
}

async function arrange(page: Page, board: string) {
  await page.clock.install();
  const n = await numbersOf(page.request, board);
  const scene = new Scene(n);
  await page.route('**/api/board', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: scene.shape((await response.json()) as Board) });
  });
  await page.route('**/api/queue', async (route) => {
    const request = route.request();
    if (request.method() !== 'POST') return route.continue();
    const action = queueAction.parse((request.postDataJSON() as { action: unknown }).action);
    scene.posts.push(action);
    await scene.gate;
    scene.reduce(action);
    return route.fulfill({ json: scene.view() });
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const expectClean = async () => {
    const width = page.viewportSize()?.width ?? 0;
    expect(await page.evaluate('document.documentElement.scrollWidth')).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
  };
  return { n, scene, expectClean };
}

const nextPoll = (page: Page) => page.clock.fastForward(5_000);

async function openQueue(page: Page, board: string) {
  await page.goto(board);
  await page.getByRole('button', { name: 'Board', exact: true }).click();
  await page.getByRole('tab', { name: /^Queue( \d+ issues?)?$/ }).click();
  await expect(page.locator('#queue')).toBeVisible();
}

test('Add sends one request and moves the issue to the end of Up next', async ({ page, board }) => {
  const { n, scene, expectClean } = await arrange(page, board);
  scene.set([n[0]], []);
  await openQueue(page, board);
  const up = page.getByRole('list', { name: 'Up next' });
  await expect(up.locator(`li[data-number="${n[0]}"]`)).toBeVisible();
  await page.getByRole('button', { name: /^Add from the board/ }).click();
  const list = page.getByRole('list', { name: 'Add from the board' });
  await expect(list.locator('li[data-number]')).toHaveCount(2);
  await expect(list.locator(`li[data-number="${n[0]}"]`)).toHaveCount(0);
  expect(
    await page.evaluate("document.querySelector('#queue').scrollWidth <= document.querySelector('#queue').clientWidth"),
  ).toBe(true);
  const first = (await list.locator('li[data-number]').first().getAttribute('data-number')) as IssueKey;
  const add = page.locator(`[data-control="add-${first}"]`);
  await expect(add).toHaveText('Add');
  await expect(add).toHaveAttribute('aria-disabled', 'false');
  const release = scene.hold();
  await add.click();
  await expect(add).toHaveAttribute('aria-disabled', 'true');
  await add.click({ force: true });
  await expect.poll(() => scene.posts.length).toBe(1);
  release();
  await expect(page.locator('#announce')).toHaveText(`#${first} is saved in the queue`);
  expect(scene.posts).toEqual([{ kind: 'add', number: first, step: 'triage', expected: { id: scene.id } }]);
  await expect(up.locator('li[data-number]').last()).toHaveAttribute('data-number', first);
  await expect(up.locator('li[data-number]').last()).toContainText(titles[n.indexOf(first)] as string);
  await expect(list.locator(`li[data-number="${first}"]`)).toHaveCount(0);
  await expectClean();
});

test('Move, Remove, Continue, and Try again send their actions', async ({ page, board }) => {
  const { n, scene, expectClean } = await arrange(page, board);
  scene.set([n[0], n[1], n[2]], []);
  await openQueue(page, board);
  const up = page.getByRole('list', { name: 'Up next' });
  await page.locator(`[data-control="down-${n[0]}"]`).click();
  await expect(up.locator('li[data-number]').nth(1)).toHaveAttribute('data-number', n[0]);
  await expect
    .poll(() => scene.posts.at(-1))
    .toEqual({ kind: 'move', number: n[0], direction: 'down', expected: { id: scene.id } });
  await page.locator(`[data-control="remove-${n[2]}"]`).click();
  await expect(page.locator(`li[data-number="${n[2]}"]`)).toHaveCount(0);
  await expect.poll(() => scene.posts.at(-1)).toEqual({ kind: 'remove', number: n[2], expected: { id: scene.id } });
  scene.set([n[1], n[0]], [entry(n[1], 'me-gate', 'plan'), entry(n[0], 'error', 'verify')]);
  await nextPoll(page);
  const cont = page.locator(`[data-control="continue-${n[1]}"]`);
  await expect(cont).toHaveText('Continue');
  await cont.click();
  await expect
    .poll(() => scene.posts.at(-1))
    .toEqual({ kind: 'continue', number: n[1], step: 'plan', expected: { id: scene.id } });
  const retry = page.locator(`[data-control="retry-${n[0]}"]`);
  await expect(retry).toHaveText('Try again');
  await retry.click();
  await expect
    .poll(() => scene.posts.at(-1))
    .toEqual({ kind: 'retry', number: n[0], step: 'verify', expected: { id: scene.id } });
  await expectClean();
});

test('The order tools show on hover, on focus, and with no hover', async ({ page, board }, testInfo) => {
  const { n, scene, expectClean } = await arrange(page, board);
  const isPhone = testInfo.project.name === 'phone';
  if (isPhone) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  }
  scene.set([n[0], n[1], n[2]], []);
  await openQueue(page, board);
  expect(await page.evaluate("matchMedia('(hover: none)').matches")).toBe(isPhone);
  const tools = (number: IssueKey) => page.locator(`[data-control="remove-${number}"]`).locator('xpath=..');
  await page.mouse.move(0, 0);
  await expect(tools(n[1])).toHaveCSS('opacity', isPhone ? '1' : '0');
  if (!isPhone) {
    await page.locator(`li[data-number="${n[1]}"]`).hover();
    await expect(tools(n[1])).toHaveCSS('opacity', '1');
    await page.mouse.move(0, 0);
    await expect(tools(n[1])).toHaveCSS('opacity', '0');
  }
  const removeTwo = page.locator(`[data-control="remove-${n[2]}"]`);
  if (isPhone) await removeTwo.focus();
  else {
    await page.locator(`[data-control="down-${n[2]}"]`).focus();
    await page.keyboard.press('Tab');
  }
  await expect(removeTwo).toBeFocused();
  await expect(tools(n[2])).toHaveCSS('opacity', '1');
  await expect(page.locator(`[data-control="up-${n[0]}"]`)).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator(`[data-control="down-${n[0]}"]`)).toHaveAttribute('aria-disabled', 'false');
  await expectClean();
});

test('The keyboard opens the list, and a read keeps the focus', async ({ page, board }) => {
  const { n, scene, expectClean } = await arrange(page, board);
  scene.set([n[0], n[1]], []);
  await openQueue(page, board);
  const trigger = page.getByRole('button', { name: /^Add from the board/ });
  const list = page.getByRole('list', { name: 'Add from the board' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(list.locator('li[data-number]').first()).toBeVisible();
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Space');
  await expect(list).toHaveCount(0);
  await page.keyboard.press('Tab');
  expect(await page.evaluate("document.querySelector('#queue')?.contains(document.activeElement) ?? false")).toBe(
    false,
  );
  const focused = () => page.evaluate("document.activeElement?.getAttribute('data-control') ?? null");
  await page.locator(`[data-control="up-${n[0]}"]`).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.locator(`[data-control="remove-${n[0]}"]`)).toBeFocused();
  await page.evaluate(
    "window.redraws = 0; new MutationObserver(() => { window.redraws++; }).observe(document.querySelector('#queue'), { subtree: true, childList: true, characterData: true, attributes: true })",
  );
  scene.renames.set(n[1], 'Renamed second issue');
  await nextPoll(page);
  await expect(
    page.locator(`li[data-number="${n[1]}"]`).getByText('Renamed second issue', { exact: true }),
  ).toBeVisible();
  await expect.poll(() => page.evaluate('window.redraws')).toBeGreaterThan(0);
  expect(await focused()).toBe(`remove-${n[0]}`);
  scene.set([n[1]], []);
  await nextPoll(page);
  await expect(page.locator(`li[data-number="${n[0]}"]`)).toHaveCount(0);
  expect(await page.evaluate("document.querySelector('#queue')?.contains(document.activeElement) ?? false")).toBe(true);
  await expectClean();
});

test('A read keeps the focus on the title of a Queue row', async ({ page, board }) => {
  const { n, scene, expectClean } = await arrange(page, board);
  scene.set([n[0], n[1]], []);
  await openQueue(page, board);
  const title = page.locator('#queue').getByRole('button', { name: titles[0], exact: true });
  await page.locator(`[data-control="up-${n[0]}"]`).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(title).toBeFocused();
  scene.set([n[0], n[1]], [entry(n[0], 'me-gate', 'plan')]);
  await nextPoll(page);
  const started = page.getByRole('list', { name: 'Started' });
  await expect(started.getByRole('button', { name: titles[0], exact: true })).toBeFocused();
  scene.set([n[1]], []);
  await nextPoll(page);
  await expect(page.locator(`#queue li[data-number="${n[0]}"]`)).toHaveCount(0);
  await expect(page.locator(`[data-control="remove-${n[1]}"]`)).toBeFocused();
  const heading = page.getByRole('heading', { name: 'Issue queue' });
  await heading.focus();
  scene.set([n[1], n[0]], []);
  await nextPoll(page);
  await expect(page.locator(`#queue li[data-number="${n[0]}"]`)).toBeVisible();
  await expect(heading).toBeFocused();
  await expectClean();
});

test('History names its act', async ({ page, board }) => {
  const { n, scene, expectClean } = await arrange(page, board);
  scene.set(n, []);
  scene.historyRows = [
    landed(n[0], titles[0], 'none', 'a'.repeat(40)),
    landed(n[1], titles[1], 'making', 'c'.repeat(40)),
    landed(n[2], titles[2], 'ready', 'b'.repeat(40)),
  ];
  await page.goto(board);
  await page.getByRole('button', { name: 'Board', exact: true }).click();
  await page.getByRole('tab', { name: 'History', exact: true }).click();
  const make = page.getByRole('button', { name: `Make visual of #${n[0]}`, exact: true });
  await expect(make).toHaveText('Make visual');
  await expect(make).toBeVisible();
  const making = page.getByRole('status', { name: `Making visual of #${n[1]}`, exact: true });
  await expect(making).toHaveText('Making visual');
  const open = page.getByRole('link', { name: `Open visual of #${n[2]}`, exact: true });
  await expect(open).toHaveText('Open visual');
  await expect(open).toHaveAttribute('href', `/visual/${'b'.repeat(40)}`);
  await page.locator(`[data-history-key="${n[0]}"]`).click();
  await expect(page.getByRole('dialog', { name: titles[0], exact: true })).toBeVisible();
  await expect(page.getByRole('dialog', { name: titles[0], exact: true })).toContainText(titles[0]);
  await expect
    .poll(() => page.evaluate("document.getAnimations().filter((a) => a.animationName === 'panel-in').length"))
    .toBe(0);
  await expectClean();
});
