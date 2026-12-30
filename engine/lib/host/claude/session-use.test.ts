import { describe, expect, test } from 'bun:test';
import type { UseWindow } from '../types.ts';
import { type ChildRows, claudeUse } from './session-use.ts';

const sessionId = '00000000-0000-4000-8000-000000000001';
const base = Date.UTC(2026, 0, 1);
const iso = (ms: number) => new Date(base + ms).toISOString();
const window: UseWindow = { main: '/main', sessionId, startedMs: base, endedMs: base + 100_000 };
const resumed: UseWindow = { ...window, startedMs: base + 200_000, endedMs: base + 300_000 };

const common = { parentUuid: null, isSidechain: false, userType: 'external', cwd: '/main', sessionId, version: '0' };
const usage = (input: number) => ({
  input_tokens: input,
  output_tokens: 20,
  cache_read_input_tokens: 30,
  cache_creation_input_tokens: 40,
  service_tier: 'standard',
});
const answer = (ms: number, stop: string, more: object = {}, message: object = {}) => ({
  ...common,
  type: 'assistant',
  timestamp: iso(ms),
  message: {
    id: `message-${ms}`,
    type: 'message',
    role: 'assistant',
    model: 'model',
    content: [{ type: 'text', text: 'text' }],
    stop_reason: stop,
    usage: usage(10),
    ...message,
  },
  ...more,
});
const ask = (ms: number, id: string, message: object = {}) =>
  answer(ms, 'tool_use', {}, { content: [{ type: 'tool_use', id, name: 'AskUserQuestion', input: {} }], ...message });
const user = (ms: number, more: object, content: unknown = 'text') => ({
  ...common,
  type: 'user',
  timestamp: iso(ms),
  message: { role: 'user', content },
  ...more,
});
const human = (ms: number) => user(ms, { origin: { kind: 'human' } });
const attachment = (ms: number) => ({ ...common, type: 'attachment', timestamp: iso(ms) });
const notification = (ms: number) => user(ms, { origin: { kind: 'task-notification' } });
const result = (ms: number, id: string) =>
  user(ms, {}, [{ type: 'tool_result', tool_use_id: id, content: 'text', is_error: false }]);
const cost = (total: number, startTime: number, more: object = {}) => ({
  type: 'cost-state',
  sessionId,
  totalCostUSD: total,
  totalDuration: 1,
  startTime: base + startTime,
  modelUsage: {
    one: {
      inputTokens: total * 100,
      outputTokens: 1,
      cacheReadInputTokens: 2,
      cacheCreationInputTokens: 3,
      costUSD: 1,
    },
    two: { inputTokens: 0, outputTokens: total * 4, cacheReadInputTokens: 0, cacheCreationInputTokens: 0, costUSD: 1 },
  },
  hasUnknownModelCost: false,
  ...more,
});
const spent = (rows: unknown[], at = window) => {
  const use = claudeUse(rows, [], at);
  return { costUsd: use?.costUsd, tokens: use?.tokens };
};
const waits = (rows: unknown[]) =>
  claudeUse(rows, [], window)?.waits?.map(({ from, to }) => [Date.parse(from) - base, Date.parse(to) - base]);
const child = (name: string, rows: unknown[]): ChildRows => ({ name, model: 'model', rows });
const unknown = { costUsd: null, tokens: null };

describe('the cost and the tokens', () => {
  test('a new session with one counter has the cost of its last cost-state', () => {
    const rows = [human(1000), answer(2000, 'end_turn'), cost(1.25, 500), answer(3000, 'end_turn'), cost(4.5, 500)];
    expect(spent(rows)).toEqual({ costUsd: 4.5, tokens: { input: 450, output: 19, cacheRead: 2, cacheWrite: 3 } });
  });

  test('two counters of one attempt add up', () => {
    const rows = [answer(1000, 'end_turn'), cost(2, 500), answer(3000, 'end_turn'), cost(3, 2500)];
    expect(spent(rows)).toEqual({ costUsd: 5, tokens: { input: 500, output: 22, cacheRead: 4, cacheWrite: 6 } });
  });

  test('a resumed session that continues a counter counts its own part', () => {
    const rows = [answer(1000, 'end_turn'), cost(4, 500), answer(201_000, 'end_turn'), cost(7, 500)];
    expect(spent(rows)).toEqual({ costUsd: 4, tokens: { input: 400, output: 17, cacheRead: 2, cacheWrite: 3 } });
    expect(spent(rows, resumed)).toEqual({
      costUsd: 3,
      tokens: { input: 300, output: 12, cacheRead: 0, cacheWrite: 0 },
    });
  });

  test('a resumed session with a new counter subtracts nothing', () => {
    const rows = [answer(1000, 'end_turn'), cost(4, 500), answer(201_000, 'end_turn'), cost(3, 200_000)];
    expect(spent(rows, resumed).costUsd).toBe(3);
  });

  test.each([
    ['no cost-state', [answer(1000, 'end_turn')], window],
    ['an assistant row after the last one', [cost(1, 500), answer(1000, 'end_turn')], window],
    ['a continued counter with no value from before', [answer(201_000, 'end_turn'), cost(7, 500)], resumed],
    [
      'a counter that goes down',
      [answer(1000, 'end_turn'), cost(7, 500), answer(201_000, 'end_turn'), cost(4, 500)],
      resumed,
    ],
    ['a cost-state of an unknown shape', [answer(1000, 'end_turn'), cost(1, 500, { totalCostUSD: '1' })], window],
  ])('the cost and the tokens are null: %s', (_, rows, at) => {
    expect(spent(rows, at)).toEqual(unknown);
  });

  test('an unknown model cost keeps the tokens', () => {
    const rows = [answer(1000, 'end_turn'), cost(1, 500, { hasUnknownModelCost: true })];
    expect(spent(rows)).toEqual({ costUsd: null, tokens: { input: 100, output: 5, cacheRead: 2, cacheWrite: 3 } });
  });
});

describe('a wait', () => {
  test.each([
    ['a human input after 15,000 ms', [answer(1000, 'end_turn'), human(16_000)], [[1000, 16_000]]],
    ['a human input after 14,999 ms', [answer(1000, 'end_turn'), human(15_999)], []],
    ['a task notification', [answer(1000, 'end_turn'), notification(50_000), answer(51_000, 'tool_use')], []],
    ['a user row with no origin', [answer(1000, 'end_turn'), user(50_000, {}), answer(51_000, 'tool_use')], []],
    ['an API failure', [answer(1000, 'stop_sequence', { isApiErrorMessage: true }), human(50_000)], []],
    ['no later input', [answer(1000, 'end_turn')], [[1000, 100_000]]],
    ['a later input after the window', [answer(1000, 'end_turn'), human(150_000)], [[1000, 100_000]]],
    ['a running tool', [answer(1000, 'tool_use'), result(50_000, 'tool')], []],
    [
      'the last row of an answer in two rows',
      [answer(1000, 'end_turn', {}, { id: 'a' }), answer(3000, 'end_turn', {}, { id: 'a' }), human(50_000)],
      [[3000, 50_000]],
    ],
    ['a sidechain row', [answer(1000, 'end_turn', { isSidechain: true }), human(50_000)], []],
    ['a question', [ask(1000, 'q'), result(50_000, 'q'), answer(51_000, 'tool_use')], [[1000, 50_000]]],
    [
      'a question beside another tool',
      [
        ask(1000, 'q', { id: 'a' }),
        answer(1001, 'tool_use', {}, { id: 'a' }),
        result(2000, 'tool'),
        result(50_000, 'q'),
      ],
      [[1000, 50_000]],
    ],
    ['a question with no answer', [ask(1000, 'q')], [[1000, 100_000]]],
    ['a question that later work passes', [ask(1000, 'q'), answer(50_000, 'tool_use')], []],
    [
      'two waits',
      [answer(1000, 'end_turn'), human(20_000), answer(30_000, 'end_turn'), human(60_000)],
      [
        [1000, 20_000],
        [30_000, 60_000],
      ],
    ],
    [
      'an answer with a time before the input',
      [answer(1000, 'end_turn'), human(20_000), answer(19_900, 'end_turn')],
      [
        [1000, 20_000],
        [20_000, 100_000],
      ],
    ],
  ])('%s', (_, rows, expected) => {
    expect(waits(rows)).toEqual(expected);
  });
});

describe('the children', () => {
  test('a child counts one answer one time', () => {
    const rows = [
      user(1000, { isSidechain: true }),
      answer(2000, 'tool_use', { isSidechain: true }, { id: 'a', usage: usage(5) }),
      answer(3000, 'tool_use', { isSidechain: true }, { id: 'a' }),
    ];
    expect(claudeUse([human(0)], [child('review', rows)], window)?.children).toEqual([
      { name: 'review', model: 'model', startedAt: iso(1000), endedAt: iso(3000), tokens: 100 },
    ]);
  });

  test('a child that starts with an attachment row starts at its first message', () => {
    const rows = [attachment(1000), user(5000, { isSidechain: true }), answer(6000, 'end_turn', { isSidechain: true })];
    expect(claudeUse([human(0)], [child('review', rows)], window)?.children).toEqual([
      { name: 'review', model: 'model', startedAt: iso(5000), endedAt: iso(6000), tokens: 100 },
    ]);
  });

  test('a child with only an attachment row in the window is not listed', () => {
    expect(claudeUse([human(0)], [child('review', [attachment(1000)])], window)?.children).toEqual([]);
  });

  test('a child of the first part is not in the resumed part', () => {
    const rows = [human(0), human(201_000)];
    const children = [child('first', [answer(1000, 'end_turn')]), child('second', [answer(202_000, 'end_turn')])];
    expect(claudeUse(rows, children, window)?.children?.map(({ name }) => name)).toEqual(['first']);
    expect(claudeUse(rows, children, resumed)?.children?.map(({ name }) => name)).toEqual(['second']);
  });

  test('the order is by start, then by name', () => {
    const children = [
      child('c', [answer(1000, 'end_turn')]),
      child('b', [answer(2000, 'end_turn')]),
      child('a', [answer(2000, 'end_turn')]),
    ];
    expect(claudeUse([human(0)], children, window)?.children?.map(({ name }) => name)).toEqual(['c', 'a', 'b']);
  });

  test('children that were not read stay null', () => {
    expect(claudeUse([human(0)], null, window)?.children).toBeNull();
  });
});

test('rows of an unknown shape are skipped', () => {
  const rows = [human(1000), answer(2000, 'end_turn'), cost(1, 500), human(50_000), answer(51_000, 'end_turn')];
  const strange = [null, 7, 'text', [], { type: 'new-kind', sessionId, value: 1 }, { type: 'user' }];
  const mixed = [...rows, cost(2, 500)].flatMap((row) => [...strange, row]);
  expect(claudeUse([...mixed, ...strange], [child('a', mixed)], window)).toEqual(
    claudeUse([...rows, cost(2, 500)], [child('a', rows)], window),
  );
});

test('a file with no row of the session in the window gives null', () => {
  expect(claudeUse([human(150_000)], [], window)).toBeNull();
  expect(claudeUse([user(1000, { sessionId: 'other' })], [], window)).toBeNull();
});
