import { describe, expect, test } from 'bun:test';
import type { UseWindow } from '../types.ts';
import { openCodeUse } from './consumed.ts';

const base = Date.UTC(2026, 0, 1);
const iso = (ms: number) => new Date(base + ms).toISOString();
const window: UseWindow = { main: '/main', sessionId: 'ses_1', startedMs: base, endedMs: base + 100_000 };

const message = (ms: number, type: string, more: object = {}) => ({
  id: `msg_${ms}`,
  type,
  time: { created: base + ms },
  ...more,
});
const assistant = (ms: number, cost: number) =>
  message(ms, 'assistant', {
    agent: 'build',
    model: { id: 'model', providerID: 'provider', variant: 'default' },
    content: [{ type: 'text', text: 'text' }],
    finish: 'stop',
    cost,
    tokens: { input: 10, output: 20, reasoning: 5, cache: { read: 30, write: 40 } },
  });
const user = (ms: number) => message(ms, 'user', { text: 'text' });
const idle = (ms: number, outcome = 'succeeded') => message(ms, 'idle', { outcome });

describe('the use of an OpenCode session', () => {
  test('a cost of 0 with tokens is null', () => {
    expect(openCodeUse([assistant(1_000, 0)], window)).toMatchObject({ sessionId: 'ses_1', costUsd: null });
  });

  test('a cost above 0 is the sum of the window', () => {
    const use = openCodeUse(
      [assistant(-1_000, 0.2), assistant(1_000, 0.3), assistant(2_000, 0.4), assistant(200_000, 1)],
      window,
    );
    expect(use?.costUsd).toBeCloseTo(0.7);
    expect(use?.tokens?.input).toBe(20);
  });

  test('reasoning is output', () => {
    expect(openCodeUse([assistant(1_000, 1)], window)?.tokens).toEqual({
      input: 10,
      output: 25,
      cacheRead: 30,
      cacheWrite: 40,
    });
  });

  test('no idle message gives waits null', () => {
    expect(openCodeUse([assistant(1_000, 1)], window)?.waits).toBeNull();
  });

  test('an idle message, then a user message after 20,000 ms, gives one wait', () => {
    const rows = [assistant(1_000, 1), idle(2_000), user(22_000), assistant(23_000, 1)];
    expect(openCodeUse(rows, window)?.waits).toEqual([{ from: iso(2_000), to: iso(22_000) }]);
  });

  test('a wait with no next message goes to the end', () => {
    expect(openCodeUse([idle(2_000)], window)?.waits).toEqual([{ from: iso(2_000), to: iso(100_000) }]);
  });

  test('a failed turn, a short gap, and a next assistant or synthetic message make no wait', () => {
    for (const rows of [
      [idle(2_000, 'failed'), user(40_000)],
      [idle(2_000), user(16_999)],
      [idle(2_000), assistant(30_000, 1), user(60_000)],
      [idle(2_000), message(30_000, 'synthetic'), user(60_000)],
    ])
      expect(openCodeUse(rows, window)?.waits).toEqual([]);
  });

  test('the children are null', () => {
    expect(openCodeUse([assistant(1_000, 1)], window)?.children).toBeNull();
  });

  test('messages of an unknown shape give null', () => {
    expect(openCodeUse([null, 'text', { type: 'assistant' }], window)).toBeNull();
    expect(openCodeUse([assistant(200_000, 1)], window)).toBeNull();
  });
});
