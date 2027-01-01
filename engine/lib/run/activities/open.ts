import { rm } from 'node:fs/promises';
import { beginUsageAttempt, type UsageTicket } from '../../agent/usage.ts';
import { recordAttemptStart } from '../../attempt/attempt.ts';
import type { Io } from '../io/io.ts';
import type { EventOf, Own, StateOf } from '../machine/types.ts';
import { writeSession } from '../session.ts';

async function openUnwatched(
  at: Extract<StateOf<'opening'>, { scope: 'unwatched' }>,
  io: Io,
): Promise<EventOf<'barrier-reported'>> {
  const { startSession } = io;
  const n = at.number;
  const { work, host, args, record, sessionId, attempt, entry, session, usage } = at.start;
  let ticket: UsageTicket | undefined;
  let begun: Awaited<ReturnType<typeof startSession>>;
  try {
    begun = await startSession(
      n,
      work,
      host,
      args,
      {
        step: work,
        host,
        next: null,
        authority: null,
        choice: null,
        record,
        announced: '',
        ticket: null,
        capture: usage?.capture ?? null,
        owned: { id: attempt, host, startedAt: entry.startedAt, sessionId },
      },
      session,
      attempt,
      false,
      async () => {
        if (usage === null) return {};
        ticket = await beginUsageAttempt(io.place.common, usage.attempt);
        return { ticket };
      },
    );
  } catch (error) {
    if (usage !== null && ticket === undefined) await rm(usage.capture, { recursive: true, force: true });
    throw error;
  }
  await recordAttemptStart(io.place.common, entry);
  const { ended, barrier } = begun;
  return { kind: 'barrier-reported', terminal: io.terminal, tab: io.tab, barrier, exit: ended, ticket: ticket ?? null };
}

export async function opening(at: StateOf<'opening'>, io: Io): Promise<EventOf<Own['opening']>> {
  if (at.scope === 'unwatched') return openUnwatched(at, io);
  const { admit, startSession, locks } = io;
  const { main, common } = io.place;
  const { args: sessionArgs, facts, attempt, session } = at.start;
  const { step, host: stepHost, authority, owned, record, capture } = facts;
  const n = at.issue.number;
  const { retrying } = at.issue.loop;
  const { saveRecovery } = io.issueOf(n);
  let ticket: UsageTicket | undefined;
  let begun: Awaited<ReturnType<typeof startSession>>;
  admit({ ok: true });
  try {
    begun = await startSession(n, step, stepHost, sessionArgs, facts, session, attempt.id, retrying, async () => {
      ticket = await beginUsageAttempt(common, attempt);
      if (retrying)
        await saveRecovery(authority, facts.choice, (each) => ({
          ...each,
          attempt: owned,
          state: 'recovering',
        }));
      await writeSession(main, record, locks);
      return { ticket };
    });
  } catch (error) {
    if (ticket === undefined) await rm(capture, { recursive: true, force: true });
    throw error;
  }
  if (ticket === undefined) throw new Error('usage: a session started with no usage attempt');
  await recordAttemptStart(common, at.start.entry);
  return {
    kind: 'barrier-reported',
    terminal: io.terminal,
    tab: io.tab,
    barrier: begun.barrier,
    exit: begun.ended,
    ticket,
  };
}
