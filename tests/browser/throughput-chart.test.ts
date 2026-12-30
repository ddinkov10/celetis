import { join } from 'node:path';
import type { Board, TimelineAttempt, TimelineIssue, Timelines } from '../../engine/board/types.ts';
import { clock } from '../../engine/board/view.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import type { Locator, Page } from '../../engine/node_modules/@playwright/test/index.js';
import { writeAttempts } from './attempts.ts';
import { boardTest, titles } from './fixture.ts';
import { A, B, card, EPIC, emptyScene, expect, fontsOutsidePre, go, nextPoll, tabTo, timelines } from './scene.ts';

const test = boardTest(async (lab, numbers) => {
  await writeAttempts(join(lab.project, '.git'), numbers, Date.now());
  return '';
});

const NOW = '2026-12-20T12:00:00Z';
const HOUR = 3_600_000;
const at = (time: string) => `2026-12-20T${time}:00Z`;
const plus = (iso: string, ms: number) => new Date(Date.parse(iso) + ms).toISOString();

const attempt = (
  id: string,
  from: string,
  to: string | null,
  patch: Partial<TimelineAttempt> = {},
): TimelineAttempt => ({
  id,
  work: 'implement',
  start: 'new',
  host: 'claude',
  model: 'claude-opus-4-8',
  effort: 'high',
  startedAt: at(from),
  endedAt: to && at(to),
  state: to ? 'ended' : 'running',
  failure: null,
  costUsd: to ? 1.5 : null,
  tokens: null,
  waits: to ? [] : null,
  children: null,
  ...patch,
});
const issue = (number: string, attempts: TimelineAttempt[], title: string | null = `title of ${number}`) =>
  ({ number: number as IssueKey, title, attempts }) as TimelineIssue;
const answer = (issues: TimelineIssue[], now = NOW): Timelines => ({ now, issues });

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

async function scene(page: Page, board: string, shape: (next: Board) => void = () => {}) {
  await emptyScene(page, board, (next) => {
    next.starts = null;
    next.columns.needs.push(card(A, { state: 'blocked', reason: 'a decision', url: 'http://127.0.0.1/issue' }));
    shape(next);
  });
  // The lab board has no issue of these keys, and its 404 closes the details.
  await page.route('**/api/issue*', () => {});
}
const chartOf = (page: Page) => page.getByRole('region', { name: 'What ran when' });
async function open(page: Page, board: string, read: () => Timelines) {
  await scene(page, board);
  await timelines(page, read);
  await page.goto(board);
  await go(page, 'Throughput');
  const chart = chartOf(page);
  await expect(chart).toBeVisible();
  return chart;
}

const rows = (chart: Locator) => chart.locator('[data-key]');
const rowOf = (chart: Locator, number: string) => chart.locator(`[data-key="k-${number}"]`);
const nameOf = (row: Locator) => row.getByRole('button');
const bars = (row: Locator) => row.locator('[data-slot="preview-card-trigger"]');
const costOf = (row: Locator) => row.locator('[data-cost]');
const strip = (chart: Locator) => chart.getByRole('slider');
const button = (chart: Locator, name: string) => chart.getByRole('button', { name, exact: true });
const hours = (chart: Locator, text: string) => chart.getByRole('radio', { name: text, exact: true });
const cardOf = (page: Page) => page.locator('[data-slot="preview-card-content"]');
const rangeText = (from: string, to: string) => `${clock(from, true)}–${clock(to)}`;
const START = '2026-12-20T06:14:24Z';

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error(`no box: ${locator}`);
  return found;
}
const nowLine = async (row: Locator) => {
  const line = await box(row.locator('[data-now]'));
  return line.x + line.width / 2;
};
const isFocused = (locator: Locator) => locator.evaluate((node) => node === node.ownerDocument.activeElement);

test('the chart is below the two tiles', async ({ page, board }, info) => {
  const chart = await open(page, board, () => answer([issue(A, [attempt('s1', '09:00', '09:45')])]));
  const tiles = page.locator('#area-throughput [role="group"]');
  await expect(tiles).toHaveCount(2);
  const tile = await box(tiles.first());
  const frame = await box(chart);
  expect(frame.y - (tile.y + tile.height)).toBe(16);
  expect(frame.x).toBe(tile.x);
  await expect(hours(chart, '6 h')).toBeChecked();
  await expect(chart.getByText(rangeText(START, NOW))).toBeVisible();
  await expect(chart.getByText('now', { exact: true })).toBeVisible();
  await expect(rows(chart).locator('[data-now]')).toBeVisible();
  await expect(chart.getByText('The cost is the list-price estimate of the host, not the bill.')).toBeVisible();
  await page.screenshot({ path: info.outputPath('chart.png') });
});

test('the rows', async ({ page, board }) => {
  const chart = await open(page, board, () =>
    answer([
      issue(A, [attempt('a1', '10:00', '10:30')], 'Intent: the later issue'),
      issue(B, [attempt('b1', '08:00', '08:30')], null),
      issue('c000003', [attempt('c1', '05:00', '05:30')]),
      issue(EPIC, [attempt('e1', '04:00', '04:30'), attempt('e2', '09:00', '09:30')]),
    ]),
  );
  await expect(rows(chart)).toHaveCount(3);
  await expect(nameOf(rows(chart).nth(0))).toHaveAccessibleName(/^#b000002\s*\. implement, 30m of work/);
  await expect(nameOf(rows(chart).nth(1))).toHaveAccessibleName(/^#e000009 title of e000009\. implement/);
  await expect(nameOf(rows(chart).nth(2))).toHaveAccessibleName(
    `#a000001 the later issue. implement, 30m of work, $1.50, ${rangeText(at('10:00'), at('10:30'))}, claude-opus-4-8 · high. Open the timeline.`,
  );
});

test('the bars', async ({ page, board }) => {
  const minutes = Array.from({ length: 30 }, (_, i) => (i + 1) * 4);
  const works = ['implement', 'accept-epic'] as const;
  const chart = await open(page, board, () =>
    answer([
      issue(A, [
        attempt('cut', '04:00', '08:00'),
        attempt('short', '11:00', '11:00', { endedAt: '2026-12-20T11:00:05.000Z' }),
      ]),
      ...works.flatMap((work, kind) =>
        minutes.map((length) =>
          issue(`d${kind}${String(length).padStart(5, '0')}`, [
            attempt(`${work}-${length}`, '08:00', '08:00', { work, endedAt: plus(at('08:00'), length * 60_000) }),
          ]),
        ),
      ),
    ]),
  );
  await expect(rows(chart)).toHaveCount(61);
  await page.evaluate('document.fonts.ready.then(() => {})');
  await expect(bars(rowOf(chart, A)).first()).toHaveText('implement 4h 00m');
  expect((await box(bars(rowOf(chart, A)).nth(1).locator('i'))).width).toBeGreaterThanOrEqual(6);
  for (const [kind, work] of works.entries()) {
    const seen = new Set<string>();
    for (const length of minutes) {
      const row = rowOf(chart, `d${kind}${String(length).padStart(5, '0')}`);
      const time = length < 60 ? `${length}m` : `${Math.floor(length / 60)}h ${String(length % 60).padStart(2, '0')}m`;
      const full = `${work} ${time}`;
      const read = await bars(row)
        .locator('i')
        .evaluate(
          (bar, texts) => {
            const text = bar.textContent ?? '';
            const probe = bar.ownerDocument.createElement('i');
            probe.className = bar.className;
            probe.style.cssText = 'position:absolute;width:auto;visibility:hidden';
            bar.after(probe);
            const needs = texts.map((each) => {
              probe.textContent = each;
              return probe.getBoundingClientRect().width;
            });
            probe.remove();
            return { text, needs, width: bar.getBoundingClientRect().width };
          },
          [full, work],
        );
      const [forFull = 0, forName = 0] = read.needs;
      const form = read.text === full ? 'full' : read.text === work ? 'name' : read.text === '' ? 'none' : read.text;
      seen.add(form);
      const slack = 1;
      if (form === 'full') expect(forFull).toBeLessThanOrEqual(read.width + slack);
      else expect(forFull).toBeGreaterThan(read.width - slack);
      if (form === 'name') expect(forName).toBeLessThanOrEqual(read.width + slack);
      if (form === 'none') expect(forName).toBeGreaterThan(read.width - slack);
    }
    expect([...seen].sort()).toEqual(['full', 'name', 'none']);
  }
});

test('a title of each script stays in its column', async ({ page, board }, info) => {
  const samples = {
    a100001: '看板显示哪个代理在什么时候运行以及每个步骤花费了多少钱和时间并且显示每个问题的等待时间和失败的步骤',
    a100002: 'ПОКАЖИ КОЕ РАБОТИ КОГА И КОЛКО СТРУВА ВСЯКА СТЪПКА НА ВСЯКА ЗАДАЧА В ТАБЛОТО',
    a100003: 'x'.repeat(160),
    a100004: '🚀🎉 ship 👩‍👩‍👧‍👦 the 🧪 emoji 🧵 title 🧭 of 🛰️ one 🪐 issue 🛠️ with 🧯 many 🪄 marks',
    a100005: '看板',
  };
  const chart = await open(page, board, () =>
    answer(Object.entries(samples).map(([number, title]) => issue(number, [attempt(number, '09:00', '10:00')], title))),
  );
  await expect(rows(chart)).toHaveCount(5);
  for (const number of Object.keys(samples)) {
    const row = rowOf(chart, number);
    const name = await box(nameOf(row));
    const inner = await box(row);
    const track = await box(row.locator('[data-track]'));
    expect(name.x + name.width).toBeLessThanOrEqual(track.x);
    expect(name.y).toBeGreaterThanOrEqual(inner.y);
    expect(name.y + name.height).toBeLessThanOrEqual(inner.y + inner.height);
    const overflow = await nameOf(row)
      .locator('span')
      .first()
      .evaluate((node) => node.scrollWidth - node.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  }
  const short = nameOf(rowOf(chart, 'a100005')).locator('span').first();
  await expect(short).toHaveText('#a100005看板');
  expect(await short.evaluate((node) => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: info.outputPath('titles.png') });
});

test('each state', async ({ page, board }, info) => {
  let shown = answer([
    issue(A, [
      attempt('w1', '08:00', '09:00', { waits: [{ from: at('08:20'), to: at('08:40') }] }),
      attempt('f1', '09:10', '09:50', { failure: 'provider fault' }),
      attempt('r1', '11:00', null),
    ]),
    issue(B, [attempt('u1', '10:00', null, { state: 'unknown' })]),
  ]);
  const chart = await open(page, board, () => shown);
  const row = rowOf(chart, A);
  const key = chart.getByRole('listitem');
  await expect(bars(row)).toHaveCount(5);
  await expect(bars(row).nth(1).locator('i')).toHaveCSS('border-top-style', 'dashed');
  await expect(bars(row).nth(0).locator('i')).not.toHaveCSS('border-top-style', 'dashed');
  await expect(bars(row).nth(3).locator('i')).toHaveCSS('outline-style', 'solid');
  await expect(bars(row).nth(0).locator('i')).not.toHaveCSS('outline-style', 'solid');
  await expect(bars(row).nth(3).locator('i')).toHaveCSS('box-shadow', / 0px 0px 0px 3px inset/);
  await expect(key.filter({ hasText: /^Failed$/ }).locator('i')).toHaveCSS('box-shadow', / 0px 0px 0px 3px inset/);
  await expect(key.filter({ hasText: /^Failed$/ })).toBeVisible();
  await expect(key.filter({ hasText: /^Waited for you$/ })).toBeVisible();
  const running = await box(bars(row).nth(4));
  expect(Math.abs(running.x + running.width - (await nowLine(row)))).toBeLessThanOrEqual(1);
  const mark = bars(rowOf(chart, B));
  await expect(mark).toHaveCount(1);
  await expect(mark).toHaveText('');
  expect((await box(mark.locator('i'))).width).toBe(2);
  const track = await box(rowOf(chart, B).locator('[data-track]'));
  const share = (Date.parse(at('10:00')) - Date.parse(START)) / (6 * HOUR);
  expect(Math.abs((await box(mark.locator('i'))).x - (track.x + share * track.width))).toBeLessThanOrEqual(1.5);
  await expect(nameOf(rowOf(chart, B))).toHaveAccessibleName(
    /implement, end not recorded, –, .*, claude-opus-4-8 · high\. Open the timeline\.$/,
  );
  await expect(key.filter({ hasText: /^End not recorded$/ })).toBeVisible();
  await page.screenshot({ path: info.outputPath('states.png') });
  shown = answer([issue(A, [attempt('w1', '08:00', '09:00')])]);
  await nextPoll(page);
  await expect(key.filter({ hasText: /^Failed$/ })).toHaveCount(0);
  await expect(key.filter({ hasText: /^End not recorded$/ })).toHaveCount(0);
});

test('a failed step with only its wait in view', async ({ page, board }) => {
  const chart = await open(page, board, () =>
    answer([
      issue(A, [
        attempt('f1', '05:00', '07:00', {
          failure: 'provider fault',
          waits: [{ from: at('06:00'), to: at('07:00') }],
        }),
      ]),
    ]),
  );
  const bar = bars(rowOf(chart, A));
  await expect(bar).toHaveCount(1);
  await expect(bar.locator('i')).toHaveCSS('border-top-style', 'dashed');
  await expect(bar.locator('i')).toHaveCSS('outline-style', 'solid');
  await expect(bar.locator('i')).not.toHaveCSS('box-shadow', /inset/);
  await expect(chart.getByRole('listitem').filter({ hasText: /^Failed$/ })).toBeVisible();
});

test('the costs', async ({ page, board }) => {
  const ended = (id: string, patch: Partial<TimelineAttempt> = {}) => attempt(id, '09:00', '09:30', patch);
  let shown = answer([
    issue('c000001', [ended('k1'), attempt('k2', '05:00', '07:00', { costUsd: 2 })]),
    issue('c000002', [ended('n1', { costUsd: null })]),
    issue('c000003', [ended('p1'), ended('p2', { costUsd: null })]),
    issue('c000004', [ended('s1'), attempt('s2', '11:00', null)]),
    issue('c000005', [attempt('r1', '11:00', null)]),
  ]);
  const chart = await open(page, board, () => shown);
  await expect(chart.getByText('Cost in view', { exact: true })).toBeVisible();
  await expect(costOf(rowOf(chart, 'c000001'))).toHaveText('$3.50');
  await expect(costOf(rowOf(chart, 'c000002'))).toHaveText('–');
  await expect(costOf(rowOf(chart, 'c000003'))).toHaveText('$1.50 in part');
  await expect(costOf(rowOf(chart, 'c000004'))).toHaveText('$1.50 so far');
  await expect(costOf(rowOf(chart, 'c000005'))).toHaveText('runs now');
  await expect(chart.getByText(/5 issues · \$6\.50 in part, so far$/)).toBeVisible();
  shown = answer([issue('c000001', [ended('k1')])]);
  await nextPoll(page);
  await expect(chart.getByText(/1 issue · \$1\.50$/)).toBeVisible();
  shown = answer([issue('c000002', [ended('n1', { costUsd: null })])]);
  await nextPoll(page);
  await expect(chart.getByText(/1 issue · –$/)).toBeVisible();
});

test('the range', async ({ page, board }) => {
  let now = NOW;
  const chart = await open(page, board, () =>
    answer([issue(A, [attempt('s1', '09:00', '09:45'), attempt('s2', '00:00', '05:00')])], now),
  );
  const shows = (from: string, to: string) => expect(chart.getByText(rangeText(from, to))).toBeVisible();
  const isOff = (name: string, value: boolean) =>
    value
      ? expect(button(chart, name)).toHaveAttribute('aria-disabled', 'true')
      : expect(button(chart, name)).not.toHaveAttribute('aria-disabled', 'true');
  await isOff('Later', true);
  await isOff('Now', true);
  await isOff('Earlier', false);
  await button(chart, 'Later').click({ force: true });
  await shows(START, NOW);
  await hours(chart, '3 h').click();
  await shows('2026-12-20T09:07:12Z', NOW);
  await hours(chart, '12 h').click();
  await shows('2026-12-20T00:28:48Z', NOW);
  await hours(chart, '6 h').click();
  now = '2026-12-20T12:30:00Z';
  await nextPoll(page);
  await shows('2026-12-20T06:44:24Z', now);
  await button(chart, 'Earlier').click();
  await shows('2026-12-20T03:44:24Z', '2026-12-20T09:44:24Z');
  await isOff('Later', false);
  await isOff('Now', false);
  now = '2026-12-20T13:00:00Z';
  const answered = page.waitForResponse('**/api/timelines*');
  await nextPoll(page);
  await answered;
  await expect(chart.locator('[data-now]')).toHaveCount(0);
  await shows('2026-12-20T03:44:24Z', '2026-12-20T09:44:24Z');
  await button(chart, 'Later').click();
  await shows('2026-12-20T06:44:24Z', '2026-12-20T12:44:24Z');
  await button(chart, 'Now').click();
  await shows('2026-12-20T07:14:24Z', now);
  await isOff('Now', true);
  expect(await isFocused(button(chart, 'Now'))).toBe(true);
});

test('the strip', async ({ page, board }) => {
  const chart = await open(page, board, () => answer([issue(A, [attempt('s1', '09:00', '09:45')])]));
  const input = strip(chart);
  await expect(input).toHaveAccessibleName('Hours in view, over the last 7 days');
  await expect(input).toHaveAttribute('aria-valuetext', rangeText(START, NOW));
  await tabTo(page, input);
  await page.keyboard.press('ArrowLeft');
  await expect(input).toHaveAttribute('aria-valuetext', rangeText(at('05:00'), at('11:00')));
  await page.keyboard.press('ArrowLeft');
  await expect(input).toHaveAttribute('aria-valuetext', rangeText(at('04:00'), at('10:00')));
  await page.keyboard.press('ArrowRight');
  await expect(input).toHaveAttribute('aria-valuetext', rangeText(at('05:00'), at('11:00')));
  await page.keyboard.press('Home');
  await expect(input).toHaveAttribute('aria-valuetext', rangeText('2026-12-13T12:00:00Z', '2026-12-13T18:00:00Z'));
  await expect(button(chart, 'Earlier')).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('End');
  await expect(input).toHaveAttribute('aria-valuetext', rangeText(START, NOW));
  await expect(button(chart, 'Now')).toHaveAttribute('aria-disabled', 'true');
  expect(await isFocused(input)).toBe(true);
  const place = await box(input);
  await page.mouse.click(place.x + place.width / 2, place.y + place.height / 2);
  await expect(input).toHaveAttribute('aria-valuetext', new RegExp(`^${clock('2026-12-16T21:00:00Z', true)}–`));
});

const cardScene = () => [
  issue(A, [
    attempt('s1', '08:00', '09:00', {
      start: 'resume',
      failure: 'provider fault',
      waits: [{ from: at('08:40'), to: at('08:50') }],
    }),
  ]),
  issue(B, [attempt('u1', '10:00', null, { state: 'unknown' })]),
];

test('the hover card', async ({ page, board }, info) => {
  let shown = answer(cardScene());
  const chart = await open(page, board, () => shown);
  const tip = cardOf(page);
  const first = bars(rowOf(chart, A)).first();
  await first.hover();
  await expect(tip).toBeVisible();
  for (const text of [
    'implement, resumed',
    '$1.50',
    `${clock(at('08:00'), true)}–${clock(at('09:00'))} · 50m of work`,
    'waited 10m for you',
    'claude-opus-4-8 · high',
    'failed: provider fault',
  ])
    await expect(tip.getByText(text, { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('card.png') });
  const place = await box(tip);
  await page.mouse.move(place.x + place.width / 2, place.y + place.height / 2, { steps: 8 });
  await page.clock.runFor(2_000);
  await expect(tip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tip).toHaveCount(0);
  await expect(chart).toBeVisible();
  await bars(rowOf(chart, B)).hover();
  await expect(tip.getByText('end not recorded')).toBeVisible();
  await expect(tip.getByText('–', { exact: true })).toBeVisible();
  await expect(tip).not.toContainText(/\dm|\$/);
  await first.hover();
  await expect(tip.getByText('implement, resumed')).toBeVisible();
  shown = answer(cardScene().slice(1));
  await nextPoll(page);
  await expect(bars(rowOf(chart, A))).toHaveCount(0);
  await expect(tip).toHaveCount(0);
  await page.mouse.move(2, 2);
  shown = answer(cardScene());
  await nextPoll(page);
  await expect(first).toBeVisible();
  await page.clock.runFor(2_000);
  await expect(tip).toHaveCount(0);
});

test('the hover card closes when the details open', async ({ page, board }) => {
  const chart = await open(page, board, () => answer(cardScene()));
  await bars(rowOf(chart, A)).first().hover();
  await expect(cardOf(page)).toBeVisible();
  const place = await box(cardOf(page));
  await page.mouse.move(place.x + place.width / 2, place.y + place.height / 2, { steps: 8 });
  await tabTo(page, nameOf(rowOf(chart, A)));
  await expect(cardOf(page)).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('#panel')).toBeVisible();
  await expect(cardOf(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(chart).toBeVisible();
  await expect(cardOf(page)).toHaveCount(0);
  await bars(rowOf(chart, A)).first().click();
  await expect(page.locator('#panel').getByRole('tab', { name: 'Timeline' })).toHaveAttribute('aria-selected', 'true');
});

test('the name opens the tab Timeline', async ({ page, board }) => {
  let issues = [issue(A, [attempt('a1', '04:00', '04:30')]), issue(B, [attempt('b1', '05:00', '05:30')])];
  const chart = await open(page, board, () => answer(issues));
  const panel = page.locator('#panel');
  await button(chart, 'Earlier').click();
  const range = rangeText('2026-12-20T03:14:24Z', '2026-12-20T09:14:24Z');
  await expect(chart.getByText(range)).toBeVisible();
  for (const [number, close] of [
    [B, () => page.keyboard.press('Escape')],
    [A, () => panel.getByRole('button', { name: /close/i }).first().click()],
  ] as const) {
    const name = nameOf(rowOf(chart, number));
    await tabTo(page, name);
    await page.keyboard.press('Enter');
    await expect(panel.getByRole('tab', { name: 'Timeline' })).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(new RegExp(`#issue=${number}&tab=timeline$`));
    await expect(chart).toBeHidden();
    await close();
    await expect(chart).toBeVisible();
    await expect(chart.getByText(range)).toBeVisible();
    expect(await isFocused(name)).toBe(true);
  }
  await nameOf(rowOf(chart, B)).press('Enter');
  await expect(chart).toBeHidden();
  issues = issues.slice(0, 1);
  await page.keyboard.press('Escape');
  await expect(async () => {
    await nextPoll(page);
    await expect(rowOf(chart, B)).toHaveCount(0, { timeout: 500 });
  }).toPass();
  await expect(page.locator('#work')).toBeFocused();
});

test('the search from Throughput returns to Throughput', async ({ page, board }) => {
  const chart = await open(page, board, () => answer([issue(A, [attempt('a1', '09:00', '09:30')])]));
  await page
    .getByRole('button', { name: /search/i })
    .filter({ visible: true })
    .first()
    .click();
  await page.keyboard.type(A);
  await page.getByRole('option').first().click();
  await expect(page.locator('#panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(chart).toBeVisible();
});

test('the search returns to Throughput when Board shows another tab', async ({ page, board }) => {
  const chart = await open(page, board, () => answer([issue(A, [attempt('a1', '09:00', '09:30')])]));
  await go(page, 'Board');
  await page.getByRole('tab', { name: 'Queue' }).click();
  await go(page, 'Throughput');
  await page
    .getByRole('button', { name: /search/i })
    .filter({ visible: true })
    .first()
    .click();
  await page.keyboard.type(A);
  await page.getByRole('option').first().click();
  await expect(page.locator('#panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(chart).toBeVisible();
  expect(await isFocused(nameOf(rowOf(chart, A)))).toBe(true);
});

test('a press on the empty track opens the tab Timeline', async ({ page, board }) => {
  const chart = await open(page, board, () => answer([issue(A, [attempt('a1', '09:00', '09:30')])]));
  const track = await box(rowOf(chart, A).locator('[data-track]'));
  await page.mouse.click(track.x + 10, track.y + track.height / 2);
  await expect(page.locator('#panel').getByRole('tab', { name: 'Timeline' })).toHaveAttribute('aria-selected', 'true');
});

test('a poll that moves a row keeps the focus on its name', async ({ page, board }) => {
  let shown = answer([issue(A, [attempt('a1', '08:00', '08:30')]), issue(B, [attempt('b1', '09:00', '09:30')])]);
  const chart = await open(page, board, () => shown);
  await tabTo(page, nameOf(rowOf(chart, A)));
  shown = answer([issue(A, [attempt('a1', '08:00', '08:30', { costUsd: 9 })]), ...shown.issues.slice(1)]);
  await nextPoll(page);
  await expect(costOf(rowOf(chart, A))).toHaveText('$9.00');
  await expect(nameOf(rowOf(chart, A))).toBeFocused();
  shown = answer([issue(A, [attempt('a1', '10:00', '10:30')]), ...shown.issues.slice(1)]);
  await nextPoll(page);
  await expect(rows(chart).nth(1)).toHaveAttribute('data-key', `k-${A}`);
  await expect(nameOf(rowOf(chart, A))).toBeFocused();
  shown = answer([issue(B, [attempt('b1', '08:00', '08:30')]), issue(A, [attempt('a1', '07:00', '07:30')])]);
  await nextPoll(page);
  await expect(rows(chart).nth(0)).toHaveAttribute('data-key', `k-${A}`);
  await expect(nameOf(rowOf(chart, A))).toBeFocused();
  shown = answer(shown.issues.slice(0, 1));
  await nextPoll(page);
  await expect(rowOf(chart, A)).toHaveCount(0);
  await expect(page.locator('#work')).toBeFocused();
});

test('the arrows and the focus rings', async ({ page, board }) => {
  const chart = await open(page, board, () => answer([issue(A, [attempt('a1', '09:00', '09:30')])]));
  for (const name of ['Earlier', 'Later']) {
    await expect(button(chart, name).locator('.icon')).toHaveCSS('width', '14px');
    await expect(button(chart, name).locator('.icon')).toHaveCSS('height', '14px');
  }
  const ring = strip(chart).locator('..');
  await tabTo(page, strip(chart));
  await expect(ring).toHaveCSS('outline-style', 'solid');
  await expect(ring).toHaveCSS('border-top-left-radius', '8px');
  const name = nameOf(rowOf(chart, A));
  await tabTo(page, name);
  await expect(name).toHaveCSS('outline-style', 'solid', { pseudo: 'before' });
  await expect(name).toHaveCSS('border-top-left-radius', '8px', { pseudo: 'before' });
});

test('no run in view', async ({ page, board }) => {
  const chart = await open(page, board, () =>
    answer([issue(A, [attempt('a1', '04:30', '05:00', { work: 'assist' })])]),
  );
  const empty = chart.getByText('No agent ran in these hours.');
  const others = chart.getByText('Assist, epic acceptance');
  await expect(empty).toBeVisible();
  await expect(others).toHaveCount(0);
  await button(chart, 'Earlier').click();
  await expect(empty).toHaveCount(0);
  await expect(rows(chart)).toHaveCount(1);
  await expect(others).toBeVisible();
  await strip(chart).press('End');
  await expect(empty).toBeVisible();
});

test('a read that runs', async ({ page, board }) => {
  await scene(page, board);
  await page.route('**/api/timelines*', () => {});
  await page.goto(board);
  await go(page, 'Throughput');
  const area = page.locator('#area-throughput');
  await expect(area.getByText('Reading the timelines', { exact: true })).toBeVisible();
  await expect(area.locator('[role="group"]')).toHaveCount(2);
  await expect(area.getByText('No agent ran in these hours.')).toHaveCount(0);
  await expect(chartOf(page)).toHaveCount(0);
});

test('a read that failed', async ({ page, board }) => {
  const chart = page.getByRole('region', { name: 'What ran when' });
  await scene(page, board);
  let read: 'fail' | 'hold' | Timelines = 'fail';
  await page.route('**/api/timelines*', (route) => {
    if (read === 'hold') return;
    return read === 'fail' ? route.fulfill({ status: 500, json: { error: 'boom' } }) : route.fulfill({ json: read });
  });
  await page.goto(board);
  await go(page, 'Throughput');
  const area = page.locator('#area-throughput');
  const cause = area.getByText(/^Cannot read the timelines: boom/);
  const warning = area.getByRole('status');
  await expect(cause).toBeVisible();
  await expect(area.locator('[role="group"]')).toHaveCount(2);
  read = 'hold';
  await nextPoll(page);
  await expect(warning).toHaveCount(1);
  await expect(cause).toBeVisible();
  await expect(area.getByText('Reading the timelines')).toHaveCount(0);
  read = answer([issue(A, [attempt('a1', '09:00', '09:30')])]);
  await page.reload();
  await go(page, 'Throughput');
  await expect(rows(chart)).toHaveCount(1);
  await expect(warning).toHaveCount(0);
  read = 'fail';
  await nextPoll(page);
  await expect(cause).toBeVisible();
  await expect(rows(chart)).toHaveCount(1);
  read = { now: NOW, issues: [{ number: A, title: null, attempts: [null] }] } as unknown as Timelines;
  await nextPoll(page);
  await expect(warning).toHaveText(/the answer is not valid/);
  await expect(area.locator('[role="group"]')).toHaveCount(2);
  read = answer([issue(A, [attempt('a1', '09:00', '09:30')])]);
  await nextPoll(page);
  await expect(rows(chart)).toHaveCount(1);
  await expect(warning).toHaveCount(0);
});

test('51 issues with 129 attempts fit the page', async ({ page, board }, info) => {
  const works = ['specify', 'plan', 'implement', 'verify', 'assist'] as const;
  const issues = Array.from({ length: 51 }, (_, i) =>
    issue(
      `f${String(i).padStart(6, '0')}`,
      Array.from({ length: i < 27 ? 3 : 2 }, (_, k) =>
        attempt(`${i}-${k}`, '00:00', '00:00', {
          work: works[(i + k) % 5],
          startedAt: plus(at('06:20'), (i * 3 + k * 70) * 60_000),
          endedAt: plus(at('06:20'), (i * 3 + k * 70 + 45) * 60_000),
        }),
      ),
    ),
  );
  expect(issues.flatMap(({ attempts }) => attempts)).toHaveLength(129);
  const chart = await open(page, board, () => answer(issues));
  await expect(rows(chart)).toHaveCount(51);
  expect(await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true);
  expect(await page.evaluate('document.documentElement.scrollHeight <= window.innerHeight')).toBe(true);
  const body = chart.locator('..');
  expect(await body.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await rows(chart).nth(40).scrollIntoViewIfNeeded();
  const axis = chart.getByText('now', { exact: true });
  await expect(axis).toBeInViewport();
  expect((await box(axis)).y).toBeLessThan((await box(body)).y + 40);
  await page.screenshot({ path: info.outputPath('many.png') });
});

test('the seed of the attempts', async ({ page, board }, info) => {
  await page.goto(board);
  await go(page, 'Throughput');
  const chart = chartOf(page);
  await expect(rows(chart)).toHaveCount(2);
  await expect(nameOf(rows(chart).nth(0))).toContainText(titles[0]);
  await expect(nameOf(rows(chart).nth(1))).toContainText(titles[1]);
  await expect(chart.getByText(/2 issues · \$11\.85 in part$/)).toBeVisible();
  await page.screenshot({ path: info.outputPath('seed.png') });
});

test('the phone form @phone', async ({ page, board }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const chart = await open(page, board, () => answer([issue(A, [attempt('a1', '10:00', '11:00')])]));
  await expect(hours(chart, '3 h')).toBeChecked();
  const row = rowOf(chart, A);
  const name = await box(nameOf(row));
  expect(name.y + name.height).toBeLessThanOrEqual((await box(row.locator('[data-track]'))).y);
  expect(await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true);
});
