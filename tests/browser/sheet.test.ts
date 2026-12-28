import type { Board, Card, CardPatch } from '../../engine/board/types.ts';
import { rowHoldOf } from '../../engine/lib/resolver/hold.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import type { Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { card, emptyScene, expect } from './scene.ts';

const key = (number: string) => number as IssueKey;
const url = 'http://127.0.0.1/issue';
const primary = /(^| )bg-primary( |$)/;

type WaitingPatch = Partial<Extract<CardPatch, { state: 'blocked' }>>;
type SessionPatch = Partial<
  Extract<CardPatch, { state: 'works' | 'waits' | 'checks-step' | 'stopping' } | { state: 'failed'; go?: true }>
>;

const waiting = (number: string, patch: WaitingPatch = {}) =>
  card(key(number), { state: 'blocked', reason: 'a decision', url, run: false, assist: true, ...patch });

const session = (number: string, patch: SessionPatch = {}) =>
  card(key(number), {
    type: 'feature',
    step: 'plan',
    state: 'works',
    sessionId: `s-${number}`,
    agent: 'claude',
    url,
    run: false,
    go: true,
    cwd: '/tmp/celetis-folder',
    diff: { files: 2, added: 10, removed: 3 },
    screen: ['the last line of the terminal'],
    ...patch,
  });

async function open(page: Page, board: string, number: string, shape: (board: Board) => void) {
  await emptyScene(page, board, (next) => {
    next.starts = null;
    shape(next);
  });
  await page.goto(`${board}#issue=${number}&tab=status`);
  const sheet = page.locator('#panel');
  await expect(sheet.locator('#panel-title')).toHaveText(`title of ${number}`);
  return sheet;
}

const needs =
  (...cards: Card[]) =>
  (next: Board) => {
    next.columns.needs.push(...cards);
  };

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('the head shows the place of the issue in the inbox and opens the next one', async ({ page, board }) => {
  const sheet = await open(page, board, 'a000901', needs(waiting('a000901'), waiting('a000902'), waiting('a000903')));
  await expect(sheet.getByText('#a000901', { exact: true })).toBeVisible();
  await expect(sheet.getByRole('link', { name: /Open the issue/ })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Close the details (Esc)' })).toBeVisible();
  await expect(sheet.getByText(/^Home · /)).toHaveCount(0);
  await sheet.getByRole('button', { name: '1 of 3 on Home' }).click();
  await expect(sheet.locator('#panel-title')).toHaveText('title of a000902');
  await sheet.getByRole('button', { name: '2 of 3 on Home' }).click();
  await expect(sheet.locator('#panel-title')).toHaveText('title of a000903');
  await expect(sheet.getByRole('button', { name: '3 of 3 on Home' })).toBeDisabled();
});

test('Done, next hands the row over, and the last Done moves the focus to Close', async ({ page, board }) => {
  const sheet = await open(page, board, 'a000901', needs(waiting('a000901'), waiting('a000902')));
  await sheet.getByRole('button', { name: 'Done, next' }).click();
  await expect(sheet.locator('#panel-title')).toHaveText('title of a000902');
  await expect(sheet.getByRole('button', { name: '1 of 1 on Home' })).toBeDisabled();
  await sheet.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(sheet.locator('#details-close')).toBeFocused();
  await expect(sheet.getByRole('button', { name: /on Home$/ })).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: /^Done/ })).toHaveCount(0);
});

test('an issue outside the inbox has no place and no Done', async ({ page, board }) => {
  const sheet = await open(page, board, 'a000922', (next) => {
    next.columns.idle.push(card(key('a000922'), { url }));
  });
  await expect(sheet.getByRole('button', { name: /on Home$/ })).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: /^Done/ })).toHaveCount(0);
});

test('the line under the title says the state and the age, and the step only with no lane', async ({ page, board }) => {
  const sheet = await open(page, board, 'a000911', (next) => {
    next.columns.running.push(session('a000911'));
  });
  const line = sheet.locator('[data-slot="meta"]');
  await expect(line).toContainText('Works');
  await expect(line.locator('time')).toBeVisible();
  await expect(line).not.toContainText('plan');
});

test('the line under the title names the step of a card with no lane', async ({ page, board }) => {
  const sheet = await open(page, board, 'a000901', (next) => {
    next.columns.idle.push(card(key('a000901'), { type: null, step: 'triage', state: 'set-aside', url, run: true }));
  });
  await expect(sheet.locator('[data-slot="meta"]')).toContainText('triage');
});

test('one row above the tabs holds the actions, with one primary button', async ({ page, board }) => {
  const sheet = await open(
    page,
    board,
    'a000901',
    needs(
      card(key('a000901'), {
        type: 'feature',
        step: 'plan',
        url,
        effort: {
          model: 'opus',
          level: 'high',
          source: { model: 'decided', level: 'decided' },
          decision: { by: 'specify', reason: 'the change is wide' },
        },
      }),
    ),
  );
  const row = sheet.locator('[data-slot="actions"]');
  const buttons = row.getByRole('button');
  await expect(buttons.first()).toHaveText('Run');
  await expect(buttons.nth(1)).toHaveAccessibleName('Run options of #a000901');
  await expect(buttons.last()).toHaveText('Done');
  await expect(buttons.first()).toHaveClass(primary);
  await expect(row.locator('button.bg-primary')).toHaveCount(1);
  const tabs = sheet.getByRole('tablist', { name: 'Card details' });
  expect((await row.boundingBox())?.y).toBeLessThan((await tabs.boundingBox())?.y as number);
  await buttons.nth(1).click();
  const menu = page.getByRole('menu', { name: 'Run options of #a000901' });
  await expect(menu.getByRole('menuitem', { name: /^Run with / }).first()).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: /^Run at / }).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(buttons.nth(1)).toBeFocused();
});

test('a card with no main action has no primary button', async ({ page, board }) => {
  const sheet = await open(page, board, 'a000901', (next) => {
    next.columns.waiting.push(
      waiting('a000901', {
        rowHold: {
          text: 'waits for #5',
          reason: 'waits for #5',
          open: [{ ref: '#5', title: 'the other issue' }],
          closed: [],
          place: 'waiting',
          group: 'blockers:5',
        },
      }),
    );
  });
  const row = sheet.locator('[data-slot="actions"]');
  await expect(row.getByRole('button', { name: /Open agent/ })).toBeVisible();
  await expect(row.locator('button.bg-primary')).toHaveCount(0);
});

for (const auto of ['on', 'off'] as const)
  test(`the step bar marks the step, and with auto mode ${auto} says who waits`, async ({ page, board }) => {
    const sheet = await open(page, board, 'a000911', (next) => {
      next.daemon = { pid: 1, auto };
      const gates = next.flow?.gates;
      if (gates?.feature) gates.feature = { ...gates.feature, implement: 'manual' };
      next.columns.running.push(session('a000911'));
    });
    await expect(sheet.getByRole('img', { name: /^Step \d+ of \d+: plan$/ })).toHaveCount(1);
    await expect(sheet.getByText('auto', { exact: true })).toHaveCount(0);
    await expect(sheet.getByText('implement waits for your Run.')).toHaveCount(auto === 'on' ? 1 : 0);
  });

test('the facts of a session are its lane, agent, changes, and folder', async ({ page, board }) => {
  const sheet = await open(page, board, 'a000911', (next) => {
    next.columns.running.push(session('a000911'));
  });
  await expect(sheet.locator('dt')).toHaveText(['Lane', 'Agent', 'Changes', 'Folder']);
  await expect(sheet.getByRole('button', { name: 'Copy the folder' })).toBeVisible();
});

test('the facts of an issue with no session say how it starts and why', async ({ page, board }) => {
  const sheet = await open(page, board, 'a000921', (next) => {
    next.columns.idle.push(
      card(key('a000921'), {
        type: 'feature',
        step: 'implement',
        url,
        effort: {
          model: 'opus',
          level: 'high',
          source: { model: 'decided', level: 'decided' },
          decision: { by: 'plan', reason: 'the change is wide' },
        },
      }),
    );
  });
  await expect(sheet.locator('dt')).toHaveText(['Lane', 'Starts with', 'Why']);
  await expect(sheet.getByText('opus, high effort', { exact: true })).toBeVisible();
  for (const gone of ['Updated', 'Command', 'Your act'])
    await expect(sheet.getByText(gone, { exact: true })).toHaveCount(0);
});

test('the facts of a dirty card hold its worktree with a copy button', async ({ page, board }) => {
  const sheet = await open(
    page,
    board,
    'a000901',
    needs(
      card(key('a000901'), { state: 'dirty-tree', actKind: 'path', act: '/tmp/celetis-wt', run: false, aside: true }),
    ),
  );
  await expect(sheet.locator('dt')).toHaveText(['Lane', 'Worktree']);
  await expect(sheet.getByRole('button', { name: 'Copy the path' })).toBeVisible();
});

test('a part of Status with no content has no heading', async ({ page, board }) => {
  const sheet = await open(page, board, 'a000911', (next) => {
    next.columns.running.push(session('a000911', { screen: [] }));
  });
  const status = sheet.getByRole('tabpanel');
  await expect(status.getByText('Folder', { exact: true })).toBeVisible();
  await expect(status.getByRole('heading')).toHaveCount(0);
});

test('the parts of Status stand in one order', async ({ page, board }) => {
  const sheet = await open(
    page,
    board,
    'a000901',
    needs(
      session('a000901', {
        state: 'failed',
        reason: 'a decision',
        actKind: 'sentence',
        act: 'Answer on the issue.',
        failure: {
          cause: 'unknown',
          label: 'Host error',
          detail: 'It stopped.',
          fix: 'Start it again.',
          retry: null,
          actions: [],
        } as unknown as NonNullable<Card['failure']>,
        rowHold: { text: 'held', reason: 'a hold reason', open: [], closed: [], place: 'act', group: null },
        pr: { number: 7, url, draft: false, checks: null, review: null },
      }),
    ),
  );
  const status = sheet.getByRole('tabpanel');
  await status.getByRole('button', { name: 'Show the last terminal lines', exact: true }).click();
  const parts = [
    status.getByText('Host error', { exact: true }),
    status.getByText('Answer on the issue.', { exact: true }),
    status.getByText('a hold reason', { exact: true }),
    status.getByText('PR #7', { exact: true }),
    status.getByRole('img', { name: /^Step / }),
    status.locator('dt').first(),
    status.locator('pre'),
  ];
  const tops: number[] = [];
  for (const part of parts) {
    await expect(part).toHaveCount(1);
    tops.push((await part.boundingBox())?.y as number);
  }
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
});

for (const [actKind, act, shown] of [
  ['sentence', 'Answer on the issue.', 'Answer on the issue.'],
  ['undefer', 'celetis run undefer', 'You deferred this issue. No step starts until you bring it back.'],
  ['accept', 'Accept it now', null],
  ['resume', 'celetis --agent <host> run resume a000901', null],
] as const)
  test(`the act of a card that waits for ${actKind}`, async ({ page, board }) => {
    const rowHold =
      actKind === 'undefer'
        ? { text: 'deferred', reason: null, open: [], closed: [], place: 'waiting' as const, group: 'deferred' }
        : null;
    const sheet = await open(page, board, 'a000901', needs(waiting('a000901', { actKind, act, rowHold })));
    const status = sheet.getByRole('tabpanel');
    await expect(status.getByText('Lane', { exact: true })).toBeVisible();
    if (act !== shown) await expect(status.getByText(act)).toHaveCount(0);
    if (shown) await expect(status.getByText(shown, { exact: true })).toBeVisible();
    else await expect(status.getByText(/deferred/)).toHaveCount(0);
  });

test('the line under the title wraps a long hold reason to its whole text', async ({ page, board }) => {
  const reason = 'r'.repeat(140);
  const word = `R${'r'.repeat(139)}`;
  const found = rowHoldOf(
    key('a000901'),
    { kind: 'stop', reason: 'ready-for-human', variant: 'your-step' } as Parameters<typeof rowHoldOf>[1],
    [{ kind: 'comment', id: 'c1', at: '2026-01-01T00:00:00Z', own: true, body: `## Stopped\n\n${reason}` }],
    { kind: 'none' },
  );
  if (!found) throw new Error('no hold');
  const sheet = await open(page, board, 'a000901', needs(waiting('a000901', { reason: found.rowHold.text, ...found })));
  const state = sheet.locator(`[data-slot="meta"] [title="${word}"]`);
  await expect(state).toHaveText(word);
  expect(await state.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  expect((await state.boundingBox())?.height).toBeGreaterThan(20);
  await expect(sheet.getByText(new RegExp(`^${reason}$`, 'i'))).toHaveCount(1);
});
