import { useSyncExternalStore } from 'react';
import type { QueueAction, QueueEntry, QueueItem, QueueRecord, QueueView } from '../../../lib/queue/types.ts';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Board, Card } from '../../types.ts';
import { knownAgent } from '../../view.ts';
import { queueSize } from '../home.ts';
import { shellStore } from '../store.ts';
import { toast } from '../toast/toast.ts';
import { announce, toastServerDown } from '../ui.ts';

export type QueueState = Readonly<{
  board: Board | null;
  submitted: QueueView | null;
  agent: string;
  isBusy: boolean;
  isUncertain: boolean;
  state: 'empty' | 'running' | 'me-gate' | 'error';
  isAuthoritative: boolean;
  chosen: string | null;
  available: (Card & { number: IssueKey })[];
}>;

const recordedHost = (record: QueueRecord | null | undefined) =>
  record?.choice?.kind === 'explicit' ? record.choice.host : null;
const chosenHost = (record: QueueRecord | null | undefined) => (record?.choice ? recordedHost(record) : agent || null);

let board: Board | null = null;
let submitted: QueueView | null = null;
let agent = '';
let busy = false;
let uncertain = false;
const retired = new Set<string>();
const listeners = new Set<() => void>();
let snapshot: QueueState = {
  board,
  submitted,
  agent,
  isBusy: busy,
  isUncertain: uncertain,
  state: 'empty',
  isAuthoritative: false,
  chosen: null,
  available: [],
};
const cards = () => Object.values(board?.columns ?? {}).flat();
const available = () => {
  const queued = new Set(submitted?.record?.numbers);
  return cards().flatMap(({ number, ...card }) =>
    number !== null && !queued.has(number) && !card.sessionId && card.run && card.step ? [{ ...card, number }] : [],
  );
};
const find = (number: IssueKey) => cards().find((card) => card.number === number);
const expected = () => ({ id: submitted?.record?.id ?? null });
const closed = (items: readonly QueueItem[]) =>
  items.map((item) => ({ ...item, actions: { continue: false, retry: false } }));
const isActive = (view: QueueView) =>
  view.actions.add || view.actions.edit || view.items.some((item) => item.actions.continue || item.actions.retry);
const authoritative = () => Boolean(submitted && board?.queue && !uncertain && !board?.source.error);

function accept(view: QueueView): void {
  const old = submitted?.record;
  const next = view.record;
  if (next && (retired.has(next.id) || (old?.id === next.id && next.revision < old.revision))) return;
  if (!next && old) {
    submitted = {
      ...(submitted as QueueView),
      error: view.error ?? 'The queue record is unavailable. Refresh before acting.',
      actions: { add: false, edit: false },
      items: closed((submitted as QueueView).items),
    };
    return;
  }
  if (old && next && old.id !== next.id) retired.add(old.id);
  submitted = view;
}
const FAILURES: Record<QueueAction['kind'], string> = {
  add: 'Add to queue failed',
  move: 'Move failed',
  remove: 'Remove from queue failed',
  continue: 'Continue failed',
  retry: 'Try again failed',
};
const request = async (action: QueueAction) => {
  if (busy || !authoritative()) return;
  busy = true;
  announce('Saving the queue');
  emit();
  let isDown = false;
  const signal = AbortSignal.timeout(150_000);
  try {
    const response = await fetch('/api/queue', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action,
        ...(action.kind === 'add' && chosenHost(submitted?.record) ? { agent: chosenHost(submitted?.record) } : {}),
      }),
      signal,
    }).catch((cause: unknown) => {
      isDown = cause instanceof TypeError;
      throw cause;
    });
    const body = (await response.json().catch(() => null)) as QueueView | { error?: unknown } | null;
    if (!response.ok || body === null)
      throw new Error(typeof body?.error === 'string' ? body.error : `the server answered ${response.status}`);
    accept(body as QueueView);
    announce(action.kind === 'add' ? `#${action.number} is saved in the queue` : 'The queue is saved');
  } catch (error) {
    uncertain = true;
    if (isDown) toastServerDown(FAILURES[action.kind]);
    else if (signal.aborted)
      toast('Queue action needs a refresh', {
        detail: 'No answer came in time. Check the saved queue before another attempt.',
        isError: true,
      });
    else
      toast(FAILURES[action.kind], {
        detail: error instanceof Error ? error.message : String(error),
        isError: true,
      });
    try {
      const response = await fetch('/api/queue', { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error('Queue state is unavailable');
      const view = (await response.json()) as QueueView;
      accept(view);
      uncertain = !isActive(view);
    } catch {
      uncertain = true;
    }
    announce('Check the saved queue before another attempt');
  } finally {
    busy = false;
    emit();
  }
};
export type EntryView = Readonly<{ entry: QueueEntry; item: QueueItem | null }>;
const entryView = (number: IssueKey): EntryView | null => {
  const entry = submitted?.record?.entries.find((one) => one.number === number);
  return entry ? { entry, item: submitted?.items.find((one) => one.number === number) ?? null } : null;
};
const stateOf = (): QueueState['state'] => {
  const record = submitted?.record;
  if (!record?.numbers.length) return 'empty';
  if (record.entries.some((entry) => entry.state === 'me-gate')) return 'me-gate';
  if (submitted?.error || submitted?.items.some((item) => item.error)) return 'error';
  return 'running';
};
const hostAvailable = (host: string | null) => {
  const next = host ?? (board?.next?.kind === 'start' ? board.next.host : null);
  return next === null || (!!board && knownAgent(board.registry, next) && board.agents?.[next]?.available === true);
};

function emit(): void {
  if (!board) return;
  shellStore.setInputs({
    queueCount: queueSize(submitted),
  });
  snapshot = {
    board,
    submitted,
    agent,
    isBusy: busy,
    isUncertain: uncertain,
    state: stateOf(),
    isAuthoritative: authoritative(),
    chosen: chosenHost(submitted?.record),
    available: available(),
  };
  for (const listener of listeners) listener();
}

function update(next: Board): void {
  board = next;
  const before = submitted?.record?.numbers.length;
  if (board.queue) {
    accept(board.queue);
    if (!board.source.error && isActive(board.queue)) uncertain = false;
  }
  emit();
  const left = submitted?.record?.numbers.length ?? 0;
  if (before !== undefined && submitted?.record && before > left)
    announce(`${left} ${left === 1 ? 'issue remains' : 'issues remain'} in the queue`);
}

export const queueStore = {
  get: (): QueueState => snapshot,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  update,
  act: request,
  expected,
  setAgent: (value: string) => {
    agent = value;
    emit();
  },
  hostAvailable,
  find,
  entry: entryView,
  refresh: (): Promise<void> => shellStore.handlers().readAgain(),
};

export const useQueue = <T>(select: (state: QueueState) => T): T =>
  useSyncExternalStore(queueStore.subscribe, () => select(snapshot));
