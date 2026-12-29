import type { Board } from '../../engine/board/types.ts';
import { describe } from '../../engine/lib/resolver/lines.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import type { Locator } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { A, card, emptyScene, expect, go, nextPoll, openQueue } from './scene.ts';

const where = 'Run it in a terminal, in the main checkout:';
const land = `celetis --agent codex land ${A} 'your subject'`;
const byHand = card(A, {
  state: 'blocked',
  reason: 'land by hand',
  act: `Run celetis --agent <host> land ${A} '<subject>' in your own shell, from the main checkout.`,
  actKind: 'land',
});
const codex = (next: Board) => {
  next.next = { kind: 'start', host: 'codex' };
};

const before = async (scope: Locator, does: string, line: string) => {
  await expect(scope).toContainText(line);
  const text = await scope.innerText();
  expect(text).toContain(does);
  expect(text.indexOf(does)).toBeLessThan(text.indexOf(line));
};

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('the sheet of a landing by hand explains its command and copies the exact line', async ({ page, board }, info) => {
  await page.addInitScript(`
    window.copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (text) => { window.copied.push(text); return Promise.resolve(); } },
    });
  `);
  await emptyScene(page, board, (next) => {
    codex(next);
    next.columns.needs.push(byHand);
  });
  await page.goto(`${board}#issue=${A}&tab=status`);
  const sheet = page.getByRole('dialog');
  await before(sheet, `This command puts the change on the trunk. ${where}`, land);
  await before(sheet, land, 'Replace your subject with the subject line of the commit.');
  await expect(sheet.getByText('<host>')).toHaveCount(0);
  const button = sheet.getByRole('button', { name: 'Copy the command' });
  const box = await button.boundingBox();
  const least = info.project.name === 'phone' ? 44 : 24;
  expect(Math.round(box?.width ?? 0)).toBeGreaterThanOrEqual(least);
  expect(Math.round(box?.height ?? 0)).toBeGreaterThanOrEqual(least);
  await button.click();
  await expect(page.getByRole('region', { name: 'Notifications' }).getByText('Copied the command')).toBeVisible();
  expect(await page.evaluate('window.copied')).toEqual([land]);
});

test('a moved lane branch shows what changed, then how to land the new state', async ({ page, board }) => {
  const [head, tip, patch] = ['a', 'b', 'c'].map((digit) => digit.repeat(40)) as [string, string, string];
  await emptyScene(page, board, (next) => {
    codex(next);
    next.columns.needs.push(card(A, { state: 'held', held: { state: 'held', head, patch, subject: 'fix: a', tip } }));
  });
  await page.goto(board);
  await go(page, 'Board');
  const moved = page.locator(`#tp-board [data-key="k-${A}"]`);
  const diff = `git diff ${head}..${tip}`;
  await before(moved, `This command shows what changed on the branch. ${where}`, diff);
  await before(
    moved,
    `This command holds the current content of the branch instead, and its card then has Land. ${where}`,
    land,
  );
  await before(moved, diff, land);
  await expect(page.getByText('<host>')).toHaveCount(0);
});

test('Automation explains the command for the auto mode and for a daemon that does not run', async ({
  page,
  board,
}) => {
  let auto: 'on' | 'off' = 'off';
  await emptyScene(page, board, (next) => {
    next.daemon = { ...next.daemon, auto };
  });
  await page.goto(board);
  await go(page, 'Control');
  const automation = page.locator('#ctl-auto');
  await before(automation, `This command turns auto mode on. ${where}`, 'celetis daemon auto on');
  auto = 'on';
  await nextPoll(page);
  await before(automation, `This command turns auto mode off. ${where}`, 'celetis daemon auto off');
  await page.route('**/api/board', (route) => route.fulfill({ status: 500, json: { error: 'down' } }));
  await expect(async () => {
    await nextPoll(page);
    await expect(automation).toContainText('The board server does not answer', { timeout: 500 });
  }).toPass();
  await before(automation, `This command starts the daemon. ${where}`, 'celetis daemon start');
});

test('the queue row of a deferred issue says what to press and shows no command', async ({ page, board }) => {
  const act = describe(A as IssueKey, { kind: 'stop', reason: 'deferred' }).row?.act;
  await emptyScene(page, board, (next) => {
    next.queue = {
      record: {
        schema: 5,
        id: '0b5f1f0e-7a0c-4c53-9b0e-2f7a6e2a1c11',
        revision: 1,
        choice: { kind: 'default' },
        numbers: [A],
        entries: [
          {
            number: A,
            state: 'me-gate',
            activeHost: null,
            waitId: null,
            current: { kind: 'run', step: 'implement', lane: null, state: 'planned' },
            last: null,
            reason: null,
            act,
            request: null,
            launch: null,
          },
        ],
      },
      error: null,
      actions: { add: true, edit: true },
      items: [
        {
          number: A,
          owner: null,
          next: { kind: 'stop', reason: 'deferred' },
          error: describe(A as IssueKey, { kind: 'stop', reason: 'deferred' }).line,
          actions: { continue: false, retry: false },
        },
      ],
    } as unknown as Board['queue'];
  });
  await page.goto(board);
  await openQueue(page);
  const row = page.locator(`#queue li[data-number="${A}"]`);
  await expect(row).toContainText('You deferred this issue. Press Bring back on its card.');
  await expect(page.getByText('<host>')).toHaveCount(0);
});
