import { writeFile } from 'node:fs/promises';
import { hostAdapter } from '../../host/hosts.ts';
import type { Identity } from '../../state/locks.ts';
import { startFiles } from '../../state/state.ts';
import type { IssueKey } from '../../tracker/key.ts';
import type { SessionWork } from '../../workflow/workflow.ts';
import { daemonOf } from '../barrier.ts';
import type { Io } from '../io/io.ts';
import type { EventOf, Facts, Own, SessionUsage, StateOf, Steered } from '../machine/types.ts';
import { observeSession, readSession, startupError, submitPrompt } from '../session.ts';
import {
  blocked,
  epicUnmoved,
  halting,
  haltingUnwatched,
  resumeFailure,
  sessionEnded,
  unwatchedEnded,
  usageOf,
} from './outcome.ts';

type Live = Steered & Readonly<{ ended: Promise<number | null>; barrier: Identity; startedMs: number }>;

function steered(session: Facts): Steered & Readonly<{ barrier: Identity; startedMs: number }> {
  const { step, record, next, authority, choice, ticket, capture, owned, barrier, startedMs } = session;
  if (
    step === 'assist' ||
    step === 'accept-epic' ||
    !record ||
    !next ||
    !authority ||
    !choice ||
    !ticket ||
    !capture ||
    !owned ||
    !barrier ||
    startedMs === null
  )
    throw new Error('run record: the session of an issue run lacks its facts');
  return {
    ...session,
    step,
    record,
    next,
    authority,
    choice,
    ticket,
    capture,
    owned,
    barrier: { pid: barrier.pid, start: barrier.start },
    startedMs,
  };
}

async function begunLive(at: Extract<StateOf<'live'>, { scope: 'issue'; fresh: true }>, io: Io): Promise<Live> {
  const { ledger, daemon, publish } = io;
  const issue = at.issue.number;
  const { barrier, exit: ended, session: steering } = at;
  const stepHost = steering.host;
  ledger.stepEnd.issue = issue;
  ledger.stepEnd.owner = daemon;
  await publish(stepHost, 'checking', null);
  return { ...steering, ended, barrier, startedMs: Date.now() };
}

async function adoptedLive(at: Extract<StateOf<'live'>, { scope: 'issue'; fresh: false }>, io: Io): Promise<Live> {
  const { ledger, daemon, publish, sessionExit } = io;
  const issue = at.issue.number;
  const { session } = at;
  const s = steered(session);
  ledger.stepEnd.issue = issue;
  ledger.stepEnd.owner = daemon;
  await publish(s.host, 'checking', null);
  ledger.watchDir = session.folder;
  return { ...s, ended: sessionExit(session.folder, s.barrier) };
}

async function watchAcceptance(
  io: Io,
  n: IssueKey,
  ended: Promise<number | null>,
  barrier: Identity,
): Promise<() => Promise<void>> {
  const session = io.recorded?.session;
  const id = session?.owned?.sessionId;
  if (io.input.kind !== 'accept' || !session || !id || session.startedMs === null) return async () => {};
  const { watch, stepEnd } = io.ledger;
  stepEnd.issue = n;
  stepEnd.owner = await daemonOf();
  await io.publish(session.host, 'checking', null);
  const watcher = new AbortController();
  watch.watcher = watcher;
  const start = { kind: 'stop', reason: 'epic-waits', ...io.input.wait } as const;
  watch.watching = io
    .endAtNewResult(n, session.host, id, start, session.startedMs, ended, barrier, watcher.signal)
    .then(async (exiting) => {
      if (!exiting) await io.clearStepEnd();
    })
    .catch(() => io.clearStepEnd());
  return async () => {
    watcher.abort();
    await watch.watching;
    watch.watching = undefined;
    watch.watcher = undefined;
    await io.clearStepEnd();
    stepEnd.issue = undefined;
  };
}

async function unwatchedEnd(
  io: Io,
  n: IssueKey,
  work: SessionWork,
  ended: Promise<number | null>,
  barrier: Identity,
  terminal: string,
  usage: SessionUsage | null,
): Promise<EventOf<Own['live']>> {
  const watch = new AbortController();
  const signal = AbortSignal.any([watch.signal, io.detach.signal]);
  const endWatch = await watchAcceptance(io, n, ended, barrier);
  const failing = usage && io.watchFailure(n, usage.ticket, usage.capture, terminal, signal);
  io.openStop();
  try {
    const code = await io.sessionEnd(ended);
    watch.abort();
    await failing;
    await endWatch();
    const stop = io.claimStop();
    if (stop) return await haltingUnwatched(io, barrier, n, stop);
    const failed = await resumeFailure(io, n, work, code, terminal, usage);
    return unwatchedEnded(code, io.recorded?.session?.owned?.id ?? null, failed, await epicUnmoved(io, n));
  } finally {
    watch.abort();
    io.claimStop();
  }
}

async function liveUnwatched(
  at: Extract<StateOf<'live'>, { scope: 'unwatched'; fresh: true }>,
  io: Io,
): Promise<EventOf<Own['live']>> {
  const { noteBarrier, releaseBarrier } = io;
  const { barrier, exit: ended } = at;
  await noteBarrier(barrier, Date.now());
  await releaseBarrier();
  const { press } = at;
  const pressing = new AbortController();
  if (press !== null)
    void submitPrompt(
      `#${at.number}`,
      at.host,
      at.terminal,
      press.tab,
      press.prompt,
      io.place.main,
      press.sessionId,
      Math.floor(press.startedAt / 1000),
      AbortSignal.any([pressing.signal, io.detach.signal]),
    );
  try {
    return await unwatchedEnd(io, at.number, at.work, ended, barrier, at.terminal, at.usage);
  } finally {
    pressing.abort();
  }
}

async function adoptedUnwatched(
  at: Extract<StateOf<'live'>, { scope: 'unwatched'; fresh: false }>,
  io: Io,
): Promise<EventOf<Own['live']>> {
  const { sessionExit, mark, ledger } = io;
  const { session } = at;
  const exit = sessionExit(session.folder, session.barrier);
  mark('running');
  ledger.watchDir = session.folder;
  return unwatchedEnd(io, at.number, session.step, exit, session.barrier, at.terminal, usageOf(session));
}

export async function live(at: StateOf<'live'>, io: Io): Promise<EventOf<Own['live']>> {
  if (at.scope === 'unwatched') return at.fresh ? liveUnwatched(at, io) : adoptedUnwatched(at, io);
  const { clearStepEnd, endWhenDone, watchUsage, watchFailure, detach, noteBarrier, releaseBarrier, sessionEnd, say } =
    io;
  const { watch, stepEnd } = io.ledger;
  const hooks = io.issueHooks;
  const issue = at.issue.number;
  const n = issue;
  const { endAttempt } = io.issueOf(n);
  const s = at.fresh ? await begunLive(at, io) : await adoptedLive(at, io);
  let watchError: unknown;
  watch.watcher = new AbortController();
  watch.watching = endWhenDone(n, s.next, s.record, s.announced, s.startedMs, s.ended, s.barrier, watch.watcher.signal)
    .then(async (exiting) => {
      if (!exiting) await clearStepEnd();
    })
    .catch(async (error: unknown) => {
      await clearStepEnd();
      watchError = error;
    });
  const usageWatch = new AbortController();
  const watched = AbortSignal.any([usageWatch.signal, detach.signal]);
  if (at.fresh) {
    await hooks?.beforeStart?.(s.next, s.host);
  }
  if (at.fresh) {
    await noteBarrier(s.barrier, s.startedMs, { request: null });
    await releaseBarrier();
    const adapter = hostAdapter(s.host);
    if (adapter.promptWaits)
      void submitPrompt(
        `#${n}`,
        s.host,
        at.terminal,
        at.tab,
        adapter.stepPrompt(s.record.step, n),
        s.record.checkout,
        s.announced,
        Math.floor(s.startedMs / 1000),
        watched,
      );
  }
  io.openStop();
  const refusal = watchUsage(n, s.ticket, s.capture, watched);
  const failing = watchFailure(n, s.ticket, s.capture, at.terminal, watched);
  try {
    const ending = sessionEnd(s.ended);
    ending.catch(() => {});
    let refused = await Promise.race([ending.then(() => null), refusal]);
    if (refused?.observation.kind === 'blocked' && s.choice.kind === 'explicit') {
      say(
        `#${n}: the explicit agent ${s.host} reports: ${refused.observation.reason} The session stays open; no other agent starts.`,
      );
      refused = null;
    } else if (refused?.observation.kind === 'blocked' && io.stopping) {
      const first = await Promise.race([
        ending.then(() => 'ended' as const),
        io.flagCleared().then(() => 'kept' as const),
      ]);
      if (first === 'ended') refused = null;
    }
    if (refused?.observation.kind !== 'blocked') {
      const exitCode = await ending;
      const stop = io.claimStop();
      usageWatch.abort();
      await refusal;
      await failing;
      watch.watcher?.abort();
      await watch.watching;
      watch.watching = undefined;
      watch.watcher = undefined;
      await clearStepEnd();
      stepEnd.issue = undefined;
      if (watchError !== undefined) throw watchError;
      return stop ? await halting(io, s, s.barrier, at.tab, stop) : sessionEnded(io, issue, s, exitCode, at.terminal);
    }
    io.claimStop();
    const reason = refused.observation.reason;
    usageWatch.abort();
    await failing;
    watch.watcher?.abort();
    const ownership = await endAttempt(s, s.barrier);
    await watch.watching;
    watch.watching = undefined;
    watch.watcher = undefined;
    await clearStepEnd();
    stepEnd.issue = undefined;
    if (watchError !== undefined) throw watchError;
    return blocked(io, s, reason, ownership, null);
  } finally {
    usageWatch.abort();
    io.claimStop();
  }
}

export async function ended(at: StateOf<'ended'>, io: Io): Promise<EventOf<Own['ended']>> {
  const stop = io.claimStop();
  if (at.scope === 'unwatched') {
    const { session } = at;
    const code = await io.sessionExit(session.folder, session.barrier);
    if (stop) return haltingUnwatched(io, session.barrier, at.number, stop);
    const failed = await resumeFailure(io, at.number, session.step, code, at.terminal, usageOf(session));
    return unwatchedEnded(code, session.owned?.id ?? null, failed, await epicUnmoved(io, at.number));
  }
  const { sessionExit, observeUsage, usageWarning, locks } = io;
  const { main, common } = io.place;
  const { watchDir } = io.ledger;
  const { session, terminal, tab } = at;
  const issue = at.issue.number;
  const n = issue;
  const { endAttempt } = io.issueOf(n);
  const s = steered(session);
  const exitCode = await sessionExit(session.folder, s.barrier);
  const startedAt = Math.floor(s.startedMs / 1000);
  let shown: string | null = null;
  if ((await readSession(main, issue, common, locks)).session_id === null) {
    const adapter = hostAdapter(s.host);
    const claim = await adapter.claim(main, adapter.stepPrompt(s.record.step, issue), s.announced, startedAt);
    const result = await observeSession(s.record, claim, startedAt, locks);
    if (result.kind === 'refused') {
      await writeFile(startFiles(watchDir).error, '');
      shown = await startupError(issue, s.host, result, terminal, tab);
    }
  }
  if (stop) return halting(io, s, s.barrier, tab, stop);
  const observed = await observeUsage(n, s.ticket, s.capture, usageWarning(n));
  if (observed?.observation.kind === 'blocked' && s.choice.kind === 'default')
    return blocked(io, s, observed.observation.reason, await endAttempt(s, s.barrier), { code: exitCode });
  return sessionEnded(io, issue, s, exitCode, terminal, shown);
}
