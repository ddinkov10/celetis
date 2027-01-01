import { rm } from 'node:fs/promises';
import { HostError } from '../../command/errors.ts';
import { exits } from '../../contract/contract.ts';
import { updateQueue } from '../../queue/queue.ts';
import { issueLock } from '../../state/locks.ts';
import { startFiles } from '../../state/state.ts';
import { releasedLive } from '../barrier.ts';
import { die } from '../fault.ts';
import { flagsOf, type Io } from '../io/io.ts';
import type { EventOf, Own, StateOf } from '../machine/types.ts';

export async function closing(at: StateOf<'closing'>, io: Io): Promise<EventOf<Own['closing']>> {
  const { clearStepEnd, closeUnreleased, locks, handOff } = io;
  const { watch, stepEnd } = io.ledger;
  const n = at.number;
  io.slots.leave(io.id);
  watch.watcher?.abort();
  await watch.watching;
  await clearStepEnd();
  stepEnd.issue = undefined;
  await closeUnreleased();
  if (!io.keepsLock) await locks.release(issueLock(n), handOff());
  return { kind: 'closed', flags: flagsOf(io) };
}

export async function advancing(at: StateOf<'advancing'>, io: Io): Promise<EventOf<Own['advancing']>> {
  const { locks, nextOf, fresh, halt, stopped } = io;
  const { main, common } = io.place;
  if (io.queue === null) throw new HostError('daemon: queue: no submitted queue', exits.internal);
  const { id } = io.queue;
  const n = at.number;
  const { next } = await nextOf(n, await fresh(), halt.signal);
  stopped();
  if (next.kind !== 'stop' || (next.reason !== 'finished' && next.reason !== 'wontfix'))
    die('queue: cannot advance without a fresh closed resolver result', exits.prerequisite);
  try {
    io.queue = await updateQueue(
      main,
      async (current) => {
        if (!current || current.id !== id)
          throw new HostError('queue: identity changed during drain', exits.prerequisite);
        const numbers = current.numbers.filter((number) => number !== n);
        return {
          ...current,
          choice: numbers.length ? current.choice : null,
          numbers,
          entries: current.entries.filter((entry) => entry.number !== n),
        };
      },
      common,
      locks,
    );
  } catch (error) {
    io.storageFailed = true;
    throw error;
  }
  io.shown = { ...io.shown, numbers: io.queue.numbers };
  io.queueWritable = false;
  return { kind: 'advanced' };
}

export async function reporting(at: StateOf<'reporting'>, io: Io): Promise<EventOf<Own['reporting']>> {
  const { closeTabs, saveQueue } = io;
  const { error } = at;
  const reason = error instanceof Error ? error.message : String(error);
  await closeTabs();
  try {
    await saveQueue({
      state: 'error',
      activeHost: null,
      waitId: null,
      launch: null,
      reason,
      act: 'Fix the cause, then use Try again for the displayed step.',
      request: null,
    });
  } catch (failure) {
    return { kind: 'unsaved', line: (failure as Error).message };
  }
  return { kind: 'reported', issue: io.queueIssue };
}

export async function ending(_at: StateOf<'ending'>, io: Io): Promise<EventOf<Own['ending']>> {
  const { mark, ledger, shared, detach, closeUnreleased, closeTabs, clearStepEnd, locks, handOff } = io;
  io.claimStop();
  io.takeEvidence()?.job?.close();
  mark('ending');
  io.slots.leave(io.id);
  ledger.watch.watcher?.abort();
  await ledger.watch.watching;
  if (shared && !detach.signal.aborted) await closeUnreleased();
  else await closeTabs();
  // A released session that still runs reads its step text from the start folder at each turn.
  if (ledger.watchDir && !(await releasedLive(ledger.watchDir))) {
    await rm(startFiles(ledger.watchDir).pid, { force: true });
    await rm(ledger.watchDir, { recursive: true, force: true });
  }
  await clearStepEnd();
  if (!io.keepsLock) await locks.releaseAll(handOff());
  mark('finished');
  return { kind: 'cleaned' };
}
