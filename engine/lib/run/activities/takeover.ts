import { readFile, stat } from 'node:fs/promises';
import { createOperation } from '../../command/operation.ts';
import { explicitHost, queueSchema, readQueue } from '../../queue/queue.ts';
import { issueLock, type LockClaim } from '../../state/locks.ts';
import { startFiles } from '../../state/state.ts';
import { daemonOf, pidOf } from '../barrier.ts';
import { flagsOf, type Io } from '../io/io.ts';
import { keepSession } from '../io/usage.ts';
import { type EventOf, type Own, type Seen, type StateOf, unwatched } from '../machine/types.ts';
import { basisOf } from './start.ts';

export async function adopting(at: StateOf<'adopting'>, io: Io): Promise<EventOf<Own['adopting']>> {
  const { mark, locks, admit, rest, stopped } = io;
  const { record } = at;
  mark('taken-over');
  const { session } = record;
  const claimed = session?.barrier
    ? { pid: session.barrier.pid, start: session.barrier.start }
    : session
      ? pidOf(await readFile(startFiles(session.folder).pid, 'utf8').catch(() => ''))
      : null;
  const ownLock = record.lock ?? (record.queue && record.issue !== null ? issueLock(record.issue) : null);
  const legacy = record.queue !== null && (await queueSchema(io.place.common)) === 4;
  const names = (legacy ? ['queue', ownLock] : [ownLock]).filter((name) => name !== null);
  for (;;) {
    let claim: LockClaim = { kind: 'taken' };
    for (const name of names) {
      claim = await locks.adopt(name, claimed);
      if (claim.kind !== 'taken') break;
    }
    if (claim.kind === 'taken') break;
    if (claim.kind === 'held') return { kind: 'lock-held', holder: claim.holder, flags: flagsOf(io) };
    admit({ ok: true });
    await rest(2000);
    stopped();
  }
  if (legacy) {
    await readQueue(io.place.main, io.place.common, locks);
    await locks.release('queue', io.handOff());
  }
  return { kind: 'adopted', claimed, lock: ownLock };
}

export async function observing(at: StateOf<'observing'>, io: Io): Promise<EventOf<Own['observing']>> {
  const { note, locks, saveQueue, tabs, sessionPhase, ledger, checkout } = io;
  const { main, common } = io.place;
  const { record, claimed, lock: ownLock } = at;
  const { session } = record;
  const n = record.issue;
  keepSession(ledger.sessions, session?.owned);
  keepSession(ledger.sessions, session?.ticket?.attempt);
  await note({ lock: ownLock });
  if (record.queue) {
    const found = await readQueue(main, common, locks);
    const entry = found?.entries.find((one) => one.number === record.issue);
    if (!found || found.id !== record.queue.id || !entry || n === null) {
      return { kind: 'observed', seen: { kind: 'queue-changed' }, basis: basisOf(io.queue, n) };
    }
    io.queue = found;
    io.queueIssue = n;
    io.queueWritable = true;
    io.shown = { ...io.shown, numbers: io.queue.numbers };
    const pinned = explicitHost(io.queue.choice);
    io.selection = pinned === null ? {} : { saved: pinned };
    if (record.input.kind === 'queue' && entry.launch?.token === record.input.token)
      await saveQueue({ state: 'running', launch: null, request: null });
  }
  tabs.finished = record.loop.finished ?? '';
  let seen: Seen = { kind: 'no-session' };
  if (session) {
    io.terminal = session.terminal ?? '';
    io.tab = session.tab;
    const read = await sessionPhase(session);
    io.shown = {
      ...io.shown,
      issue: n,
      step: session.step,
      host: session.host,
      tab: io.tab,
      barrier: claimed,
      revision: session.revision ?? null,
      terminal: read === 'live' && io.terminal ? io.terminal : null,
    };
    if (read !== 'live') ledger.watchDir = session.folder;
    if (read === 'missing') {
      // A recorded barrier read pid, and ending removes pid first, so pid with no go proves no release.
      const neverReleased =
        session.barrier === null ||
        (await stat(startFiles(session.folder).pid).then(
          (found) => found.isFile(),
          () => false,
        ));
      return { kind: 'observed', seen: { kind: 'not-started', session, neverReleased }, basis: basisOf(io.queue, n) };
    }
    seen = { kind: read, session };
  }
  if (!unwatched(record.input.kind)) {
    io.operation = await createOperation(checkout, io.selection, 'main');
    io.initial = io.operation;
    io.daemon = await daemonOf();
  }
  return { kind: 'observed', seen, basis: basisOf(io.queue, n) };
}
