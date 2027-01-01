import { setTimeout as pause } from 'node:timers/promises';
import { recordUsage, type UsageTicket } from '../../agent/usage.ts';
import type { Host } from '../../config/core.ts';
import { hostAdapter } from '../../host/hosts.ts';
import type { ObservedUsage } from '../../host/usage.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { readSession } from '../session.ts';
import type { Scope } from './io.ts';

export type Sessions = Map<string, Readonly<{ host: Host; sessionId: string }>>;

export function keepSession(
  sessions: Sessions,
  attempt: Readonly<{ id: string; host: Host; sessionId: string | null }> | undefined,
): void {
  if (!attempt || attempt.sessionId === null) return;
  sessions.set(attempt.id, { host: attempt.host, sessionId: attempt.sessionId });
}

export function createUsage({ place, options, sessions }: Scope) {
  const { main, common } = place;
  const { locks } = options;
  const usageWarning = (n: IssueKey) => {
    let warned = false;
    return (error: unknown) => {
      if (!warned) console.error(`daemon: #${n} cannot record usage: ${(error as Error).message}`);
      warned = true;
    };
  };
  const observeUsage = async (
    n: IssueKey,
    ticket: UsageTicket,
    capture: string,
    warn: (error: unknown) => void,
  ): Promise<ObservedUsage | null> => {
    const saved = await readSession(main, n, common, locks).then(
      (record) => record.session_id,
      () => null,
    );
    if (saved === null || (ticket.attempt.sessionId !== null && ticket.attempt.sessionId !== saved)) return null;
    ticket.attempt.sessionId = saved;
    keepSession(sessions, ticket.attempt);
    const observed = await hostAdapter(ticket.attempt.host).readUsage(ticket.attempt, capture);
    await recordUsage(common, ticket, observed).catch(warn);
    return observed;
  };
  const watchUsage = async (
    n: IssueKey,
    ticket: UsageTicket,
    capture: string,
    abort: AbortSignal,
  ): Promise<ObservedUsage | null> => {
    const warn = usageWarning(n);
    while (!abort.aborted) {
      const observed = await observeUsage(n, ticket, capture, warn);
      if (observed?.observation.kind === 'blocked') return observed;
      await pause(2000, undefined, { signal: abort }).catch(() => {});
    }
    return null;
  };
  return { usageWarning, observeUsage, watchUsage };
}
