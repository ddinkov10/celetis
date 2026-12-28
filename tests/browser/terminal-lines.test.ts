import type { Board, CardPatch } from '../../engine/board/types.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import type { Locator, Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { card, emptyScene, expect, nextPoll, tabTo } from './scene.ts';

const key = (number: string) => number as IssueKey;
const url = 'http://127.0.0.1/issue';
const lines = ['first line', 'second line'];

type SessionPatch = Partial<Extract<CardPatch, { state: 'works' | 'waits' | 'checks-step' | 'stopping' }>>;

const session = (number: string, patch: SessionPatch = {}) =>
  card(key(number), {
    type: 'feature',
    step: 'implement',
    state: 'works',
    sessionId: `s-${number}`,
    agent: 'claude',
    url,
    run: false,
    go: true,
    cwd: '/tmp/celetis-folder',
    screen: lines,
    turn: 1,
    ...patch,
  });

const waits = (number: string, waitFor: 'dialog' | 'turn', patch: SessionPatch = {}) =>
  session(number, { state: 'waits', waitFor, ...patch });

async function open(page: Page, board: string, number: string, shape: (next: Board) => void) {
  const scene = await emptyScene(page, board, (next) => {
    next.starts = null;
    shape(next);
  });
  await page.goto(`${board}#issue=${number}&tab=status`);
  const sheet = page.locator('#panel');
  await expect(sheet.locator('#panel-title')).toHaveText(`title of ${number}`);
  return { sheet, scene };
}

const showLines = (sheet: Locator) => sheet.getByRole('button', { name: 'Show the last terminal lines', exact: true });
const hideLines = (sheet: Locator) => sheet.getByRole('button', { name: 'Hide the last terminal lines', exact: true });

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('the last terminal lines of a working card stay closed until Enter opens them and Space closes them', async ({
  page,
  board,
}) => {
  const { sheet } = await open(page, board, 'a000911', (next) => {
    next.columns.running.push(session('a000911'));
  });
  await expect(sheet.locator('pre')).toHaveCount(0);
  await expect(showLines(sheet)).toHaveAttribute('aria-expanded', 'false');
  await expect
    .poll(() => page.evaluate("document.getAnimations().filter((a) => a.animationName === 'panel-in').length"))
    .toBe(0);
  const chevron = await showLines(sheet).locator('svg').boundingBox();
  const facts = await sheet.locator('dt').first().boundingBox();
  expect(Math.abs((chevron?.x ?? 0) - (facts?.x ?? 0))).toBeLessThan(3);
  await tabTo(page, showLines(sheet));
  await page.keyboard.press('Enter');
  await expect(hideLines(sheet)).toHaveAttribute('aria-expanded', 'true');
  await expect(hideLines(sheet)).toBeFocused();
  await expect(sheet.locator('pre')).toContainText('second line');
  await page.keyboard.press('Space');
  await expect(showLines(sheet)).toHaveAttribute('aria-expanded', 'false');
  await expect(sheet.locator('pre')).toHaveCount(0);
});

test('the terminal lines open with a height transition, and at once with reduced motion', async ({ page, board }) => {
  const { sheet } = await open(page, board, 'a000911', (next) => {
    next.columns.running.push(session('a000911'));
  });
  await page.evaluate(`
    window.moves = [];
    document.addEventListener('transitionrun', ({ propertyName, target }) => {
      if (propertyName !== 'height' || !target.querySelector(':scope > pre')) return;
      for (const { effect } of target.getAnimations()) {
        const frames = effect.getKeyframes();
        window.moves.push({ from: frames[0]?.height, to: frames.at(-1)?.height, duration: effect.getTiming().duration });
      }
    }, true);
  `);
  const moves = () => page.evaluate('window.moves');
  const tall = expect.stringMatching(/^[1-9]/);
  const opened = { from: '0px', to: tall, duration: 200 };
  await showLines(sheet).click();
  const panel = sheet.locator('pre').locator('xpath=..');
  await expect(panel).toHaveCSS('transition-property', 'height');
  await expect(panel).toHaveCSS('transition-duration', '0.2s');
  await expect.poll(moves).toEqual([opened]);
  await expect.poll(() => panel.evaluate((element) => element.getAnimations().length)).toBe(0);
  await hideLines(sheet).click();
  await expect.poll(moves).toEqual([opened, { from: tall, to: '0px', duration: 150 }]);
  await expect(sheet.locator('pre')).toHaveCount(0);
  await showLines(sheet).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(panel).toHaveCSS('transition-duration', '0s');
});

test('an open block shows the next read and keeps the focus on its button', async ({ page, board }) => {
  const { sheet, scene } = await open(page, board, 'a000911', (next) => {
    next.columns.running.push(session('a000911'));
  });
  await tabTo(page, showLines(sheet));
  await page.keyboard.press('Enter');
  await expect(sheet.locator('pre')).toContainText('second line');
  scene.shape = (next) => {
    next.columns.running.push(session('a000911', { screen: ['third line'] }));
  };
  await nextPoll(page);
  await expect(sheet.locator('pre')).toHaveText('third line');
  await expect(sheet.locator('pre')).toHaveCount(1);
  await expect(hideLines(sheet)).toBeFocused();
});

test('an open block keeps its lines and the focus when a read moves the card to another place', async ({
  page,
  board,
}) => {
  const { sheet, scene } = await open(page, board, 'a000911', (next) => {
    next.columns.running.push(session('a000911'));
  });
  await tabTo(page, showLines(sheet));
  await page.keyboard.press('Enter');
  await expect(hideLines(sheet)).toBeFocused();
  scene.shape = (next) => {
    next.columns.needs.push(waits('a000911', 'dialog', { screen: ['third line'] }));
  };
  await nextPoll(page);
  const hideWhat = sheet.getByRole('button', { name: 'Hide what it asks', exact: true });
  await expect(hideWhat).toHaveAttribute('aria-expanded', 'true');
  await expect(hideWhat).toBeFocused();
  await expect(sheet.locator('pre')).toHaveText('third line');
  scene.shape = (next) => {
    next.columns.needs.push(waits('a000911', 'turn', { screen: ['fourth line'] }));
  };
  await nextPoll(page);
  await expect(hideLines(sheet)).toHaveAttribute('aria-expanded', 'true');
  await expect(hideLines(sheet)).toBeFocused();
  await expect(sheet.locator('pre')).toHaveText('fourth line');
  await expect(sheet.locator('pre')).toHaveCount(1);
});

test('a read that gives the lines again keeps the focus on the control that the person chose', async ({
  page,
  board,
}) => {
  const { sheet, scene } = await open(page, board, 'a000911', (next) => {
    next.columns.running.push(session('a000911'));
  });
  await tabTo(page, showLines(sheet));
  await page.keyboard.press('Enter');
  await expect(hideLines(sheet)).toBeFocused();
  scene.shape = (next) => {
    next.columns.running.push(session('a000911', { screen: [] }));
  };
  await nextPoll(page);
  await expect(sheet.locator('pre')).toHaveCount(0);
  await expect(sheet.locator('#details-close')).toBeFocused();
  const copy = sheet.getByRole('button', { name: 'Copy the folder', exact: true });
  await copy.focus();
  scene.shape = (next) => {
    next.columns.running.push(session('a000911'));
  };
  await nextPoll(page);
  await expect(hideLines(sheet)).toHaveAttribute('aria-expanded', 'true');
  await expect(sheet.locator('pre')).toContainText('second line');
  await expect(copy).toBeFocused();
});

test('a card that waits for an answer says so and shows what it asks inside the question block', async ({
  page,
  board,
}) => {
  const { sheet } = await open(page, board, 'a000911', (next) => {
    next.columns.needs.push(waits('a000911', 'dialog'));
  });
  const sentence = sheet.getByText('Claude Code waits for your answer. Go opens its terminal pane.', { exact: true });
  await expect(sentence).toBeVisible();
  const show = sheet.getByRole('button', { name: 'Show what it asks', exact: true });
  await expect(show).toHaveAttribute('aria-expanded', 'false');
  await expect(showLines(sheet)).toHaveCount(0);
  await expect(sheet.locator('pre')).toHaveCount(0);
  await expect(sheet.getByText('second line')).toHaveCount(0);
  await expect(
    sentence.locator('xpath=..').getByRole('button', { name: 'Show what it asks', exact: true }),
  ).toHaveCount(1);
  await show.click();
  await expect(sheet.locator('pre')).toContainText('second line');
});

test('a card whose turn ended says so and shows the last terminal lines', async ({ page, board }) => {
  const { sheet } = await open(page, board, 'a000911', (next) => {
    next.columns.needs.push(waits('a000911', 'turn'));
  });
  await expect(
    sheet.getByText('The turn of Claude Code ended. Go opens its terminal pane.', { exact: true }),
  ).toBeVisible();
  await expect(showLines(sheet)).toHaveAttribute('aria-expanded', 'false');
  await expect(sheet.locator('pre')).toHaveCount(0);
  await expect(sheet.getByText('second line')).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: 'Show what it asks', exact: true })).toHaveCount(0);
});

test('the open block of a waiting card stays open on the Conversation tab and back on Status', async ({
  page,
  board,
}) => {
  const { sheet } = await open(page, board, 'a000911', (next) => {
    next.columns.needs.push(waits('a000911', 'dialog'));
  });
  await sheet.getByRole('button', { name: 'Show what it asks', exact: true }).click();
  await expect(sheet.locator('pre')).toContainText('second line');
  await sheet.getByRole('tab', { name: /^Conversation/ }).click();
  await sheet.getByRole('tab', { name: 'Status', exact: true }).click();
  await expect(sheet.locator('pre')).toContainText('second line');
  await expect(sheet.getByRole('button', { name: 'Hide what it asks', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
});

test('a new open of the first card starts with the block closed', async ({ page, board }) => {
  const { sheet } = await open(page, board, 'a000911', (next) => {
    next.columns.needs.push(waits('a000911', 'dialog'));
  });
  await sheet.getByRole('button', { name: 'Show what it asks', exact: true }).click();
  await expect(sheet.locator('pre')).toContainText('second line');
  await sheet.locator('#details-close').click();
  await expect(sheet.locator('#panel-title')).toHaveCount(0);
  await page.locator('#tp-board article').filter({ hasText: '#a000911' }).focus();
  await page.keyboard.press('Space');
  await expect(sheet.locator('#panel-title')).toHaveText('title of a000911');
  await expect(sheet.locator('pre')).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: 'Show what it asks', exact: true })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
});

test('a block opened on one card starts closed on the next card of the inbox', async ({ page, board }) => {
  const { sheet } = await open(page, board, 'a000911', (next) => {
    next.columns.needs.push(waits('a000911', 'dialog'), waits('a000912', 'dialog'));
  });
  const show = sheet.getByRole('button', { name: 'Show what it asks', exact: true });
  await tabTo(page, show);
  await page.keyboard.press('Enter');
  await expect(sheet.locator('pre')).toContainText('second line');
  await sheet.getByRole('button', { name: '1 of 2 on Home' }).click();
  await expect(sheet.locator('#panel-title')).toHaveText('title of a000912');
  await expect(sheet.locator('pre')).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: 'Show what it asks', exact: true })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
});

for (const [label, screen] of [
  ['an empty screen', []],
  ['no screen', null],
] as const)
  test(`a card with ${label} has no terminal block`, async ({ page, board }) => {
    const { sheet } = await open(page, board, 'a000911', (next) => {
      next.columns.running.push(session('a000911', { screen: screen as unknown as string[] }));
    });
    await expect(sheet.getByRole('tabpanel').getByText('Folder', { exact: true })).toBeVisible();
    await expect(sheet.getByRole('button', { name: /^(Show|Hide) / })).toHaveCount(0);
    await expect(sheet.locator('pre')).toHaveCount(0);
  });
