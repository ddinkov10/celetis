import { describe, expect, test } from 'bun:test';
import type { Pull } from '../code-host/code-host.ts';
import { HostError } from '../command/errors.ts';
import { type CheckedPull, waitForGreen } from './checks.ts';
import type { LandingTools } from './frame.ts';

const tools = (signal = new AbortController().signal) =>
  ({
    tracked: async (call: (services: unknown) => Promise<unknown>) =>
      call({ codeHost: { pull: async () => ({}) as Pull } }),
    checked: async () => undefined,
    die: (outcome: string, message: string) => {
      throw new Error(`${outcome}: ${message}`);
    },
    interrupted: () => undefined,
    stopped: () => 1,
    emitError: () => undefined,
    signal,
  }) as unknown as LandingTools;

const mismatched: CheckedPull = {
  pr: 10,
  url: 'https://example.test/pull/10',
  sha: 'abc',
  mismatch: 'the PR head or base does not match',
  matches: () => false,
};

const stoppedWait = () => {
  const controller = new AbortController();
  controller.abort();
  return controller.signal;
};

describe('waitForGreen', () => {
  test('a PR that does not match stops at the preflight error before the next poll', async () => {
    const preflight = async () => {
      throw new Error('repair: the head of develop changed');
    };
    await expect(
      waitForGreen(tools(), { ...mismatched, onMismatch: preflight }, async () => undefined),
    ).rejects.toThrow('repair: the head of develop changed');
  });

  test('a PR that does not match without onMismatch keeps waiting and does not run the preflight', async () => {
    let calls = 0;
    const preflight = async () => {
      calls++;
    };
    await expect(waitForGreen(tools(stoppedWait()), mismatched, preflight)).rejects.toBeInstanceOf(HostError);
    expect(calls).toBe(0);
  });
});
