import { randomUUID } from 'node:crypto';
import { readAgentOrder, readWiredHosts } from '../../agent/order.ts';
import { readUsage, type UsageState } from '../../agent/usage.ts';
import { HostError } from '../../command/errors.ts';
import type { AgentChoice, Host } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { canRun } from '../../host/hosts.ts';
import { hosts } from '../../host/names.ts';
import { recordEvent } from '../../state/events.ts';
import { type Identity, issueLock } from '../../state/locks.ts';
import type { IssueKey } from '../../tracker/key.ts';
import type { Step } from '../../workflow/workflow.ts';
import { type AttemptEnd, endOwnedAttempt } from '../attempt-end.ts';
import type { Admission } from '../engine.ts';
import type { Steered } from '../machine/types.ts';
import {
  type QuotaBlock,
  type QuotaRecovery,
  quotaWake,
  type RecoveryAuthority,
  readRecovery,
  updateRecovery,
} from '../quota-recovery.ts';
import type { RunRecord } from '../record.ts';
import type { Scope } from './io.ts';
import type { IssueHooks } from './queue.ts';
import type { Status } from './status.ts';

function renewedHost(
  order: readonly Host[],
  wired: readonly Host[],
  step: Step,
  usage: UsageState,
  seen: NonNullable<RunRecord['wait']>['seen'],
): boolean {
  const eligible = order.filter((each) => canRun(each, { kind: 'step', step }) && wired.includes(each));
  return (
    !eligible.length ||
    eligible.some((each) => {
      const now = usage[each];
      const before = seen[each];
      return (
        now !== null &&
        now.block === null &&
        (before === null || now.ordinal !== before.ordinal || now.sequence !== before.sequence)
      );
    })
  );
}

export function createRecovery(
  { place, rest }: Scope,
  { mark, say, stopped, note, ownedOf }: Status,
  issueHooks: IssueHooks | undefined,
  admit: (admission: Admission) => void,
  daemon: () => Identity,
) {
  const { main, common } = place;
  let recovery: QuotaRecovery | null = null;
  const blockedText = (blocked: readonly QuotaBlock[]) =>
    blocked
      .map(
        (each) =>
          `${each.host}: ${each.reason} Reset: ${each.resetAt === null ? 'unknown' : new Date(each.resetAt).toISOString()}`,
      )
      .join('; ') || 'no included agent can start';
  const issueOf = (n: IssueKey, attempted: readonly Host[] = []) => {
    const issue = n;
    const hooks = issueHooks;
    const saveRecovery = async (
      authority: RecoveryAuthority,
      choice: AgentChoice,
      change: (current: QuotaRecovery) => QuotaRecovery,
    ) => {
      stopped();
      recovery = await updateRecovery(main, issue, (current) =>
        change(
          current ?? {
            schema: 4,
            id: randomUUID(),
            revision: 1,
            issue,
            authority,
            main,
            common,
            lane: null,
            choice,
            attempt: null,
            prior: [],
            daemon: daemon(),
            lock: issueLock(issue),
            attempted: [],
            state: 'recovering',
            waitId: null,
            wake: null,
            blocked: [],
            nextResetAt: null,
          },
        ),
      );
    };
    const endRecovery = async () => {
      stopped();
      if (recovery) await updateRecovery(main, issue, () => null);
      recovery = null;
    };
    const waitQuota = async (
      authority: RecoveryAuthority,
      choice: AgentChoice,
      blocked: readonly QuotaBlock[],
      nextResetAt: number | null,
      kept: RunRecord['wait'] = null,
    ) => {
      admit({ ok: true });
      const waitId = kept?.waitId ?? randomUUID();
      if (!kept)
        await saveRecovery(authority, choice, (current) => ({
          ...current,
          state: 'waiting',
          waitId,
          wake: null,
          blocked: [...blocked],
          nextResetAt,
          attempted: [...attempted],
        }));
      mark('quota-wait');
      const deadline =
        nextResetAt === null ? 'no reset is known' : `the run waits until ${new Date(nextResetAt).toISOString()}`;
      const line = `#${n}: all default agents are limited (${blockedText(blocked)}); ${deadline}. Retry: celetis run retry ${n} ${waitId}`;
      say(line);
      if (!kept) {
        recordEvent({ name: 'quota-wait', message: `daemon: ${line}`, issue });
        await hooks?.onWait?.(waitId, line);
      }
      const snapshot = kept ? null : await readUsage(common);
      const seenOf = (host: Host) => {
        const each = snapshot?.[host];
        return each ? { ordinal: each.ordinal, sequence: each.sequence } : null;
      };
      const seen =
        kept?.seen ??
        (Object.fromEntries(hosts.map((host) => [host, seenOf(host)])) as NonNullable<RunRecord['wait']>['seen']);
      await note({ wait: { waitId, authority, choice, seen } });
      for (;;) {
        stopped();
        const current = await readRecovery(main, issue);
        if (!current || current.waitId !== waitId)
          throw new HostError(`daemon: #${n}: the quota wait record changed; start the run again`, exits.prerequisite);
        const usage = await readUsage(common);
        const renewed = renewedHost(
          (await readAgentOrder(main)).order,
          await readWiredHosts(main),
          authority.step,
          usage,
          seen,
        );
        const woke = quotaWake(current, Date.now()) ?? (renewed ? 'available' : null);
        if (woke) {
          await saveRecovery(authority, choice, (record) => ({ ...record, state: 'recovering', attempted: [] }));
          mark('starting');
          return woke;
        }
        await rest(1000);
      }
    };
    const endAttempt = async (s: Steered, barrier: Identity): Promise<AttemptEnd> => {
      await saveRecovery(s.authority, s.choice, (record) => ({
        ...record,
        attempt: { ...s.owned, sessionId: s.ticket.attempt.sessionId },
        state: 'recovering',
      }));
      return endOwnedAttempt(s.ticket.attempt, ownedOf(barrier));
    };
    return { saveRecovery, endRecovery, waitQuota, endAttempt };
  };
  return {
    get recovery() {
      return recovery;
    },
    set recovery(value: QuotaRecovery | null) {
      recovery = value;
    },
    issueOf,
  };
}
