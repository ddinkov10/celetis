import type { Board, Card, CoordinatorView, HistoryRow } from '../../engine/board/types.ts';
import { permittedOf } from '../../engine/lib/coordinator/types.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import { expect as base, type Locator, type Page } from '../../engine/node_modules/@playwright/test/index.js';

export const expect = base.configure({ timeout: 5_000 });

export const A = 'a000001' as IssueKey;
export const B = 'b000002' as IssueKey;
export const EPIC = 'e000009' as IssueKey;

export const card = (number: IssueKey, patch: Partial<Card> = {}): Card => ({
  sessionId: null,
  number,
  title: `title of ${number}`,
  url: null,
  domains: [],
  type: 'bug',
  agent: null,
  step: 'triage',
  gate: 'me',
  state: null,
  since: '2026-12-20T00:00:00Z',
  createdAt: '2026-12-20T00:00:00Z',
  comments: 0,
  act: null,
  actKind: null,
  reason: null,
  urgent: false,
  assist: false,
  epicWait: null,
  run: true,
  resume: false,
  go: false,
  aside: false,
  epic: null,
  pr: null,
  rowHold: null,
  ...patch,
});

export const landed = (number: IssueKey, committedAt: string): HistoryRow => ({
  number,
  title: `title of ${number}`,
  url: 'http://127.0.0.1/issue',
  domains: [],
  sha: 'a'.repeat(40),
  commitUrl: 'http://127.0.0.1/commit',
  committedAt,
  visual: 'none',
});

export const coordinatorView = (patch: Partial<Omit<CoordinatorView, 'actions'>>): CoordinatorView => ({
  kind: null,
  host: 'claude',
  since: '2026-12-20T00:00:00Z',
  turn: 1,
  keys: [],
  sessionId: 'S1',
  readAt: '2026-12-20T00:00:01Z',
  error: null,
  ...patch,
  ...permittedOf(patch.state ?? 'works'),
});

type Shape = (board: Board) => void;

export async function emptyScene(page: Page, board: string, shape: Shape) {
  await page.clock.install();
  const base = (await (await page.request.get(new URL('/api/board', board).href)).json()) as Board;
  const scene = { shape, isDown: false };
  await page.route('**/api/board', async (route) => {
    if (scene.isDown) return route.fulfill({ status: 500, body: 'no' });
    const next = structuredClone(base);
    next.noRun = null;
    next.columns = { needs: [], waiting: [], running: [], idle: [], human: [] };
    next.agents = {
      claude: { available: true, cause: null },
      codex: { available: true, cause: null },
    } as Board['agents'];
    scene.shape(next);
    return route.fulfill({ json: next });
  });
  return scene;
}

export const nextPoll = (page: Page) => page.clock.fastForward(5_000);
export const go = (page: Page, name: string) =>
  page.locator(`#pb-${name.toLowerCase()}, #dests button`, { hasText: name }).filter({ visible: true }).first().click();
export const queueOf = (numbers: IssueKey[], revision: number): Board['queue'] =>
  ({
    record: numbers.length
      ? {
          schema: 5,
          id: '0b5f1f0e-7a0c-4c53-9b0e-2f7a6e2a1c11',
          revision,
          choice: { kind: 'default' },
          numbers,
          entries: [],
        }
      : null,
    error: null,
    actions: { add: true, edit: true },
    items: numbers.map((number) => ({
      number,
      owner: null,
      next: null,
      error: null,
      actions: { continue: false, retry: false },
    })),
  }) as Board['queue'];
export const openQueue = async (page: Page) => {
  await go(page, 'Board');
  await page.getByRole('tab', { name: /^Queue/ }).click();
  await expect(page.locator('#queue')).toBeVisible();
};

export async function arrange(page: Page, shape: (board: Board) => Board): Promise<{ errors: string[] }> {
  await page.route('**/api/board', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: shape((await response.json()) as Board) });
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return { errors };
}

export const fontsOutsidePre = (page: Page): Promise<string[]> =>
  page.evaluate(`(() => {
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent.trim();
      const element = node.parentElement;
      if (!text || !element || element.closest('pre, script, style') || !element.getClientRects().length) continue;
      const family = getComputedStyle(element).fontFamily;
      if (!family.startsWith('Geist,')) out.push(family + ': ' + text);
    }
    return out;
  })()`);

export async function tabTo(page: Page, control: Locator) {
  await expect(control).toBeVisible();
  for (let at = 0; at < 60; at++) {
    if (await control.evaluate((element) => element === element.ownerDocument.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab does not reach ${control}`);
}
