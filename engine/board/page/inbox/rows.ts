import { useMemo, useSyncExternalStore } from 'react';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import { keyOf } from '../../view.ts';
import { openDetails, openIssue, screen } from '../board/state.ts';
import { useShellStore } from '../store.ts';
import { toast } from '../toast/toast.ts';
import { announce } from '../ui.ts';
import { type Row, rowsOf } from './inbox.ts';
import { inboxStore } from './store.ts';

const UNDO_LIFETIME = 10000;

export function useRows(): Row[] {
  const board = useShellStore((state) => state.inputs.board);
  const version = useSyncExternalStore(inboxStore.subscribe, inboxStore.version);
  return useMemo(() => {
    const state = inboxStore.get();
    return board && state ? rowsOf(state, board) : [];
  }, [board, version]);
}

export function useInboxPlace(number: IssueKey | null) {
  const rows = useRows();
  const at = rows.findIndex((row) => row.number === number);
  const row = rows[at];
  return row ? { row, next: rows[at + 1], at: at + 1, count: rows.length } : null;
}

export const openRow = (number: IssueKey) => {
  const key = keyOf({ number, sessionId: null });
  if (screen.index().byKey.has(key)) openDetails(key);
  else openIssue(number, 'status', 'history');
};

const handled = (title: string) => {
  toast(title, {
    action: { label: 'Undo', run: () => inboxStore.handleUndone() },
    lifetime: UNDO_LIFETIME,
  });
  announce(`${title}. Actions available.`);
};

export const handleRow = (row: Row) => {
  inboxStore.rowHandled([row.number], false);
  handled(`Handled #${row.number}`);
};

export const handleAll = (rows: readonly Row[]) => {
  inboxStore.rowHandled(
    rows.map((row) => row.number),
    true,
  );
  handled(`Handled ${rows.length} ${rows.length === 1 ? 'item' : 'items'}`);
};
