import { useSyncExternalStore } from 'react';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Board } from '../../types.ts';
import { store } from '../ui.ts';
import {
  type Change,
  handleUndone,
  type InboxState,
  isCounted,
  observe,
  opened,
  parseInbox,
  rowHandled,
  type Undo,
} from './inbox.ts';

const listeners = new Set<() => void>();
let repo: string | null = null;
let state: InboxState | null = null;
let last: Board | null = null;
let undo: Undo | null = null;
let version = 0;
let text: string | null = null;

const name = () => `inbox:${repo}`;

const publish = () => {
  version += 1;
  for (const listener of listeners) listener();
};

const reload = () => {
  const stored = store.get(name());
  if (stored === text) return;
  text = stored;
  state = parseInbox(stored);
  publish();
};

const commit = (next: InboxState | null) => {
  if (next === state) return;
  state = next;
  if (next !== null) {
    store.set(name(), JSON.stringify(next));
    text = store.get(name());
  }
  publish();
};

export const inboxStore = {
  get: (): InboxState | null => state,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  observe: (board: Board): ReadonlyMap<IssueKey, Change> => {
    last = board;
    if (repo !== board.repo) {
      repo = board.repo;
      undo = null;
      text = null;
      state = null;
    }
    reload();
    const read = observe(state, board, Date.now());
    commit(read.state);
    return read.raised;
  },
  opened: (number: IssueKey) => {
    reload();
    if (state !== null) commit(opened(state, number));
  },
  rowHandled: (numbers: readonly IssueKey[], isAll: boolean) => {
    reload();
    if (state === null || last === null) return;
    const handled = rowHandled(state, last, numbers, Date.now(), isAll);
    if (handled.undo === null) return;
    undo = handled.undo;
    commit(handled.state);
  },
  handleUndone: (): boolean => {
    reload();
    if (state === null || undo === null) return false;
    const restored = undo;
    undo = null;
    commit(handleUndone(state, restored));
    return true;
  },
  isCounted: (number: IssueKey): boolean => state !== null && last !== null && isCounted(state, last, number),
  canUndo: (): boolean => undo !== null,
  version: (): number => version,
};

export const useInbox = <T>(select: (state: InboxState | null, board: Board | null) => T): T =>
  useSyncExternalStore(inboxStore.subscribe, () => select(state, last));

addEventListener('storage', (event) => {
  if (repo === null || (event.key !== null && event.key !== store.key(name()))) return;
  reload();
  if (
    undo !== null &&
    Object.entries(undo.entries).some(([number, was]) => state?.entries[number as IssueKey]?.e !== was.e)
  )
    undo = null;
});
