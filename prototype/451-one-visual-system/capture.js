async (page) => {
  const args = __ARGS__;
  const { url, size, only, out } = args;
  const [width, height] = size.split('x').map(Number);
  const isPhone = width < 720;
  const ctx = page.context();
  const tab = await ctx.newPage();
  await tab.setViewportSize({ width, height });
  await tab.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  let filled = false;
  const now = () => Date.now();
  const iso = (minutes) => new Date(now() - minutes * 60000).toISOString();
  const SCREEN = [
    '⏺ I read the spec and the two screens that the change touches.',
    '⏺ Update(engine/board/page/app/control.tsx)',
    '  ⎿  Updated control.tsx with 12 additions and 8 removals',
    '⏺ The unit tests pass. I check the result in the browser now.',
    '✢ Checking the result… (2m 14s)',
  ];
  const need = (base, patch) => ({ ...base, hold: true, run: false, resume: false, ...patch });
  const queueOf = (numbers) => ({
    record: {
      schema: 5, id: '11111111-1111-4111-8111-111111111111', revision: 1, choice: { kind: 'default' }, numbers,
      entries: [{
        number: numbers[0], state: 'running', activeHost: 'claude', waitId: null,
        current: { kind: 'run', step: 'specify', lane: 'feature', state: 'unspecified' },
        last: null, reason: null, act: null, request: null, launch: null,
      }],
    },
    error: null,
    actions: { add: true, edit: true },
    items: numbers.map((number) => ({
      number, owner: null, next: { kind: 'run', step: 'specify', lane: 'feature', state: 'unspecified' },
      error: null, actions: { continue: false, retry: false },
    })),
  });
  const fixBoard = (board) => {
    const running = board.columns.running.map((card) => ({ ...card, screen: SCREEN, cwd: '.claude/worktrees/451-example' }));
    const columns = { ...board.columns, running, human: [] };
    if (!filled) return { ...board, columns };
    const [a, b, c, ...idle] = columns.idle;
    columns.needs = [
      need(a, { state: 'waits', waitFor: 'dialog', agent: 'claude', sessionId: 'example-1', step: 'implement', go: true, since: iso(12), screen: ['Which token holds the panel border?', '❯ 1. --line', '  2. --line-strong'], cwd: '.claude/worktrees/example', act: null, reason: null, rowHold: null }),
      need(b, { state: 'failed', step: 'verify', since: iso(47), act: null, reason: 'The verify gate failed', rowHold: null, resume: true }),
      need(c, { state: 'blocked', reason: 'waits for your approval of the spec', since: iso(180), assist: true, rowHold: null }),
    ];
    columns.idle = idle;
    return { ...board, columns, queue: queueOf(idle.filter((card) => card.run && card.step).slice(0, 4).map((card) => card.number)) };
  };
  const CHAT = [
    { kind: 'you', id: 'e1', at: iso(9), text: 'Which issues can start today?' },
    { kind: 'steps', id: 'e2', calls: [
      { id: 'c1', tool: 'Bash', summary: 'celetis next-step --all', input: { text: 'celetis next-step --all', cut: 0 }, result: { text: '3 issues can run', cut: 0 }, state: 'done', startedAt: iso(9), endedAt: iso(8) },
      { id: 'c2', tool: 'Read', summary: 'docs/issue-tracker.md', input: { text: 'docs/issue-tracker.md', cut: 0 }, result: { text: 'The labels and the state of an issue', cut: 0 }, state: 'done', startedAt: iso(8), endedAt: iso(8) },
    ] },
    { kind: 'agent', id: 'e3', at: iso(7), blocks: [
      { k: 'p', c: ['Three issues can start today. Each has a written spec and no open blocker:'] },
      { k: 'list', ordered: false, start: null, items: [
        [{ k: 'p', c: [{ k: 'strong', c: ['The queue'] }, ' needs one step, and it touches no shared file.'] }],
        [{ k: 'p', c: [{ k: 'strong', c: ['The history'] }, ' waits for a free slot.'] }],
        [{ k: 'p', c: [{ k: 'strong', c: ['The settings'] }, ' need your approval first.'] }],
      ] },
      { k: 'p', c: ['I can add the first two to the queue. Do you want that?'] },
    ] },
    { kind: 'you', id: 'e4', at: iso(5), text: 'Yes. Add the first two.' },
    { kind: 'agent', id: 'e5', at: iso(4), blocks: [{ k: 'p', c: ['Both issues are in the queue. The first one starts when a slot is free.'] }] },
  ];
  const VIEW = { state: 'turn-ended', kind: null, host: 'claude', since: iso(4), turn: 2, actions: ['say', 'end', 'go'], keys: [], sessionId: 'example-chat', readAt: iso(0), error: null };
  await tab.route('**/api/board*', async (route) => {
    const response = await route.fetch();
    const board = fixBoard(await response.json());
    if (filled) board.coordinator = VIEW;
    await route.fulfill({ response, json: board });
  });
  await tab.route('**/api/coordinator*', async (route) => {
    if (!filled) return route.continue();
    await route.fulfill({ json: { view: VIEW, chat: { session: 'example-chat', revision: 'r1', entries: CHAT }, dialog: null, readAt: iso(0), error: null } });
  });
  await tab.route('**/api/update*', async (route) => {
    const response = await route.fetch();
    const text = (await response.text()).replace(/\/Users\/[^,"]*?celetis/g, '/path/to/celetis');
    await route.fulfill({ response, body: text });
  });
  const errors = [];
  tab.on('pageerror', (error) => errors.push(String(error).slice(0, 200)));
  tab.on('console', (line) => line.type() === 'error' && errors.push(line.text().slice(0, 200)));
  const open = async (area, view = 'agents', hash = '') => {
    await tab.goto('about:blank');
    await tab.goto(url, { waitUntil: 'domcontentloaded' });
    await tab.evaluate(([a, t]) => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('celetis:area', a);
      localStorage.setItem('celetis:tab', t);
    }, [area, view]);
    await tab.goto('about:blank');
    await tab.goto(url + hash);
    await tab.waitForSelector('#columns[aria-busy="false"], #area-home section, #queue, #area-control, #area-throughput, #coordinator', { state: 'attached' });
    await tab.evaluate(() => { document.querySelector('.proto-picker').style.display = 'none'; });
    await tab.waitForTimeout(900);
  };
  const card = '#columns .col-running .card[data-key]';
  const KEYS = {
    'home-rest': () => open('home'),
    'home-max-popover': async () => { await open('home'); await tab.getByRole('button', { name: /^Max / }).click(); },
    'board-agents-rest': () => open('board'),
    'board-agents-filled': () => open('board'),
    'board-agents-card-menu': async () => { await open('board'); await tab.locator(card).first().focus(); await tab.keyboard.press('m'); },
    'board-agents-details-status': async () => { await open('board', 'agents', '#issue=451&tab=status'); await tab.waitForSelector('#panel'); },
    'board-agents-details-conversation': async () => { await open('board', 'agents', '#issue=451&tab=conversation'); await tab.waitForSelector('#panel'); await tab.getByText('Loading the issue…', { exact: true }).waitFor({ state: 'hidden', timeout: 30000 }); },
    'board-agents-domain-menu': async () => { await open('board'); await tab.click('#domain-trigger'); },
    'board-agents-filtered': async () => { await open('board'); await tab.click('#domain-trigger'); await tab.locator('fieldset input').nth(1).check(); await tab.keyboard.press('Escape'); },
    'board-agents-stop-dialog': async () => { await open('board'); await tab.locator(card).first().focus(); await tab.keyboard.press('s'); },
    'board-pipeline-rest': () => open('board', 'pipeline'),
    'board-queue-rest': () => open('board', 'queue'),
    'board-queue-filled': () => open('board', 'queue'),
    'board-history-rest': () => open('board', 'history'),
    'coordinator-rest': () => open('coordinator'),
    'coordinator-filled': () => open('coordinator'),
    'control-rest': () => open('control'),
    'control-agent-menu': async () => { await open('control'); await tab.locator('#ctl-agents button').first().click(); },
    'control-update-dialog': async () => { await open('control'); await tab.click('#update-open'); },
    'throughput-rest': () => open('throughput'),
    'shell-search': async () => { await open('home'); await tab.click('#find'); },
    'shell-shortcuts': async () => { await open('home'); await tab.keyboard.press('?'); },
    'board-pipeline-stage': async () => { await open('board', 'pipeline'); await tab.getByRole('tab', { name: /^Not in a step/ }).click(); },
  };
  const facts = {};
  try {
    for (const [key, go] of Object.entries(KEYS)) {
      if (only && !only.includes(key)) continue;
      if (key === 'board-pipeline-stage' && !isPhone) continue;
      filled = key.endsWith('-filled');
      try {
        await go();
        await tab.waitForTimeout(400);
        await tab.screenshot({ path: out + '/1-' + key + '-' + size + '.png' });
        facts[key] = await tab.evaluate(() => {
          const box = (s) => { const n = document.querySelector(s); if (!n || !n.checkVisibility()) return null; const r = n.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); };
          const small = [...document.querySelectorAll('button,a,input,[role=tab],summary')].filter((n) => n.checkVisibility()).map((n) => { const r = n.getBoundingClientRect(); return [n.id || n.getAttribute('aria-label') || n.textContent.trim().slice(0, 24), Math.round(r.width), Math.round(r.height), r]; }).filter(([, w, h, r]) => (w < 24 || h < 24 || (innerWidth < 720 && (w < 44 || h < 44))) && r.top >= 0 && r.top < innerHeight && w > 1).map(([n, w, h]) => n + ' ' + w + 'x' + h);
          return {
            sx: document.documentElement.scrollWidth - innerWidth,
            side: box('#side'), bar: box('#bar'), work: box('#work'),
            head: box('#work .screen:not([hidden]) > .screen-head') ?? [...document.querySelectorAll('.screen-head')].filter((n) => n.checkVisibility()).map((n) => { const r = n.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); }).join('|'), title: [...document.querySelectorAll('#work h2')].filter((n) => n.checkVisibility()).slice(0, 3).map((n) => { const r = n.getBoundingClientRect(); return n.textContent.trim().slice(0, 20) + '@' + Math.round(r.x) + ',' + Math.round(r.y) + ' ' + getComputedStyle(n).fontSize; }).join(' | '),
            small: [...new Set(small)].slice(0, 12),
          };
        });
      } catch (error) {
        facts[key] = 'ERROR ' + String(error.message).slice(0, 300);
      }
    }
  } finally {
    await tab.close();
  }
  return JSON.stringify({ ...facts, errors: [...new Set(errors)] });
}