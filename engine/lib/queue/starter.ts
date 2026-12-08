import type { Slots } from '../daemon/slots.ts';
import type { RunHandle } from '../run/engine.ts';
import type { IssueKey } from '../tracker/key.ts';
import type { QueueStarts } from './actions.ts';

type Start = Readonly<{ id: string; number: IssueKey; token: string }>;
type Launched = Readonly<{ handle: RunHandle; settled: Promise<unknown>; reason: () => string | null }>;

export type StarterIo = Readonly<{
  scan: (options: {
    owned: (number: IssueKey) => boolean;
    restart: boolean;
    admit: boolean;
  }) => Promise<QueueStarts | null>;
  launch: (found: QueueStarts, token: string, line: Slots) => Launched;
  fail: (start: Start, reason: string) => Promise<void>;
  runs: () => readonly RunHandle[];
  slots: Slots;
  stopping: () => boolean;
  error: (line: string) => void;
}>;

export type QueueStarter = Readonly<{ work: (restart?: boolean) => Promise<void>; line: Slots; moved: () => void }>;

const described = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function createQueueStarter(io: StarterIo): QueueStarter {
  const launched = new Map<IssueKey, RunHandle>();
  const waited = new Set<string>();
  let live: ReadonlySet<string> = new Set();
  let restartDue = false;
  let chain: Promise<void> = Promise.resolve();
  const queueRuns = () =>
    io.runs().filter((handle) => handle.input.kind === 'queue' && handle.view().state !== 'finished');
  const owned = (number: IssueKey) =>
    launched.has(number) || queueRuns().some((handle) => handle.view().issue === number);
  const left = () => {
    const runs = queueRuns();
    const ids = new Set(runs.map((handle) => handle.id));
    for (const id of waited) if (!ids.has(id)) waited.delete(id);
    let moved = [...live].some((id) => !ids.has(id));
    live = ids;
    // A run shows slot-wait before its waiter enters the line.
    for (const handle of runs)
      if (!waited.has(handle.id) && !['starting', 'slot-wait'].includes(handle.view().state)) {
        waited.add(handle.id);
        moved = true;
      }
    return moved;
  };
  const admit = () => {
    left();
    return (
      !io.slots.view().line.some((waiter) => waiter.why === 'queue') &&
      queueRuns().every((handle) => waited.has(handle.id))
    );
  };
  const serial = (job: () => Promise<void>) => {
    chain = chain
      .then(job)
      .catch((error: unknown) => io.error(`daemon: cannot start the queue work: ${described(error)}`));
    return chain;
  };
  const fail = (start: Start, reason: string) =>
    io
      .fail(start, reason)
      .catch((error: unknown) =>
        io.error(`daemon: cannot record the launch failure in the queue: ${described(error)}`),
      );
  const line: Slots = {
    ...io.slots,
    wait: (waiter, signal, queued) =>
      io.slots.wait(waiter, signal, queued).finally(() => {
        waited.add(waiter.id);
        void work();
      }),
  };
  const once = async () => {
    if (io.stopping()) return;
    const found = await io.scan({ owned, restart: restartDue, admit: admit() });
    restartDue = false;
    if (!found) return;
    for (const { number, token } of found.starts) {
      const start = { id: found.id, number, token };
      let run: Launched;
      try {
        run = io.launch(found, token, line);
      } catch (error) {
        await fail(start, described(error));
        void work();
        continue;
      }
      launched.set(number, run.handle);
      void run.settled.finally(() =>
        serial(async () => {
          await fail(start, run.reason() ?? 'queue: the run ended before it started its issue');
          launched.delete(number);
          await once();
        }),
      );
    }
  };
  const work = (restart = false) => {
    if (restart) restartDue = true;
    return serial(once);
  };
  const moved = () => {
    if (left()) void work();
  };
  return { work, line, moved };
}
