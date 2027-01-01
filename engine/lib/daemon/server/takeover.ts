import type { ProcessState } from '../../process/identity.ts';
import { createRun, unwatched } from '../../run/engine.ts';
import { type ReadRecord, readRunRecords, sessionsFirst } from '../../run/record.ts';
import { type Disposal, disposeRunRecord, refusalSession } from '../../run/refused.ts';
import { createLockOwner } from '../../state/locks.ts';
import type { Auto } from './auto.ts';
import type { DaemonQueue } from './queue.ts';
import { clip, printable } from './reply.ts';
import type { Entry, Runs } from './runs.ts';
import type { Scope } from './server.ts';

function refusalLine(
  read: Extract<ReadRecord, { kind: 'refused' }>,
  session: ProcessState | null,
  disposal: Disposal,
): string {
  const head = `daemon: cannot take over ${read.path}: ${read.reason}`;
  if (!disposal.moved)
    return `${head}; cannot move it to ${disposal.target}: ${disposal.cause}; the next start tries again; its session stays in its tab`;
  const tab = read.tab === null ? 'its tab' : `the tab ${clip(printable(read.tab))}`;
  const state =
    session === 'gone'
      ? 'its session has ended'
      : session === 'runs'
        ? `its session still runs in ${tab}: close the tab when its work is done`
        : session === 'unknown'
          ? `the state of its session in ${tab} is unknown`
          : 'it names no session';
  return `${head}; moved it to ${disposal.target}; ${state}`;
}

export async function takeOverRuns(
  { place, entries, lifecycle, runLifecycle, slots }: Scope,
  { hooksOf, journal, launch }: Runs,
  { takeOver }: Auto,
  { queue }: DaemonQueue,
): Promise<void> {
  const { main, state: layout } = place;
  for (const read of sessionsFirst(await readRunRecords(layout.runs.path))) {
    if (read.kind === 'unread') {
      console.error(
        `daemon: cannot take over ${read.path}: ${read.reason}; the next start reads it again; its session stays in its tab`,
      );
      lifecycle.record({ run: read.id, issue: null }, () => [
        { type: 'run.refused', data: { reason: read.reason, moved: null, session: null } },
      ]);
      continue;
    }
    if (read.kind === 'refused') {
      const session = await refusalSession(read.barrier);
      const disposal = await disposeRunRecord(read.path, layout.refused, read.id, new Date());
      console.error(refusalLine(read, session, disposal));
      lifecycle.record({ run: read.id, issue: read.issue }, () => [
        {
          type: 'run.refused',
          data: { reason: read.reason, moved: disposal.moved ? disposal.target : null, session },
        },
      ]);
      continue;
    }
    const { record } = read;
    const run = launch(() => ({
      handle: createRun(place, record.input, {
        hooks: hooksOf(!unwatched(record.input.kind)),
        locks: createLockOwner(main),
        journal,
        lifecycle: runLifecycle,
        slots: record.input.kind === 'queue' ? queue.line : slots,
        from: record,
      }),
    }));
    if (record.input.kind === 'auto') takeOver(entries.get(run.handle.id) as Entry);
    await run.handle.admitted;
  }
}
