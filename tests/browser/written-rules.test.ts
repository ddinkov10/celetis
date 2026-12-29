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
const STEPS = ['normal', '0px', '2px', '4px', '6px', '8px', '10px', '12px', '14px', '16px', '24px'];

const breaksOf = (page: Page, state: string) =>
  page.locator('body').evaluate(
    (body, { state, signals, steps }) => {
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
      const found: string[] = [];
      const root =
        [...d.querySelectorAll('[role="dialog"]')].find(
          (e) => e.getBoundingClientRect().width > 0 && e.checkVisibility({ visibilityProperty: true }),
        ) ?? d.body;
      for (const e of [root, ...root.querySelectorAll('*')]) {
        if (!(e instanceof view.HTMLElement) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
          continue;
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
      return found;
    },
    { state, signals: SIGNALS, steps: STEPS },
  );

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
