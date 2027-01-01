import { readAgentOrder, readWiredHosts } from '../../agent/order.ts';
import { readUsage } from '../../agent/usage.ts';
import { HostError } from '../../command/errors.ts';
import type { Config } from '../../config/core.ts';
import { type ExitCode, exits } from '../../contract/contract.ts';
import { versionFolderGone } from '../../install/version-folder.ts';
import type { Waiter, Why } from '../../slot/slot.ts';
import type { Io } from '../io/io.ts';
import type { EventOf, Own, StateOf } from '../machine/types.ts';
import { type QuotaRecovery, RecoveryError, validateRecovery } from '../quota-recovery.ts';

export async function resolving(at: StateOf<'resolving'>, io: Io): Promise<EventOf<Own['resolving']>> {
  const { stopped, removal, nextOperation, say, nextOf, halt, recovery } = io;
  const { main, root } = io.place;
  const issue = at.issue.number;
  const n = issue;
  const { retrying } = at.issue.loop;
  stopped();
  if (await versionFolderGone(root)) {
    await removal();
  }
  const current = await nextOperation();
  const bound = recovery as QuotaRecovery | null;
  let permit: Awaited<ReturnType<typeof validateRecovery>> | undefined;
  if (retrying && bound?.lane && bound.attempt)
    permit = await validateRecovery(main, issue, bound.attempt.id).catch((error: unknown) => {
      if (!(error instanceof RecoveryError)) throw error;
      say(error.message);
      return undefined;
    });
  const { next, decided, authority, linked, line } = await nextOf(n, current, halt.signal, permit);
  stopped();
  return {
    kind: 'resolved',
    operation: current,
    config: current.mainConfig as Config,
    next,
    decided,
    authority,
    linked,
    line,
    recovery: bound,
  };
}

export async function selecting(_at: StateOf<'selecting'>, io: Io): Promise<EventOf<Own['selecting']>> {
  const { common } = io.place;
  return {
    kind: 'selected',
    order: (await readAgentOrder(io.place.main)).order,
    wired: await readWiredHosts(io.place.main),
    usage: await readUsage(common),
    now: Date.now(),
  };
}

export async function quotaWait(at: StateOf<'quota-wait'>, io: Io): Promise<EventOf<Own['quota-wait']>> {
  const { recovery } = io;
  io.slots.leave(io.id);
  const n = at.issue.number;
  const { waitQuota } = io.issueOf(n, at.issue.loop.attempted);
  if (at.wait.kind === 'kept') {
    const waiting = at.wait.wait;
    const bound = recovery as QuotaRecovery | null;
    if (bound?.waitId !== waiting.waitId)
      throw new HostError(`daemon: #${n}: the quota wait record changed; start the run again`, exits.prerequisite);
    const woke = await waitQuota(waiting.authority, waiting.choice, bound.blocked, bound.nextResetAt, waiting);
    return { kind: 'woke', woke };
  }
  const { authority, choice, blocked, nextResetAt } = at.wait;
  return { kind: 'woke', woke: await waitQuota(authority, choice, blocked, nextResetAt) };
}

export async function slotWait(at: StateOf<'slot-wait'>, io: Io): Promise<EventOf<Own['slot-wait']>> {
  const { slots, id, stopped } = io;
  const issue = at.scope === 'issue' ? at.issue.number : at.number;
  io.mark('slot-wait');
  await io.note({ line: at.scope === 'issue' ? at.line : { ...at.line, step: at.step } });
  const { kind } = io.input;
  const step = at.scope === 'issue' ? at.resolution.next.step : at.step;
  const stop = AbortSignal.any([io.quit.signal, io.halt.signal]);
  const left = (reason = 'the run left the line for a free slot', code: ExitCode = exits.prerequisite) => {
    slots.leave(id);
    stopped();
    return new HostError(`#${issue}: Stop: ${reason}; nothing started`, code);
  };
  if (kind === 'auto') {
    if (!(await slots.reserve(id))) throw left('no slot is free', exits.done);
    if (stop.aborted) throw left();
    io.mark('starting');
    return { kind: 'slot-taken' };
  }
  const why: Why = at.line.next ? 'next' : kind === 'queue' || kind === 'resume' ? kind : 'run';
  const waiter: Waiter = { id, issue, step, why, at: at.line.at, next: at.line.next };
  const queued = () => {
    const { working, max } = slots.view();
    io.admit({ ok: true, waits: { working, max } });
  };
  await slots.wait(waiter, stop, queued).catch(() => {
    throw left();
  });
  if (stop.aborted) throw left();
  io.mark('starting');
  return { kind: 'slot-taken' };
}
