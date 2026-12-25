import type { Board, Card } from '../../engine/board/types.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import { expect, type Locator, type Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { arrange } from './scene.ts';

type Scene = {
  needs?: boolean;
  failed?: boolean;
  running?: number;
  done?: boolean;
  slots?: Partial<Board['slots']>;
  title?: string;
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
      samples = [0, 1, 2, 1, 3, 2],
    } = scene();
    const lab = Object.values(board.columns).flat()[0] as Card;
    const card = (number: string, patch: Partial<Card>): Card => ({
      ...lab,
      number: number as IssueKey,
      type: 'feature',
      sessionId: null,
      step: null,
      state: null,
      agent: null,
      diff: null,
      ...patch,
    });
    const working = Array.from({ length: running }, (_, at) =>
      card(`${911 + at}`, {
        title: `Intent: build part ${at + 1}`,
        sessionId: `s-run-${at}`,
        step: 'implement',
        state: 'works',
        agent: 'claude',
        since: new Date(Date.now() - 60_000).toISOString(),
      }),
    );
    return {
      ...board,
      noRun: null,
      columns: {
        needs: needs
          ? [card('901', { title, sessionId: 's-needs', step: 'plan', state: 'waits', waitFor: 'dialog' })]
          : [],
        waiting: [],
        running: working,
        idle: failed ? [card('902', { title: 'Intent: repair the run', state: 'failed' })] : [],
        human: [],
      },
      history: {
        trunk: 'main',
        url: 'http://127.0.0.1/history',
        head: 'a'.repeat(40),
        entries: done
          ? [
              {
                number: '903' as IssueKey,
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
  await expect(row.getByRole('button', { name: 'Open: answer the question' })).toHaveText('Open');
  await expect(row.getByRole('button', { name: 'Done: answer the question' })).toHaveText('Done');
  await expect(row.getByRole('img', { name: 'Unread' })).toBeVisible();
  await expect(frame(page, 'Needs you')).toContainText('You looked at');
  await expect(home(page)).not.toContainText('Intent: ');
  await clean();
});

test('a long last word makes no horizontal scroll', async ({ page, board }) => {
  const clean = await open(page, board, () => ({ title: `Intent: see ${'x'.repeat(80)}` }));
  const needs = frame(page, 'Needs you');
  await expect(needs.getByRole('img', { name: 'Unread' }).first()).toBeVisible();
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
  await expect(needs).toContainText('No agent works now.');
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
  await tab(page, 'Needs you').click();
  await expect(home(page)).toContainText('No issue needs you.');
  await tab(page, 'Done').click();
  await expect(home(page)).toContainText('Nothing finished since you looked.');
  await restart({ needs: false, failed: false, done: false });
  await expect(gotIt).toHaveAttribute('aria-disabled', 'true');
  await restart({ failed: false });
  await tab(page, 'Failed').click();
  await expect(home(page)).toContainText('No run failed.');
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
  const noteBox = await boxOf(note);
  const entries = home(page).locator('[data-list="agents"] li');
  await expect(entries).toHaveCount(2);
  await expect(entries.first().getByRole('img', { name: 'Claude Code' })).toBeVisible();
  for (const entry of await entries.all())
    expect((await boxOf(entry)).y).toBeGreaterThanOrEqual(noteBox.y + noteBox.height);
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
  await expect(over).toHaveCSS('color', needs as string);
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
