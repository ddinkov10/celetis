import type { Board, TimelineAttempt, Timelines } from '../../engine/board/types.ts';
import { clock } from '../../engine/board/view.ts';
import type { Locator, Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { A, B, card, emptyScene, expect, fontsOutsidePre, landed, nextPoll, tabTo, timelines } from './scene.ts';

const NOW = '2026-12-20T12:00:00Z';
const at = (time: string) => `2026-12-20T${time}:00Z`;
const span = (from: string, to: string) => ({ from: at(from), to: at(to) });

const attempt = (id: string, patch: Partial<TimelineAttempt> = {}): TimelineAttempt => ({
  id,
  work: 'specify',
  start: 'new',
  host: 'claude',
  model: 'claude-opus-4-8',
  effort: 'high',
  startedAt: at('09:00'),
  endedAt: at('09:30'),
  state: 'ended',
  failure: null,
  costUsd: 1.5,
  tokens: 12_000,
  waits: [span('09:10', '09:15')],
  children: [
    {
      name: '#a000001 read the code',
      model: 'claude-haiku-4-5',
      startedAt: at('09:02'),
      endedAt: at('09:04'),
      tokens: 5_000,
    },
  ],
  ...patch,
});

const specify = attempt('s1');
const build = attempt('s2', {
  work: 'implement',
  startedAt: at('10:00'),
  endedAt: at('10:50'),
  costUsd: 2.25,
  tokens: 40_000,
  waits: [span('10:40', '10:45')],
  children: [],
});

const answer = (attempts: TimelineAttempt[], now = NOW): Timelines => ({
  now,
  issues: attempts.length > 0 ? [{ number: A, title: null, attempts }] : [],
});

const errors = new WeakMap<Page, string[]>();

test.beforeEach(({ page }) => {
  const seen: string[] = [];
  errors.set(page, seen);
  page.on('pageerror', (error) => seen.push(String(error)));
});

test.afterEach(async ({ page }) => {
  expect(await fontsOutsidePre(page)).toEqual([]);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  expect(errors.get(page)).toEqual([]);
});

async function scene(page: Page, board: string, read: () => Timelines, shape: (next: Board) => void = () => {}) {
  await emptyScene(page, board, (next) => {
    next.starts = null;
    next.columns.needs.push(card(A, { state: 'blocked', reason: 'a decision', url: 'http://127.0.0.1/issue' }));
    shape(next);
  });
  await timelines(page, read);
}

async function open(page: Page, board: string, read: () => Timelines) {
  await scene(page, board, read);
  await page.goto(`${board}#issue=${A}&tab=timeline`);
  const sheet = page.locator('#panel');
  await expect(sheet.getByRole('tab', { name: 'Timeline' })).toHaveAttribute('aria-selected', 'true');
  return sheet;
}

const rows = (sheet: Locator) => sheet.getByRole('list', { name: 'Steps' }).getByRole('button');
const total = (sheet: Locator, name: string) =>
  sheet.locator('dl div', { has: sheet.page().getByText(name, { exact: true }) }).locator('dd');

test('the tab is between Status and Conversation', async ({ page, board }) => {
  await scene(
    page,
    board,
    () => answer([specify]),
    (next) => {
      next.history = {
        trunk: 'main',
        url: 'http://127.0.0.1/history',
        head: 'a'.repeat(40),
        entries: [landed(B, '2026-12-20T00:00:00Z')],
      } as Board['history'];
    },
  );
  for (const key of [A, B]) {
    await page.goto(`${board}#issue=${key}&tab=timeline`);
    await page.reload();
    const sheet = page.locator('#panel');
    await expect(sheet.locator('#panel-title')).toHaveText(`title of ${key}`);
    await expect(sheet.getByRole('tab')).toHaveText([/^Status/, /^Timeline/, /^Conversation/]);
    await expect(sheet.getByRole('tab', { name: 'Timeline' })).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(new RegExp(`#issue=${key}&tab=timeline$`));
  }
  await page.locator('#panel').getByRole('tab', { name: 'Status' }).click();
  await expect(page).toHaveURL(/tab=status$/);
  await page.locator('#panel').getByRole('tab', { name: 'Timeline' }).click();
  await expect(page).toHaveURL(/tab=timeline$/);
});

test('the totals', async ({ page, board }) => {
  let shown = answer([specify, build]);
  const sheet = await open(page, board, () => shown);
  await expect(total(sheet, 'Cost')).toHaveText('$3.75');
  await expect(total(sheet, 'Agent work')).toHaveText('1h 10m');
  await expect(total(sheet, 'Waited for you')).toHaveText('10m');
  await expect(sheet.getByText('The cost is the list-price estimate of the host, not the bill.')).toBeVisible();
  shown = answer([specify, { ...build, costUsd: null }]);
  await nextPoll(page);
  await expect(total(sheet, 'Cost')).toHaveText('$1.50 in part');
});

test('the total of the waits', async ({ page, board }) => {
  let shown = answer([
    { ...specify, waits: null },
    { ...build, waits: null },
  ]);
  const sheet = await open(page, board, () => shown);
  await expect(total(sheet, 'Waited for you')).toHaveText('–');
  shown = answer([
    { ...specify, waits: [] },
    { ...build, waits: [] },
  ]);
  await nextPoll(page);
  await expect(total(sheet, 'Waited for you')).toHaveText('none');
  shown = answer([specify, { ...build, waits: null }]);
  await nextPoll(page);
  await expect(total(sheet, 'Waited for you')).toHaveText('5m in part');
});
test('the steps are oldest first', async ({ page, board }) => {
  const resumed = attempt('s3', {
    start: 'resume',
    startedAt: at('11:00'),
    endedAt: at('11:05'),
    costUsd: 0.4,
    waits: [],
  });
  const sheet = await open(page, board, () => answer([specify, build, resumed]));
  await expect(rows(sheet)).toHaveCount(3);
  await expect(rows(sheet).nth(0)).toContainText('specify');
  await expect(rows(sheet).nth(0)).toContainText('25m');
  await expect(rows(sheet).nth(0)).toContainText('$1.50');
  await expect(rows(sheet).nth(1)).toContainText('implement');
  await expect(rows(sheet).nth(1)).toContainText('45m');
  await expect(rows(sheet).nth(1)).toContainText('$2.25');
  await expect(rows(sheet).nth(2).getByText('specify, resumed')).toBeVisible();
  await expect(rows(sheet).nth(2)).toContainText('5m');
  await expect(rows(sheet).nth(2)).toContainText('$0.40');
});

test('the name of a step row has its wait and its failure', async ({ page, board }) => {
  const sheet = await open(page, board, () => answer([specify, { ...build, waits: [], failure: 'provider fault' }]));
  await expect(rows(sheet).nth(0)).toHaveAccessibleName(/waited 5m/);
  await expect(rows(sheet).nth(0)).not.toHaveAccessibleName(/failed/);
  await expect(rows(sheet).nth(1)).toHaveAccessibleName(/failed/);
  await expect(rows(sheet).nth(1).locator('span > i')).toHaveCSS('box-shadow', / 0px 0px 0px 3px inset/);
});

test('the longest step has the mark and is open at the start', async ({ page, board }) => {
  let shown = answer([specify]);
  const sheet = await open(page, board, () => shown);
  await expect(rows(sheet)).toHaveAttribute('aria-expanded', 'true');
  await expect(sheet.getByText('Longest')).toHaveCount(0);
  await page.reload();
  shown = answer([specify, build]);
  await page.reload();
  await expect(rows(sheet)).toHaveCount(2);
  await expect(rows(sheet).nth(1).getByText('Longest')).toBeVisible();
  await expect(rows(sheet).nth(1)).toHaveAttribute('aria-expanded', 'true');
  await expect(rows(sheet).nth(0)).toHaveAttribute('aria-expanded', 'false');
  await rows(sheet).nth(0).click();
  await expect(rows(sheet).nth(0)).toHaveAttribute('aria-expanded', 'true');
  await expect(rows(sheet).nth(1)).toHaveAttribute('aria-expanded', 'false');
});

test('an open step', async ({ page, board }) => {
  const sheet = await open(page, board, () => answer([specify]));
  for (const text of [
    'claude-opus-4-8 · high',
    `${clock(specify.startedAt, true)}–${clock(at('09:30'))}`,
    '12k tokens',
    'waited 5m for you',
    '1 child agent',
  ])
    await expect(sheet.getByText(text, { exact: true })).toBeVisible();
  const children = sheet.getByRole('list', { name: 'Child agents of specify' }).getByRole('listitem');
  await expect(children).toHaveCount(1);
  await expect(children.getByText('read the code', { exact: true })).toBeVisible();
  await expect(children.getByText('2m', { exact: true })).toBeVisible();
  await expect(children.getByText('5k', { exact: true })).toBeVisible();
  await expect(children).toContainText('5k tokens');
  await expect(children.locator('i')).toBeVisible();
});

test('each state has its text', async ({ page, board }) => {
  let shown = answer([attempt('s1', { children: [] })]);
  const sheet = await open(page, board, () => shown);
  await expect(sheet.getByText('This step started no child agent.')).toBeVisible();
  shown = answer([attempt('s1', { children: null, waits: null })]);
  await nextPoll(page);
  await expect(sheet.getByText('The child agents are not recorded.')).toBeVisible();
  await expect(sheet.getByText('Waiting time not recorded.')).toBeVisible();
  shown = answer([]);
  await nextPoll(page);
  await expect(sheet.getByText('No run of this issue is recorded.')).toBeVisible();
  shown = answer([
    attempt('u1', { state: 'unknown', endedAt: null, costUsd: null, tokens: null, waits: null, children: null }),
  ]);
  await nextPoll(page);
  await expect(rows(sheet).getByText('end not recorded')).toBeVisible();
  await expect(rows(sheet)).toContainText('end not recorded–');
  await expect(rows(sheet)).not.toContainText(/\d+m|\$/);
  await expect(total(sheet, 'Cost')).toHaveText('–');
});

test('the head line', async ({ page, board }) => {
  let shown = answer([specify]);
  const sheet = await open(page, board, () => shown);
  await expect(sheet.getByText('All steps on one time axis.', { exact: true })).toBeVisible();
  shown = answer([specify, build]);
  await nextPoll(page);
  await expect(sheet.getByText('All steps on one time axis. 1 pause cut out, 30m in total.')).toBeVisible();
  shown = answer([specify, build, attempt('s3', { startedAt: at('11:30'), endedAt: at('11:40'), waits: [] })]);
  await nextPoll(page);
  await expect(sheet.getByText('All steps on one time axis. 2 pauses cut out, 1h 10m in total.')).toBeVisible();
});

test('a running step', async ({ page, board }) => {
  const running = attempt('r1', {
    work: 'verify',
    startedAt: at('11:40'),
    endedAt: null,
    state: 'running',
    costUsd: null,
    tokens: null,
    waits: null,
    children: null,
  });
  const sheet = await open(page, board, () => answer([running]));
  await expect(rows(sheet).getByText('20m', { exact: true })).toBeVisible();
  await expect(rows(sheet).getByText('runs now', { exact: true })).toBeVisible();
  await expect(rows(sheet)).not.toContainText('$');
  await expect(sheet.getByText(`${clock(running.startedAt, true)}–now`)).toBeVisible();
  await expect(total(sheet, 'Cost')).toHaveText('runs now');
});

test('a new answer keeps the open step and the focus', async ({ page, board }) => {
  let shown = answer([specify, build]);
  const sheet = await open(page, board, () => shown);
  await tabTo(page, rows(sheet).nth(1));
  await expect(rows(sheet).nth(1)).toHaveAttribute('aria-expanded', 'true');
  const long = attempt('s3', { work: 'verify', startedAt: at('10:55'), endedAt: at('11:55'), waits: [] });
  shown = answer([specify, build, long]);
  await nextPoll(page);
  await expect(rows(sheet)).toHaveCount(3);
  await expect(rows(sheet).nth(2).getByText('Longest')).toBeVisible();
  await expect(rows(sheet).nth(1)).toHaveAttribute('aria-expanded', 'true');
  await expect(rows(sheet).nth(2)).toHaveAttribute('aria-expanded', 'false');
  await expect(rows(sheet).nth(1)).toBeFocused();
});

test('the keyboard', async ({ page, board }) => {
  const sheet = await open(page, board, () => answer([specify, build]));
  const first = rows(sheet).nth(0);
  await tabTo(page, first);
  await page.keyboard.press('Enter');
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Enter');
  await expect(first).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Space');
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(rows(sheet).nth(1)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(rows(sheet).nth(1)).toHaveAttribute('aria-expanded', 'true');
  await expect(first).toHaveAttribute('aria-expanded', 'false');
});

test('a read that runs', async ({ page, board }) => {
  await emptyScene(page, board, (next) => {
    next.columns.needs.push(card(A, { url: 'http://127.0.0.1/issue' }));
  });
  await page.route('**/api/timelines*', () => {});
  await page.goto(`${board}#issue=${A}&tab=timeline`);
  await expect(page.locator('#panel').getByText('Reading the timeline', { exact: true })).toBeVisible();
});

test('a read that failed', async ({ page, board }) => {
  await emptyScene(page, board, (next) => {
    next.columns.needs.push(card(A, { url: 'http://127.0.0.1/issue' }));
  });
  let cause: string | null = 'the records are not readable';
  await page.route('**/api/timelines*', (route) =>
    cause === null
      ? route.fulfill({ json: answer([specify]) })
      : route.fulfill({ status: 500, json: { error: cause } }),
  );
  await page.goto(`${board}#issue=${A}&tab=timeline`);
  const sheet = page.locator('#panel');
  const failure = sheet.getByText('Cannot read the timeline: the records are not readable', { exact: true });
  await expect(failure).toBeVisible();
  await expect(sheet.getByRole('status').filter({ hasText: 'Cannot read' })).toHaveCount(1);
  await nextPoll(page);
  await expect(failure).toBeVisible();
  await expect(sheet.getByText('Reading the timeline')).toHaveCount(0);
  cause = null;
  await expect(async () => {
    await nextPoll(page);
    await expect(rows(sheet)).toHaveCount(1, { timeout: 500 });
  }).toPass();
  await expect(sheet.getByText('Cannot read the timeline')).toHaveCount(0);
  cause = 'the records are not readable';
  await expect(async () => {
    await nextPoll(page);
    await expect(
      sheet.getByText('Cannot read the timeline: the records are not readable. This is the last good read.'),
    ).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(rows(sheet)).toHaveCount(1);
});

test('a phone row @phone', async ({ page, board }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const sheet = await open(page, board, () => answer([specify, build]));
  const box = await rows(sheet).nth(0).boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate('document.documentElement.scrollWidth - window.innerWidth')).toBe(0);
});
