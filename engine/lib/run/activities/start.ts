import { HostError } from '../../command/errors.ts';
import { createOperation } from '../../command/operation.ts';
import { exits } from '../../contract/contract.ts';
import { processState } from '../../process/identity.ts';
import { explicitHost, requireQueueChoice, updateQueue } from '../../queue/queue.ts';
import { readSetAside } from '../../queue/set-aside.ts';
import type { QueueEntry, QueueRecord } from '../../queue/types.ts';
import { issueLock, lockHolder } from '../../state/locks.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { flagsOf, type Io } from '../io/io.ts';
import type { Basis, EventOf, Own, StateOf } from '../machine/types.ts';
import { updateRecovery } from '../quota-recovery.ts';
import { selectSavedSession } from '../session.ts';

export const basisOf = (queue: QueueRecord | null, n: IssueKey | null): Basis => ({
  lastHost: explicitHost(queue?.choice) ?? 'claude',
  last: queue?.entries.find((entry) => entry.number === n)?.last ?? null,
});

export async function starting(_at: StateOf<'starting'>, io: Io): Promise<EventOf<Own['starting']>> {
  const { input, checkout, selection, locks, hooks, stopped, note, fresh, saveQueue } = io;
  const { main, common } = io.place;
  if (input.kind === 'queue') {
    const claim = input;
    io.operation = await createOperation(checkout, selection, 'main');
    stopped();
    let entry: QueueEntry | undefined;
    io.queue = await updateQueue(
      main,
      async (current) => {
        stopped();
        entry = current?.id === claim.id ? current.entries.find((one) => one.launch?.token === claim.token) : undefined;
        if (!current || !entry)
          throw new HostError('queue: stale launch token; no session started', exits.prerequisite);
        if (!current.choice) throw new HostError('queue: no recorded agent choice', exits.prerequisite);
        requireQueueChoice(current.choice, io.operation.choice);
        if (await lockHolder(main, issueLock(entry.number)))
          throw new HostError('queue: a run or its foreground still owns this work', exits.prerequisite);
        return current;
      },
      common,
      locks,
    );
    const { number, request } = entry as QueueEntry;
    io.queueIssue = number;
    io.queueWritable = true;
    await note({ issue: number, request });
    io.shown = { ...io.shown, numbers: io.queue.numbers };
    const pinned = explicitHost(io.queue.choice);
    io.selection = pinned === null ? {} : { saved: pinned };
    io.operation = await fresh();
    await hooks.ready?.();
    await saveQueue({ state: 'running', launch: null, request: null });
    return { kind: 'started', issue: number, request, basis: basisOf(io.queue, number) };
  }
  io.operation = await createOperation(checkout, selection, 'main');
  io.initial = io.operation;
  await hooks.ready?.();
  const request = input.kind === 'number' && input.step ? { step: input.step, retry: true } : null;
  return { kind: 'started', issue: input.number, request, basis: basisOf(io.queue, input.number) };
}

export async function admitting(at: StateOf<'admitting'>, io: Io): Promise<EventOf<Own['admitting']>> {
  const issue = at.scope === 'issue' ? at.issue.number : at.number;
  if (at.scope === 'issue') io.shown = { ...io.shown, issue, step: null, host: null, tab: null };
  const holder = await io.locks.take(issueLock(issue));
  if (holder !== null) return { kind: 'lock-held', holder, flags: flagsOf(io) };
  if (io.input.kind === 'resume') {
    const { step } = await selectSavedSession(io.place.main, issue, io.selection.explicit, io.place.common, io.locks);
    return { kind: 'admitted', step, now: Date.now() };
  }
  const { kind } = io.input;
  if (kind !== 'auto') return { kind: 'admitted', step: kind === 'accept' ? 'accept-epic' : null, now: Date.now() };
  // The read comes after the lock take, so a Set aside that writes under the issue lock cannot race this start.
  const aside = await readSetAside(io.place.common).catch((error: unknown) =>
    error instanceof Error && error.cause instanceof Error ? error.cause : new Error(String(error)),
  );
  if (aside instanceof Error)
    return {
      kind: 'aside',
      reason: `stop cannot read the set-aside record: ${aside.message}; auto mode asks again each 60 seconds`,
    };
  return aside.has(issue)
    ? { kind: 'aside', reason: `#${issue} is set aside; auto mode skips it` }
    : { kind: 'admitted', step: null, now: Date.now() };
}

export async function binding(at: StateOf<'binding'>, io: Io): Promise<EventOf<Own['binding']>> {
  const { stopped, rest, daemon } = io;
  const { main } = io.place;
  const issue = at.issue.number;
  io.recovery = null;
  io.shown = { ...io.shown, issue, ...(at.keepRow ? {} : { step: null, host: null, tab: null }) };
  const adoptRecovery = async () => {
    for (;;) {
      stopped();
      let unknown = false;
      const kept = await updateRecovery(main, issue, async (current) => {
        if (!current || current.lock !== issueLock(issue)) return current;
        const state = await processState(current.daemon.pid, current.daemon.start);
        unknown = state === 'unknown';
        return state === 'gone' ? { ...current, daemon } : current;
      });
      if (!unknown) return kept;
      await rest(2000);
    }
  };
  if (!at.adopt) {
    stopped();
    await updateRecovery(main, issue, () => null);
  } else io.recovery = await adoptRecovery();
  return { kind: 'bound' };
}
