import { randomUUID } from 'node:crypto';
import { HostError } from '../command/errors.ts';
import type { Operation } from '../command/operation.ts';
import type { AgentChoice, Config } from '../config/core.ts';
import { type ExitCode, exits } from '../contract/contract.ts';
import type { Next } from '../resolver/lines.ts';
import { lineOf } from '../resolver/lines.ts';
import { nextIssue } from '../resolver/resolver.ts';
import { services } from '../services/services.ts';
import { issueLock, lockHolder } from '../state/locks.ts';
import type { IssueKey } from '../tracker/key.ts';
import {
  entryOf,
  explicitHost,
  parseQueueAction,
  pinnedRefusal,
  queueItem,
  queueOwner,
  queueView,
  readQueue,
  readQueueView,
  requireQueueChoice,
  updateQueue,
} from './queue.ts';
import type { QueueAction, QueueEntry, QueueReceipt, QueueRecord, QueueWake } from './types.ts';

function refuse(message: string, code: ExitCode = exits.prerequisite): never {
  throw new HostError(message, code);
}
const terminal = (next: Next | null) =>
  next?.kind === 'stop' && (next.reason === 'finished' || next.reason === 'wontfix');
const checkoutOf = (operation: Operation) => {
  const { main, common } = operation.checkout;
  if (main === null || common === null) refuse('queue: need a Git checkout', exits.usage);
  return { main, common };
};
export const emptyQueue = (record?: QueueRecord | null): QueueRecord => ({
  schema: 5,
  id: record?.id ?? randomUUID(),
  revision: record?.revision ?? 1,
  choice: null,
  numbers: [],
  entries: [],
});
const wakeOf = (record: QueueRecord): QueueWake | null =>
  record.choice ? { id: record.id, choice: record.choice } : null;
const withEntry = (record: QueueRecord, number: IssueKey, change: Partial<QueueEntry>): QueueRecord => ({
  ...record,
  entries: record.entries.map((entry) => (entry.number === number ? { ...entry, ...change } : entry)),
});
const starting = (): Partial<QueueEntry> => ({
  state: 'starting',
  activeHost: null,
  waitId: null,
  reason: null,
  act: null,
  launch: { token: randomUUID() },
});

async function receipt(operation: Operation, record: QueueRecord, wake: boolean): Promise<QueueReceipt> {
  const read = await readQueueView(operation);
  const view = read.record?.id === record.id ? read : queueView(record, [], read.error);
  return { view, wake: wake && view.record ? wakeOf(view.record) : null };
}

export async function admitQueue(operation: Operation, input: QueueAction): Promise<QueueReceipt> {
  const action = parseQueueAction(input);
  const { main, common } = checkoutOf(operation);
  const snapshot = await readQueue(main, common);
  const sameId = (record: QueueRecord | null) => {
    const { id } = action.expected;
    if (id !== (record?.id ?? null) && !(id === null && !record?.numbers.length))
      refuse('queue: the queue changed; refresh the queue');
  };
  sameId(snapshot);
  const choice = snapshot?.choice ?? operation.choice;
  requireQueueChoice(choice, operation.choice);
  const pinned = explicitHost(choice);
  let next: Next | null = null;
  if (action.kind === 'add' || action.kind === 'continue' || action.kind === 'retry') {
    const read = await nextIssue(action.number, operation);
    next = read.next;
    if (
      action.kind === 'retry' && action.step === null
        ? !terminal(next)
        : next.kind !== 'run' || next.step !== action.step
    )
      refuse(
        `queue: the displayed decision changed: ${lineOf(action.number, next)}${next.kind === 'observed' && next.reason === 'unreadable' ? `\n${read.stderr}`.trimEnd() : ''}`,
      );
    const refusal = next.kind === 'run' && pinned ? await pinnedRefusal(main, pinned) : null;
    if (refusal) refuse(refusal);
  }
  let wake = false;
  const record = await updateQueue(
    main,
    async (current) => {
      sameId(current);
      const queued = current?.numbers.length ? current : null;
      if (action.kind === 'add') {
        if (queued?.numbers.includes(action.number)) refuse('queue: that issue is already queued');
        if (await lockHolder(main, issueLock(action.number))) refuse('queue: that issue already has a live owner');
        wake = true;
        return queued
          ? { ...queued, numbers: [...queued.numbers, action.number] }
          : { ...emptyQueue(current), choice, numbers: [action.number] };
      }
      if (!queued) refuse('queue: the queue is empty');
      const index = queued.numbers.indexOf(action.number);
      if (index < 0) refuse('queue: that issue is not queued');
      const entry = entryOf(queued, action.number);
      if (action.kind === 'move' || action.kind === 'remove') {
        if (entry) refuse('queue: only issues that have not started can be edited');
        const numbers = [...queued.numbers];
        if (action.kind === 'remove') {
          numbers.splice(index, 1);
          return numbers.length ? { ...queued, numbers } : emptyQueue(queued);
        }
        const target = index + (action.direction === 'up' ? -1 : 1);
        if (target < 0 || target >= numbers.length) refuse('queue: that move is not available');
        [numbers[index], numbers[target]] = [numbers[target] as IssueKey, action.number];
        return { ...queued, numbers };
      }
      if (!entry) refuse('queue: that action is not available; refresh the queue');
      const item = queueItem(entry, action.number, await queueOwner(main, action.number), next);
      if (!item.actions[action.kind]) refuse('queue: that action is not available; refresh the queue');
      wake = true;
      return withEntry(queued, action.number, { request: { step: action.step, retry: action.kind === 'retry' } });
    },
    common,
  );
  return receipt(operation, record, wake);
}

export async function reconcileQueue(operation: Operation, signal?: AbortSignal): Promise<QueueReceipt> {
  const { main, common } = checkoutOf(operation);
  let snapshot: QueueRecord | null;
  try {
    snapshot = await readQueue(main, common);
  } catch {
    return { view: await readQueueView(operation, signal), wake: null };
  }
  if (!snapshot?.numbers.length) return { view: await readQueueView(operation, signal), wake: null };
  const observations = new Map<IssueKey, Next>();
  for (const number of snapshot.numbers) {
    signal?.throwIfAborted();
    observations.set(number, (await nextIssue(number, operation, signal)).next);
  }
  let changed = false;
  const record = await updateQueue(
    main,
    async (current) => {
      signal?.throwIfAborted();
      if (!current) refuse('queue: the record disappeared during reconciliation');
      if (current.id !== snapshot.id) return current;
      const numbers: IssueKey[] = [];
      for (const number of current.numbers) {
        const observed = observations.get(number) ?? null;
        if (!terminal(observed) || (await lockHolder(main, issueLock(number)))) numbers.push(number);
      }
      if (numbers.length === current.numbers.length) return current;
      changed = true;
      if (!numbers.length) return emptyQueue(current);
      return { ...current, numbers, entries: current.entries.filter((entry) => numbers.includes(entry.number)) };
    },
    common,
  );
  const unreadable = record.numbers.find((number) => {
    const next = observations.get(number);
    return next?.kind === 'observed' && next.reason === 'unreadable';
  });
  const { view, wake } = await receipt(operation, record, changed && record.numbers.length > 0);
  if (unreadable) {
    view.error = `queue: cannot read #${unreadable} from ${services(operation.mainConfig as Config, main).tracker.name}; the issue remains queued`;
    view.actions = { add: false, edit: false };
    for (const item of view.items) item.actions = { continue: false, retry: false };
  }
  return { view, wake };
}

export async function failQueueLaunch(
  main: string,
  common: string,
  launch: Readonly<{ id: string; number: IssueKey; token: string }>,
  reason: string,
): Promise<void> {
  const { id, number, token } = launch;
  await updateQueue(
    main,
    async (current) => {
      if (!current) refuse('queue: the pending record disappeared');
      const entry = entryOf(current, number);
      if (current.id !== id || entry?.launch?.token !== token || (await queueOwner(main, number))) return current;
      return withEntry(current, number, {
        state: 'error',
        activeHost: null,
        waitId: null,
        launch: null,
        request: null,
        reason,
        act: 'Fix the launch failure, then use Try again.',
      });
    },
    common,
  );
}

export type QueueStarts = Readonly<{ id: string; choice: AgentChoice; starts: { number: IssueKey; token: string }[] }>;

export async function startQueue(
  main: string,
  common: string,
  options: { owned: (number: IssueKey) => boolean; restart: boolean; admit: boolean },
): Promise<QueueStarts | null> {
  if (!(await readQueue(main, common))?.choice) return null;
  let starts: { number: IssueKey; token: string }[] = [];
  const record = await updateQueue(
    main,
    async (current) => {
      starts = [];
      if (!current) refuse('queue: the record disappeared');
      if (!current.choice) return current;
      const free = async (number: IssueKey) => !options.owned(number) && !(await lockHolder(main, issueLock(number)));
      let next = current;
      for (const number of current.numbers) {
        const entry = entryOf(current, number);
        if (!entry) continue;
        if (entry.request === null && !(options.restart && entry.state === 'starting')) continue;
        if (!(await free(number))) continue;
        const change = starting();
        next = withEntry(next, number, change);
        starts.push({ number, token: (change.launch as { token: string }).token });
      }
      const fresh = options.admit ? current.numbers.find((number) => !entryOf(current, number)) : undefined;
      if (fresh !== undefined && (await free(fresh))) {
        const change = starting();
        next = {
          ...next,
          entries: [
            ...next.entries,
            {
              number: fresh,
              current: null,
              last: null,
              request: null,
              ...change,
            } as QueueEntry,
          ],
        };
        starts.push({ number: fresh, token: (change.launch as { token: string }).token });
      }
      return starts.length ? next : current;
    },
    common,
  );
  return record.choice && starts.length ? { id: record.id, choice: record.choice, starts } : null;
}
