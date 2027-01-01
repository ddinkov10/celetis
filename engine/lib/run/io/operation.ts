import { HostError } from '../../command/errors.ts';
import { type CheckoutIdentity, createOperation, type HostSelection, type Operation } from '../../command/operation.ts';
import type { Host } from '../../config/core.ts';
import { sourcePlugin } from '../../contract/check.ts';
import { exits } from '../../contract/contract.ts';
import { hostAvailability } from '../../host/host.ts';
import { hostAdapter, type Need, requireCan } from '../../host/hosts.ts';
import { requireWired } from '../../setup/status.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { permitHolds, type validateRecovery } from '../quota-recovery.ts';
import type { Scope } from './io.ts';
import type { Status } from './status.ts';

export function createOperations({ place, input, options, halted }: Scope, { stopped }: Status) {
  const { main, root } = place;
  const { hooks } = options;
  let checkout: CheckoutIdentity;
  let operation: Operation;
  let initial: Operation | undefined;
  let selection: HostSelection = input.selection;
  const removal = async (): Promise<never> => {
    hooks.removed();
    await halted;
    stopped();
    throw new HostError('', exits.prerequisite);
  };
  const fresh = () => createOperation(checkout, selection, 'main');
  const nextOperation = async () => {
    const current = initial ?? (await fresh());
    initial = undefined;
    return current;
  };
  const requireStart = async (n: IssueKey, host: Host, cwd: string, need: Need) => {
    requireCan(host, need, 'daemon');
    await requireWired(main, host, `daemon: #${n}`);
    await hostAdapter(host).checkHome();
    if ((await sourcePlugin(host, main, root)) === null) {
      const { requireUpdatePolicy } = await import('../../plugin/policy.ts');
      await (await import('../../update/lock.ts')).withPluginRead(host, async () => {
        await requireUpdatePolicy(host, cwd);
        if (cwd !== main) await requireUpdatePolicy(host, main);
      });
    }
    const availability = hostAvailability(host);
    if (!availability.available) throw new HostError(availability.cause, exits.prerequisite);
  };
  const nextOf = async (
    n: IssueKey,
    current: Operation,
    abort?: AbortSignal,
    permit?: Awaited<ReturnType<typeof validateRecovery>>,
  ) => {
    const { nextIssue } = await import('../../resolver/resolver.ts');
    const { lineOf } = await import('../../resolver/lines.ts');
    const keeps =
      permit && (async (lane: string) => lane === permit.lane && permitHolds(current.checkout.main as string, permit));
    const { next, decided, authority, linked, stderr } = await nextIssue(n, current, abort, keeps);
    process.stderr.write(stderr);
    return { next, decided, authority, linked, line: lineOf(n, next) };
  };
  return {
    get checkout() {
      return checkout;
    },
    set checkout(value: CheckoutIdentity) {
      checkout = value;
    },
    get operation() {
      return operation;
    },
    set operation(value: Operation) {
      operation = value;
    },
    get initial() {
      return initial;
    },
    set initial(value: Operation | undefined) {
      initial = value;
    },
    get selection() {
      return selection;
    },
    set selection(value: HostSelection) {
      selection = value;
    },
    removal,
    fresh,
    nextOperation,
    requireStart,
    nextOf,
  };
}

export type Operations = ReturnType<typeof createOperations>;
