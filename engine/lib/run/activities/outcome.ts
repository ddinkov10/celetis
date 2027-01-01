import { stat } from 'node:fs/promises';
import { exits, passThrough } from '../../contract/contract.ts';
import { type EndFacts, endCause, seriesOf } from '../../failure/failure.ts';
import { hostAdapter } from '../../host/hosts.ts';
import type { Identity } from '../../state/locks.ts';
import { startFiles } from '../../state/state.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { type Decision, type EpicWait, type SessionWork, sameResult } from '../../workflow/workflow.ts';
import { type AttemptEnd, endOwnedAttempt } from '../attempt-end.ts';
import type { Io } from '../io/io.ts';
import type { EventOf, Facts, SessionEnd, SessionUsage, Steered } from '../machine/types.ts';
import type { RunRecord } from '../record.ts';
import { lastLine, readSession } from '../session.ts';

type ResumeFailed = Extract<SessionEnd, { scope: 'unwatched' }>['failed'];

export const unwatchedEnded = (
  code: number | null,
  attempt: string | null,
  failed: ResumeFailed,
  unmoved: boolean,
): EventOf<'session-ended'> => ({
  kind: 'session-ended',
  code,
  end: { scope: 'unwatched', passed: code === null ? exits.blocked : passThrough(code), attempt, failed, unmoved },
});

export const usageOf = (session: Facts): SessionUsage | null =>
  session.ticket === null || session.capture === null ? null : { ticket: session.ticket, capture: session.capture };

export const waitsStill = (next: Decision | Readonly<{ kind: 'observed' }>, wait: EpicWait) =>
  next.kind !== 'observed' && sameResult(next, { kind: 'stop', reason: 'epic-waits', ...wait });

export async function epicUnmoved(io: Io, n: IssueKey): Promise<boolean> {
  if (io.input.kind !== 'accept') return false;
  try {
    const { readDecision } = await import('../../resolver/resolver.ts');
    const { next, stderr } = await readDecision(n, await io.fresh());
    process.stderr.write(stderr);
    return next.kind === 'observed' || waitsStill(next, io.input.wait);
  } catch (error) {
    console.error(`daemon: #${n} cannot read the result of the acceptance: ${(error as Error).message}`);
    return true;
  }
}

export async function resumeFailure(
  io: Io,
  n: IssueKey,
  work: SessionWork,
  code: number | null,
  terminal: string,
  usage: SessionUsage | null,
): Promise<ResumeFailed> {
  if (usage === null) return null;
  try {
    const { attempt } = usage.ticket;
    const { observations, retries } = await hostAdapter(attempt.host).readFailures(attempt, usage.capture);
    const { open } = seriesOf(observations, retries);
    if (open === null && code === exits.done) return null;
    const { next, line } = await io.nextOf(n, await io.fresh(), io.halt.signal);
    if (next.kind !== 'run' || next.step !== work) return null;
    const shown = open === null ? await lastLine(terminal) : null;
    const failed = endCause({ host: attempt.host, saved: true, code, open, lastLine: shown });
    return failed && { ...failed, line };
  } catch (error) {
    console.error(`daemon: #${n} cannot read the end of the resumed session: ${(error as Error).message}`);
    return null;
  }
}

export async function sessionEnded(
  io: Io,
  issue: IssueKey,
  session: Steered,
  code: number | null,
  terminal: string,
  shown: string | null = null,
): Promise<EventOf<'session-ended'>> {
  const { main, common } = io.place;
  const saved = (await readSession(main, issue, common, io.locks)).session_id !== null;
  const reported = !saved && Boolean(await stat(startFiles(io.ledger.watchDir).error).catch(() => null));
  const { observations, retries } = await hostAdapter(session.host).readFailures(
    session.ticket.attempt,
    session.capture,
  );
  const { open } = seriesOf(observations, retries);
  const uses = !saved || (open === null && code !== exits.done);
  const facts: EndFacts = {
    host: session.host,
    saved,
    code,
    open,
    lastLine: shown ?? (uses ? await lastLine(terminal) : null),
  };
  return { kind: 'session-ended', code, end: { scope: 'issue', session, saved, reported, facts, at: Date.now() } };
}

export function blocked(
  io: Io,
  s: Steered,
  reason: string,
  ownership: AttemptEnd,
  ended: Readonly<{ code: number | null }> | null,
): EventOf<'usage-blocked'> {
  const detached = io.detach.signal.aborted;
  // The next daemon proves this session end again from the start folder and the run record.
  if (detached) io.ledger.watchDir = '';
  return { kind: 'usage-blocked', session: s, reason, ownership, detached, resume: resumeOf(s), ended };
}

function resumeOf(s: Steered): string {
  const sessionId = s.ticket.attempt.sessionId ?? '';
  const args = hostAdapter(s.record.host).resumeArguments({ ...s.record, session_id: sessionId }, null, null);
  return `${s.host} ${args.join(' ')}`;
}

type Stop = NonNullable<RunRecord['stop']>;

type Halt = EventOf<'halted'> | EventOf<'freshened'>;

const haltOf = (stop: Stop, end: Omit<EventOf<'halted'>, 'kind'>): Halt =>
  stop.fresh ? { kind: 'freshened', ...end, failed: stop.fresh } : { kind: 'halted', ...end };

export async function halting(io: Io, s: Steered, barrier: Identity, tab: string, stop: Stop): Promise<Halt> {
  const ownership = await endOwnedAttempt(s.ticket.attempt, io.ownedOf(barrier), io.takeEvidence());
  return haltOf(stop, { ownership, host: s.host, tab, resume: resumeOf(s), attempt: s.owned.id });
}

export async function haltingUnwatched(io: Io, barrier: Identity, n: IssueKey, stop: Stop): Promise<Halt> {
  const session = io.recorded?.session;
  if (!session) throw new Error('run record: an unwatched run has no session');
  const { host, record, owned, tab } = session;
  const resume = record
    ? `${host} ${hostAdapter(host)
        .resumeArguments({ ...record, session_id: record.session_id ?? '' }, null, null)
        .join(' ')}`
    : `celetis --agent ${host} ${session.step === 'accept-epic' ? 'accept-epic' : 'assist'} ${n}`;
  const ownership: AttemptEnd = owned
    ? await endOwnedAttempt({ ...owned, main: io.place.main }, io.ownedOf(barrier), io.takeEvidence())
    : { kind: 'unverified', reason: 'the session has no attempt marker', running: [], signalled: [] };
  return haltOf(stop, { ownership, host, tab, resume, attempt: owned?.id ?? null });
}
