import { randomUUID } from 'node:crypto';
import { type AttemptEntry, attemptEntry } from '../../engine/lib/attempt/attempt.ts';
import { ensureFolder, repositoryLayout, writeAtomic } from '../../engine/lib/state/state.ts';
import { useGrammar } from '../../engine/lib/tracker/grammar.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const tokens = { input: 4_000, output: 9_000, cacheRead: 60_000, cacheWrite: 7_000 };

// The first two issues get records of the last 7 days. The third one gets none.
export async function writeAttempts(common: string, numbers: readonly string[], now: number): Promise<void> {
  const [first, second] = numbers as readonly IssueKey[];
  if (!first || !second) throw new Error('the seed of the attempts needs two issues');
  const iso = (hours: number, minutes = 0) => new Date(now - hours * HOUR + minutes * MINUTE).toISOString();
  const exited = (at: string) => ({ at, outcome: 'exited', code: 0, reason: null }) as const;
  const entry = (
    issue: IssueKey,
    work: AttemptEntry['work'],
    startedAt: string,
    patch: Partial<AttemptEntry>,
  ): AttemptEntry => ({
    schema: 1,
    id: randomUUID(),
    issue,
    work,
    start: 'new',
    host: 'claude',
    model: 'claude-opus-4-8',
    effort: 'high',
    startedAt,
    end: null,
    ...patch,
  });
  const entries = [
    entry(first, 'specify', iso(100), {
      end: exited(iso(100, 50)),
      use: {
        sessionId: 'seed-1',
        costUsd: 3.2,
        tokens,
        waits: [{ from: iso(100, 10), to: iso(100, 25) }],
        children: [
          {
            name: 'read the board',
            model: 'claude-haiku-4-5',
            startedAt: iso(100, 2),
            endedAt: iso(100, 6),
            tokens: 21_000,
          },
          {
            name: 'read the tests',
            model: 'claude-haiku-4-5',
            startedAt: iso(100, 3),
            endedAt: iso(100, 9),
            tokens: 34_000,
          },
        ],
      },
    }),
    entry(first, 'plan', iso(5), {
      end: exited(iso(5, 30)),
      use: { sessionId: 'seed-2', costUsd: 1.45, tokens, waits: [], children: [] },
    }),
    entry(first, 'implement', iso(4), {
      end: { at: iso(4, 40), outcome: 'usage-limit', code: 1, reason: null },
      use: {
        sessionId: 'seed-3',
        costUsd: 4.1,
        tokens,
        waits: [],
        children: [{ name: 'build the page', model: null, startedAt: iso(4, 5), endedAt: iso(4, 35), tokens: 120_000 }],
      },
    }),
    entry(first, 'implement', iso(3), {
      start: 'resume',
      end: exited(iso(3, 70)),
      use: {
        sessionId: 'seed-3',
        costUsd: 5.35,
        tokens,
        waits: [{ from: iso(3, 20), to: iso(3, 40) }],
        children: [{ name: 'read the diff', model: null, startedAt: iso(3, 45), endedAt: iso(3, 55), tokens: 48_000 }],
      },
    }),
    entry(second, 'bug', iso(2, 30), {
      end: {
        at: iso(2, 45),
        outcome: 'failed',
        code: 1,
        reason: null,
        cause: 'provider-fault',
        detail: 'the provider did not answer',
        error: 'server_error',
      },
      use: { sessionId: 'seed-4', costUsd: 0.6, tokens, waits: [], children: [] },
    }),
    entry(second, 'bug', iso(1, 0), { end: exited(iso(1, 20)) }),
    entry(second, 'assist', iso(1, 25), {
      model: null,
      effort: null,
      end: exited(iso(1, 45)),
      use: { sessionId: 'seed-5', costUsd: 0.35, tokens, waits: null, children: null },
    }),
    entry(second, 'verify', iso(0, -10), {}),
  ];
  useGrammar('local');
  const layout = repositoryLayout(common);
  ensureFolder(layout.root);
  ensureFolder(layout.attempts);
  for (const each of entries) {
    const checked = attemptEntry.parse(each);
    ensureFolder(layout.attemptFolder(checked.issue));
    await writeAtomic(layout.attemptEntry(checked.issue, checked.id), `${JSON.stringify(checked)}\n`, { mode: 0o600 });
  }
}
