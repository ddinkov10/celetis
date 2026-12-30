import type { Board, Card, CardPatch } from '../../engine/board/types.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import { expect, type Locator, type Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test, titles } from './fixture.ts';
import { arrange, card as sceneCard, tabTo } from './scene.ts';

type Scene = {
  needs?: boolean;
  failed?: boolean;
  running?: number;
  done?: boolean;
  slots?: Partial<Board['slots']>;
  title?: string;
  failedTitle?: string;
  extraNeeds?: string[];
  agents?: string[];
  labLanded?: boolean;
  samples?: (number | null)[];
};

const HEADINGS = ['Needs you', 'Agents', 'Waited for you, last 24 hours', 'Engine', 'Done since you looked'];

const shape =
  (scene: () => Scene) =>
  (board: Board): Board => {
    const {
      needs = true,
      failed = true,
      running = 2,
      done = true,
      slots = {},
      title = 'Intent: answer the question',
      failedTitle = 'Intent: repair the run',
      extraNeeds = [],
      agents = [],
      labLanded = false,
      samples = [0, 1, 2, 1, 3, 2],
    } = scene();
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
        ...patch,
      });
    const ids = [...Array.from({ length: running }, (_, at) => `${911 + at}`), ...agents];
    const working = ids.map((number, at) =>
      card(number, {
        title: `Intent: build part ${at + 1}`,
        sessionId: `s-run-${at}`,
        step: 'implement',
        state: 'works',
        agent: 'claude',
        since: new Date(Date.now() - 60_000).toISOString(),
      }),
    );
    const asking = (number: string, name: string) =>
      card(number, { title: name, sessionId: `s-needs-${number}`, step: 'plan', state: 'waits', waitFor: 'dialog' });
    return {
      ...board,
      noRun: null,
      columns: {
        needs: [...(needs ? [asking('901', title)] : []), ...extraNeeds.map((n) => asking(n, `Intent: ask ${n}`))],
        waiting: [],
        running: working,
        idle: failed ? [card('902', { title: failedTitle, state: 'failed' })] : [],
        human: [],
      },
      history: {
        trunk: 'main',
        url: 'http://127.0.0.1/history',
        head: 'a'.repeat(40),
        entries: done
          ? [
              {
                number: labLanded ? (lab.number as IssueKey) : ('903' as IssueKey),
                title: 'Intent: land the change',
                url: null,
                domains: [],
                sha: 'abcdef0123456789abcdef0123456789abcdef01',
                commitUrl: null,
                committedAt: new Date(Date.now() - 3_600_000).toISOString(),
                visual: 'none',
              },
            ]
          : [],
      },
      slots: { working: running, max: 3, error: null, line: [], ...slots },
      trends: { ...board.trends, live: { ...board.trends.live, needs: samples } },
    };
  };

const home = (page: Page) => page.locator('#area-home');
const frame = (page: Page, name: string) => home(page).getByRole('region', { name, exact: true });
const headings = (page: Page) => home(page).locator('h3');
const tab = (page: Page, name: string) => home(page).getByRole('tab', { name: new RegExp(`^${name}`) });

async function open(page: Page, board: string, scene: () => Scene) {
  const { errors } = await arrange(page, shape(scene));
  await page.goto(board);
  await expect(headings(page).first()).toBeVisible();
  return async () => {
    const width = page.viewportSize()?.width ?? 0;
    expect(await page.evaluate('document.documentElement.scrollWidth')).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  };
}

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`no box: ${locator}`);
  return box;
};

test('Needs you stands first', async ({ page, board, viewport }) => {
  const clean = await open(page, board, () => ({}));
  await expect(headings(page)).toHaveText(HEADINGS);
  const needs = await boxOf(frame(page, 'Needs you'));
  const side = await boxOf(home(page).locator('aside'));
  const done = await boxOf(frame(page, 'Done'));
  if ((viewport?.width ?? 0) < 720) {
    expect(side.y).toBeGreaterThan(needs.y + needs.height);
    expect(done.y).toBeGreaterThan(side.y + side.height);
  } else {
    expect(Math.round(side.width)).toBe(336);
    expect(side.x).toBeGreaterThan(needs.x + needs.width);
  }
  await clean();
});

test('a row shows its reason, its facts, and two acts', async ({ page, board }) => {
  const clean = await open(page, board, () => ({ failed: false }));
  const row = frame(page, 'Needs you').locator('li[data-key]');
  await expect(row).toContainText('Waits for your answer');
  await expect(row).toContainText('#901');
  await expect(row.getByRole('button', { name: 'Show the details: answer the question' })).toHaveText(
    'Show the details',
  );
  await expect(row.getByRole('button', { name: 'Done: answer the question' })).toHaveText('Done');
  await expect(row.getByTitle('Changed since you last looked')).toBeVisible();
  await expect(frame(page, 'Needs you')).toContainText('You looked at');
  await expect(home(page)).not.toContainText('Intent: ');
  await clean();
});

test('a title takes a press 24px high and wide', async ({ page, board }) => {
  const clean = await open(page, board, () => ({ title: 'Intent: x' }));
  await expect(titleOf(page, 'inbox', 0)).toHaveText('x');
  for (const list of ['inbox', 'done']) {
    const title = titleOf(page, list, 0);
    await title.scrollIntoViewIfNeeded();
    expect(
      await title.evaluate((button) => {
        const box = button.getBoundingClientRect();
        const at = (x: number, y: number) =>
          button.contains(button.ownerDocument.elementFromPoint(box.x + box.width / 2 + x, box.y + box.height / 2 + y));
        return [at(0, -11.5), at(0, 11.5), at(-11.5, 0), at(11.5, 0)];
      }),
    ).toEqual([true, true, true, true]);
  }
  await clean();
});

test('a long last word makes no horizontal scroll', async ({ page, board }) => {
  const clean = await open(page, board, () => ({ title: `Intent: see ${'x'.repeat(80)}` }));
  const needs = frame(page, 'Needs you');
  const mark = needs.getByTitle('Changed since you last looked').first();
  await expect(mark).toBeVisible();
  const dot = await boxOf(mark);
  const title = needs.locator('li[data-key]').first().getByRole('button').first();
  const line = await title.evaluate((button) => {
    const range = button.ownerDocument.createRange();
    range.selectNodeContents(button.querySelector('span') ?? button);
    const rect = range.getClientRects()[0];
    return { x: rect.x, middle: rect.y + rect.height / 2 };
  });
  expect(dot.x + dot.width).toBeLessThanOrEqual(line.x);
  expect(Math.abs(dot.y + dot.height / 2 - line.middle)).toBeLessThanOrEqual(2);
  expect(await needs.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
  await clean();
});

test('nothing waits', async ({ page, board }) => {
  let running = 2;
  const clean = await open(page, board, () => ({ needs: false, failed: false, running }));
  const needs = frame(page, 'Needs you');
  await expect(needs).toContainText('Nothing waits for you');
  await expect(needs).toContainText('2 agents work. A session shows here when it needs you.');
  running = 0;
  await page.reload();
  await expect(needs).toContainText('No agent runs');
  await clean();
});

test('each tab shows its frames', async ({ page, board }) => {
  let scene: Scene = {};
  const clean = await open(page, board, () => scene);
  const gotIt = home(page).getByRole('button', { name: 'Got it' });
  await tab(page, 'Running').click();
  await expect(headings(page)).toHaveText(['Agents']);
  await expect(gotIt).toHaveCount(0);
  await tab(page, 'Needs you').click();
  await expect(headings(page)).toHaveText(['Needs you']);
  await expect(home(page).locator('li[data-key]')).toHaveCount(1);
  await tab(page, 'Failed').click();
  await expect(headings(page)).toHaveText(['Failed']);
  await expect(home(page).locator('li[data-key]')).toHaveCount(1);
  await tab(page, 'Done').click();
  await expect(headings(page)).toHaveText(['Done since you looked']);
  await expect(frame(page, 'Done').getByRole('button', { name: 'Got it' })).toBeVisible();
  await expect(frame(page, 'Done')).toContainText('abcdef0');

  const restart = async (next: Scene) => {
    scene = next;
    await page.evaluate('localStorage.clear()');
    await page.reload();
    await expect(headings(page).first()).toBeVisible();
  };
  await restart({ needs: false, done: false });
  await expect(headings(page)).toHaveText(HEADINGS.slice(0, 4));
  const emptyLine = async (line: string) => {
    await expect(home(page).getByText(line, { exact: true })).toHaveCSS('font-weight', '500');
  };
  await tab(page, 'Needs you').click();
  await emptyLine('No issue needs you');
  await tab(page, 'Done').click();
  await emptyLine('Nothing finished since you looked');
  await restart({ needs: false, failed: false, done: false });
  await expect(gotIt).toHaveAttribute('aria-disabled', 'true');
  await restart({ failed: false });
  await tab(page, 'Failed').click();
  await emptyLine('No run failed');
  await clean();
});

test('the head of the Done tab keeps its words and Got it inside the frame', async ({ page, board }) => {
  const clean = await open(page, board, () => ({}));
  await tab(page, 'Done').click();
  const done = frame(page, 'Done');
  await expect(done).toContainText('You looked at');
  const outer = await boxOf(done);
  const heading = await boxOf(done.getByRole('heading'));
  const gotIt = await boxOf(done.getByRole('button', { name: 'Got it' }));
  expect(heading.y - outer.y).toBeGreaterThanOrEqual(8);
  expect(gotIt.y - outer.y).toBeGreaterThanOrEqual(8);
  expect(outer.x + outer.width - (gotIt.x + gotIt.width)).toBeLessThanOrEqual(17);
  await clean();
});

test('the Done act of a finished row stands by its title at each size', async ({ page, board, viewport }) => {
  const clean = await open(page, board, () => ({}));
  const act = doneOf(page, 'done', 0);
  const target = await boxOf(act);
  const title = await boxOf(titleOf(page, 'done', 0));
  const item = await boxOf(row(page, 'done', 0));
  if ((viewport?.width ?? 0) < 720) {
    const label = await act.evaluate((element) => {
      const range = element.ownerDocument.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect().x;
    });
    const column = await boxOf(titleOf(page, 'done', 0).locator('..'));
    expect(Math.abs(label - column.x)).toBeLessThanOrEqual(1);
    expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(44);
  } else {
    expect(target.x).toBeGreaterThanOrEqual(title.x + title.width);
    expect(target.y).toBeLessThan(title.y + title.height);
    expect(target.y + target.height).toBeGreaterThan(title.y);
    const gap = item.x + item.width - (target.x + target.width);
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThanOrEqual(16);
    expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(24);
  }
  await clean();
});

test('the slots explain themselves in the panel', async ({ page, board }) => {
  const clean = await open(page, board, () => ({}));
  const button = home(page).getByRole('button', { name: '2 of 3 slots in use' });
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  const note = home(page).getByText(/agents at the same time/);
  await expect(note).toContainText('maxAgents');
  const entries = home(page).locator('[data-list="agents"] li');
  await expect(entries).toHaveCount(2);
  await expect(entries.first().getByRole('img', { name: 'Claude Code' })).toBeVisible();
  await expect(async () => {
    const noteBox = await boxOf(note);
    for (const entry of await entries.all())
      expect((await boxOf(entry)).y).toBeGreaterThanOrEqual(noteBox.y + noteBox.height);
  }).toPass();
  await clean();
});

test('the slots follow the read', async ({ page, board }) => {
  let scene: Scene = { slots: { max: null } };
  const clean = await open(page, board, () => scene);
  const aside = home(page).locator('aside');
  await expect(aside).toContainText('2 work');
  await expect(aside.getByRole('button', { name: /slots in use/ })).toHaveCount(0);
  scene = { slots: { working: 4 } };
  await page.reload();
  const over = aside.getByRole('button', { name: '4 of 3 slots in use' });
  const needs = await page.evaluate(
    "(() => { const i = document.createElement('i'); i.style.color = 'var(--needs)'; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; })()",
  );
  await expect(over).not.toHaveCSS('color', needs as string);
  await expect(aside.locator('i')).toHaveCount(3);
  scene = { slots: { max: 13 } };
  await page.reload();
  await expect(aside.getByRole('button', { name: '2 of 13 slots in use' })).toBeVisible();
  await expect(aside.locator('i')).toHaveCount(0);
  await clean();
});

test('the curve says its content', async ({ page, board }) => {
  const clean = await open(page, board, () => ({ samples: Array(24).fill(0) }));
  const panel = frame(page, 'Waited for you, last 24 hours');
  await expect(panel.locator('figcaption span')).toHaveText([/^[A-Z][a-z]{2} \d{1,2} \d\d:\d\d$/, 'Now']);
  await expect(panel).toContainText('Now 0 issues wait for you. The highest count of the last 24 hours is 0.');
  await clean();
});

const focused = (page: Page) =>
  page.evaluate<string>(
    "document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? ''",
  );

const row = (page: Page, list: string, at: number) => home(page).locator(`[data-list="${list}"] > li`).nth(at);
const titleOf = (page: Page, list: string, at: number) => row(page, list, at).getByRole('button').first();
const doneOf = (page: Page, list: string, at: number) => row(page, list, at).getByRole('button', { name: /^Done:/ });
const heading = (page: Page, name: string) => home(page).getByRole('heading', { name, exact: true });
const gotItOf = (page: Page) => home(page).getByRole('button', { name: 'Got it' });
const stored = (page: Page) => page.evaluate<string>('JSON.stringify(Object.entries(localStorage))');

test('Tab follows the screen', async ({ page, board }) => {
  const clean = await open(page, board, () => ({}));
  await tabTo(page, tab(page, 'All'));
  const seen: string[] = [];
  for (let at = 0; at < 12; at++) {
    await page.keyboard.press('Tab');
    seen.push(await focused(page));
  }
  const agent = (part: number) => expect.stringContaining(`build part ${part}`);
  expect(seen).toEqual([
    'Got it',
    'answer the question',
    'Show the details: answer the question',
    'Done: answer the question',
    'repair the run',
    'Show the details: repair the run',
    'Done: repair the run',
    '2 of 3 slots in use',
    agent(1),
    agent(2),
    'land the change',
    'Done: land the change',
  ]);
  await clean();
});

test('Done moves to the next row', async ({ page, board }) => {
  let scene: Scene = { done: false };
  const clean = await open(page, board, () => scene);
  const rows = home(page).locator('[data-list="inbox"] > li');
  await tabTo(page, doneOf(page, 'inbox', 0));
  await page.keyboard.press('Enter');
  await expect(rows).toHaveCount(1);
  await expect(titleOf(page, 'inbox', 0)).toBeFocused();
  await tabTo(page, doneOf(page, 'inbox', 0));
  await page.keyboard.press('Enter');
  await expect(heading(page, 'Needs you')).toBeFocused();

  scene = { done: false, extraNeeds: ['904'] };
  await page.evaluate('localStorage.clear()');
  await page.reload();
  await expect(rows).toHaveCount(3);
  const before = await titleOf(page, 'inbox', 1).textContent();
  await tabTo(page, doneOf(page, 'inbox', 2));
  await page.keyboard.press('Enter');
  await expect(rows).toHaveCount(2);
  await expect(titleOf(page, 'inbox', 1)).toBeFocused();
  await expect(titleOf(page, 'inbox', 1)).toHaveText(before ?? '');
  await clean();
});

test('Done in the Done list', async ({ page, board }) => {
  const clean = await open(page, board, () => ({ needs: false, failed: false }));
  await tabTo(page, doneOf(page, 'done', 0));
  await page.keyboard.press('Enter');
  await expect(heading(page, 'Needs you')).toBeFocused();
  await page.evaluate('localStorage.clear()');
  await page.reload();
  await tab(page, 'Done').click();
  await tabTo(page, doneOf(page, 'done', 0));
  await page.keyboard.press('Enter');
  await expect(heading(page, 'Done since you looked')).toBeFocused();
  await clean();
});

test('Got it moves to the heading', async ({ page, board }) => {
  const clean = await open(page, board, () => ({}));
  await tabTo(page, gotItOf(page));
  await page.keyboard.press('Enter');
  await expect(heading(page, 'Needs you')).toBeFocused();
  await expect(gotItOf(page)).toHaveAttribute('aria-disabled', 'true');
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeVisible();
  await expect(undo).toHaveCount(0);
  const before = await stored(page);
  await tabTo(page, gotItOf(page));
  await page.keyboard.press('Enter');
  await page.evaluate('new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))');
  await expect(gotItOf(page)).toBeFocused();
  expect(await undo.count()).toBe(0);
  expect(await stored(page)).toBe(before);
  await clean();
});

test('Undo brings a row back', async ({ page, board }) => {
  const clean = await open(page, board, () => ({}));
  const rows = home(page).locator('[data-list="inbox"] > li');
  await expect(rows).toHaveCount(2);
  const before = await stored(page);
  await doneOf(page, 'inbox', 0).click();
  await expect(rows).toHaveCount(1);
  expect(await stored(page)).not.toBe(before);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(rows).toHaveCount(2);
  await expect(titleOf(page, 'inbox', 0)).toContainText('answer the question');
  expect(await stored(page)).toBe(before);
  await clean();
});

test('a polled read keeps the focus', async ({ page, board }) => {
  let scene: Scene = {};
  const clean = await open(page, board, () => scene);
  const failed = home(page).locator('[data-list="inbox"] > li[data-key="k-902"]');
  await tabTo(page, failed.getByRole('button', { name: /^Show the details:/ }));
  scene = { failedTitle: 'Intent: repair it again', extraNeeds: ['904'] };
  await expect(home(page).locator('[data-list="inbox"] > li')).toHaveCount(3);
  await expect(failed.getByRole('button', { name: 'Show the details: repair it again' })).toBeFocused();
  await clean();
});

test('a polled read that removes the focused row moves the focus', async ({ page, board }) => {
  let scene: Scene = { done: false, extraNeeds: ['904'] };
  const clean = await open(page, board, () => scene);
  const rows = home(page).locator('[data-list="inbox"] > li');
  await expect(rows).toHaveCount(3);
  const next = await titleOf(page, 'inbox', 2).textContent();
  await tabTo(page, row(page, 'inbox', 1).getByRole('button', { name: /^Show the details:/ }));
  scene = { done: false };
  await expect(rows).toHaveCount(2);
  await expect(titleOf(page, 'inbox', 1)).toBeFocused();
  await expect(titleOf(page, 'inbox', 1)).toHaveText(next ?? '');
  scene = { done: false, needs: false, failed: false };
  await expect(rows).toHaveCount(0);
  await expect(heading(page, 'Needs you')).toBeFocused();
  await clean();
});

test('the tab Running gives the focus to its heading', async ({ page, board }) => {
  let scene: Scene = {};
  const clean = await open(page, board, () => scene);
  await tab(page, 'Running').click();
  const agents = home(page).locator('[data-list="agents"] button');
  await tabTo(page, agents.first());
  scene = { running: 0 };
  await expect(agents).toHaveCount(0);
  await expect(heading(page, 'Agents')).toBeFocused();
  await clean();
});

const openAndClose = async (page: Page, control: Locator) => {
  await tabTo(page, control);
  await page.keyboard.press('Enter');
  await expect(page.locator('#panel-title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(control).toBeFocused();
};

test('the details close to their row', async ({ page, board }) => {
  const clean = await open(page, board, () => ({ agents: ['903'] }));
  await openAndClose(page, titleOf(page, 'inbox', 0));
  await openAndClose(page, titleOf(page, 'done', 0));
  await openAndClose(page, home(page).locator('[data-list="agents"] > li[data-key="k-903"] button'));
  await clean();
});

test('History keeps its return', async ({ page, board }) => {
  const clean = await open(page, board, () => ({ labLanded: true }));
  await expect(titleOf(page, 'done', 0)).toBeVisible();
  await page.getByRole('button', { name: /^Board/ }).click();
  await page.getByRole('tab', { name: 'History', exact: true }).click();
  await openAndClose(page, page.locator('#history-pane [data-history-key]'));
  await clean();
});

test('Go to an issue that Home does not draw opens its details, and closing them shows Home again', async ({
  page,
  board,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(board);
  await expect(home(page)).toBeVisible();
  await page.getByRole('button', { name: /^Board/ }).click();
  await page.getByRole('tab', { name: /^Queue/ }).click();
  await page.getByRole('button', { name: 'Home' }).click();
  await expect(home(page)).toBeVisible();
  let number: string | null = null;
  await expect
    .poll(
      async () => {
        const data = (await (await page.request.get(new URL('/api/board', board).href)).json()) as Board;
        number =
          Object.values(data.columns)
            .flat()
            .find((card) => card.title.includes(titles[0]))?.number ?? null;
        return number ?? null;
      },
      { timeout: 60_000 },
    )
    .not.toBeNull();
  await expect(page.locator(`#tp-board [data-key="k-${number}"]`)).toHaveCount(0);
  await page.locator('#find').click();
  const palette = page.locator('[data-slot="palette"]');
  await palette.getByRole('combobox').fill(`#${number}`);
  await palette.getByRole('option', { name: new RegExp(`^Go to #${number}\\b`) }).click();
  await expect(page.locator('#panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#panel')).toBeHidden();
  await expect(home(page)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  expect(errors).toEqual([]);
});
