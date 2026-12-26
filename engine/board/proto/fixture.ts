// Example data of the prototype of #577: a data document with the shapes of engine/board/types.ts.

import type { IssueKey } from '../../lib/tracker/key.ts';
import { lanes } from '../../lib/workflow/workflow.ts';
import type { Board, Card, Flow } from '../types.ts';

const port = Number(process.argv[2] ?? 0);
let phase = 'after';
const at = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const start = Date.now();
const fixed = (minutes: number) => new Date(start - minutes * 60_000).toISOString();
const steps = Object.fromEntries(Object.entries(lanes).map(([lane, { steps }]) => [lane, [...steps]]));
const gates = {
  triage: { triage: 'auto' },
  feature: { specify: 'me', plan: 'auto', implement: 'auto', verify: 'auto' },
  bug: { bug: 'auto', plan: 'auto', implement: 'auto', verify: 'auto' },
  chore: { chore: 'auto' },
  hotfix: { hotfix: 'me' },
};
const flow = {
  lanes: steps,
  stages: [
    { name: 'Design', steps: ['triage', 'specify', 'bug'] },
    { name: 'Plan', steps: ['plan'] },
    { name: 'Build', steps: ['implement', 'chore', 'hotfix'] },
    { name: 'Verify', steps: ['verify'] },
  ],
  gates,
  steps: Object.fromEntries(
    [...new Set(['triage', ...Object.values(steps).flat()])].map((step) => [step, { agent: null }]),
  ),
  levels: ['low', 'medium', 'high', 'xhigh', 'max'],
} as unknown as Flow;
const card = (number: string, title: string, patch: Partial<Card>): Card => ({
  sessionId: null,
  number: number as IssueKey,
  title,
  url: `https://github.com/ddinkov10/celetis/issues/${number}`,
  domains: ['board'],
  type: 'feature',
  agent: null,
  step: null,
  gate: null,
  state: null,
  since: fixed(200),
  createdAt: fixed(9000),
  comments: 3,
  act: null,
  reason: null,
  urgent: false,
  assist: false,
  epicWait: null,
  run: false,
  resume: false,
  go: false,
  aside: false,
  epic: null,
  pr: null,
  rowHold: null,
  ...patch,
});
const pair = (level: string, by: string | null) =>
  ({
    model: 'opus',
    level,
    source: { model: by ? 'decided' : 'default', level: by ? 'decided' : 'default' },
    decision: by ? { by, reason: 'The change touches one screen and its tests.' } : null,
  }) as unknown as Card['effort'];
const session = (id: string, patch: Partial<Card>): Partial<Card> => ({
  sessionId: id,
  agent: 'claude',
  go: true,
  stop: { reason: null },
  cwd: '/Users/me/project/.claude/worktrees/546-the-board-puts-first',
  ...patch,
});
const T = {
  '21': 'Complete required Codex CLI reliability and acceptance',
  '62': 'The lanes run on a pinned superpowers release, checked by an evaluation suite on both hosts',
  '373': 'Intent: The board shows what each run did and what it cost',
  '376': 'Intent: The maintainer can read and follow a whole issue on the board',
  '546': 'Intent: Home, Coordinator, and Throughput put the important thing first',
  '574': 'Intent: The diagnostics of a live product enter the factory as issues',
  '575': 'Intent: Celetis handles the start of a new product and the wiring of a live one',
  '576': 'Intent: The failed card in Needs you is clear and easy to act on',
  '631': 'Intent: Each shared part of the board has one form on each screen',
};
const deferred = (n: string) =>
  card(n, T[n as keyof typeof T] ?? '', {
    state: 'blocked',
    step: null,
    type: 'feature',
    reason: 'deferred by you',
    act: `Run celetis --agent <host> issue ${n} undefer to bring it back.`,
    assist: true,
    since: fixed(4400),
    rowHold: { place: 'waiting', group: 'deferred', text: 'deferred by you', reason: null, open: [], closed: [] },
  });
const board = (): Board => {
  const isBefore = phase === 'before';
  return {
    noRun: null,
    columns: {
      needs: [
        card('373', T['373'], {
          ...session('s-373', {}),
          state: 'waits',
          waitFor: 'dialog',
          step: 'specify',
          since: fixed(12),
          screen: [
            'Which costs does the board show for a run?',
            '',
            '  1. The tokens of each step',
            '  2. The time of each step',
            '  3. Both',
            '',
            'Enter to select · Esc to cancel',
          ],
        }),
        card('376', T['376'], {
          state: 'blocked',
          reason: 'needs info',
          assist: true,
          act: 'Answer the questions on the issue, then remove the label.',
          since: fixed(1500),
        }),
        card('564', 'A landing that a person does by hand', {
          state: 'blocked',
          reason: 'land by hand',
          assist: true,
          act: "Run celetis --agent <host> land 564 '<subject>' in your own shell, from the main checkout.",
          since: fixed(300),
        }),
      ],
      waiting: [
        deferred('21'),
        deferred('62'),
        card('631', T['631'], {
          state: 'blocked',
          type: 'bug',
          assist: true,
          reason: 'waits for #546',
          since: fixed(700),
          act: 'No act from you now. The card moves to Act now when #546 close. The hold stays until you remove ready-for-human.',
          rowHold: {
            place: 'waiting',
            group: 'blockers:#546',
            text: 'waits for #546',
            reason: 'The two changes edit the same files.',
            open: [{ ref: '#546', title: T['546'] }],
            closed: [],
          },
        }),
      ],
      running: [
        card('546', T['546'], {
          ...session('s-546', {}),
          state: 'works',
          step: isBefore ? 'triage' : 'specify',
          since: fixed(3),
          diff: { files: 4, added: 212, removed: 38 },
          screen: [
            '● Read(DESIGN.md)',
            '  ⎿  Read 412 lines',
            '',
            '● The board has one list for each state. I compare it with two products.',
            '',
            '✻ Thinking… (41s · ↓ 2.1k tokens · esc to interrupt)',
          ],
        }),
      ],
      idle: [
        card('576', T['576'], {
          type: null,
          step: 'triage',
          gate: 'auto',
          run: true,
          effort: pair('medium', null),
          since: fixed(130),
        }),
        card('575', T['575'], {
          step: isBefore ? 'specify' : 'plan',
          gate: 'auto',
          run: true,
          effort: pair('high', 'specify'),
          since: fixed(95),
        }),
        card('574', T['574'], {
          type: 'feature',
          step: 'specify',
          gate: 'me',
          run: true,
          effort: pair('medium', null),
          since: fixed(1300),
        }),
      ],
      human: [],
    },
    history: { trunk: 'main', url: 'https://github.com/ddinkov10/celetis', head: 'a'.repeat(40), entries: [] },
    domains: [],
    flow,
    tracker: 'GitHub',
    grammar: 'github',
    daemon: { pid: 4242, auto: 'on' },
    slots: { working: 1, max: 3, error: null, line: [] },
    agents: {
      claude: { available: true, cause: null },
      codex: { available: true, cause: null },
      opencode: { available: false, cause: 'OpenCode is not installed' },
    },
    registry: {
      claude: { name: 'Claude Code', short: 'Claude' },
      codex: { name: 'Codex', short: 'Codex' },
      opencode: { name: 'OpenCode', short: 'OpenCode' },
    },
    picker: null,
    next: { kind: 'start', host: 'claude' },
    starts: null,
    queue: null,
    terminal: { ok: true, error: null },
    coordinator: {
      state: 'closed',
      kind: null,
      host: null,
      since: null,
      turn: null,
      actions: [],
      keys: [],
      sessionId: null,
      readAt: null,
      error: null,
    },
    source: { readAt: at(0), error: null },
    repo: 'prototype-577',
    trends: {
      live: { needs: [], working: [], readAt: null, error: null },
      delivery: { windows: null, readAt: null, error: null },
    },
    revisions: {},
  } as unknown as Board;
};
const issue = (key: string) => ({
  number: key,
  title: T[key as keyof typeof T] ?? 'An issue',
  url: `https://github.com/ddinkov10/celetis/issues/${key}`,
  state: 'open',
  labels: ['enhancement'],
  body: 'The board shows the work of the project.\n\n- One list for each state.\n- `celetis daemon start` starts the board.\n\n```\nneeds    3\nrunning  1\nidle     3\n```',
  updatedAt: fixed(30),
  closedAt: null,
  items: [],
  images: {},
});
const server = Bun.serve({
  hostname: '127.0.0.1',
  port,
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/phase') {
      phase = url.searchParams.get('to') ?? 'after';
      return new Response(phase);
    }
    if (url.pathname === '/api/board') return Response.json(board());
    if (url.pathname === '/api/issue') return Response.json(issue(url.searchParams.get('key') ?? ''));
    if (url.pathname === '/api/coordinator')
      return Response.json({ view: board().coordinator, chat: null, dialog: null, readAt: null, error: null });
    if (url.pathname === '/api/update')
      return Response.json({
        runtime: { revision: 'a'.repeat(40), instance: 'prototype' },
        update: {
          phase: 'current',
          offer: null,
          target: null,
          stage: null,
          completed: [],
          incomplete: [],
          error: null,
          recovery: null,
        },
      });
    return Response.json({ error: 'the prototype has no such path' }, { status: 404 });
  },
});
console.log(`fixture: http://127.0.0.1:${server.port}`);
