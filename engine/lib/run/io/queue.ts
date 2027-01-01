import { HostError } from '../../command/errors.ts';
import type { Host } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { updateQueue } from '../../queue/queue.ts';
import type { QueueEntry, QueueRecord } from '../../queue/types.ts';
import type { IssueKey } from '../../tracker/key.ts';
import type { Run } from '../../workflow/workflow.ts';
import type { Scope } from './io.ts';
import type { Status } from './status.ts';

export type IssueHooks = {
  beforeStart?: (next: Run, host: Host) => Promise<void>;
  onWait?: (waitId: string, reason: string) => Promise<void>;
};

export function createQueue({ place, input, options }: Scope, { stopped }: Status) {
  const { main, common } = place;
  const { locks } = options;
  let queue: QueueRecord | null = null;
  let queueIssue: IssueKey | null = null;
  let queueWritable = false;
  let storageFailed = false;
  const saveQueue = async (change: Partial<QueueEntry>) => {
    stopped();
    if (queue === null || queueIssue === null) throw new HostError('daemon: queue: no submitted queue', exits.internal);
    const expected = queue;
    const number = queueIssue;
    try {
      queue = await updateQueue(
        main,
        async (current) => {
          if (!current || current.id !== expected.id || !current.entries.some((entry) => entry.number === number))
            throw new Error(`queue: the entry of #${number} changed; refresh the queue`);
          return {
            ...current,
            entries: current.entries.map((entry) => (entry.number === number ? { ...entry, ...change } : entry)),
          };
        },
        common,
        locks,
      );
    } catch (error) {
      storageFailed = true;
      throw new HostError(
        `daemon: queue: cannot save recovery state: ${(error as Error).message}; no further session will start. Repair access to the queue record, then use Try again.`,
        exits.blocked,
      );
    }
  };
  const queueHooks: IssueHooks = {
    beforeStart: (next, activeHost) =>
      saveQueue({
        state: 'running',
        current: next,
        last: next,
        reason: null,
        act: null,
        activeHost,
        waitId: null,
      }),
    onWait: (waitId, reason) =>
      saveQueue({
        state: 'quota-wait',
        activeHost: null,
        waitId,
        reason,
        act: 'Wait for the reset, or use Try again of this issue.',
      }),
  };
  const issueHooks = input.kind === 'queue' ? queueHooks : undefined;
  return {
    get queue() {
      return queue;
    },
    set queue(value: QueueRecord | null) {
      queue = value;
    },
    get queueIssue() {
      return queueIssue;
    },
    set queueIssue(value: IssueKey | null) {
      queueIssue = value;
    },
    get queueWritable() {
      return queueWritable;
    },
    set queueWritable(value: boolean) {
      queueWritable = value;
    },
    get storageFailed() {
      return storageFailed;
    },
    set storageFailed(value: boolean) {
      storageFailed = value;
    },
    saveQueue,
    issueHooks,
  };
}
