import { describe, expect, test } from 'bun:test';
import { type RunRow, unprovedStopAct } from '../lib/daemon/types.ts';
import { bunArgs } from '../lib/process/process.ts';
import type { Terminal } from '../lib/terminal/types.ts';
import { useGrammar } from '../lib/tracker/grammar.ts';
import type { IssueKey } from '../lib/tracker/key.ts';
import { agentCause, place, sessionsOf } from './place.ts';
import type { Card, IssueRow, Session } from './types.ts';

const sessionsOfForeground = (foreground: string[]) =>
  sessionsOf(
    [
      {
        id: 't1',
        host: 'claude',
        status: 'idle',
        kind: null,
        statusMs: 0,
        turn: 0,
        labels: {},
        cwd: '/repo',
        foreground,
        tab: null,
      } as Terminal,
    ],
    () => true,
    new Set(),
  );

test('an independent tab of an older engine version is a session', () => {
  expect(sessionsOfForeground(['bun', ...bunArgs('/old/engine/intake.ts', [])])).toHaveLength(1);
});

test('a launcher command of an older engine version is one session', () => {
  expect(sessionsOfForeground(['bun', ...bunArgs('/old/engine/celetis', ['intake'])])).toHaveLength(1);
  expect(
    sessionsOfForeground(['bun', ...bunArgs('/old/engine/celetis', ['--agent', 'claude', 'intake'])]),
  ).toHaveLength(1);
});

test('a tab outside an engine folder or of another command is not a session', () => {
  expect(sessionsOfForeground(['bun', ...bunArgs('/old/tools/intake.ts', [])])).toHaveLength(0);
  expect(sessionsOfForeground(['bun', ...bunArgs('/old/engine/daemon.ts', [])])).toHaveLength(0);
  expect(sessionsOfForeground(['bun', ...bunArgs('/old/tools/celetis', ['intake'])])).toHaveLength(0);
});
const NOW = 1_000_000;
const failure = { cause: 'provider-fault', detail: 'd', error: null, retry: null, attempt: 'a' } as const;

const cardOf = (live: Partial<Session>, row: Partial<RunRow> = {}) => {
  const session: Session = {
    sessionId: 't',
    agent: 'claude',
    status: 'idle',
    kind: null,
    statusMs: 0,
    turn: 1,
    stepEnd: null,
    issue: '7' as IssueKey,
    step: 'implement',
    label: '#7 implement',
    cwd: '/',
    since: new Date(0).toISOString(),
    ...live,
  };
  const run = { issue: '7', terminal: 't', state: 'running', host: 'claude', failure, ...row } as RunRow;
  const { columns } = place({ sessions: [session], board: null, noRun: null, launches: {}, runs: [run], now: NOW });
  const [column, cards] = Object.entries(columns).find(([, list]) => list.length > 0) ?? ['none', []];
  return { column, state: cards[0]?.state, waitFor: cards[0]?.waitFor, failure: cards[0]?.failure };
};

describe('a card of a session whose run row has a failure', () => {
  test.each<[string, Partial<Session>, string, string]>([
    ['working', { status: 'working' }, 'running', 'works'],
    ['permission dialog', { status: 'blocked', kind: 'permission' }, 'needs', 'waits'],
    ['question dialog', { status: 'blocked', kind: 'question' }, 'needs', 'waits'],
    ['turn ended 14999 ms ago', { statusMs: NOW - 14_999 }, 'running', 'works'],
    ['done 14999 ms ago', { status: 'done', statusMs: NOW - 14_999 }, 'running', 'works'],
    ['step check within the quiet time', { statusMs: NOW - 1, stepEnd: 'checking' }, 'running', 'checks-step'],
  ])('ignores the failure: %s', (_, live, column, state) => {
    expect(cardOf(live)).toMatchObject({ column, state, failure: undefined });
  });

  test.each<[string, Partial<Session>]>([
    ['error', { status: 'error', statusMs: NOW }],
    ['refused sign-in', { status: 'blocked', kind: 'auth', statusMs: NOW }],
    ['unknown dialog', { status: 'blocked', kind: null, statusMs: NOW }],
    ['idle for 15000 ms', { statusMs: NOW - 15_000 }],
    ['done for 15000 ms', { status: 'done', statusMs: NOW - 15_000 }],
    ['idle with no known time', { statusMs: null }],
  ])('shows Failed: %s', (_, live) => {
    expect(cardOf(live)).toMatchObject({
      column: 'needs',
      state: 'failed',
      failure: { cause: 'provider-fault', summary: 'The model provider stopped the session.' },
    });
  });

  test('a waiting retry shows its time on a stopped card only', () => {
    const row = { failure: { ...failure, retry: { index: 1, at: NOW + 60_000 } } } as Partial<RunRow>;
    expect(cardOf({ status: 'error' }, row).failure).toMatchObject({ retry: { index: 1 }, actions: [] });
    expect(cardOf({ status: 'working' }, row).failure).toBeUndefined();
  });

  test('a stopping row stays stopping', () => {
    expect(cardOf({ status: 'error' }, { state: 'stopping' })).toMatchObject({ state: 'stopping', failure: undefined });
  });
});

test.each<[IssueRow['state'], Partial<IssueRow>, Card['actKind']]>([
  ['stuck', { act: 'resume it', actKind: 'resume' }, 'resume'],
  ['aside', { act: 'resume it', actKind: 'resume' }, 'resume'],
  ['dirty', { path: '/w' }, 'path'],
  ['ready', { act: null, actKind: null }, null],
])('the card of a %s row has the act kind %s', (state, patch, actKind) => {
  const issue = { number: '7' as IssueKey, title: 't', step: 'implement', failure: null, ...patch, state } as IssueRow;
  const { columns } = place({
    sessions: [],
    board: { flow: { lanes: [], stages: [] } as never, issues: [issue] },
    noRun: null,
    launches: {},
  });
  expect(Object.values(columns).flat()[0]?.actKind).toBe(actKind);
});

test('the warning of an unproved stop says where to run its commands', () => {
  const issue = {
    number: '7' as IssueKey,
    title: 't',
    step: 'implement',
    failure: null,
    state: 'starting',
  } as IssueRow;
  const reason = `#7: stopped by the maintainer. ${unprovedStopAct}`;
  const run = { issue: '7', state: 'ended', outcome: { kind: 'stopped', code: 0, reason } } as unknown as RunRow;
  const { columns } = place({
    sessions: [],
    board: { flow: { lanes: [], stages: [] } as never, issues: [issue] },
    noRun: null,
    launches: {},
    runs: [run],
  });
  expect(Object.values(columns).flat()[0]?.warning).toBe(
    `${reason} Run both commands in a terminal, in the main checkout.`,
  );
});

test('the board shows the Try again line of a daemon that could not be read', () => {
  useGrammar('github');
  const line = 'recovery: the daemon of the run of #7 could not be read; press Try again';
  const moved = 'recovery: #7 waits with another wait ID; refresh, then use its Try again';
  expect(agentCause(new Error(moved))).toBe(moved);
  expect(agentCause(new Error(line))).toBe(line);
  expect(agentCause(new Error(`${line} now`))).toBe(
    'local agent state could not be read or changed; check it in a terminal',
  );
});
