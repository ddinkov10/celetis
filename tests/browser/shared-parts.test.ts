import type { Board, Card, CardPatch, CoordinatorView, UpdateResponse } from '../../engine/board/types.ts';
import { permittedOf } from '../../engine/lib/coordinator/types.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import { expect, type Locator, type Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { arrange, card as sceneCard } from './scene.ts';

const minutes = (count: number) => new Date(Date.now() - count * 60_000).toISOString();

const coordinator = (): CoordinatorView => ({
  ...permittedOf('turn-ended'),
  kind: null,
  host: 'claude',
  since: minutes(4),
  turn: 1,
  keys: [],
  sessionId: 's-coordinator',
  readAt: new Date().toISOString(),
  error: null,
});

const shape = (board: Board): Board => {
  const lab = Object.values(board.columns).flat()[0] as Card;
  const { state, run, resume, assist, go, aside, ...fields } = lab;
  const card = (number: string, patch: CardPatch): Card =>
    sceneCard(number as IssueKey, {
      ...fields,
      number: number as IssueKey,
      type: 'feature',
      sessionId: null,
      step: null,
      agent: null,
      diff: null,
      domains: [],
      ...patch,
    });
  const entry = (number: string, state: 'running' | 'error' | 'me-gate', activeHost: 'claude' | null) => ({
    number: number as IssueKey,
    state,
    activeHost,
    waitId: null,
    current: { kind: 'run', step: 'implement', lane: null, state: 'planned' },
    last: null,
    reason: null,
    act: null,
    request: null,
    launch: null,
  });
  const item = (number: string, error: string | null) => ({
    number: number as IssueKey,
    owner: null,
    next: { kind: 'run', step: 'implement', lane: null, state: 'planned' },
    error,
    actions: { continue: false, retry: error !== null },
  });
  const failure: Card['failure'] = {
    cause: 'process',
    label: 'The session ended',
    summary: 'The session stopped before the step was done.',
    detail: 'exit 1',
    fix: null,
    retry: null,
    actions: [],
  } as unknown as Card['failure'];
  return {
    ...board,
    noRun: null,
    domains: ['alpha', 'beta'],
    coordinator: coordinator(),
    columns: {
      needs: [
        card('901', {
          title: 'Intent: answer the question',
          sessionId: 's-901',
          agent: 'claude',
          step: 'plan',
          state: 'waits',
          waitFor: 'dialog',
          since: minutes(3),
        }),
        card('902', {
          title: 'Intent: repair the run',
          agent: 'claude',
          step: 'implement',
          state: 'failed',
          failure,
          since: minutes(9),
        }),
        card('904', { title: 'Intent: write the plan', step: 'plan', run: true, since: minutes(20) }),
        card('905', { title: 'Intent: choose the lane', state: 'blocked', reason: 'a decision', since: minutes(30) }),
      ],
      waiting: [],
      running: [
        card('911', {
          title: 'Intent: build the part',
          sessionId: 's-911',
          agent: 'claude',
          step: 'implement',
          state: 'works',
          since: minutes(1),
        }),
      ],
      idle: [],
      human: [],
    },
    queue: {
      record: {
        schema: 5,
        id: '6e0d1c1e-0f0b-4a55-9a53-3f3f0f1f5a10',
        revision: 1,
        choice: { kind: 'default' },
        numbers: ['911', '902', '904'],
        entries: [entry('911', 'running', 'claude'), entry('902', 'error', null), entry('904', 'me-gate', null)],
      },
      error: null,
      actions: { add: true, edit: true },
      items: [item('911', null), item('902', 'exit 1'), item('904', null)],
    } as unknown as Board['queue'],
    history: {
      trunk: 'main',
      url: null,
      head: 'a'.repeat(40),
      entries: [
        {
          number: '903' as IssueKey,
          title: 'Intent: land the change',
          url: null,
          domains: [],
          sha: 'abcdef0123456789abcdef0123456789abcdef01',
          commitUrl: null,
          committedAt: minutes(60),
          visual: 'none',
        },
      ],
    } as unknown as Board['history'],
  };
};

async function open(page: Page, board: string, patch = (next: Board) => next) {
  await arrange(page, (next) => patch(shape(next)));
  await page.route('**/api/coordinator*', (route) =>
    route.fulfill({
      json: { view: coordinator(), chat: null, dialog: null, readAt: new Date().toISOString(), error: null },
    }),
  );
  await page.goto(board);
  await expect(page.locator('#area-home li[data-key]').first()).toBeVisible();
}

const area = async (page: Page, name: string) => {
  await page
    .getByRole('button', { name: new RegExp(`^${name}($|,)`) })
    .filter({ visible: true })
    .first()
    .click();
};
const view = async (page: Page, name: string) => {
  await area(page, 'Board');
  await page.locator(`#tab-${name}`).click();
};
const homeRow = (page: Page, number: string) => page.locator(`#area-home li[data-number="${number}"]`);
const cardOf = (page: Page, number: string) => page.locator('#tp-board article').filter({ hasText: `#${number}` });
const queueRow = (page: Page, number: string) => page.locator(`#queue li[data-number="${number}"]`);

const css = (locator: Locator, name: string) =>
  locator.evaluate(
    (element, property) =>
      (
        element.ownerDocument as unknown as {
          defaultView: { getComputedStyle(node: unknown): { getPropertyValue(name: string): string } };
        }
      ).defaultView
        .getComputedStyle(element)
        .getPropertyValue(property),
    name,
  );
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`no box: ${locator}`);
  return box;
};
const sheetOf = async (page: Page, number: string) => {
  await cardOf(page, number).focus();
  await page.keyboard.press('Space');
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  return sheet;
};
const text = async (locator: Locator) => (await locator.innerText()).trim().replace(/\s+/g, ' ');
const same = (values: Record<string, unknown>) =>
  expect(values).toEqual(Object.fromEntries(Object.keys(values).map((key) => [key, Object.values(values)[0]])));

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('1 the unread mark', async ({ page, board }) => {
  await open(page, board);
  const mark = (row: Locator) => row.locator('[title="Changed since you last looked"], [aria-label="Unread"]');
  const look = async (dot: Locator) => ({
    width: await css(dot, 'width'),
    height: await css(dot, 'height'),
    color: await css(dot, 'background-color'),
    ring: (await css(dot, 'box-shadow')).includes('0px 0px 0px 3px'),
  });
  const home = await look(mark(homeRow(page, '901')));
  await view(page, 'agents');
  expect({ home, card: await look(mark(cardOf(page, '901'))) }).toEqual({
    home: { width: '6px', height: '6px', color: home.color, ring: false },
    card: { width: '6px', height: '6px', color: home.color, ring: false },
  });
});

test('2 the state words of one issue', async ({ page, board }) => {
  await open(page, board);
  const word = (number: string) => cardOf(page, number).locator('[data-slot="meta"] .truncate');
  const sign = (row: Locator) => row.locator('[data-slot="meta"] > span > span > span').first();
  const home = {
    901: await text(sign(homeRow(page, '901'))),
    902: await text(sign(homeRow(page, '902'))),
    904: await text(sign(homeRow(page, '904'))),
  };
  await view(page, 'agents');
  await expect(word('901')).toHaveCount(0);
  const group = page
    .locator('#tp-board [role="group"]')
    .filter({ has: page.locator('article').filter({ hasText: '#901' }) });
  const shown = {
    901: await text(group.getByRole('heading', { level: 3 })),
    902: await text(word('902')),
    904: await text(word('904')),
    911: await text(word('911')),
  };
  await view(page, 'queue');
  const queue = { 902: await text(sign(queueRow(page, '902'))), 911: await text(sign(queueRow(page, '911'))) };
  expect({ home, queue }).toEqual({
    home: { 901: shown[901], 902: shown[902], 904: shown[904] },
    queue: { 902: shown[902], 911: shown[911] },
  });
});

test('3 the count of a tab', async ({ page, board }) => {
  await open(page, board);
  const look = async (count: Locator) =>
    [await css(count, 'background-color'), await css(count, 'min-width')].join(' ');
  const home = await look(
    page
      .locator('#area-home')
      .getByRole('tab', { name: /^Needs you/ })
      .getByText(/^\d+ issues?$/),
  );
  await view(page, 'queue');
  same({ board: await look(page.locator('#tab-queue').getByText(/^\d+ issues?$/)), home });
});

test('4 the title of one issue', async ({ page, board }) => {
  await open(page, board);
  const home = await text(homeRow(page, '902').getByRole('button').first());
  await view(page, 'agents');
  const card = await text(cardOf(page, '902').getByRole('heading'));
  await view(page, 'queue');
  same({ home, card, queue: await text(queueRow(page, '902').locator('.text-base').first()) });
});

test('5 the name and the font of an agent', async ({ page, board }) => {
  await open(page, board);
  await view(page, 'agents');
  await expect(cardOf(page, '911').locator('img')).toHaveCount(0);
  const sheet = await sheetOf(page, '911');
  const panel = await text(sheet.getByText('Agent', { exact: true }).locator('xpath=following-sibling::*[1]'));
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await view(page, 'queue');
  const queue = /claude( code)?/i.exec(await text(queueRow(page, '911')))?.[0];
  await area(page, 'Coordinator');
  const host = page.locator('#coordinator-host');
  same({ panel, queue, coordinator: (await host.textContent())?.trim() });
  same({
    body: await css(page.locator('#coordinator-title'), 'font-family'),
    coordinator: await css(host, 'font-family'),
  });
});

test('6 the words of auto mode and Herdr', async ({ page, board }) => {
  await open(page, board);
  const engine = page.locator('#area-home').getByRole('region', { name: 'Engine', exact: true });
  const value = (name: string) => engine.locator('div.contents').filter({ hasText: name }).locator('dd');
  const home = {
    auto: await text(value('Auto mode')),
    herdr: await text(engine.locator('dt').filter({ hasText: /herdr/i })),
  };
  await area(page, 'Control');
  const control = {
    auto: await text(page.locator('#ctl-auto #ctl-auto-mode-label + span')),
    herdr: await text(page.locator('#terminal > span').first()),
  };
  expect(control).toEqual(home);
});

test('7 the state label of the coordinator', async ({ page, board }) => {
  await open(page, board);
  const look = async (label: Locator) => ({
    height: Math.round((await boxOf(label)).height),
    icons: await label.locator('.icon').count(),
    fill: await css(label, 'background-color'),
  });
  await area(page, 'Coordinator');
  expect(await look(page.locator('#coordinator-head-state'))).toEqual({
    height: 20,
    icons: 1,
    fill: 'rgba(0, 0, 0, 0)',
  });
});

test('8 the size of a frame heading', async ({ page, board, viewport }) => {
  await open(page, board);
  const sizes: Record<string, string> = {};
  for (const name of ['Needs you', 'Agents'])
    sizes[`Home ${name}`] = await css(page.locator('#area-home h3').filter({ hasText: name }), 'font-size');
  await view(page, 'queue');
  sizes['Queue Started'] = await css(page.locator('#queue h3').filter({ hasText: 'Started' }), 'font-size');
  if ((viewport?.width ?? 0) < 720) {
    await view(page, 'pipeline');
    const stages = page.locator('#stages').getByRole('tab');
    const names = await stages.allInnerTexts();
    for (const [at, name] of names.entries()) {
      await stages.nth(at).click();
      sizes[`Pipeline ${name.replace(/\s+/g, ' ')}`] = await css(page.locator('#tp-board h2').first(), 'font-size');
    }
  }
  await area(page, 'Control');
  sizes['Control Agents'] = await css(page.locator('#ctl-agents-title'), 'font-size');
  same(sizes);
});

test('9 the buttons of Control', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Control');
  const look = async (id: string) => {
    const button = page.locator(id);
    await expect(button).toBeVisible();
    return {
      border: await css(button, 'border-top-width'),
      size: await css(button, 'font-size'),
      weight: await css(button, 'font-weight'),
      height: Math.round((await boxOf(button)).height),
    };
  };
  expect(await look('#update-open')).toEqual(await look('#refresh'));
});

test('10 the unseen mark of the coordinator', async ({ page, board }) => {
  await open(page, board);
  const item = page.locator('button[data-new]').filter({ visible: true });
  await expect(item).toHaveCount(1);
  await expect(item.locator('i')).toHaveCount(2);
  const dot = item.locator('i').last();
  await expect(dot).toHaveCSS('width', '7px');
  await expect(dot).toHaveCSS('box-shadow', /0px 0px 0px 3px/);
});

test('11 the font of the issue number', async ({ page, board }) => {
  await open(page, board);
  const look = async (number: Locator) => [await css(number, 'font-size'), await css(number, 'font-family')].join(' ');
  const home = await look(homeRow(page, '901').getByText('#901', { exact: true }));
  await view(page, 'agents');
  same({ home, card: await look(cardOf(page, '901').getByText('#901', { exact: true })) });
});

test('12 the text of a filter with no match', async ({ page, board }) => {
  await open(page, board);
  await view(page, 'agents');
  await page.locator('#domain-trigger').click();
  await page.getByRole('checkbox', { name: /^beta/ }).check();
  await page.keyboard.press('Escape');
  const miss = async (root: string) => {
    const line = page
      .locator(root)
      .getByText(/matches the filter/)
      .filter({ visible: true })
      .first();
    await expect(line).toBeVisible();
    return [await text(line), await css(line, 'font-weight'), await css(line, 'color')].join(' | ');
  };
  const agents = await miss('#tp-board');
  await view(page, 'queue');
  const queue = await miss('#queue');
  await view(page, 'history');
  same({ agents, queue, history: await miss('#history-pane') });
});

test('13 the side padding of a frame', async ({ page, board }) => {
  await open(page, board);
  const inset = async (frame: Locator, content: Locator) =>
    Math.round((await boxOf(content)).x - (await boxOf(frame)).x);
  const needs = page.locator('#area-home').getByRole('region', { name: 'Needs you', exact: true });
  const home = await inset(needs, needs.getByRole('heading'));
  await area(page, 'Control');
  const control = await inset(page.locator('#ctl-auto'), page.locator('#ctl-auto-title'));
  await area(page, 'Throughput');
  const tile = page.locator('#area-throughput').getByRole('group').first();
  same({ home, control, throughput: await inset(tile, tile.getByRole('heading')) });
});

test('14 the shell keeps its place and size', async ({ page, board, viewport }) => {
  await open(page, board);
  const isPhone = (viewport?.width ?? 0) < 720;
  const headers: Record<string, unknown> & { Home?: { height: number } } = {};
  for (const name of ['Home', 'Board', 'Coordinator', 'Control', 'Throughput']) {
    await area(page, name);
    const id = name === 'Coordinator' ? '#coordinator-title' : `#area-${name.toLowerCase()}-title`;
    headers[name] = await boxOf(page.locator('header').filter({ has: page.locator(`h2${id}`) }));
  }
  const shell = await boxOf(page.locator(isPhone ? '#bar' : '#side'));
  if (isPhone) {
    expect(shell).toEqual({ x: 0, y: 742, width: 375, height: 70 });
    expect(headers.Home?.height).toBe(56);
  } else {
    expect(shell).toEqual({ x: 0, y: 0, width: 232, height: 900 });
    expect(headers.Home?.height).toBe(64);
  }
  same(headers);
});

test('15 a queue row whose card has no state', async ({ page, board }) => {
  await open(page, board);
  const sign = (row: Locator) => row.locator('[data-slot="meta"] > span > span > span').first();
  const home = await css(sign(homeRow(page, '901')), 'color');
  await view(page, 'queue');
  const queue = sign(queueRow(page, '904'));
  await expect(queue).toBeVisible();
  expect({ word: await text(queue), color: await css(queue, 'color') }).toEqual({
    word: 'Waits for your approval',
    color: home,
  });
});

test('16 the update button that needs you', async ({ page, board, viewport }) => {
  await page.route('**/api/update', async (route) => {
    const response = await route.fetch();
    const read = (await response.json()) as UpdateResponse;
    await route.fulfill({ response, json: { ...read, update: { ...read.update, phase: 'available' } } });
  });
  await open(page, board);
  await area(page, 'Control');
  const update = page.locator('#update-open');
  const refresh = page.locator('#refresh');
  await expect(update).toHaveText('Update available');
  const look = async (button: Locator) => ({
    border: await css(button, 'border-top-width'),
    size: await css(button, 'font-size'),
    weight: await css(button, 'font-weight'),
    height: Math.round((await boxOf(button)).height),
  });
  const shown = await look(update);
  expect(shown).toEqual(await look(refresh));
  expect(await css(update, 'color')).not.toBe(await css(refresh, 'color'));
  if ((viewport?.width ?? 0) < 720) expect(shown.height).toBeGreaterThanOrEqual(44);
  else expect(shown.height).toBe(28);
});

test('17 the failure of a row is its own fact', async ({ page, board }) => {
  await open(page, board);
  const facts = async (row: Locator) =>
    (await row.locator('[data-slot="meta"] > span > span').allInnerTexts()).map((fact) => fact.trim());
  expect(await facts(homeRow(page, '902'))).toContain('The session ended');
  await view(page, 'queue');
  await expect(queueRow(page, '902')).toBeVisible();
  expect(await facts(queueRow(page, '902'))).toContain('The session ended');
});

test('18 the current step of a neutral row is Ink', async ({ page, board }) => {
  await open(page, board);
  const current = homeRow(page, '904')
    .getByRole('img', { name: /^Step / })
    .locator(':scope > span')
    .filter({ hasText: /^plan$/ })
    .locator('i');
  await expect(current).toBeVisible();
  const ink = await css(page.locator('#area-home h3').filter({ hasText: 'Needs you' }), 'color');
  expect(await css(current, 'background-color')).toBe(ink);
});

test('19 the words of the Control mark', async ({ page, board }) => {
  await open(page, board, (next) => ({
    ...next,
    source: { ...next.source, error: 'boom' },
    terminal: { ...next.terminal, ok: false },
  }));
  await expect(
    page
      .getByRole('button', { name: /^Control,/ })
      .filter({ visible: true })
      .first(),
  ).toHaveAccessibleName(/: Cannot read: boom, Herdr: Down$/);
});

test('20 the status words of the details sheet', async ({ page, board }) => {
  await open(page, board);
  await homeRow(page, '901').getByRole('button').first().click();
  await expect(page.getByRole('img', { name: /^Step \d+ of \d+: plan$/ })).toBeVisible();
  await expect(page.getByRole('dialog').getByText('Waits for your answer', { exact: true }).first()).toBeVisible();
});

test('21 the name of Home in the bar of the details', async ({ page, board }) => {
  await open(page, board);
  await homeRow(page, '901').getByRole('button').first().click();
  await expect(page.getByRole('button', { name: '1 of 5 on Home', exact: true })).toBeVisible();
});

test('22 the time of a landing', async ({ page, board }) => {
  await open(page, board);
  const home = await text(homeRow(page, '903').locator('time'));
  expect(home).toMatch(/^[A-Z][a-z]{2} \d{1,2} \d{2}:\d{2}$/);
  await view(page, 'history');
  same({ history: await text(page.locator('#history-pane li[data-number="903"] time')), home });
});

test('23 the chevron of a fold', async ({ page, board }) => {
  await open(page, board);
  const turn = (chevron: Locator) =>
    chevron.evaluate((element) => {
      const { defaultView } = element.ownerDocument as unknown as {
        defaultView: {
          getComputedStyle(node: unknown): { transform: string; rotate: string };
          DOMMatrix: new (value: string) => { a: number; b: number };
        };
      };
      let angle = 0;
      for (let node: unknown = element, at = 0; node && at < 2; at++) {
        const { transform, rotate } = defaultView.getComputedStyle(node);
        const { a, b } = new defaultView.DOMMatrix(transform === 'none' ? '' : transform);
        angle += (Math.atan2(b, a) * 180) / Math.PI + (Number.parseFloat(rotate) || 0);
        node = (node as { parentElement: unknown }).parentElement;
      }
      return Math.round(angle);
    });
  const fold = async (button: Locator) => {
    const chevron = button.locator('.i-chevron');
    const closed = await turn(chevron);
    await button.click();
    await expect.poll(() => turn(chevron)).not.toBe(closed);
    await page.waitForTimeout(400);
    return { closed, open: await turn(chevron) };
  };
  const slots = await fold(page.getByRole('button', { name: /slots in use/ }));
  expect(slots).toEqual({ closed: 0, open: 90 });
  await view(page, 'queue');
  same({ queue: await fold(page.getByRole('button', { name: /^Add from the board/ })), slots });
});

test('25 the letter case of the key hints', async ({ page, board, viewport }) => {
  const isPhone = (viewport?.width ?? 0) < 720;
  await open(page, board);
  const words = async (root: Locator) =>
    (await root
      .locator('span:has(> kbd)')
      .evaluateAll((hints) =>
        hints.map((hint) => (hint as unknown as { lastChild: { textContent: string } }).lastChild.textContent.trim()),
      )) as string[];
  const isCapital = (word: string) => /^[A-Z]/.test(word);
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByRole('combobox', { name: /^Search an issue/ })).toBeVisible();
  if (isPhone) {
    await expect(page.locator('#hints')).toBeHidden();
    await expect(page.locator('[data-slot="palette"] kbd').filter({ visible: true })).toHaveCount(0);
    return;
  }
  const foot = await words(page.locator('#hints'));
  const search = await words(page.locator('[data-slot="palette"]'));
  expect(search).toEqual(['Move', 'Do it', 'Close']);
  expect(foot.length).toBeGreaterThan(0);
  expect({ foot, search }).toEqual({
    foot: foot.map((word) => (isCapital(word) ? word : 'not a capital')),
    search: search.map((word) => (isCapital(word) ? word : 'not a capital')),
  });
});

const LISTS = '#tp-board :is(.col-body, section[aria-labelledby="hold-title"] .overflow-y-auto)';

test('24 the cue of a cut column', async ({ page, board, viewport }) => {
  const isPhone = (viewport?.width ?? 0) < 720;
  await open(page, board, (next) => {
    const [, , plan] = next.columns.needs as [Card, Card, Card];
    const idle = Array.from(
      { length: 38 },
      (_, at): Card => ({
        ...plan,
        number: `${950 + at}` as IssueKey,
        step: at < 14 ? 'plan' : null,
      }),
    );
    return { ...next, columns: { ...next.columns, idle } };
  });
  const lists = async () => {
    await expect(page.locator('#tp-board .card[data-key]').filter({ visible: true }).first()).toBeVisible();
    const fade = async (list: Locator) => Number(/100% - ([\d.]+)px/.exec(await css(list, 'mask-image'))?.[1] ?? 0) > 0;
    const found: { isCut: boolean; top: boolean; end: boolean }[] = [];
    for (const list of await page.locator(LISTS).filter({ visible: true }).all()) {
      if ((await css(list, 'overflow-y')) !== 'auto') continue;
      const scroll = (to: number) =>
        list.evaluate((element, top) => {
          const box = element as unknown as { scrollTop: number; scrollHeight: number; clientHeight: number };
          box.scrollTop = top;
          return box.scrollHeight > box.clientHeight + 1;
        }, to);
      const isCut = await scroll(0);
      const top = await fade(list);
      await scroll(100_000);
      await page.waitForTimeout(100);
      found.push({ isCut, top, end: await fade(list) });
    }
    return found;
  };
  await view(page, 'agents');
  const agents = await lists();
  await view(page, 'pipeline');
  if (isPhone) await page.locator('#stages').getByRole('tab', { name: /^Plan/ }).click();
  const pipeline = await lists();
  if (isPhone)
    await page
      .locator('#stages')
      .getByRole('tab', { name: /^Not in a step/ })
      .click();
  else await page.locator('summary:has(#hold-title)').click();
  const hold = (await lists()).slice(0, 1);
  expect(agents.some((list) => list.isCut)).toBe(!isPhone);
  expect(pipeline.some((list) => list.isCut)).toBe(true);
  expect(hold.map((list) => list.isCut)).toEqual([true]);
  const wanted = (all: typeof agents) => all.map(({ isCut }) => ({ isCut, top: isCut, end: false }));
  expect({ agents, pipeline, hold }).toEqual({
    agents: wanted(agents),
    pipeline: wanted(pipeline),
    hold: wanted(hold),
  });
});

test('26 a focused card and the fade', async ({ page, board, viewport }) => {
  const isPhone = (viewport?.width ?? 0) < 720;
  await open(page, board, (next) => {
    const [, , plan] = next.columns.needs as [Card, Card, Card];
    const idle = Array.from({ length: 14 }, (_, at): Card => ({ ...plan, number: `${950 + at}` as IssueKey }));
    return { ...next, columns: { ...next.columns, idle } };
  });
  await view(page, 'pipeline');
  if (isPhone) await page.locator('#stages').getByRole('tab', { name: /^Plan/ }).click();
  const card = cardOf(page, '956').filter({ visible: true });
  await card.evaluate((element) => {
    type Box = { scrollTop: number; getBoundingClientRect(): { bottom: number } };
    const { closest } = element as unknown as { closest(selector: string): Box };
    const list = closest.call(element, '.col-body');
    list.scrollTop +=
      (element as unknown as Box).getBoundingClientRect().bottom - list.getBoundingClientRect().bottom + 10;
  });
  await card.focus();
  const list = card.locator('xpath=ancestor::div[contains(@class, "col-body")]');
  const [cardBox, listBox] = [await boxOf(card), await boxOf(list)];
  expect(listBox.y + listBox.height - (cardBox.y + cardBox.height)).toBeGreaterThanOrEqual(40);
});

test('27 the cue of a cut column under reduced motion', async ({ page, board, viewport }) => {
  const isPhone = (viewport?.width ?? 0) < 720;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, board);
  expect(await page.evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches')).toBe(true);
  await view(page, 'pipeline');
  if (isPhone) await page.locator('#stages').getByRole('tab', { name: /^Plan/ }).click();
  const list = page.locator('#tp-board .col-body').filter({ visible: true }).first();
  expect([await css(list, 'mask-image'), await css(list, 'scrollbar-width')]).toEqual(['none', 'thin']);
});
