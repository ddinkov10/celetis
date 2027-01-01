import { rm } from 'node:fs/promises';
import { recordAttemptEnd, recordAttemptUse } from '../attempt/attempt.ts';
import { hostAdapter } from '../host/hosts.ts';
import { clearAside, setAside } from '../queue/set-aside.ts';
import { recordEvent } from '../state/events.ts';
import { addRecord } from '../state/locks.ts';
import { closeTerminal } from '../terminal/terminal.ts';
import { daemonOf } from './barrier.ts';
import type { Io } from './io/io.ts';
import type { Effect, Loop } from './machine/types.ts';
import { archiveSession, snapshotLane, withPrior } from './quota-recovery.ts';
import type { RunRecord } from './record.ts';
import { startupError } from './session.ts';

const noteLoop = (io: Io, loop: Loop, change: Partial<RunRecord>) =>
  io.note({
    loop: {
      first: loop.first,
      last: loop.last,
      lastHost: loop.lastHost,
      exitCode: loop.exitCode,
      started: loop.started,
      attempted: [...loop.attempted],
      retrying: loop.retrying,
      retryBlocked: loop.retryBlocked,
      finished: io.tabs.finished || null,
    },
    ...change,
  });

async function archive(io: Io, effect: Extract<Effect, { kind: 'archive' }>): Promise<void> {
  const { locks, tabs, ledger } = io;
  const { main } = io.place;
  const { issue, attemptId, terminal, loop, authority, choice } = effect;
  const { attempted } = loop;
  const { saveRecovery } = io.issueOf(issue);
  const archived = await archiveSession(main, issue, attemptId, locks);
  tabs.finished = terminal;
  await noteLoop(io, loop, { session: null });
  await rm(ledger.watchDir, { recursive: true, force: true });
  ledger.watchDir = '';
  const lane = await snapshotLane(main, issue);
  await saveRecovery(authority, choice, (record) => ({
    ...record,
    lane,
    prior: withPrior(record.prior, archived),
    attempted: [...attempted],
  }));
}

async function recordUse(effect: Extract<Effect, { kind: 'attempt-end' }>, io: Io, limitMs: number): Promise<void> {
  const session = io.ledger.sessions.get(effect.attempt);
  if (!session || effect.finish.outcome === 'not-started') return;
  const { main, common } = io.place;
  await recordAttemptUse(common, effect.issue, effect.attempt, ({ startedAt, end }) => {
    if (end === null) return Promise.resolve(null);
    const limit = AbortSignal.timeout(limitMs);
    const window = {
      main,
      sessionId: session.sessionId,
      startedMs: Date.parse(startedAt),
      endedMs: Date.parse(end.at),
    };
    // A file act and the export of a host do not all take the signal.
    const late = new Promise<never>((_, fail) => {
      limit.addEventListener('abort', () => fail(limit.reason), { once: true });
    });
    return Promise.race([hostAdapter(session.host).readSessionUse(window, limit), late]);
  });
}

export async function perform(effect: Effect, io: Io, useLimitMs = 30_000): Promise<void> {
  switch (effect.kind) {
    case 'say':
      if (io.say(effect.line) && effect.record)
        recordEvent({ name: effect.record.name, message: `daemon: ${effect.line}`, issue: effect.record.issue });
      return;
    case 'event':
      recordEvent({
        name: effect.name,
        message: effect.message,
        issue: effect.issue ?? io.queueIssue,
        error: effect.error,
      });
      return;
    case 'admit':
      io.admit(effect.admission);
      return;
    case 'note':
      await io.note(effect.change);
      return;
    case 'note-loop':
      await noteLoop(io, effect.loop, effect.change);
      return;
    case 'mark':
      io.mark(effect.label);
      return;
    case 'enter-line': {
      const { issue, line } = effect;
      io.slots.enter({ id: io.id, issue, step: null, why: line.next ? 'next' : 'run', ...line });
      return;
    }
    case 'no-progress':
      await addRecord(io.place.common, effect.issue, effect.line);
      return;
    case 'set-aside':
      await setAside(io.place.common, effect.issue);
      return;
    case 'clear-aside':
      await clearAside(io.place.common, effect.issue);
      return;
    case 'keep-lock':
      io.keepsLock = true;
      return;
    case 'end-recovery':
      await io.issueOf(effect.issue).endRecovery();
      return;
    case 'archive':
      await archive(io, effect);
      return;
    case 'archive-session':
      await archiveSession(io.place.main, effect.issue, effect.attemptId, io.locks);
      return;
    case 'attempt-end':
      await recordAttemptEnd(io.place.common, effect.issue, effect.attempt, effect.finish);
      await recordUse(effect, io, useLimitMs);
      return;
    case 'save-queue':
      await io.saveQueue(effect.change);
      return;
    case 'startup-error':
      await startupError(
        effect.issue,
        effect.host,
        { detail: 'the session ended before a saved turn had a verified identity', act: 'prompts' },
        effect.terminal,
        effect.tab,
      );
      return;
    case 'finish-tab':
      io.tabs.finished = effect.terminal;
      return;
    case 'remove-start':
      await rm(io.ledger.watchDir, { recursive: true, force: true });
      io.ledger.watchDir = '';
      return;
    case 'close-tab':
      await closeTerminal(effect.terminal);
      return;
    case 'error-line':
      io.told = effect.line;
      console.error(effect.line);
      return;
    case 'daemon':
      io.daemon = await daemonOf();
      return;
    default: {
      const unknown: never = effect;
      throw new Error(`run machine: no act for the effect ${JSON.stringify(unknown)}`);
    }
  }
}
