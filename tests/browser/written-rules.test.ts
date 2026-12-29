import type { Board, CardPatch, CoordinatorView } from '../../engine/board/types.ts';
import { type CoordinatorState, permittedOf } from '../../engine/lib/coordinator/types.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import { expect, type Locator, type Page } from '../../engine/node_modules/@playwright/test/index.js';
import { test } from './fixture.ts';
import { landed, queueOf, card as sceneCard } from './scene.ts';

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const card = (number: string | null, patch: CardPatch = {}) =>
  sceneCard(number as IssueKey, {
    title: `Intent: title of ${number} that is long enough to use some room`,
    url: `http://127.0.0.1/i/${number}`,
    domains: ['alpha'],
    createdAt: ago(9000),
    ...patch,
  });

const view = (state: CoordinatorState, patch: Partial<CoordinatorView> = {}): CoordinatorView =>
  ({
    ...permittedOf(state),
    kind: null,
    host: 'claude',
    since: ago(4),
    turn: 1,
    keys: [],
    sessionId: 's-1',
    readAt: new Date().toISOString(),
    error: null,
    ...patch,
  }) as CoordinatorView;

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

const chat = [
  { kind: 'note', id: 'n1', at: ago(9), text: 'A note of the daemon' },
  { kind: 'you', id: 'y1', at: ago(8), text: 'Do the work' },
  {
    kind: 'agent',
    id: 'a1',
    at: ago(7),
    blocks: [
      { k: 'h', level: 2, c: ['A heading'] },
      {
        k: 'p',
        c: [
          'Plain ',
          { k: 'strong', c: ['strong words'] },
          ' and ',
          { k: 'code', c: ['code'] },
          ' and ',
          { k: 'link', href: 'http://127.0.0.1/x', c: ['a link'] },
        ],
      },
      { k: 'list', ordered: false, start: null, items: [[{ k: 'p', c: ['one'] }], [{ k: 'p', c: ['two'] }]] },
      { k: 'quote', c: [{ k: 'p', c: ['a quote'] }] },
      { k: 'code', language: 'ts', text: 'const a = 1;' },
    ],
  },
  {
    kind: 'steps',
    id: 'r1',
    calls: [
      {
        id: 'c1',
        tool: 'Bash',
        state: 'done',
        summary: 'ls -la',
        input: { text: 'ls', cut: 0 },
        result: { text: 'x', cut: 0 },
        startedAt: ago(6),
        endedAt: ago(5),
      },
      {
        id: 'c2',
        tool: 'Read',
        state: 'failed',
        summary: 'a file',
        input: { text: 'f', cut: 0 },
        result: { text: 'no', cut: 0 },
        startedAt: ago(6),
        endedAt: ago(5),
      },
    ],
  },
];
const failure = {
  cause: 'unknown',
  label: 'The session ended',
  summary: 'The session stopped before the step was done.',
  detail: 'exit 1',
  fix: null,
  retry: null,
  actions: [],
} as const;
const shape = (b: Board) => {
  const q = queueOf(['911', '902', '904', '907'] as IssueKey[], 1);
  const entry = (number: IssueKey, state: 'running' | 'error', h: 'claude' | null) => ({
    number,
    state,
    activeHost: h,
    waitId: null,
    current: { kind: 'run', step: 'implement', lane: null, state: 'planned' } as const,
    last: null,
    reason: null,
    act: null,
    request: null,
    launch: null,
  });
  if (!q?.record) throw new Error('queueOf gave no queue record');
  q.record.entries = [entry('911' as IssueKey, 'running', 'claude'), entry('902' as IssueKey, 'error', null)];
  return {
    ...b,
    noRun: null,
    domains: ['alpha', 'beta', 'a-long-domain-name'],
    agents: { claude: { available: true, cause: null }, codex: { available: true, cause: null } },
    coordinator: view('turn-ended'),
    slots: {
      working: 2,
      max: 2,
      error: null,
      line: [
        { id: 'w', issue: '907', step: 'plan', reason: 'You pressed Run', why: 'run', at: Date.now(), next: false },
      ],
    },
    columns: {
      needs: [
        card('901', {
          sessionId: 's-901',
          agent: 'claude',
          step: 'plan',
          state: 'waits',
          waitFor: 'dialog',
          since: ago(3),
          screen: ['Allow?', '1. Yes'],
        }),
        card('902', {
          agent: 'claude',
          step: 'implement',
          state: 'failed',
          failure,
          since: ago(9),
          pr: { number: 55, url: 'http://127.0.0.1/pr', draft: false, checks: 'fail', review: 'changes' },
          diff: { files: 2, added: 5, removed: 1 },
        }),
        card('903', {
          step: 'plan',
          state: 'dirty-tree',
          warning: 'The worktree has changes',
          path: '/x/.claude/worktrees/903-a',
          cwd: '/x/.claude/worktrees/903-a',
          since: ago(10),
        }),
        card('904', {
          step: 'plan',
          type: 'feature',
          since: ago(1500),
          comments: 2,
          epic: { number: '950' as IssueKey, title: 'An epic title' },
        }),
        card('905', {
          type: null,
          state: 'blocked',
          reason: 'a decision',
          act: 'Answer the question on the issue',
          actKind: 'sentence',
          since: ago(30),
        }),
        card('906', {
          type: 'epic',
          step: null,
          state: 'blocked',
          reason: 'acceptance',
          act: 'Accept the epic when its children do what it asks',
          actKind: 'accept',
          epicWait: { why: 'Each child is closed', closed: 5, total: 5 },
          since: ago(30),
        }),
        card('908', {
          step: 'verify',
          state: 'held',
          held: { state: 'held', head: 'b'.repeat(40), patch: 'p', subject: 'fix: a change', tip: 'b'.repeat(40) },
          since: ago(30),
        }),
        card('909', {
          step: 'plan',
          state: 'no-progress',
          since: ago(50),
          epic: { number: '950' as IssueKey, title: 'An epic title' },
        }),
      ],
      waiting: [
        card('912', {
          step: 'plan',
          state: 'blocked',
          reason: 'blocked by #901',
          rowHold: {
            text: 'blocked',
            reason: null,
            open: [{ ref: '#901', title: 'x' }],
            closed: [],
            place: 'waiting',
            group: '#901',
          },
          since: ago(40),
        }),
      ],
      running: [
        card('911', {
          sessionId: 's-911',
          agent: 'claude',
          step: 'implement',
          state: 'works',
          type: 'feature',
          since: ago(2),
          pr: { number: 56, url: 'http://127.0.0.1/pr', draft: true, checks: 'pass', review: 'approved' },
          screen: ['line'],
        }),
        card('913', { agent: 'codex', step: 'plan', state: 'starts', since: ago(1) }),
        card('914', { agent: 'claude', step: 'plan', state: 'quota-wait', since: ago(1) }),
      ],
      idle: [
        card('907', { step: 'plan', gate: 'auto', since: ago(90) }),
        card('915', { step: 'implement', since: ago(90), epic: { number: '951' as IssueKey, title: 'Another epic' } }),
        card('916', { step: 'implement', since: ago(90), epic: { number: '951' as IssueKey, title: 'Another epic' } }),
      ],
      human: [
        card(null, {
          number: null,
          sessionId: 'h1',
          agent: 'claude',
          title: 'A human session',
          state: 'waits',
          waitFor: 'turn',
          turn: 2,
          since: ago(2),
          cwd: '/x',
        }),
        card(null, {
          number: null,
          sessionId: 'h2',
          agent: 'claude',
          title: 'Second session',
          state: 'waits',
          waitFor: 'dialog',
          turn: 1,
          since: ago(2),
          cwd: '/x',
          screen: ['Q?'],
        }),
      ],
    },
    queue: {
      ...q,
      items: q.items.map((i) =>
        i.number === '902' ? { ...i, error: 'exit 1', actions: { continue: false, retry: true } } : i,
      ),
    },
    history: {
      trunk: 'main',
      url: 'http://127.0.0.1/main',
      head: 'a'.repeat(40),
      entries: [
        { ...landed('920' as IssueKey, ago(60)), visual: 'ready' },
        { ...landed('921' as IssueKey, ago(70)), visual: 'none' },
        { ...landed('922' as IssueKey, ago(80)), visual: 'making' },
      ],
    },
  };
};
const issue = (n: string) => ({
  number: n,
  title: `title of ${n}`,
  url: 'http://127.0.0.1/issue',
  state: 'open',
  labels: ['bug', 'domain:board'],
  body: `## Head\n\nPlain **strong** and ${String.fromCharCode(96)}code${String.fromCharCode(96)} [link](http://127.0.0.1/x).\n\n### Three\n\n#### Four\n\n- item one\n- item two\n\n> quote\n\n| Tab | Shows |\n| --- | --- |\n| a | b |\n\n~~~\ncode block\n~~~\n`,
  updatedAt: ago(9),
  closedAt: null,
  images: {},
  items: [
    { kind: 'comment', id: 'c1', at: ago(5), author: 'someone', body: 'A **bold** comment' },
    { kind: 'label', id: 'l1', at: ago(4), change: 'added', name: 'bug' },
  ],
});
async function open(
  page: Page,
  board: string,
  v = view('turn-ended'),
  extra: object = {},
  patch: (b: Board) => Board = (b) => b,
) {
  await page.route('**/api/board', async (route) => {
    const r = await route.fetch();
    const s = { ...patch(shape(await r.json()) as unknown as Board), coordinator: v };
    await route.fulfill({ response: r, json: s });
  });
  await page.route('**/api/coordinator*', (r) =>
    r.fulfill({
      json: {
        view: v,
        chat: { session: 's-1', revision: '1', entries: chat },
        dialog: null,
        readAt: new Date().toISOString(),
        error: null,
        ...extra,
      },
    }),
  );
  await page.route('**/api/issue*', (r) =>
    r.fulfill({ json: issue(new URL(r.request().url()).searchParams.get('number') ?? '904') }),
  );

  await page.goto(board);
  await expect(page.locator('#area-home')).toBeVisible();
  await page.waitForTimeout(500);
}
const area = async (page: Page, name: string) => {
  await page
    .getByRole('button', { name: new RegExp(`^${name}($|,)`) })
    .filter({ visible: true })
    .first()
    .click();
};
const css = (l: Locator, ...names: string[]) =>
  l.first().evaluate((e, w) => {
    const s = e.ownerDocument.defaultView.getComputedStyle(e);
    return w.map((x) => s.getPropertyValue(x)).join(' ');
  }, names);
const token = (page: Page, name: string) =>
  page.evaluate(
    `(()=>{const i=document.createElement("i");i.style.color="var(${name})";document.body.append(i);const c=getComputedStyle(i).color;i.remove();return c})()`,
  );
const agents = async (page: Page) => {
  await area(page, 'Board');
  await page.locator('#tab-agents').click();
};
const cardOf = (page: Page, n: string) => page.locator(`#tp-board .card[data-key="k-${n}"]`);
const details = async (page: Page, n: string) => {
  await page.locator(`#area-home li[data-number="${n}"]`).locator('button').first().click();
  await expect(page.locator('#panel-title')).toBeVisible();
};
const reach = async (l: Locator) => {
  await l.first().scrollIntoViewIfNeeded();
  return l.first().evaluate((e) => {
    const b = e.getBoundingClientRect();
    const d = e.ownerDocument;
    const x = b.x + Math.min(b.width / 2, 20);
    const y = b.y + b.height / 2;
    let up = 0;
    let down = 0;
    for (let i = 0; i <= 16; i += 0.5) {
      if (!e.contains(d.elementFromPoint(x, y - i))) break;
      up = i;
    }
    for (let i = 0; i <= 16; i += 0.5) {
      if (!e.contains(d.elementFromPoint(x, y + i))) break;
      down = i;
    }
    return up + down;
  });
};
const waits = (b: Board): Board => ({
  ...b,
  picker: b.picker && {
    ...b.picker,
    waits: [{ waitId: 'w1', number: '914' as IssueKey, nextResetAt: Date.now() + 3_600_000 }],
  },
});
const long = ['经济的な長い名前のドメイン', 'wwwwwwwwwwwwwwwwwwwwwwww'] as const;
const offer = {
  id: 'o',
  target: 't'.repeat(40),
  parts: [{ part: 'engine', installed: 'a'.repeat(40), target: 't'.repeat(40) }],
  release: { version: '4.1.0', revision: 'c'.repeat(40), integrity: `sha512-${'d'.repeat(80)}` },
};
const update = (page: Page, o: object = offer) =>
  page.route('**/api/update', (r) =>
    r.fulfill({
      json: {
        runtime: { revision: 'r'.repeat(12), instance: 'new' },
        update: {
          phase: 'available',
          offer: o,
          target: offer.target,
          stage: null,
          completed: [],
          incomplete: [],
          error: null,
          recovery: null,
        },
      },
    }),
  );

const SIGNALS = ['--needs', '--needs-tint', '--working', '--ready', '--danger', '--amber'];
type Except = [selector: string, line: number][];
const INSET: Except = [
  ['[data-handle]', 706],
  ['[role="radio"]', 706],
  ['[role="option"]', 706],
  ['[role^="menuitem"]', 706],
  ['[role="dialog"] [aria-label="Close"]', 706],
  ['nav [data-sidebar="menu-button"]', 716],
  ['[role="tab"]', 736],
];
const NO_RING: Except = [['[data-slot="palette"] input', 701]];
const LABEL_600: Except = [['[data-slot="badge"][data-variant="needs"]', 725]];
const ORANGE: Except = [
  ['#col-needs header svg', 254],
  [
    ':is(.card:is([data-state="waits"], [data-state="blocked"]):not([data-key="k-912"]), [data-list="inbox"] li:has([data-slot="state"] :is(.i-target, .i-person))) :is([data-slot="state"], [data-slot="state"] *)',
    255,
  ],
  ['.human-pill[data-your-turn] span', 588],
  ['.human-pill[data-wait="dialog"] span', 257],
  ['button[aria-label$="needs you"] *, button[aria-label$="need you"] *', 539],
  ['[data-slot="palette"] [role="option"] svg, [data-slot="palette"] [role="option"] svg *', 850],
  ['#update-open, #update-open *', 754],
  ['#coordinator-log li[data-state="waits"] .i-target', 796],
];
const STEPS = ['normal', '0px', '2px', '4px', '6px', '8px', '10px', '12px', '14px', '16px', '24px'];

const breaksOf = async (page: Page, state: string) => {
  await page.keyboard.press('Shift');
  return page.locator('body').evaluate(
    async (body, { state, signals, steps, inset, noRing, label600, orange }) => {
      const d = body.ownerDocument;
      const view = d.defaultView;
      const probe = d.createElement('i');
      d.body.append(probe);
      const rgbOf = (color: string) => {
        const n = color.match(/[\d.]+/g)?.map(Number) ?? [];
        const scale = color.startsWith('color(') ? 255 : 1;
        return {
          rgb: n
            .slice(0, 3)
            .map((x) => Math.round(x * scale))
            .join(),
          alpha: n[3] ?? 1,
        };
      };
      const hues = signals.map((s) => {
        probe.style.color = `var(${s})`;
        return rgbOf(view.getComputedStyle(probe).color).rgb;
      });
      probe.remove();
      const needs = hues[0];
      const listed = (e: typeof body, list: Except) => list.some(([selector]) => e.matches(selector));
      const found: string[] = [];
      const controls: (typeof body)[] = [];
      const root =
        [...d.querySelectorAll('[role="dialog"], [role="alertdialog"], [role="menu"]')].find(
          (e) => e.getBoundingClientRect().width > 0 && e.checkVisibility({ visibilityProperty: true }),
        ) ?? d.body;
      for (const e of [root, ...root.querySelectorAll('*')]) {
        if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        if (
          e.matches('svg') &&
          rgbOf(view.getComputedStyle(e).color).rgb === needs &&
          e.getBoundingClientRect().width > 1 &&
          !listed(e, orange)
        )
          found.push(`${state}: icon in "${e.parentElement?.textContent?.trim().slice(0, 40)}" orange`);
        if (!(e instanceof view.HTMLElement)) continue;
        const box = e.getBoundingClientRect();
        if (box.width <= 1 || box.height <= 1) continue;
        const s = view.getComputedStyle(e);
        const text = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
        const name = () =>
          `${state}: ${e.tagName.toLowerCase()} "${(e.innerText || e.ariaLabel || '').trim().slice(0, 40)}"`;
        if (text && !['400', '500', '600'].includes(s.fontWeight)) found.push(`${name()} weight ${s.fontWeight}`);
        if (
          text &&
          s.fontSize === '13px' &&
          s.fontWeight === '400' &&
          s.lineHeight !== '19.5px' &&
          !(s.lineHeight === '20.15px' && e.closest('#coordinator-log'))
        )
          found.push(`${name()} body line ${s.lineHeight}`);
        if (text && /^["']?Geist Mono/.test(s.fontFamily) && !e.closest('pre')) found.push(`${name()} mono`);
        if (
          text &&
          s.fontSize === '12px' &&
          s.fontWeight === '600' &&
          !e.closest('h1, h2, h3, h4') &&
          !listed(e, label600)
        )
          found.push(`${name()} 12px 600 no heading`);
        if (text && rgbOf(s.color).rgb === needs && !listed(e, orange)) found.push(`${name()} orange`);
        if (e.tabIndex >= 0 || e.matches('[role^="menuitem"], [role="option"]')) controls.push(e);
        const fill = rgbOf(s.backgroundColor);
        if (fill.alpha < 1 && fill.alpha > 0.13 && hues.includes(fill.rgb)) found.push(`${name()} tint ${fill.alpha}`);
        const gaps = [s.rowGap, s.columnGap].filter(
          (g) => /flex|grid/.test(s.display) && !steps.includes(g) && !(g === '3px' && e.role === 'img'),
        );
        if (gaps.length) found.push(`${name()} gap ${gaps}`);
        if (s.marginTop === '7px') found.push(`${name()} margin 7px`);
        if (!e.matches('a[href], button, input[type="checkbox"], [role="checkbox"], [role="tab"], [role="switch"]'))
          continue;
        const block = e.tagName === 'A' ? e.closest('p, li') : null;
        if (
          block &&
          block.textContent?.trim() !== e.textContent?.trim() &&
          e.closest('#coordinator-log, [role="dialog"] li')
        )
          continue;
        e.scrollIntoView({ block: 'center', inline: 'center' });
        const b = e.getBoundingClientRect();
        if (b.bottom <= 0 || b.right <= 0) continue;
        const x = b.x + Math.min(b.width / 2, 20);
        const y = b.y + b.height / 2;
        const hit = (dy: number) => {
          const at = d.elementFromPoint(x, y + dy);
          return Boolean(at && (e.contains(at) || e.closest('label')?.contains(at)));
        };
        let up = 0;
        let down = 0;
        while (up < 16 && hit(-up - 0.5)) up += 0.5;
        while (down < 16 && hit(down + 0.5)) down += 0.5;
        const height = hit(0) ? up + down : 0;
        if (height < 24) found.push(`${name()} target ${height}`);
      }
      const cutAt = (e: typeof body) => {
        const b = e.getBoundingClientRect();
        for (let a = e.parentElement; a && a !== d.body; a = a.parentElement) {
          const c = view.getComputedStyle(a);
          const r = a.getBoundingClientRect();
          if (
            (c.overflowX !== 'visible' &&
              (b.left - 4 < r.left + a.clientLeft - 0.5 ||
                b.right + 4 > r.right - Number.parseFloat(c.borderRightWidth) + 0.5)) ||
            (c.overflowY !== 'visible' &&
              (b.top - 4 < r.top + a.clientTop - 0.5 ||
                b.bottom + 4 > r.bottom - Number.parseFloat(c.borderBottomWidth) + 0.5))
          )
            return true;
        }
        return false;
      };
      for (const e of controls) {
        if (!e.isConnected || e.matches('[role="tab"][aria-selected="false"]')) continue;
        e.scrollIntoView({ block: 'center', inline: 'center' });
        e.focus();
        if (d.activeElement !== e) continue;
        if (view.getComputedStyle(e).transitionDuration !== '0s') await new Promise((r) => view.setTimeout(r, 250));
        const around = [e.parentElement, e.parentElement?.parentElement, e.parentElement?.parentElement?.parentElement];
        const box =
          [e, ...e.querySelectorAll('*'), ...around].find(
            (x) => x && view.getComputedStyle(x).outlineStyle !== 'none',
          ) ?? e;
        const s = view.getComputedStyle(box);
        const ring = s.outlineStyle !== 'none' && s.outlineWidth === '2px';
        const outward = s.outlineOffset === '2px' && !cutAt(box);
        const inward = s.outlineOffset === '-2px' && (cutAt(box) || listed(e, inset));
        if (!listed(e, noRing) && (!ring || !(outward || inward)))
          found.push(
            `${state}: ${e.tagName.toLowerCase()} "${(e.innerText || e.ariaLabel || '').trim().slice(0, 40)}" ring ${s.outlineStyle} ${s.outlineWidth} ${s.outlineOffset}${cutAt(box) ? ' cut' : ''}`,
          );
      }
      d.activeElement?.blur();
      return found;
    },
    { state, signals: SIGNALS, steps: STEPS, inset: INSET, noRing: NO_RING, label600: LABEL_600, orange: ORANGE },
  );
};

test('each visible part keeps the general rules', async ({ page, board }) => {
  test.setTimeout(90_000);
  await update(page);
  await open(page, board);
  const found: string[] = [];
  const see = async (state: string) => {
    await page.waitForTimeout(300);
    found.push(...(await breaksOf(page, state)));
  };
  await see('Home');
  await agents(page);
  await see('Agents');
  for (const tab of ['pipeline', 'queue', 'history']) {
    await page.locator(`#tab-${tab}`).click();
    await see(tab);
  }
  await area(page, 'Home');
  await details(page, '904');
  await see('card');
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  await see('conversation');
  await page.keyboard.press('Escape');
  for (const name of ['Coordinator', 'Control', 'Throughput']) {
    await area(page, name);
    await see(name);
  }
  await area(page, 'Control');
  await page.locator('#update-open').click();
  await expect(page.locator('#update-dialog')).toBeVisible();
  await see('update dialog');
  await page.keyboard.press('Escape');
  await area(page, 'Home');
  await page
    .locator('#area-home')
    .getByRole('button', { name: /^Done:/ })
    .first()
    .click();
  await expect(page.locator('strong', { hasText: /^Handled #/ })).toBeVisible();
  await see('toast');
  expect(found).toEqual([]);
});

test('30 (465) the rail items and the chat blocks keep the gap steps', async ({ page, board }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  const two = [
    { k: 'p', c: ['first'] },
    { k: 'p', c: ['second'] },
  ];
  const entries = [
    {
      kind: 'agent',
      id: 'a2',
      at: ago(7),
      blocks: [
        { k: 'quote', c: two },
        { k: 'code', language: 'ts', text: 'x' },
      ],
    },
  ];
  await open(page, board, view('turn-ended'), { chat: { session: 's-1', revision: '2', entries } });
  await page.route('**/api/issue*', (r) => r.fulfill({ json: { ...issue('904'), body: '> first\n>\n> second' } }));
  const nav = page.getByRole('navigation', { name: 'Agent board' });
  const rail = [];
  for (const name of [/^Home/, /^New intake/]) {
    const item = nav.getByRole('button', { name }).first();
    rail.push(`${await css(item, 'row-gap')} ${(await item.boundingBox())?.height}`);
  }
  await area(page, 'Coordinator');
  const agent = page.locator('#coordinator-log li.flex-col').first();
  const chatGap = await css(agent, 'row-gap');
  const chatQuote = await css(agent.locator('blockquote > * + *'), 'margin-top');
  await area(page, 'Home');
  await details(page, '904');
  const sheet = await css(page.getByRole('tabpanel', { name: 'Status' }), 'row-gap');
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  const markdown = await css(page.getByRole('dialog').locator('blockquote > * + *'), 'margin-top');
  expect({ rail, chatGap, chatQuote, sheet, markdown }).toEqual({
    rail: ['6px 50', '6px 50'],
    chatGap: '8px',
    chatQuote: '8px',
    sheet: '16px',
    markdown: '8px',
  });
});

test('15 (622) the head of a Pipeline stage has no glyph', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Board');
  await page.locator('#tab-pipeline').click();
  await expect(page.locator('#columns header h2').first()).toBeVisible();
  await expect(page.locator('#columns header svg')).toHaveCount(0);
});

test('29 the text of the details sheet has line height 1.5', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Board');
  await page.locator('#tab-history').click();
  await page.locator('#history-pane li button').first().click();
  const landedLine = await css(page.getByRole('dialog').getByText(/^Landed on /), 'line-height');
  await page.goto('about:blank');
  await page.goto(`${board}#issue=a000999&tab=status`);
  const closed = await css(page.getByRole('dialog').getByText(/No run belongs to it/), 'line-height');
  expect({ landedLine, closed }).toEqual({ landedLine: '19.5px', closed: '19.5px' });
});

test('2 (294) a checked box is not blue', async ({ page, board }) => {
  await open(page, board);
  await agents(page);
  await page.locator('#domain-trigger').click();
  expect(await css(page.getByRole('checkbox', { name: /beta/ }), 'accent-color')).toBe(await token(page, '--fg'));
});

test('3 (294, 501) a selected human session has the Ink Faint ring', async ({ page, board }) => {
  await open(page, board);
  await agents(page);
  await page.getByText('A human session').first().click();
  await expect(page.locator('#panel-title')).toBeVisible();
  const ring = await token(page, '--fg3');
  await expect.poll(() => css(page.locator('.human-pill').first(), 'border-top-color')).toBe(ring);
});

test('4 (341) strong text is 600', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Coordinator');
  const chat = await css(page.locator('#coordinator-log strong'), 'font-weight');
  await area(page, 'Home');
  await details(page, '904');
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  expect({ chat, conversation: await css(page.getByRole('dialog').locator('li strong'), 'font-weight') }).toEqual({
    chat: '600',
    conversation: '600',
  });
});

test('5 (331) each chip is 500', async ({ page, board }) => {
  await open(page, board);
  await agents(page);
  const pr = await css(page.getByRole('link', { name: 'PR #55' }), 'font-weight');
  await area(page, 'Home');
  await details(page, '904');
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  expect({
    pr,
    label: await css(
      page.getByRole('dialog').locator('[data-slot="badge"]').filter({ hasText: /^bug$/ }),
      'font-weight',
    ),
  }).toEqual({ pr: '500', label: '500' });
  expect(
    await css(page.getByRole('dialog').locator('[data-slot="badge"]').filter({ hasText: /^bug$/ }), 'line-height'),
  ).toBe('12px');
  expect(await css(page.locator('#agents-badge'), 'font-weight')).toBe('600');
});

test('6 (330) Search, the slots button, and the place are 500', async ({ page, board }) => {
  await open(page, board);
  const search = await css(page.locator('#find'), 'font-weight');
  const slots = await css(page.getByRole('button', { name: /slots in use/ }), 'font-weight');
  await details(page, '904');
  expect({ search, slots, place: await css(page.getByRole('button', { name: /on Home/ }), 'font-weight') }).toEqual({
    search: '500',
    slots: '500',
    place: '500',
  });
});

test('14 (329) the act line of an epic card is Body', async ({ page, board }) => {
  await open(page, board);
  await agents(page);
  expect(
    await css(cardOf(page, '906').getByText('Waits for its acceptance.').locator('..'), 'font-size', 'line-height'),
  ).toBe('13px 19.5px');
});

test('16 (306) the mark of a toast has a tint of 13% at most', async ({ page, board }) => {
  await open(page, board);
  await page
    .locator('#area-home')
    .getByRole('button', { name: /^Done:/ })
    .first()
    .click();
  const alpha = async (title: RegExp) =>
    Number(
      /\/ ([\d.]+)\)/.exec(
        await css(page.getByText(title).locator('xpath=../preceding-sibling::span'), 'background-color'),
      )?.[1],
    );
  expect(await alpha(/^Handled #/)).toBeLessThanOrEqual(0.13);
  await page.evaluate("navigator.clipboard.writeText = () => Promise.reject(new Error('denied'))");
  await area(page, 'Control');
  await page
    .getByRole('button', { name: /^Copy the command/ })
    .first()
    .click();
  expect(await alpha(/^Copy failed$/)).toBeLessThanOrEqual(0.13);
});

test('17 (306) the hidden count hovers in the tint limits', async ({ page, board }) => {
  await open(page, board);
  await agents(page);
  await page.locator('#domain-trigger').click();
  await page.getByRole('checkbox', { name: /beta/ }).click();
  await page.keyboard.press('Escape');
  const b = page.getByRole('button', { name: /hidden issues? needs? you/ });
  await b.hover();
  await page.waitForTimeout(300);
  const a = (s: string) => Number(/\/ ([\d.]+)\)/.exec(s)?.[1]);
  expect({
    fill: a(await css(b, 'background-color')) <= 0.13,
    border: a(await css(b, 'border-top-color')) <= 0.55,
  }).toEqual({ fill: true, border: true });
});

test('18 (329) an act line and a toast have line height 1.5', async ({ page, board }) => {
  await open(page, board);
  await page
    .locator('#area-home')
    .getByRole('button', { name: /^Done:/ })
    .first()
    .click();
  const toast = await css(page.locator('strong', { hasText: /^Handled #/ }), 'line-height');
  await agents(page);
  expect({
    toast,
    act: await css(cardOf(page, '905').getByText('Answer the question on the issue'), 'line-height'),
    failure: await css(cardOf(page, '902').getByText('The session stopped before the step was done.'), 'line-height'),
  }).toEqual({ toast: '19.5px', act: '19.5px', failure: '19.5px' });
  await area(page, 'Control');
  const explained = page.locator('#ctl-agents').page().getByText('Run it in', { exact: false });
  expect(await css(explained, 'line-height')).toBe('19.5px');
});

test('19 (875) the detail of a toast is Body', async ({ page, board }) => {
  await open(page, board);
  await page.route('**/api/run', (r) => r.fulfill({ status: 409, json: { error: 'the wait is gone' } }));
  await agents(page);
  await cardOf(page, '904').getByRole('button', { name: /^Run/ }).first().click();
  const d = page.locator('strong + p', { hasText: /the wait is gone/i });
  await expect(d).toBeVisible();
  expect(await css(d, 'font-size')).toBe('13px');
});

test('20 (333) the dialog lines have line height 1.55', async ({ page, board }) => {
  const v = view('dialog', { kind: 'permission', keys: ['1', '2'] });
  await open(page, board, v, { dialog: { lines: ['Allow Bash?', '1. Yes'], readAt: ago(0), error: null } });
  await area(page, 'Coordinator');
  expect(
    await css(page.locator('#coordinator-log pre').filter({ hasText: 'Allow Bash?' }), 'font-size', 'line-height'),
  ).toBe('12px 18.6px');
});

test('21 (324) the details title is Headline', async ({ page, board }) => {
  await open(page, board);
  await details(page, '904');
  expect(await css(page.locator('#panel-title'), 'font-size', 'line-height')).toBe('17px 25.5px');
  await page.keyboard.press('Escape');
  await area(page, 'Board');
  await page.locator('#tab-queue').click();
  const queue = await css(page.locator('#queue h2'), 'font-size', 'line-height');
  await page.locator('#tab-history').click();
  expect({ queue, history: await css(page.locator('#history-pane h2'), 'font-size', 'line-height') }).toEqual({
    queue: '17px 25.5px',
    history: '17px 25.5px',
  });
});

test('22 (327, 771) each 14px title has a 20px line', async ({ page, board }) => {
  await update(page);
  await open(page, board);
  const line = async (target: Locator) => Math.round(Number.parseFloat(await css(target, 'line-height')) * 10) / 10;
  await area(page, 'Coordinator');
  const coordinator = await line(page.locator('#coordinator-title'));
  await agents(page);
  const column = await line(page.locator('#columns h2'));
  await area(page, 'Control');
  const frame = await line(page.locator('#ctl-agents-title'));
  await page.locator('#update-open').click();
  const dialog = await line(page.locator('#update-dialog').getByRole('heading'));
  expect({ coordinator, column, frame, dialog }).toEqual({ coordinator: 20, column: 20, frame: 20, dialog: 20 });
});

test('25 (294) the drop line of the agent order is Ink', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Control');
  const line = page.locator('#agent-picker ol + div');
  const ink = await token(page, '--fg');
  expect(await css(line, 'background-color')).toBe(ink);
  const ring = await line.evaluate((e) => {
    const s = e.ownerDocument.defaultView.getComputedStyle(e, '::before');
    return `${s.borderTopWidth} ${s.borderTopColor}`;
  });
  expect(ring).toBe(`1px ${ink}`);
});

test('31 (331) the state label keeps the 16px line', async ({ page, board }) => {
  await open(page, board);
  await agents(page);
  const label = cardOf(page, '904').locator('[data-slot="meta"] span.inline-flex.font-medium').first();
  expect(await css(label, 'font-size', 'line-height')).toBe('12px 16px');
});

test('32 a chat heading of level 2 is an h3', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Coordinator');
  await expect(page.locator('#coordinator-log h3')).toHaveText('A heading');
});

test('1 (279) a filtered header keeps the domain name readable at 768', async ({ page, board }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await open(page, board);
  await agents(page);
  await page.locator('#domain-trigger').click();
  await page.getByRole('checkbox', { name: /beta/ }).click();
  await page.keyboard.press('Escape');
  const { full, seen } = await page
    .locator('#domain-trigger')
    .getByText('beta', { exact: true })
    .evaluate((e) => {
      const p = e.closest('button')?.getBoundingClientRect();
      const b = e.getBoundingClientRect();
      return { full: e.scrollWidth, seen: p ? Math.min(b.right, p.right - 12) - b.left : 0 };
    });
  expect(seen).toBeGreaterThanOrEqual(Math.min(full, 40));
});

test('7 (303) each inline link has a hit area of 24px', async ({ page, board }) => {
  await open(page, board);
  await agents(page);
  const got: Record<string, number> = {};
  got.pr = await reach(page.getByRole('link', { name: 'PR #55' }));
  got.cardTitle = await reach(cardOf(page, '907').locator('h3 button'));
  await page.locator('#tab-history').click();
  got.commit = await reach(page.locator('#history-pane').getByRole('link', { name: /^Commit/ }));
  got.view = await reach(page.getByRole('link', { name: /^View main/ }));
  expect(Object.entries(got).filter(([, h]) => h < 23.5)).toEqual([]);
});

test('7b (303) a card title of two lines keeps its box', async ({ page, board }) => {
  let title = 'Intent: a title that needs two lines of the card, no more, at this width';
  await open(page, board, view('turn-ended'), {}, (b) => ({
    ...b,
    columns: { ...b.columns, idle: b.columns.idle.map((c) => (c.number === '907' ? { ...c, title } : c)) },
  }));
  await agents(page);
  const got = await cardOf(page, '907')
    .locator('h3')
    .evaluate((e) => {
      const s = e.ownerDocument.defaultView?.getComputedStyle(e);
      const box = e.getBoundingClientRect();
      const range = e.ownerDocument.createRange();
      range.selectNodeContents(e.querySelector('button span') ?? e);
      const lines = new Map([...range.getClientRects()].map((r) => [Math.round(r.top), r.bottom]));
      return {
        text: box.height - Number.parseFloat(s?.paddingTop ?? '0') - Number.parseFloat(s?.paddingBottom ?? '0'),
        lines: lines.size,
        over: Math.max(...lines.values()) - box.bottom,
      };
    });
  expect({ text: got.text, lines: got.lines }).toEqual({ text: 40, lines: 2 });
  expect(got.over).toBeLessThanOrEqual(0.5);

  title = 'ÅÉÎÕÜ 🚀 '.repeat(24);
  await page.reload();
  await agents(page);
  const clamp = await cardOf(page, '907')
    .locator('h3')
    .evaluate((e) => {
      const view = e.ownerDocument.defaultView;
      const node = [e, ...e.querySelectorAll('*')].find((n) => view?.getComputedStyle(n).webkitLineClamp === '2');
      const s = node && view?.getComputedStyle(node);
      return {
        heading: e.getBoundingClientRect().height,
        clamped: node?.getBoundingClientRect().height,
        padding: [s?.paddingTop, s?.paddingBottom],
        overflow: s?.overflow,
      };
    });
  expect(clamp).toEqual({ heading: 40, clamped: 40, padding: ['0px', '0px'], overflow: 'hidden' });
});

test('8 (305) the plain coordinator line has no border', async ({ page, board }) => {
  let v = view('works');
  await open(page, board);
  await page.unroute('**/api/coordinator*');
  await page.unroute('**/api/board');
  await page.route('**/api/board', async (route) => {
    const r = await route.fetch();
    await route.fulfill({ response: r, json: { ...shape(await r.json()), coordinator: v } });
  });
  await page.route('**/api/coordinator*', (r) =>
    r.fulfill({
      json: {
        view: v,
        chat: { session: 's-1', revision: '1', entries: chat },
        dialog: null,
        readAt: new Date().toISOString(),
        error: null,
      },
    }),
  );
  await page.reload();
  await area(page, 'Coordinator');
  await expect(page.locator('#coordinator-log strong')).toBeVisible();
  await page.waitForTimeout(1500);
  v = view('none', { sessionId: null });
  const line = page.locator('#coordinator-banner[data-tone="plain"]');
  await expect(line).toBeVisible({ timeout: 20_000 });
  expect(await css(line, 'border-bottom-width', 'font-size', 'padding-left')).toBe('0px 12.5px 16px');
});

test('9 (316) the wait line starts at the frame inset', async ({ page, board }) => {
  await open(page, board, view('turn-ended'), {}, waits);
  await area(page, 'Control');
  const frame = await page.locator('#ctl-agents').boundingBox();
  const line = await page
    .locator('#ctl-agents')
    .getByText(/is paused/)
    .boundingBox();
  expect((line?.x ?? 0) - (frame?.x ?? 0) - 1).toBe(16);
});

test('10 (367) an absent picker reads Not read yet as an empty title', async ({ page, board }) => {
  await open(page, board, view('turn-ended'), {}, (b) => ({ ...b, picker: null }));
  await area(page, 'Control');
  expect(await css(page.locator('#ctl-agents').getByText('Not read yet'), 'font-size', 'font-weight', 'color')).toBe(
    `13px 500 ${await token(page, '--fg2')}`,
  );
  await expect(page.locator('#ctl-agents').getByText(/Drag a handle/)).toHaveCount(0);
  await page.unroute('**/api/board');
  await page.reload();
  await expect(page.locator('#ctl-agents').getByText(/Drag a handle/)).toBeVisible();
});

test('11 (369) a first read shows no false column', async ({ page, board }) => {
  await page.route('**/api/board*', () => undefined);
  await page.goto(board);
  await area(page, 'Board');
  await page.locator('#tab-pipeline').click();
  await page.waitForTimeout(300);
  await expect(page.locator('#columns').getByText('Reading the board', { exact: true })).toBeVisible();
  expect(await page.locator('#columns h2').allInnerTexts()).toEqual([]);
});

test('12 (318) the update dialog lists the release', async ({ page, board }) => {
  await update(page);
  await open(page, board);
  await area(page, 'Control');
  await page.locator('#update-open').click();
  const d = page.locator('#update-dialog');
  await expect(d).toBeVisible();
  expect({
    label: await d.locator('dt').allInnerTexts(),
    size: await css(d.getByText(/4\.1\.0/), 'font-size'),
  }).toEqual({ label: ['Version', 'Revision', 'Integrity'], size: '13px' });
  await expect(d).toHaveAccessibleDescription('Sessions keep running.');
});

test('13 (328) an agent row hovers with the Veil', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Control');
  const row = page.locator('#agent-picker li').first();
  await row.hover();
  await page.waitForTimeout(300);
  expect(await css(row, 'background-color')).toBe(await token(page, '--fill'));
  expect(await css(row, 'padding-top', 'padding-bottom')).toBe('10px 10px');
});

test('23 (331) a dialog button has the button padding', async ({ page, board }) => {
  await update(page);
  await open(page, board);
  await area(page, 'Control');
  await page.locator('#update-open').click();
  expect(await css(page.locator('#update-start'), 'height', 'padding-left')).toBe('32px 11px');
});

test('24 (317) the heads of Queue and History start at 20px', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Board');
  for (const [tab, h] of [
    ['queue', '#queue h2'],
    ['history', '#history-pane h2'],
  ] as const) {
    await page.locator(`#tab-${tab}`).click();
    await expect
      .poll(async () => Math.round(((await page.locator(h).boundingBox())?.y ?? 0) - 64), { message: tab })
      .toBe(20);
  }
});

test('26 (279) long domain names leave the header usable at 768', async ({ page, board }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await open(page, board, view('turn-ended'), {}, (b) => ({ ...b, domains: ['alpha', ...long] }));
  await agents(page);
  await page.locator('#domain-trigger').click();
  for (const name of long) await page.getByRole('checkbox', { name: new RegExp(name) }).click();
  await page.keyboard.press('Escape');
  const seen = await page
    .locator('#domain-trigger')
    .getByText(long[0])
    .evaluate((e) => {
      const p = e.closest('button')?.getBoundingClientRect();
      const b = e.getBoundingClientRect();
      return p ? Math.min(b.right, p.right - 12) - b.left : 0;
    });
  expect(seen).toBeGreaterThanOrEqual(60);
  const hidden = page.getByRole('button', { name: /hidden issues? needs? you/ });
  const right = await hidden.evaluate((e) => {
    const h = e.closest('header')?.getBoundingClientRect();
    return (h?.right ?? 0) - e.getBoundingClientRect().right;
  });
  expect(right).toBeGreaterThanOrEqual(0);
  const tab = page.locator('#tab-agents');
  await tab.scrollIntoViewIfNeeded();
  expect(
    await tab.evaluate((e) => {
      const b = e.getBoundingClientRect();
      return e.contains(e.ownerDocument.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
    }),
  ).toBe(true);
});

test('27 a failed first read of Pipeline shows the cause and no reading line', async ({ page, board }) => {
  let reads = 0;
  await page.route('**/api/board*', (r) => (reads++ ? undefined : r.fulfill({ status: 500 })));
  await page.goto(board);
  await area(page, 'Board');
  await page.locator('#tab-pipeline').click();
  await expect(page.locator('#stale')).toHaveText('Cannot read the board: The board server does not answer');
  await expect(page.locator('#columns').getByText('Reading the board', { exact: true })).toHaveCount(0);
});

test('28 an update with no release lists nothing', async ({ page, board }) => {
  await update(page, { ...offer, release: null });
  await open(page, board);
  await area(page, 'Control');
  await page.locator('#update-open').click();
  await expect(page.locator('#update-dialog')).toBeVisible();
  await expect(page.locator('#update-dialog dt')).toHaveCount(0);
});

test('33 (867) each settings row of Control has 10px above and below', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Control');
  for (const rows of [page.locator('#ctl-status li'), page.locator('#agent-picker li')]) {
    await expect(rows).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const row = rows.nth(i);
      expect(await css(row, 'padding-top', 'padding-bottom')).toBe('10px 10px');
      expect((await row.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
    }
  }
});

const heldCard = (number: string, tip: string | null) =>
  card(number, {
    step: 'verify',
    state: 'held',
    held: { state: 'held', head: 'b'.repeat(40), patch: 'p', subject: 'fix: a change', tip },
    since: ago(30),
  });
const eachPlace = (b: Board): Board => ({
  ...b,
  slots: { ...b.slots, working: 6, max: 5 },
  columns: {
    ...b.columns,
    needs: [
      heldCard('917', null),
      heldCard('918', 'c'.repeat(40)),
      card('919', { state: 'set-aside', path: '/x/.claude/worktrees/919-a', since: ago(30) }),
      ...b.columns.needs,
    ],
  },
});
const lines = Array.from({ length: 40 }, (_, at) => ({ kind: 'you', id: `z${at}`, at: ago(5), text: `line ${at}` }));
const openPlaces = (page: Page, board: string) =>
  open(
    page,
    board,
    view('turn-ended'),
    { chat: { session: 's-1', revision: '1', entries: [...chat, ...lines] } },
    eachPlace,
  );
const ringOf = async (page: Page, place: Locator) => {
  await page.keyboard.press('Shift');
  await place.focus();
  await page.waitForTimeout(250);
  return place.evaluate((e) => {
    const view = e.ownerDocument.defaultView;
    const s = view.getComputedStyle(e);
    const reach = Number.parseFloat(s.outlineOffset) + Number.parseFloat(s.outlineWidth);
    const b = e.getBoundingClientRect();
    const cut: string[] = [];
    for (let a = e.parentElement; a && a !== e.ownerDocument.body; a = a.parentElement) {
      const c = view.getComputedStyle(a);
      const r = a.getBoundingClientRect();
      if (c.overflowX !== 'visible' && b.left - reach < r.left + a.clientLeft - 0.5) cut.push('left');
      if (c.overflowX !== 'visible' && b.right + reach > r.right - Number.parseFloat(c.borderRightWidth) + 0.5)
        cut.push('right');
      if (c.overflowY !== 'visible' && b.top - reach < r.top + a.clientTop - 0.5) cut.push('top');
      if (c.overflowY !== 'visible' && b.bottom + reach > r.bottom - Number.parseFloat(c.borderBottomWidth) + 0.5)
        cut.push('bottom');
    }
    return { width: s.outlineWidth, offset: s.outlineOffset, cut: [...new Set(cut)].sort() };
  });
};
const OUTWARD = { width: '2px', offset: '2px', cut: [] };

test('676-1 (906) the title of a run that waits for a slot opens the details', async ({ page, board }) => {
  await openPlaces(page, board);
  const title = page
    .locator('[data-list="agents"] li')
    .filter({ hasText: 'Starts next' })
    .getByRole('button', { name: /title of 907/ });
  await expect(title).toHaveCount(1);
  await title.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#panel-title')).toContainText('title of 907');
  await page.keyboard.press('Escape');
  await expect(title).toBeFocused();
});

test('676-2 (705) the head commit of a held card has the ring of 2px at 2px', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  expect(await ringOf(page, cardOf(page, '917').getByRole('button', { name: /^Copy the full head SHA/ }))).toEqual(
    OUTWARD,
  );
});

test('676-3 (892) the notice of a held card with no branch tip is a status', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await expect(cardOf(page, '917').getByText(/cannot read the branch tip/)).toHaveAttribute('role', 'status');
});

test('676-3b (892) the notice of a held card whose branch moved is a status', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await expect(cardOf(page, '918').getByText(/The lane branch moved/)).toHaveAttribute('role', 'status');
});

test('676-5 (294) more agents than slots is not orange', async ({ page, board }) => {
  await openPlaces(page, board);
  const slots = page.getByRole('button', { name: /slots in use/ });
  await expect(slots).toContainText('6 of 5');
  expect(await css(slots, 'color')).not.toBe(await token(page, '--needs'));
});

test('676-6 (944) the strip of human sessions is 16px above the columns', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await expect(page.locator('#human')).toBeVisible();
  expect(
    await page.locator('#human').evaluate((e) => {
      const columns = e.ownerDocument.querySelector('#columns');
      return Math.round(columns.getBoundingClientRect().top - e.getBoundingClientRect().bottom);
    }),
  ).toBe(16);
});

test('676-10 (930) the count of a domain is a Count chip', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await page.locator('#domain-trigger').click();
  await expect(page.locator('label').filter({ hasText: 'alpha' }).locator('[data-slot="badge"]')).toHaveCount(1);
});

test('676-11 (705) a running row of the Agents panel has an outward ring, because nothing clips it', async ({
  page,
  board,
}) => {
  await openPlaces(page, board);
  expect(await ringOf(page, page.locator('[data-list="agents"] li > button').first())).toEqual(OUTWARD);
});

test('676-12 (705) the ring of the issue number of the details sheet is not cut', async ({ page, board }) => {
  await openPlaces(page, board);
  await details(page, '904');
  expect((await ringOf(page, page.locator('#panel').getByRole('link', { name: '#904' }))).cut).toEqual([]);
});

test('676-13 (705) the ring of a card in Not in a step is not cut', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await page.locator('#tab-pipeline').click();
  await page.locator('summary').filter({ hasText: 'Not in a step' }).click();
  const held = page
    .locator('.wait-fold')
    .filter({ has: page.locator('#hold-title') })
    .locator('.card')
    .first();
  await expect(held).toBeVisible();
  expect((await ringOf(page, held)).cut).toEqual([]);
});

test('676-14 (944) the link below the list of History is 16px below its frame', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await page.locator('#tab-history').click();
  const link = page.getByRole('link', { name: 'View main' });
  await expect(link).toBeVisible();
  expect(
    await link.evaluate((e) =>
      Math.round(e.getBoundingClientRect().top - e.previousElementSibling.getBoundingClientRect().bottom),
    ),
  ).toBe(16);
});

test('676-15 (330) the word of the search field has line height 1', async ({ page, board }) => {
  await openPlaces(page, board);
  expect(await css(page.locator('#find > span').first(), 'font-size', 'font-weight', 'line-height')).toBe(
    '13px 500 13px',
  );
});

test('676-3c (892) the notice of the uncommitted changes of a set-aside card is a status', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await expect(cardOf(page, '919').getByText(/uncommitted changes/)).toHaveAttribute('role', 'status');
});

test('676-16 (906) a waiter with no card has a plain title', async ({ page, board }) => {
  await open(page, board, view('turn-ended'), {}, (b) => ({
    ...b,
    slots: { ...b.slots, line: b.slots.line.map((w) => ({ ...w, issue: '999' as IssueKey })) },
  }));
  const row = page.locator('[data-list="agents"] li').filter({ hasText: 'Starts next' });
  await expect(row.getByText('#999').first()).toBeVisible();
  await expect(row.getByRole('button')).toHaveCount(0);
});

test('676-17 (930) a domain with no open issue counts 0 and keeps its name', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await page.locator('#domain-trigger').click();
  await expect(page.locator('label').filter({ hasText: 'beta' }).locator('[data-slot="badge"]')).toHaveText(/^0/);
  await expect(page.getByRole('checkbox', { name: /^beta/ })).toHaveCount(1);
});

test('676-4 (935) a group name of the search is a heading on a 16px line', async ({ page, board }) => {
  await openPlaces(page, board);
  await page.keyboard.press('Control+k');
  const name = page.locator('[data-slot="palette"] [role="group"] > :first-child').first();
  await expect(name).toBeVisible();
  expect(await name.evaluate((e) => /^H[234]$/.test(e.tagName))).toBe(true);
  expect(await css(name, 'font-size', 'font-weight', 'line-height')).toBe('12px 600 16px');
});

test('676-7 (529) Go to the end has the hover of a secondary button', async ({ page, board }) => {
  await openPlaces(page, board);
  await area(page, 'Coordinator');
  const end = page.locator('#coordinator-to-end');
  await expect(page.locator('#coordinator-log')).toContainText('line 39');
  await page.locator('#coordinator-log').hover();
  await page.mouse.wheel(0, -600);
  await expect(end).toBeVisible();
  const rest = await css(end, 'background-color');
  const veil = String(await token(page, '--fill-strong'));
  const card = String(await token(page, '--card'));
  await end.hover();
  await page.waitForTimeout(250);
  const hovered = await css(end, 'background-color');
  expect(hovered).not.toBe(rest);
  expect(await css(end, 'background-image')).toBe('none');
  const [shown, want] = await end.evaluate(
    (e, [fill, under, over]) => {
      const context = e.ownerDocument.createElement('canvas').getContext('2d');
      const pixel = (...colors: string[]) => {
        context.clearRect(0, 0, 1, 1);
        for (const color of colors) {
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
        }
        return [...context.getImageData(0, 0, 1, 1).data];
      };
      return [pixel(fill), pixel(under, over)];
    },
    [hovered, card, veil] as const,
  );
  for (const [at, value] of want.entries()) expect(Math.abs((shown[at] ?? 0) - value)).toBeLessThanOrEqual(2);
  const [alpha, border, line] = await end.evaluate((e) => {
    const context = e.ownerDocument.createElement('canvas').getContext('2d');
    const style = e.ownerDocument.defaultView.getComputedStyle(e);
    const pixel = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data].join(' ');
    };
    return [
      pixel(style.backgroundColor).split(' ')[3],
      pixel(style.borderTopColor),
      pixel(style.getPropertyValue('--line-strong')),
    ];
  });
  expect(alpha).toBe('255');
  expect(border).toBe(line);
});

test('676-8 (947) the agent and the state of the Coordinator are two facts of one line', async ({ page, board }) => {
  await openPlaces(page, board);
  await area(page, 'Coordinator');
  const line = page.locator('#coordinator [data-slot="meta"]').first();
  const parts = line.locator(':scope > span > span');
  await expect(parts.nth(0)).toHaveText('Claude Code');
  await expect(parts.nth(1)).toHaveText('Turn ended');
  expect(
    await parts.nth(1).evaluate((e) => e.ownerDocument.defaultView.getComputedStyle(e, '::before').content),
  ).toContain('·');
});

test('676-18 (947) with no agent name, the state starts the Fact line of the Coordinator', async ({ page, board }) => {
  await open(page, board, view('turn-ended', { host: null }));
  await area(page, 'Coordinator');
  const line = page.locator('#coordinator [data-slot="meta"]').first();
  const first = line.locator(':scope > span > span').first();
  await expect(first).toHaveText('Turn ended');
  const [outer, inner] = await Promise.all([line.boundingBox(), first.locator(':scope > span').first().boundingBox()]);
  expect(inner && outer && Math.round(inner.x - outer.x)).toBe(0);
});

test('676-9 (879) a press with no answer names the press above the server line', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await page.route('**/api/run', (r) => r.abort());
  await cardOf(page, '904')
    .getByRole('button', { name: /^Run plan/ })
    .click();
  await expect(page.getByRole('region', { name: 'Notifications', exact: true }).locator('strong')).toHaveText(
    'Run failed',
  );
  await expect(page.getByRole('region', { name: 'Notifications', exact: true })).toContainText(
    'The board server does not answer',
  );
  await expect(page.getByRole('region', { name: 'Notifications', exact: true })).toContainText('celetis daemon start');
  const command = page.getByRole('region', { name: 'Notifications', exact: true }).locator('code');
  expect(await command.evaluate((node) => node.getClientRects().length)).toBe(1);
});

test('676-9b (879) a queue act with no answer names the press above the server line', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await page.locator('#tab-queue').click();
  await page.route('**/api/queue', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await page
    .getByRole('button', { name: /^Remove #\d+ from queue$/ })
    .first()
    .click();
  await expect(page.getByRole('region', { name: 'Notifications', exact: true }).locator('strong')).toHaveText(
    'Remove from queue failed',
  );
  await expect(page.getByRole('region', { name: 'Notifications', exact: true })).toContainText(
    'The board server does not answer',
  );
});

test('676-19 (879) a refresh with no answer names the refresh', async ({ page, board }) => {
  await openPlaces(page, board);
  await area(page, 'Control');
  await page.route('**/api/refresh', (r) => r.abort());
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Notifications', exact: true }).locator('strong')).toHaveText(
    'Refresh failed',
  );
  await expect(page.getByRole('region', { name: 'Notifications', exact: true })).toContainText(
    'The board server does not answer',
  );
});

const toEnd = async (page: Page) => {
  await area(page, 'Coordinator');
  await expect(page.locator('#coordinator-log')).toContainText('line 39');
  await page.locator('#coordinator-log').hover();
  await page.mouse.wheel(0, -600);
  await expect(page.locator('#coordinator-to-end')).toBeVisible();
  return page.locator('#coordinator-to-end');
};

test('676-20 (286) Go to the end has a hairline at rest', async ({ page, board }) => {
  await openPlaces(page, board);
  const end = await toEnd(page);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(250);
  expect(await css(end, 'border-top-color')).toBe(await token(page, '--line'));
});

test('676-21 (286) the skip link has a hairline', async ({ page, board }) => {
  await open(page, board);
  expect(await css(page.locator('a[href="#side"]'), 'border-top-color')).toBe(await token(page, '--line'));
});

test('676-22 (286) the mark of an unknown agent has a hairline', async ({ page, board }) => {
  await open(page, board, view('turn-ended'), {}, (b) => ({
    ...b,
    columns: {
      ...b.columns,
      needs: b.columns.needs.map((c) => (c.number === '901' ? { ...c, agent: 'other' } : c)),
    },
  }));
  await details(page, '901');
  expect(await css(page.locator('#panel').getByTitle('other'), 'box-shadow')).toContain(
    String(await token(page, '--line')),
  );
});

test('676-23 (286) the line between the title and the views is a hairline', async ({ page, board }) => {
  await open(page, board);
  const line = String(await token(page, '--line'));
  const home = await css(page.locator('#area-home header > span[aria-hidden="true"]'), 'background-color');
  await agents(page);
  const views = await css(page.locator('#pane header > span[aria-hidden="true"]'), 'background-color');
  expect({ home, views }).toEqual({ home: line, views: line });
});

test('676-24 (383) the Agents panel has its inset below the last column of a narrow pane', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await page.locator('#pane').evaluate((e) => {
    e.style.maxWidth = '700px';
  });
  const inset = await page.locator('#tp-board').evaluate((e) => {
    e.scrollTop = e.scrollHeight;
    const bottoms = [...e.querySelectorAll('.card, summary, button')]
      .filter((c) => c.checkVisibility())
      .map((c) => c.getBoundingClientRect().bottom);
    return Math.round(e.getBoundingClientRect().bottom - Math.max(...bottoms));
  });
  expect(inset).toBe(16);
});

test('676-25 (512) the mark of a toast has a small radius', async ({ page, board }) => {
  await open(page, board);
  await page
    .locator('#area-home')
    .getByRole('button', { name: /^Done:/ })
    .first()
    .click();
  const mark = page.getByText(/^Handled #/).locator('xpath=../preceding-sibling::span');
  expect(await css(mark, 'border-top-left-radius')).toBe('5px');
});

test('each place keeps the general rules in the states of the drifts', async ({ page, board }) => {
  test.setTimeout(240_000);
  await openPlaces(page, board);
  const found: string[] = [];
  const see = async (state: string) => {
    await page.waitForTimeout(300);
    found.push(...(await breaksOf(page, state)));
  };
  await expect(page.locator('[data-list="agents"] li').filter({ hasText: 'Starts next' })).toHaveCount(1);
  await expect(page.getByRole('button', { name: /slots in use/ })).toContainText('6 of 5');
  await see('Home');
  await agents(page);
  await expect(cardOf(page, '917').getByText(/cannot read the branch tip/)).toBeVisible();
  await expect(cardOf(page, '918').getByText(/The lane branch moved/)).toBeVisible();
  await expect(page.locator('#human')).toContainText('A human session');
  await see('Agents');
  await page.locator('#domain-trigger').click();
  await expect(page.getByRole('checkbox', { name: /^beta/ })).toBeVisible();
  await see('domain menu');
  await page.keyboard.press('Escape');
  await page.locator('#tab-pipeline').click();
  const hold = page.locator('#tp-board summary').filter({ hasText: 'Not in a step' });
  await hold.click();
  await expect(hold.locator('xpath=..')).toHaveAttribute('open', '');
  await see('Pipeline');
  await page.keyboard.press('Control+k');
  await expect(page.locator('[data-slot="palette"] [role="group"]').first()).toBeVisible();
  await see('search');
  await page.keyboard.press('Escape');
  await area(page, 'Coordinator');
  await expect(page.locator('#coordinator-log')).toContainText('line 39');
  await page.locator('#coordinator-log').hover();
  await page.mouse.wheel(0, -600);
  await expect(page.locator('#coordinator-to-end')).toBeVisible();
  await see('Coordinator');
  await agents(page);
  await page.route('**/api/run', (r) => r.abort());
  await cardOf(page, '904')
    .getByRole('button', { name: /^Run plan/ })
    .click();
  await expect(page.getByRole('region', { name: 'Notifications', exact: true }).locator('strong')).toHaveText(
    'Run failed',
  );
  await see('no answer');
  expect(found).toEqual([]);
});

const pressed = async (page: Page, button: Locator) => {
  await button.hover();
  await page.mouse.down();
  await page.waitForTimeout(250);
  const look = await button.evaluate((e) => {
    const s = e.ownerDocument.defaultView.getComputedStyle(e);
    const at = s.transitionProperty.split(', ').indexOf('scale');
    return `${s.scale} ${at < 0 ? 'no transition' : s.transitionDuration.split(', ')[at]}`;
  });
  await page.mouse.move(0, 0);
  await page.mouse.up();
  return look;
};
const PRESS = '0.97 0.1s';

test('676-26 (535) a press scales a button of each level to 0.97 in 0.1s', async ({ page, board }) => {
  await open(page, board, view('turn-ended'), {}, waits);
  await area(page, 'Coordinator');
  expect.soft(await pressed(page, page.locator('#coordinator-end')), 'labeled').toBe(PRESS);
  await page.getByRole('textbox', { name: 'Message to the coordinator' }).fill('go');
  expect.soft(await pressed(page, page.locator('#coordinator-send')), 'primary').toBe(PRESS);
  await area(page, 'Control');
  expect.soft(await pressed(page, page.locator('[data-wait]').first()), 'wait line').toBe(PRESS);
  await page.getByRole('button', { name: /All shortcuts/ }).click();
  const close = page.getByRole('dialog').getByRole('button', { name: 'Close' });
  expect.soft(await pressed(page, close), 'icon').toBe(PRESS);
  await page.keyboard.press('Escape');
  await area(page, 'Board');
  const tail = page.locator('button.tail').filter({ visible: true });
  expect.soft(await pressed(page, tail), 'more below').toBe(PRESS);
  await page.locator('#domain-trigger').click();
  await page.getByRole('checkbox', { name: /beta/ }).click();
  await page.keyboard.press('Escape');
  const hidden = page.getByRole('button', { name: /hidden issues? needs? you/ });
  expect.soft(await pressed(page, hidden), 'hidden count').toBe(PRESS);
});

const busyLook = async (page: Page, button: Locator) => {
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await page.waitForTimeout(300);
  const icon = button.locator('.icon');
  const spin = (await icon.count()) ? await css(icon, 'animation-name') : 'no icon';
  return `${spin} ${await css(button, 'opacity')}`;
};
const BUSY = 'turn 0.7';
const unanswered = (page: Page, url: string) => page.route(url, () => {});
const fresh = (page: Page) => page.evaluate('localStorage.clear(); sessionStorage.clear()');

test('676-27 (535) a busy button with no icon spins an icon', async ({ page, board }) => {
  test.slow();
  await unanswered(page, '**/api/coordinator/say');
  await open(page, board, view('turn-ended'));
  await area(page, 'Coordinator');
  await page.getByRole('textbox', { name: 'Message to the coordinator' }).fill('go');
  await page.locator('#coordinator-send').click();
  expect.soft(await busyLook(page, page.locator('#coordinator-send')), 'Send').toBe(BUSY);

  await fresh(page);
  await unanswered(page, '**/api/coordinator/interrupt');
  await open(page, board, view('works'));
  await area(page, 'Coordinator');
  await page.locator('#coordinator-interrupt').click();
  expect.soft(await busyLook(page, page.locator('#coordinator-interrupt')), 'Interrupt').toBe(BUSY);

  await fresh(page);
  await unanswered(page, '**/api/coordinator/end');
  await open(page, board, view('turn-ended'));
  await area(page, 'Coordinator');
  await page.locator('#coordinator-end').click();
  expect.soft(await busyLook(page, page.locator('#coordinator-end')), 'End session').toBe(BUSY);

  await fresh(page);
  await unanswered(page, '**/api/run');
  await open(page, board, view('turn-ended'), {}, waits);
  await area(page, 'Control');
  await page.locator('[data-wait]').first().click();
  expect.soft(await busyLook(page, page.locator('[data-wait]').first()), 'Try again').toBe(BUSY);

  await fresh(page);
  await unanswered(page, '**/api/held/land');
  await openPlaces(page, board);
  await agents(page);
  const land = cardOf(page, '918').locator('[data-held] button', { hasText: /^Land/ });
  await land.click();
  expect.soft(await busyLook(page, land), 'Land').toBe(BUSY);

  await fresh(page);
  await unanswered(page, '**/api/held/discard');
  await openPlaces(page, board);
  await agents(page);
  const discard = cardOf(page, '918').locator('[data-held] button', { hasText: /^Discard/ });
  await discard.click();
  await page.getByRole('button', { name: 'Discard change' }).click();
  expect.soft(await busyLook(page, discard), 'Discard').toBe(BUSY);
});

test('676-28 (525) the slot count button has the 11px sides of a button', async ({ page, board }) => {
  await openPlaces(page, board);
  const trigger = page.getByRole('button', { name: /slots in use/ });
  expect(await css(trigger, 'padding-left', 'padding-right')).toBe('11px 11px');
});

test('676-29 (916) the chevron of the place on Home is 14px', async ({ page, board }) => {
  await openPlaces(page, board);
  await details(page, '917');
  const icon = page.getByRole('button', { name: /of \d+ on Home/ }).locator('.icon');
  expect(await css(icon, 'width', 'height')).toBe('14px 14px');
});

const addable = (b: Board): Board => ({
  ...b,
  columns: {
    ...b.columns,
    needs: [...b.columns.needs, card('931', { state: 'failed', step: 'plan', failure, since: ago(20) })],
  },
});
const openAdd = async (page: Page, board: string) => {
  await open(page, board, view('turn-ended'), {}, addable);
  await area(page, 'Board');
  await page.getByRole('tab', { name: /^Queue/ }).click();
  await page.getByRole('button', { name: /^Add from the board/ }).click();
  return page.getByRole('list', { name: 'Add from the board' });
};

test('676-30 (879) a refused queue press names the press', async ({ page, board }) => {
  await page.route('**/api/queue', (r) =>
    r.request().method() === 'POST' ? r.fulfill({ status: 409, json: { error: 'the queue changed' } }) : r.fallback(),
  );
  await openAdd(page, board);
  await page.getByRole('button', { name: 'Add #931 to queue' }).click();
  await expect(page.getByText('the queue changed').first()).toBeVisible();
  await expect(page.getByText('Add to queue failed').first()).toBeVisible();
});

test('676-31 (615) an Add from the board row of a failed card names the failure', async ({ page, board }) => {
  const list = await openAdd(page, board);
  const row = list.getByRole('listitem').filter({ hasText: 'title of 931' });
  await expect(row).toContainText(failure.label);
});

test('676-32 (867) the single-key row of the shortcuts dialog has 10px above and below', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Control');
  await page.getByRole('button', { name: /All shortcuts/ }).click();
  const foot = page.getByRole('dialog').locator('.border-t:has([role=switch])');
  expect(await css(foot, 'padding-top', 'padding-bottom')).toBe('10px 10px');
});

test('676-33 (535) a queue button spins an icon while its press runs', async ({ page, board }) => {
  test.slow();
  const hold = () => page.route('**/api/queue', (r) => (r.request().method() === 'POST' ? undefined : r.fallback()));
  await hold();
  await openAdd(page, board);
  const add = page.getByRole('button', { name: 'Add #931 to queue' });
  await add.click();
  expect.soft(await busyLook(page, add), 'Add').toBe(BUSY);

  for (const name of ['Try again #902', 'Remove #907 from queue']) {
    await fresh(page);
    await openPlaces(page, board);
    await agents(page);
    await page.locator('#tab-queue').click();
    const button = page.getByRole('button', { name });
    await button.click();
    expect.soft(await busyLook(page, button), name).toBe(BUSY);
  }
});

test('676-34 (705) the title of the update dialog that takes the first focus has the ring', async ({ page, board }) => {
  await update(page);
  await open(page, board);
  await area(page, 'Control');
  await page.locator('#update-open').focus();
  await page.keyboard.press('Enter');
  const title = page.locator('#update-dialog').getByRole('heading');
  await expect(title).toBeFocused();
  await expect(title).toHaveCSS('outline-style', 'solid');
  expect(await ringOf(page, title)).toEqual(OUTWARD);
});

test('676-35 (792) a live run and its running call are quiet triggers in Ink Faint', async ({ page, board }) => {
  const live = {
    kind: 'steps',
    id: 'r9',
    calls: [{ id: 'c9', tool: 'Bash', state: 'runs', summary: 'ls', input: { text: 'ls', cut: 0 }, startedAt: ago(1) }],
  };
  await open(page, board, view('works'), { chat: { session: 's-1', revision: '1', entries: [live] } });
  await area(page, 'Coordinator');
  const faint = String(await token(page, '--fg3'));
  const run = page.locator('#coordinator-log button[data-row="s:r9"]');
  const call = page.locator('#coordinator-log button[data-row^="c:"]');
  await expect(run).toContainText('Running 1 step');
  await expect(run).toHaveCSS('color', faint);
  await expect(call.getByText('Running', { exact: true })).toHaveCSS('color', faint);
  await expect(call.getByText('Bash', { exact: true })).toHaveCSS('color', String(await token(page, '--fg2')));
});

test('676-36 (805) the shell of the Coordinator is at most 94ch of 12.5px Geist wide', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Coordinator');
  const form = page.locator('#coordinator-form');
  await expect(form).toBeVisible();
  const [width, most] = await form.evaluate((e) => {
    const probe = e.ownerDocument.createElement('i');
    probe.style.cssText = 'display:block;width:94ch';
    e.parentElement.append(probe);
    const most = probe.getBoundingClientRect().width;
    probe.remove();
    return [e.getBoundingClientRect().width, most];
  });
  expect(width).toBeCloseTo(most, 0);
  const shell = form.locator('..');
  await expect(shell).toHaveCSS('font-size', '12.5px');
  await expect(shell).toHaveCSS('font-family', /^"?Geist(?! Mono)/);
});

test('676-37 (787) a quote is Ink in the chat and in the body of the details', async ({ page, board }) => {
  await openPlaces(page, board);
  const ink = String(await token(page, '--fg'));
  await details(page, '917');
  await page.getByRole('tab', { name: /^Conversation/ }).click();
  await expect.soft(page.getByRole('dialog').locator('blockquote p'), 'body').toHaveCSS('color', ink);
  await page.keyboard.press('Escape');
  await area(page, 'Coordinator');
  await expect.soft(page.locator('#coordinator-log blockquote p'), 'chat').toHaveCSS('color', ink);
});

const humanAndWorking = (b: Board): Board => ({
  ...b,
  columns: {
    ...b.columns,
    running: [card('940', { state: 'works', step: 'implement', sessionId: 'S1', go: true, stop: { reason: null } })],
    human: [card(null, { title: 'my shell', state: 'works', step: null, sessionId: 'H1', go: true })],
  },
});

test('676-38 (535) a Go act and a confirmed Stop show a busy button', async ({ page, board }) => {
  test.slow();
  await unanswered(page, '**/api/go');
  await open(page, board, view('works'));
  await area(page, 'Coordinator');
  const go = page.locator('#coordinator-go');
  await go.click();
  expect.soft(await busyLook(page, go), 'Coordinator Go').toBe(BUSY);
  await expect.soft(go).toHaveText('Focusing');

  await fresh(page);
  await open(page, board, view('turn-ended'), {}, humanAndWorking);
  await agents(page);
  const pill = page.locator('.human-go');
  await pill.click();
  expect.soft(await busyLook(page, pill), 'human session Go').toBe(BUSY);

  await fresh(page);
  await unanswered(page, '**/api/stop');
  await open(page, board, view('turn-ended'), {}, humanAndWorking);
  await agents(page);
  await cardOf(page, '940').focus();
  await page.keyboard.press('Space');
  const stop = page.getByRole('button', { name: 'Stop the implement session of #940' });
  await stop.click();
  await page.getByRole('button', { name: 'Stop session' }).click();
  expect.soft(await busyLook(page, stop), 'Stop').toBe(BUSY);
});

test('676-39 (898) the Status tab of an issue with no card shows a failed read', async ({ page, board }) => {
  await open(page, board);
  await page.unroute('**/api/issue*');
  await page.route('**/api/issue*', (r) => r.fulfill({ status: 502, json: { error: 'boom' } }));
  await page.goto('about:blank');
  await page.goto(`${board}#issue=a000999&tab=status`);
  const line = page.getByRole('dialog').getByRole('tabpanel').getByRole('status');
  await expect(line).toHaveText('Cannot read the issue: boom');
  expect(await css(line, 'font-size', 'border-top-left-radius', 'border-top-width')).toBe('12px 8px 1px');
});

test('676-44 (898) the Status tab of an issue with no card keeps the old read and says so', async ({ page, board }) => {
  await open(page, board);
  await page.goto('about:blank');
  await page.goto(`${board}#issue=a000999&tab=status`);
  const dialog = page.getByRole('dialog');
  const panel = dialog.getByRole('tabpanel', { name: 'Status' });
  await expect(panel).toContainText('This issue has no card on the board.');
  await page.unroute('**/api/issue*');
  await page.route('**/api/issue*', (r) => r.fulfill({ status: 502, json: { error: 'boom' } }));
  await page.getByRole('tab', { name: 'Conversation' }).click();
  await expect(dialog.getByRole('tabpanel', { name: 'Conversation' })).toContainText('boom');
  await page.getByRole('tab', { name: 'Status' }).click();
  await expect(panel).toContainText('This issue has no card on the board.');
  await expect(panel.getByRole('status')).toHaveText('Cannot read the issue: boom. This is the last good read.');
});

test('676-40 (899) the Status tab of an issue with no card shows that the read runs', async ({ page, board }) => {
  await open(page, board);
  await page.unroute('**/api/issue*');
  await unanswered(page, '**/api/issue*');
  await page.goto('about:blank');
  await page.goto(`${board}#issue=a000999&tab=status`);
  const line = page.getByRole('dialog').getByText('Reading the issue', { exact: true });
  await expect(line).toBeVisible();
  expect(await css(line, 'font-size', 'color')).toBe(`13px ${await token(page, '--fg3')}`);
});

test('676-41 (899) the Coordinator shows that the first read of the conversation runs', async ({ page, board }) => {
  await open(page, board, view('turn-ended'));
  await page.unroute('**/api/coordinator*');
  await unanswered(page, '**/api/coordinator*');
  await page.reload();
  await area(page, 'Coordinator');
  const line = page.locator('#coordinator').getByText('Reading the conversation', { exact: true });
  await expect(line).toBeVisible();
  expect(await css(line, 'font-size', 'color')).toBe(`13px ${await token(page, '--fg3')}`);
  await expect(page.locator('#coordinator-empty')).toHaveCount(0);
});

test('676-42 (919) Go to the end changes its hover fill in 0.15s', async ({ page, board }) => {
  await openPlaces(page, board);
  const end = await toEnd(page);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(250);
  await end.evaluate((e) => {
    e.addEventListener('transitionrun', (event: { propertyName: string }) => {
      e.dataset.ran = `${e.dataset.ran ?? ''} ${event.propertyName}`;
    });
  });
  await end.hover();
  await expect.poll(() => end.getAttribute('data-ran')).toContain('background-color');
  expect(await css(end, 'background-image')).toBe('none');
});

test('676-43 (955) below a pane width of 780px the strip of human sessions is 16px above the columns', async ({
  page,
  board,
}) => {
  await openPlaces(page, board);
  await agents(page);
  await page.locator('#pane').evaluate((e) => {
    e.style.maxWidth = '700px';
  });
  const gap = () =>
    page.locator('#human').evaluate((e) => {
      const columns = e.ownerDocument.querySelector('#columns');
      return Math.round(columns.getBoundingClientRect().top - e.getBoundingClientRect().bottom);
    });
  await expect(page.locator('#human')).toBeVisible();
  expect.soft(await gap(), 'Agents').toBe(16);
  await page.locator('#tab-pipeline').click();
  await expect(page.locator('#human')).toBeVisible();
  expect.soft(await gap(), 'Pipeline').toBe(16);
});

test('676-45 (944) a failed value of Auto mode is amber', async ({ page, board }) => {
  await open(page, board);
  await area(page, 'Control');
  const value = page.locator('#ctl-auto-mode-label + span');
  await expect(value).toHaveCSS('color', String(await token(page, '--fg3')));
  await page.route('**/api/board*', (r) => r.abort());
  const failed = page.locator('#ctl-auto').getByText('The board server does not answer', { exact: true });
  await expect(failed).toBeVisible({ timeout: 15_000 });
  await expect(failed).toHaveCSS('color', String(await token(page, '--amber')));
});

const CORNER = 'border-top-left-radius';
const ringCorner = async (page: Page, place: Locator) => {
  await page.keyboard.press('Shift');
  await place.first().focus();
  return css(place, CORNER, 'outline-style');
};
const titleRing = '[class~="group/title"] > span';

test('676-46 (515) a title ring, the head commit button, and a drag handle have 8px corners', async ({
  page,
  board,
}) => {
  await openPlaces(page, board);
  expect.soft(await css(page.locator(`#area-home li[data-number="917"] ${titleRing}`), CORNER), 'row').toBe('8px');
  await details(page, '917');
  const head = page.getByRole('button', { name: /^Copy the full head SHA/ }).filter({ visible: true });
  expect.soft(await css(head, CORNER), 'head commit').toBe('8px');
  await page.keyboard.press('Escape');
  await agents(page);
  expect.soft(await css(cardOf(page, '904').locator(titleRing), CORNER), 'card').toBe('8px');
  await area(page, 'Control');
  expect.soft(await css(page.locator('[data-handle]').filter({ visible: true }), CORNER), 'handle').toBe('8px');
});

test('676-47 (515) the focus ring of a control with no box has 8px corners', async ({ page, board }) => {
  await openPlaces(page, board);
  await area(page, 'Control');
  const shortcuts = page.getByRole('button', { name: /^All shortcuts/ });
  expect.soft(await ringCorner(page, shortcuts), 'All shortcuts').toBe('8px solid');
  await area(page, 'Board');
  await page.getByRole('tab', { name: /^Queue/ }).click();
  const adds = page.getByRole('button', { name: /^Add from the board/ });
  expect.soft(await ringCorner(page, adds), 'Add from the board').toBe('8px solid');
  await area(page, 'Coordinator');
  const log = page.locator('#coordinator-log');
  expect.soft(await ringCorner(page, log.getByRole('link', { name: 'a link' })), 'chat link').toBe('8px solid');
  expect.soft(await ringCorner(page, log.locator('button[aria-expanded]')), 'step trigger').toBe('8px solid');
});

test('676-48 (515) a menu row and a row of the domain filter have 7px corners', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  await page.locator('#tp-board .card [aria-haspopup=menu]').first().click();
  expect.soft(await css(page.getByRole('menuitem'), CORNER), 'menu row').toBe('7px');
  await page.keyboard.press('Escape');
  await page.locator('#domain-trigger').click();
  const row = page.getByRole('group', { name: 'Filter by domain' }).locator('label');
  expect.soft(await css(row, CORNER), 'domain row').toBe('7px');
});

test('676-49 (879) a quota wait press with no answer names the press above the server line', async ({
  page,
  board,
}) => {
  await open(page, board, view('turn-ended'), {}, waits);
  await page.route('**/api/run', (r) => r.abort());
  await area(page, 'Control');
  await page.locator('[data-wait="w1"]').click();
  const notices = page.getByRole('region', { name: 'Notifications', exact: true });
  await expect(notices.locator('strong')).toHaveText('Try again failed');
  await expect(notices).toContainText('The board server does not answer');
  await expect(notices).toContainText('celetis daemon start');
  await page.waitForTimeout(300);
  await expect(page.locator('#agent-picker p').filter({ hasText: 'Try again of' })).toHaveCount(0);
});

test('676-50 (886) a queue press with no answer in time asks for a check of the saved queue', async ({
  page,
  board,
}) => {
  await page.addInitScript(`{
    const after = AbortSignal.timeout.bind(AbortSignal);
    AbortSignal.timeout = (ms) => after(ms === 150000 ? 200 : ms);
  }`);
  await page.route('**/api/queue', (r) => (r.request().method() === 'POST' ? undefined : r.fallback()));
  await openAdd(page, board);
  await page.getByRole('button', { name: 'Add #931 to queue' }).click();
  const notices = page.getByRole('region', { name: 'Notifications', exact: true });
  await expect(notices.locator('strong')).toHaveText('Queue action needs a refresh');
  await expect(notices).toContainText('No answer came in time. Check the saved queue before another attempt.');
  await expect(notices).not.toContainText('Signal timed out');
});

test('676-51 (332) the titles of the epic group row and of a human session button have the line of a label', async ({
  page,
  board,
}) => {
  await openPlaces(page, board);
  await agents(page);
  const row = page.locator('#tp-board .epic-row').first();
  expect({
    epic: await css(row.locator('span.truncate'), 'line-height'),
    number: await css(row.getByText(/^#\d+$/), 'line-height'),
    human: await css(page.locator('.human-pill').getByText('A human session').first(), 'line-height'),
  }).toEqual({ epic: '13px', number: '12px', human: '13px' });
});

test('676-52 (593) the dot of a human session whose ended turn is seen is Ink Muted', async ({ page, board }) => {
  await openPlaces(page, board);
  await agents(page);
  const pill = page.locator('.human-pill').filter({ hasText: 'A human session' });
  await pill.locator('button').first().click();
  await page.keyboard.press('Escape');
  await expect(pill).toContainText('turn ended');
  await expect(pill).not.toHaveAttribute('data-your-turn');
  await expect(pill.locator('button > i')).toHaveCSS('background-color', String(await token(page, '--fg2')));
});

test('676-53 (928) the toast of a Go that finds no agent names Herdr', async ({ page, board }) => {
  await open(page, board, view('turn-ended'), {}, humanAndWorking);
  await agents(page);
  await page.locator('.human-go').click();
  await expect(page.getByRole('region', { name: 'Notifications', exact: true })).toContainText(
    'no Herdr agent of this repository has that id',
  );
});
