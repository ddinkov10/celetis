import { setTimeout as pause } from 'node:timers/promises';
import type { UsageTicket } from '../../agent/usage.ts';
import { actionsOf, continueText, failureView, seriesOf } from '../../failure/failure.ts';
import { hostAdapter } from '../../host/hosts.ts';
import { recordEvent } from '../../state/events.ts';
import { inSequence, readTerminal, sendText } from '../../terminal/terminal.ts';
import type { IssueKey } from '../../tracker/key.ts';
import type { Scope } from './io.ts';
import type { Status } from './status.ts';
import { idle } from './watch.ts';

export function createRetry({ tab }: Scope, status: Status) {
  let watched: Readonly<{
    n: IssueKey;
    ticket: UsageTicket;
    capture: string;
    terminal: string;
    abort: AbortSignal;
    started: number;
  }> | null = null;
  const continueSession = async (kind: 'auto' | 'press'): Promise<'sent' | 'skipped' | 'unknown'> => {
    const at = watched;
    if (at === null) return 'skipped';
    const { attempt } = at.ticket;
    const adapter = hostAdapter(attempt.host);
    return inSequence(at.terminal, async () => {
      if (at.abort.aborted || status.stop !== null || tab.exitBegun) return 'skipped';
      const { observations, retries } = await adapter.readFailures(attempt, at.capture);
      const series = seriesOf(observations, retries);
      const due = series.nextRetryAt !== null && Date.now() >= Math.max(series.nextRetryAt, at.started);
      if (retries === null || series.open === null || (kind === 'auto' && !due)) return 'skipped';
      if (
        kind === 'press' &&
        (series.nextRetryAt !== null ||
          series.cause === null ||
          !actionsOf(series.cause, attempt.host).includes('resume'))
      )
        return 'skipped';
      const view = await readTerminal(at.terminal, { signal: at.abort });
      if (view?.host !== attempt.host || view.status === null) return 'skipped';
      const entry = { answers: series.open.key, kind, at: Date.now() };
      const report = (result: 'sent' | 'skipped' | 'unknown') => {
        if (kind !== 'auto') return result;
        const index = series.automatic + 1;
        const line = {
          sent: `daemon: #${at.n} sent ${continueText} after a provider fault (automatic retry ${index} of 2)`,
          skipped: `daemon: #${at.n} skipped automatic retry ${index} of 2: the session is not at an ended turn; answer it in the tab ${tab.tab}`,
          unknown: `daemon: #${at.n} cannot confirm automatic retry ${index} of 2; ${continueText} can be in the session in the tab ${tab.tab}`,
        }[result];
        console.error(line);
        recordEvent({ name: 'provider-retry', message: line, issue: at.n });
        return result;
      };
      if (!idle[view.status]) {
        if (kind === 'auto') await adapter.recordRetry(attempt, at.capture, { ...entry, sent: 'skipped' });
        return report('skipped');
      }
      // The entry before the send keeps a crash between the two writes from typing the text again.
      await adapter.recordRetry(attempt, at.capture, { ...entry, sent: 'unknown' });
      const sent = await sendText(at.terminal, continueText).catch(() => 'unknown' as const);
      const result = sent === 'sent' || sent === 'unknown' ? sent : 'skipped';
      await adapter.recordRetry(attempt, at.capture, { ...entry, sent: result });
      return report(result);
    });
  };
  const watchFailure = async (
    n: IssueKey,
    ticket: UsageTicket,
    capture: string,
    id: string,
    abort: AbortSignal,
  ): Promise<void> => {
    const started = Date.now();
    const adapter = hostAdapter(ticket.attempt.host);
    const current = { n, ticket, capture, terminal: id, abort, started };
    watched = current;
    let warned = false;
    let damaged = false;
    try {
      while (!abort.aborted) {
        try {
          const { observations, retries } = await adapter.readFailures(ticket.attempt, capture);
          if (retries === null && !damaged)
            console.error(
              `daemon: #${n} cannot read retries.json in ${capture}: no automatic retry runs, and Resume types nothing; continue in the tab ${tab.tab}`,
            );
          damaged ||= retries === null;
          const view = failureView(seriesOf(observations, retries), ticket.attempt.id, started);
          const failure = view && (status.stop !== null || tab.exitBegun) ? { ...view, retry: null } : view;
          status.shown = { ...status.shown, failure };
          if (failure?.retry && Date.now() >= failure.retry.at) await continueSession('auto');
        } catch (error) {
          if (!warned) console.error(`daemon: #${n} cannot retry a provider fault: ${(error as Error).message}`);
          warned = true;
        }
        await pause(2000, undefined, { signal: abort }).catch(() => {});
      }
    } finally {
      if (watched === current) watched = null;
      status.shown = { ...status.shown, failure: null };
    }
  };
  return { continueSession, watchFailure };
}
