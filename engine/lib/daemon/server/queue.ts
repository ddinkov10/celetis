import { createOperation, type HostSelection, type Operation } from '../../command/operation.ts';
import { exits } from '../../contract/contract.ts';
import { failQueueLaunch, startQueue } from '../../queue/actions.ts';
import { explicitHost, queueSelection, readQueue } from '../../queue/queue.ts';
import { createQueueStarter } from '../../queue/starter.ts';
import { type QueueReceipt, sameChoice } from '../../queue/types.ts';
import { createRun } from '../../run/engine.ts';
import { createLockOwner } from '../../state/locks.ts';
import type { DaemonRequest, Selection } from '../types.ts';
import type { Phase } from './phase.ts';
import { codeOf, described, refusal, refused, reply, type Said } from './reply.ts';
import type { Entry, Runs } from './runs.ts';
import type { Scope } from './server.ts';

type Wake = Omit<Extract<DaemonRequest, { kind: 'queue' }>, 'kind'>;

export function createQueue(
  { checkout, place, entries, slots, runLifecycle }: Scope,
  phase: Phase,
  { hooksOf, journal, launch, verdict, accepted }: Runs,
) {
  const { main, common } = place;
  const queue = createQueueStarter({
    scan: (options) => startQueue(main, common, options),
    launch: (found, token, line) => {
      const host = explicitHost(found.choice);
      const selection: HostSelection = host === null ? {} : { saved: host };
      const { handle } = launch(() => ({
        handle: createRun(
          place,
          { kind: 'queue', id: found.id, token, selection },
          { hooks: hooksOf(true), journal, lifecycle: runLifecycle, slots: line },
        ),
      }));
      const entry = entries.get(handle.id) as Entry;
      return { handle, settled: entry.settled, reason: () => entry.outcome?.reason ?? null };
    },
    fail: (start, reason) => failQueueLaunch(main, common, start, reason),
    runs: () => [...entries.values()].map(({ handle }) => handle),
    slots,
    stopping: () => phase.stopping,
    error: (line) => console.error(line),
  });
  const wakeQueue = async ({ id, choice }: Wake): Promise<Said> => {
    try {
      const record = await readQueue(main, common, createLockOwner(main));
      if (record?.id !== id || !record.choice || !sameChoice(record.choice, choice))
        return refused(409, 'queue: the queue changed; refresh the queue', exits.prerequisite);
    } catch (error) {
      console.error(described(error));
      return refused(409, described(error), codeOf(error));
    }
    const known = new Set(entries.keys());
    await queue.work();
    await Promise.all(
      [...entries]
        .filter(([key, { handle }]) => !known.has(key) && handle.input.kind === 'queue')
        .map(([, { handle, settled }]) => Promise.race([handle.admitted, settled])),
    );
    const { working, max, line } = await slots.fresh();
    return line.some((waiter) => waiter.why === 'queue')
      ? verdict({ ok: true, waits: { working, max } }, null)
      : accepted;
  };
  const changeQueue = async (
    use: 'add' | 'act' | 'read',
    selection: Selection,
    change: (operation: Operation) => Promise<QueueReceipt>,
  ) => {
    let operation: Operation;
    let receipt: QueueReceipt;
    try {
      const queue = await readQueue(main, common, createLockOwner(main));
      operation = await createOperation(checkout, queueSelection(queue, use, selection), 'main');
      receipt = await change(operation);
    } catch (error) {
      return refusal(409, described(error), codeOf(error));
    }
    const { view, wake } = receipt;
    if (wake) await queue.work();
    return reply(200, { accepted: true, run: null, view });
  };
  return { queue, wakeQueue, changeQueue };
}

export type DaemonQueue = ReturnType<typeof createQueue>;
