import type { ChatEntry, CoordinatorView } from '../../engine/board/types.ts';
import { permittedOf } from '../../engine/lib/coordinator/types.ts';
import { expect, type Locator, type Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { arrange, tabTo } from './scene.ts';

type Scene = {
  state: CoordinatorView['state'];
  sessionId: string | null;
  entries: ChatEntry[];
  openError?: string;
};

const NONE: Scene = { state: 'none', sessionId: null, entries: [] };

const reply = (id: string, text: string): ChatEntry => ({
  kind: 'agent',
  id,
  at: null,
  blocks: [{ k: 'p', c: [text] }],
});

const viewOf = (scene: Scene): CoordinatorView => ({
  ...permittedOf(scene.state),
  kind: null,
  host: null,
  since: null,
  turn: null,
  keys: [],
  sessionId: scene.sessionId,
  readAt: new Date().toISOString(),
  error: null,
});

async function open(page: Page, board: string, scene: () => Scene) {
  const opens: unknown[] = [];
  const { errors } = await arrange(page, (read) => ({ ...read, coordinator: viewOf(scene()) }));
  await page.route('**/api/coordinator*', (route) => {
    const { sessionId, entries } = scene();
    const revision = `${entries.length}`;
    return route.fulfill({
      json: {
        view: viewOf(scene()),
        chat: sessionId ? { session: sessionId, revision, entries } : null,
        dialog: null,
        readAt: new Date().toISOString(),
        error: null,
      },
    });
  });
  await page.route('**/api/coordinator/open', (route) => {
    opens.push(route.request().postDataJSON());
    const error = scene().openError;
    return error ? route.fulfill({ status: 500, json: { error } }) : route.fulfill({ json: { ok: true } });
  });
  await page.goto(board);
  await tabTo(page, page.getByRole('button', { name: /^Coordinator, coordinator/ }));
  await page.keyboard.press('Enter');
  await expect(page.locator('#coordinator')).toBeVisible();
  const clean = async (expected: RegExp[] = []) => {
    const width = page.viewportSize()?.width ?? 0;
    expect(await page.evaluate('document.documentElement.scrollWidth')).toBeLessThanOrEqual(width);
    expect(errors).toHaveLength(expected.length);
    for (const [at, pattern] of expected.entries()) expect(errors[at]).toMatch(pattern);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  };
  return { opens, clean };
}

const block = (page: Page) => page.locator('#coordinator-empty');
const foot = (page: Page) => page.locator('#coordinator-start-block');
const field = (page: Page) => page.locator('#coordinator-field');
const startButton = (page: Page, name = 'Start a session') => page.getByRole('button', { name, exact: true });

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`no box: ${locator}`);
  return box;
};

test('a dialog shows its whole state word and no header overflow', async ({ page, board }) => {
  const { clean } = await open(page, board, () => ({
    ...NONE,
    state: 'dialog',
    sessionId: 's-1',
  }));
  const overflowOf = (locator: Locator) =>
    locator.evaluate((element) => {
      const { scrollWidth, clientWidth } = element as unknown as { scrollWidth: number; clientWidth: number };
      return scrollWidth - clientWidth;
    });
  const word = page.locator('#coordinator-head-state .truncate');
  await expect(word).toBeVisible();
  await expect(word).toHaveText('Waits for your answer');
  expect(await overflowOf(word)).toBeLessThanOrEqual(0);
  expect(await overflowOf(page.locator('header').filter({ has: page.locator('#coordinator-title') }))).toBe(0);
  await clean();
});

test('no session shows one block', async ({ page, board }) => {
  const { clean } = await open(page, board, () => NONE);
  await expect(block(page)).toContainText('No coordinator session');
  const text = block(page).getByText('Start a session to steer the runs from here.', { exact: true });
  const button = block(page).getByRole('button', { name: 'Start a session', exact: true });
  await expect(button).toBeVisible();
  await expect(startButton(page)).toHaveCount(1);
  const textBox = await boxOf(text);
  const gap = (await boxOf(button)).y - textBox.y - textBox.height;
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThanOrEqual(40);
  await expect(page.locator('#coordinator-log')).toBeHidden();
  await expect(foot(page)).toBeHidden();
  await expect(page.locator('#coordinator-form')).toBeHidden();
  await clean();
});

test('a press sends one request', async ({ page, board }) => {
  const { opens, clean } = await open(page, board, () => NONE);
  await tabTo(page, startButton(page));
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(block(page)).toContainText('The session starts');
  await expect(block(page).getByRole('button')).toHaveCount(0);
  await expect(field(page)).toBeFocused();
  const [width, measure] = await page.locator('#coordinator-form').evaluate((e) => {
    const probe = e.ownerDocument.createElement('i');
    probe.style.cssText = 'display:block;width:94ch';
    e.parentElement.append(probe);
    const most = probe.getBoundingClientRect().width;
    probe.remove();
    return [e.getBoundingClientRect().width, most];
  });
  expect(Math.abs(width - measure)).toBeLessThanOrEqual(2);
  await page.waitForTimeout(500);
  expect(opens).toEqual([{}]);
  await clean();
});

test('a failed start says why', async ({ page, board }) => {
  const { clean } = await open(page, board, () => ({ ...NONE, openError: 'the start failed' }));
  await tabTo(page, startButton(page));
  await page.keyboard.press('Enter');
  const alert = block(page).getByRole('alert');
  await expect(alert).toHaveText('the start failed');
  await expect(page.locator('#coordinator-start-text')).toHaveCount(1);
  await expect(startButton(page)).toBeFocused();
  const button = await boxOf(startButton(page));
  const gap = (await boxOf(alert)).y - button.y - button.height;
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThanOrEqual(16);
  await clean([/500/]);
});

test('the focus moves to the start button when a starting session goes', async ({ page, board }) => {
  let scene: Scene = { ...NONE, state: 'starting', sessionId: 's-1' };
  const { clean } = await open(page, board, () => scene);
  await expect(block(page)).toContainText('The session starts');
  await tabTo(page, field(page));
  scene = NONE;
  await expect(block(page)).toContainText('No coordinator session');
  await expect(block(page).getByRole('button', { name: 'Start a new session', exact: true })).toBeFocused();
  await clean();
});

test('an ended session', async ({ page, board }) => {
  let scene: Scene = { ...NONE, state: 'turn-ended', sessionId: 's-1' };
  const { clean } = await open(page, board, () => scene);
  await expect(field(page)).toBeVisible();
  scene = NONE;
  await expect(block(page).getByRole('button', { name: 'Start a new session', exact: true })).toBeVisible();
  await expect(foot(page)).toBeHidden();

  scene = { ...NONE, state: 'turn-ended', sessionId: 's-2', entries: [reply('1', 'Done.')] };
  await expect(page.locator('#coordinator-log')).toContainText('Done.');
  scene = NONE;
  await expect(foot(page).getByRole('button', { name: 'Start a new session', exact: true })).toBeVisible();
  await expect(page.locator('#coordinator-log')).toContainText('Done.');
  await expect(block(page)).toHaveCount(0);
  await expect(startButton(page, 'Start a new session')).toHaveCount(1);
  await clean();
});

test('the first message shows', async ({ page, board }) => {
  let scene: Scene = { ...NONE, state: 'starting', sessionId: 's-1' };
  const { clean } = await open(page, board, () => scene);
  await expect(block(page)).toContainText('The conversation shows here when the session writes its first message.');
  const entries = Array.from({ length: 60 }, (_, at) => reply(`${at}`, `message ${at}`));
  scene = { ...scene, state: 'works', entries };
  await expect(page.getByText('message 59', { exact: true })).toBeInViewport();
  await expect(block(page)).toHaveCount(0);
  await clean();
});

for (const goesUp of [true, false]) {
  test(`a new session follows after the reader ${goesUp ? 'went up' : 'stayed at the end'}`, async ({
    page,
    board,
  }) => {
    const many = (name: string) =>
      Array.from({ length: 60 }, (_, at) => reply(`${name}-${at}`, `${name} message ${at}`));
    let scene: Scene = {
      ...NONE,
      state: 'turn-ended',
      sessionId: 's-1',
      entries: many('old'),
    };
    const { clean } = await open(page, board, () => scene);
    await expect(page.getByText('old message 59', { exact: true })).toBeInViewport();
    if (goesUp) {
      await page.locator('#coordinator-log').hover();
      await page.mouse.wheel(0, -600);
      await expect(page.getByText('old message 59', { exact: true })).not.toBeInViewport();
    }
    scene = { ...NONE, state: 'starting', sessionId: 's-2' };
    await expect(block(page)).toContainText('The session starts');
    scene = { ...NONE, state: 'works', sessionId: 's-2', entries: many('new') };
    await expect(page.getByText('new message 59', { exact: true })).toBeInViewport();
    scene = { ...scene, entries: [...many('new'), reply('new-60', 'one more message')] };
    await expect(page.getByText('one more message', { exact: true })).toBeInViewport();
    await clean();
  });
}

test('the focus leaves a log that empties', async ({ page, board }) => {
  let scene: Scene = {
    ...NONE,
    state: 'turn-ended',
    sessionId: 's-1',
    entries: [reply('1', 'Done.')],
  };
  const { clean } = await open(page, board, () => scene);
  await expect(page.locator('#coordinator-log')).toContainText('Done.');
  await tabTo(page, page.locator('#coordinator-log'));
  scene = { ...NONE, state: 'starting', sessionId: 's-2' };
  await expect(field(page)).toBeFocused();
  await clean();
});
