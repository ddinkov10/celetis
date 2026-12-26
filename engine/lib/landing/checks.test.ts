import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import type { CheckRun, Pull, WorkflowRun } from '../code-host/code-host.ts';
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

const pull: CheckedPull = { ...mismatched, matches: () => true };

const check = (conclusion: string): CheckRun => ({
  name: 'test',
  status: 'completed',
  conclusion,
  app: 'github-actions',
  suite: 1,
  url: null,
});

const run = (attempt: number): WorkflowRun => ({
  id: 5,
  suite: 1,
  attempt,
  status: 'completed',
  conclusion: 'success',
  name: 'ci',
  url: 'https://example.test/run/5',
});

type Read = 'pull' | 'checkRuns' | 'statuses' | 'workflowRuns' | 'workflowRun';

function failing(
  read: Read | null,
  { at, red = 0, checks = 'success', signal = new AbortController().signal, onFail = () => {} } = {} as {
    at?: number;
    red?: number;
    checks?: string | null;
    signal?: AbortSignal;
    onFail?: () => void;
  },
): LandingTools {
  const calls = new Map<Read, number>();
  const answer = <T>(name: Read, value: (call: number) => T) => {
    const call = (calls.get(name) ?? 0) + 1;
    calls.set(name, call);
    if (name === read && (at === undefined || at === call)) {
      onFail();
      throw new Error('HTTP 403 refused\nsecond line');
    }
    return value(call);
  };
  const codeHost = {
    pull: async () => answer('pull', () => ({}) as Pull),
    checkRuns: async () => answer('checkRuns', (call) => (checks ? [check(call <= red ? 'failure' : checks)] : [])),
    statuses: async () => answer('statuses', () => []),
    workflowRuns: async () => answer('workflowRuns', () => [run(1)]),
    workflowRun: async () => answer('workflowRun', () => run(2)),
  };
  return {
    ...tools(signal),
    tracked: async <T>(call: (services: never) => Promise<T>) => call({ codeHost } as never),
    interrupted: () => {
      if (signal.aborted) throw new Error('interrupted');
    },
  };
}

const wait = (landing: LandingTools, checked = pull) => waitForGreen(landing, checked, async () => undefined);

const reads = [
  ['pull', 'the PR'],
  ['checkRuns', 'the checks'],
  ['statuses', 'the checks'],
  ['workflowRuns', 'the workflow runs'],
] as const;

describe('waitForGreen and a failed read', () => {
  const realTimeout = globalThis.setTimeout;
  let log: ReturnType<typeof spyOn>;
  beforeEach(() => {
    log = spyOn(console, 'log').mockImplementation(() => {});
    globalThis.setTimeout = ((done: () => void) => realTimeout(done, 0)) as typeof setTimeout;
  });
  afterEach(() => {
    globalThis.setTimeout = realTimeout;
    log.mockRestore();
  });

  test.each(reads)('a failed read of %s in the last check is blocked', async (read, what) => {
    const { confirm } = await wait(failing(read, { at: 2 }));
    await expect(confirm()).rejects.toThrow(`blocked: PR #10: cannot read ${what}: HTTP 403 refused: ${pull.url}`);
  });

  test.each(reads)('a lasting failed read of %s is named at the end of the wait', async (read, what) => {
    await expect(wait(failing(read))).rejects.toThrow(
      `blocked: the checks of PR #10 did not finish in 15 minutes (cannot read ${what}: HTTP 403 refused): ${pull.url}`,
    );
  });

  test('a lasting failed read of the re-run is named at the end of the wait', async () => {
    await expect(wait(failing('workflowRun', { red: 2 }))).rejects.toThrow(
      'did not finish in 15 minutes after the re-run (cannot read the re-run: HTTP 403 refused)',
    );
  });

  test.each(reads)('a failed read of %s at the first poll only still ends green', async (read) => {
    const { confirm } = await wait(failing(read, { at: 1 }));
    await expect(confirm()).resolves.toBeUndefined();
  });

  test('a failed read of the re-run in the last check is blocked', async () => {
    const { confirm } = await wait(failing('workflowRun', { at: 2, red: 2 }));
    await expect(confirm()).rejects.toThrow(`blocked: PR #10: cannot read the re-run: HTTP 403 refused: ${pull.url}`);
  });

  test.each([null, 'skipped'])('a failed read of the workflow runs is named with check result %s', async (checks) => {
    await expect(wait(failing('workflowRuns', { checks }))).rejects.toThrow(
      'did not finish in 15 minutes (cannot read the workflow runs: HTTP 403 refused)',
    );
  });

  test('a red check keeps its result when the read of the workflow runs fails', async () => {
    await expect(wait(failing('workflowRuns', { checks: 'failure' }))).rejects.toThrow(
      'checks: PR #10 has a check that is not green (fail)',
    );
  });

  test('a failed read of the PR is not a mismatch', async () => {
    let mismatches = 0;
    const onMismatch = async () => {
      mismatches++;
    };
    await wait(failing('pull', { at: 1 }), { ...pull, onMismatch });
    expect(mismatches).toBe(0);
  });

  test('a read PR that does not match stays a mismatch in the last check', async () => {
    let calls = 0;
    let mismatches = 0;
    const onMismatch = async () => {
      mismatches++;
    };
    const { confirm } = await wait(failing(null), { ...pull, onMismatch, matches: () => ++calls === 1 });
    await expect(confirm()).rejects.toThrow(`checks: PR #10 has a check that is not green (${mismatched.mismatch})`);
    expect(mismatches).toBe(1);
  });

  test('no check run keeps its text', async () => {
    await expect(wait(failing(null, { checks: null }))).rejects.toThrow('(no check runs)');
  });

  test('a signal in the last check wins over blocked', async () => {
    const controller = new AbortController();
    const landing = failing('checkRuns', { at: 2, signal: controller.signal, onFail: () => controller.abort() });
    const { confirm } = await wait(landing);
    await expect(confirm()).rejects.toThrow('interrupted');
  });
});
