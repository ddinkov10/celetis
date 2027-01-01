import { AsyncResource } from 'node:async_hooks';
import { HostError } from '../../command/errors.ts';
import { exits } from '../../contract/contract.ts';
import { stopKeptLine } from '../../daemon/types.ts';
import type { EndCause } from '../../failure/failure.ts';
import { hostAdapter } from '../../host/hosts.ts';
import { controllingTerminal, processStart, processTable } from '../../process/identity.ts';
import { sameStart } from '../../process/start.ts';
import { openJob, sessionJobName } from '../../process/windows.ts';
import type { Identity } from '../../state/locks.ts';
import { closeTerminal } from '../../terminal/terminal.ts';
import { type OwnedSession, recordMembers, type StopEvidence } from '../attempt-end.ts';
import type { RunState, RunView } from '../engine.ts';
import { die } from '../fault.ts';
import type { RunRecord } from '../record.ts';
import type { Scope } from './io.ts';

const attentive: ReadonlySet<RunState> = new Set(['running', 'checking', 'waiting', 'exiting', 'stopping']);

export function createStatus({ id, input, options, detach, quit, tab }: Scope, from: RunRecord | undefined) {
  const { filter } = options;
  let shown: RunView = {
    issue: input.kind === 'queue' ? null : input.number,
    numbers: null,
    step: null,
    host: null,
    tab: null,
    state: 'starting',
    changedMs: Date.now(),
    barrier: null,
    revision: null,
    terminal: null,
    turn: null,
    failure: null,
    hold: null,
  };
  let stop: NonNullable<RunRecord['stop']> | null = from?.stop ?? null;
  let evidence: StopEvidence | null = null;
  let held: RunState = shown.state;
  let open = false;
  let claimed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const frame = new AsyncResource('run-io');
  let kept = Promise.withResolvers<void>();
  const mark = (next: RunState) => {
    if (stop) held = next;
    const label = stop && next !== 'ending' && next !== 'finished' ? 'stopping' : next;
    const before = shown.state;
    shown = {
      ...shown,
      state: label,
      changedMs: Date.now(),
      ...(attentive.has(label) ? {} : { terminal: null, turn: null }),
    };
    if (label !== before)
      options.lifecycle.record({ run: id, issue: shown.issue }, () => [
        { type: 'run.status', data: { from: before, to: label } },
      ]);
  };
  let told: string | null = null;
  const say = (message: string) => {
    if (filter.repeat && message === filter.said) return false;
    filter.said = message;
    told = `daemon: ${message}`;
    console.log(told);
    return true;
  };
  const stopped = () => {
    if (detach.signal.aborted) throw new HostError('', exits.prerequisite);
  };
  // A detach keeps the owner records for the next daemon.
  const handOff = () => !detach.signal.aborted;
  let fact: RunRecord | null = from ?? null;
  let self: Identity | undefined;
  const note = async (change: Partial<RunRecord> = {}) => {
    if (!self?.start) self = { pid: process.pid, start: await processStart(process.pid) };
    const { stop: _stop, ...next }: RunRecord = {
      ...(fact ?? {
        schema: 5,
        id,
        daemon: self,
        input,
        issue: input.kind === 'queue' ? null : input.number,
        lock: null,
        queue: input.kind === 'queue' ? { id: input.id } : null,
        request: null,
        loop: {
          first: input.kind === 'number' ? 'any' : 'gated',
          last: null,
          lastHost: 'claude',
          exitCode: 0,
          started: false,
          attempted: [],
          retrying: false,
          retryBlocked: false,
          finished: null,
        },
        wait: null,
        session: null,
      }),
      ...change,
      daemon: self,
      state: shown.state,
      changedMs: shown.changedMs,
    };
    fact = stop ? { ...next, stop } : next;
    await options.journal(fact);
  };
  const expire = () => {
    if (!stop || claimed || detach.signal.aborted) return;
    if (!open) {
      timer = setTimeout(expire, 250);
      return;
    }
    evidence?.job?.close();
    evidence = null;
    stop = null;
    kept.resolve();
    kept = Promise.withResolvers<void>();
    mark(held);
    if (shown.issue !== null) say(stopKeptLine(shown.issue));
    note().catch((error: unknown) => console.error((error as Error).message));
  };
  const arm = () => {
    clearTimeout(timer);
    if (stop) timer = setTimeout(frame.bind(expire), Math.max(0, stop.at + 60_000 - Date.now()));
  };
  const openStop = () => {
    open = true;
  };
  const claimStop = () => {
    open = false;
    if (stop) {
      claimed = true;
      clearTimeout(timer);
    }
    return stop;
  };
  // An open session window and the flag change together, so a Stop is either refused or ends the run as a Stop.
  const requestStop = async (id: string, fresh?: EndCause) => {
    if (stop) return;
    if (shown.state === 'slot-wait') {
      quit.abort();
      return;
    }
    if (!open) die(`#${shown.issue} has no session that runs now`, exits.prerequisite);
    stop = fresh ? { terminal: id, at: Date.now(), fresh } : { terminal: id, at: Date.now() };
    claimed = false;
    mark(shown.state);
    try {
      await note();
    } catch (error) {
      if (!claimed) {
        stop = null;
        mark(held);
      }
      throw error;
    }
    arm();
    const session = fact?.session;
    if (session?.owned && session.barrier && hostAdapter(session.owned.host).terminatesAfterGrace) {
      const owned = ownedOf(session.barrier);
      let members: StopEvidence['members'] = null;
      let job: StopEvidence['job'] = null;
      try {
        if (process.platform === 'win32') job = openJob(sessionJobName(session.owned.id, ''));
        else members = await recordMembers(session.owned.id, owned);
      } catch {}
      evidence = { members, job, closedAt: performance.now() };
    }
    await closeTerminal(id);
  };
  const takeEvidence = () => {
    const taken = evidence;
    evidence = null;
    return taken;
  };
  arm();
  const noteBarrier = async (barrier: Identity, startedMs: number, change: Partial<RunRecord> = {}) => {
    if (!fact?.session) return;
    const row = (await processTable())?.find((each) => each.pid === barrier.pid);
    await note({
      ...change,
      session: {
        ...fact.session,
        barrier: {
          ...barrier,
          shell: row ? row.ppid : null,
          tty: row && controllingTerminal(row.tty) ? row.tty : null,
        },
        startedMs,
      },
    });
  };
  const ownedOf = (barrier: Identity): OwnedSession => {
    const recorded = fact?.session?.barrier;
    const same = recorded?.pid === barrier.pid && sameStart(recorded.start, barrier.start);
    return {
      ...barrier,
      terminal: tab.terminal,
      shell: same ? recorded.shell : null,
      tty: same ? recorded.tty : null,
      folder: same ? (fact?.session?.folder ?? null) : null,
    };
  };
  return {
    get shown() {
      return shown;
    },
    set shown(value: RunView) {
      shown = value;
    },
    get told() {
      return told;
    },
    set told(value: string | null) {
      told = value;
    },
    get stop() {
      return stop;
    },
    get fact() {
      return fact;
    },
    flagCleared: () => kept.promise,
    mark,
    say,
    stopped,
    handOff,
    note,
    openStop,
    claimStop,
    requestStop,
    takeEvidence,
    noteBarrier,
    ownedOf,
  };
}

export type Status = ReturnType<typeof createStatus>;
