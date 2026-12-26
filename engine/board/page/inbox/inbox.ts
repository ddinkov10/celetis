import { type IssueKey, parseKey } from '../../../lib/tracker/key.ts';
import type { Board, Column } from '../../types.ts';

export type Kind = 'needs' | 'failed' | 'done';
export type Change = 'ENTERED_NEEDS_YOU' | 'RUN_FAILED' | 'STEP_ENDED' | 'ISSUE_LANDED';
export type Entry = Readonly<{
  e: number;
  base: number;
  read: number;
  done: boolean;
  at: number;
  ended: Readonly<{ step: string; next: string | null }> | null;
  seen: Readonly<{ column: Column | null; failed: boolean; step: string | null; sha: string | null }>;
}>;
export type InboxState = Readonly<{ looked: number | null; entries: Readonly<Record<IssueKey, Entry>> }>;
export type Row = Readonly<{ number: IssueKey; kind: Kind; at: number; isUnread: boolean; ended: Entry['ended'] }>;
export type Undo = Readonly<{ entries: Readonly<Record<IssueKey, Entry>>; looked: number | null }>;

const DAY = 24 * 60 * 60 * 1000;
const LIMIT = 500;
const COLUMNS: readonly Column[] = ['needs', 'waiting', 'running', 'idle', 'human'];
const KINDS: readonly Kind[] = ['needs', 'failed', 'done'];
const UNSEEN: Entry['seen'] = { column: null, failed: false, step: null, sha: null };

type View = Readonly<{
  column: Column | null;
  failed: boolean;
  step: string | null;
  isHeld: boolean;
  sha: string | null;
  landedAt: number | null;
}>;

const readViews = (board: Board): ReadonlyMap<IssueKey, View> => {
  const views = new Map<IssueKey, View>();
  for (const column of COLUMNS)
    for (const card of board.columns[column]) {
      if (card.number === null || views.has(card.number)) continue;
      const failed = card.failure !== undefined || card.state === 'failed' || card.state === 'no-progress';
      views.set(card.number, {
        column,
        failed,
        step: card.step,
        isHeld: column === 'needs' || card.state === 'starts',
        sha: null,
        landedAt: null,
      });
    }
  for (const landed of board.history?.entries ?? []) {
    const at = Date.parse(landed.committedAt);
    const view = views.get(landed.number) ?? {
      column: null,
      failed: false,
      step: null,
      isHeld: false,
      sha: null,
      landedAt: null,
    };
    if (view.landedAt !== null && at <= view.landedAt) continue;
    views.set(landed.number, { ...view, sha: landed.sha, landedAt: at });
  }
  return views;
};

const viewsByBoard = new WeakMap<Board, ReadonlyMap<IssueKey, View>>();

const viewsOf = (board: Board): ReadonlyMap<IssueKey, View> => {
  const kept = viewsByBoard.get(board);
  if (kept !== undefined) return kept;
  const views = readViews(board);
  viewsByBoard.set(board, views);
  return views;
};

const advance = (prev: Entry | undefined, view: View, now: number, isFirstUse: boolean) => {
  const was = prev?.seen ?? UNSEEN;
  const isFresh = view.landedAt !== null && now - view.landedAt < DAY;
  const isStepless = view.column === null || (view.isHeld && view.step === null);
  const hasEnded = !isStepless && was.step !== null && view.step !== was.step;
  const hasLanded = view.sha !== null && view.sha !== was.sha && (isFresh || (!isFirstUse && prev !== undefined));
  const change: Change | null =
    view.failed && !was.failed
      ? 'RUN_FAILED'
      : view.column === 'needs' && was.column !== 'needs'
        ? 'ENTERED_NEEDS_YOU'
        : hasEnded
          ? 'STEP_ENDED'
          : hasLanded
            ? 'ISSUE_LANDED'
            : null;
  const entry: Entry = {
    e: (prev?.e ?? 0) + (change === null ? 0 : 1),
    base: prev?.base ?? 0,
    read: prev?.read ?? 0,
    done: (prev?.done ?? false) || hasEnded || hasLanded,
    at: change === null ? (prev?.at ?? now) : change === 'ISSUE_LANDED' ? (view.landedAt as number) : now,
    ended: hasEnded ? { step: was.step as string, next: view.step } : hasLanded ? null : (prev?.ended ?? null),
    seen: {
      column: view.column,
      failed: view.failed,
      step: isStepless ? was.step : view.step,
      sha: view.sha ?? was.sha,
    },
  };
  return { entry, change };
};

export function observe(
  state: InboxState | null,
  board: Board,
  now: number,
): { state: InboxState; raised: ReadonlyMap<IssueKey, Change> } {
  const views = viewsOf(board);
  const entries: Record<IssueKey, Entry> = { ...state?.entries };
  const raised = new Map<IssueKey, Change>();
  const isFirstUse = state === null || state.looked === null;
  const looked = state?.looked ?? (board.history === null ? null : now);
  let changed = state === null || looked !== state.looked;
  for (const [number, view] of views) {
    const prev = entries[number];
    const { entry, change } = advance(prev, view, now, isFirstUse);
    if (change !== null && (!isFirstUse || (prev !== undefined && change !== 'ISSUE_LANDED')))
      raised.set(number, change);
    if (JSON.stringify(entry) !== JSON.stringify(entries[number])) {
      entries[number] = entry;
      changed = true;
    }
  }
  const isWhole = board.history !== null && board.source.error === null;
  for (const [number, entry] of Object.entries(entries) as [IssueKey, Entry][])
    if (isWhole && !views.has(number) && entry.base === entry.e) {
      delete entries[number];
      changed = true;
    }
  const oldest = isWhole
    ? (Object.entries(entries) as [IssueKey, Entry][])
        .filter(([number]) => !views.has(number))
        .sort(([, a], [, b]) => b.at - a.at)
        .slice(LIMIT)
    : [];
  for (const [number] of oldest) delete entries[number];
  changed ||= oldest.length > 0;
  return { state: changed ? { looked, entries } : (state as InboxState), raised };
}

const look = (state: InboxState, board: Board, number: IssueKey) => {
  const entry = state.entries[number];
  if (entry === undefined) return null;
  const view = viewsOf(board).get(number);
  const kind: Kind | null = view?.failed ? 'failed' : view?.column === 'needs' ? 'needs' : entry.done ? 'done' : null;
  const isListed = kind !== null && entry.e !== entry.base;
  return { entry, kind, isListed };
};

export const isUnread = (state: InboxState, board: Board, number: IssueKey): boolean => {
  const found = look(state, board, number);
  return found?.isListed === true && found.entry.read !== found.entry.e;
};

export const isCounted = (state: InboxState, board: Board, number: IssueKey): boolean => {
  const found = look(state, board, number);
  return found !== null && (found.kind === 'needs' || found.kind === 'failed') && found.entry.e !== found.entry.base;
};

export function rowsOf(state: InboxState, board: Board): Row[] {
  const rows: Row[] = [];
  for (const number of Object.keys(state.entries) as IssueKey[]) {
    const found = look(state, board, number);
    if (found === null || found.kind === null || !found.isListed) continue;
    const { at, ended, read, e } = found.entry;
    rows.push({ number, kind: found.kind, at, isUnread: read !== e, ended });
  }
  return rows.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || b.at - a.at);
}

export function opened(state: InboxState, number: IssueKey): InboxState {
  const entry = state.entries[number];
  if (entry === undefined || entry.read === entry.e) return state;
  return { ...state, entries: { ...state.entries, [number]: { ...entry, read: entry.e } } };
}

export function rowHandled(
  state: InboxState,
  board: Board,
  numbers: readonly IssueKey[],
  now: number,
  isAll: boolean,
): { state: InboxState; undo: Undo | null } {
  const entries: Record<IssueKey, Entry> = { ...state.entries };
  const before: Record<IssueKey, Entry> = {};
  for (const number of numbers) {
    const found = look(state, board, number);
    if (found === null || !found.isListed) continue;
    before[number] = found.entry;
    entries[number] = { ...found.entry, base: found.entry.e, done: false };
  }
  const looked = isAll && state.looked !== null ? now : state.looked;
  if (Object.keys(before).length === 0 && looked === state.looked) return { state, undo: null };
  return { state: { looked, entries }, undo: { entries: before, looked: state.looked } };
}

export function handleUndone(state: InboxState, undo: Undo): InboxState {
  const entries: Record<IssueKey, Entry> = { ...state.entries };
  for (const [number, was] of Object.entries(undo.entries) as [IssueKey, Entry][]) {
    const current = entries[number];
    if (current !== undefined && current.e === was.e) entries[number] = { ...current, base: was.base, done: was.done };
  }
  return { looked: undo.looked ?? state.looked, entries };
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const isText = (value: unknown): value is string => typeof value === 'string';
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parseEntry = (value: unknown): Entry | null => {
  if (!isRecord(value) || !isRecord(value.seen)) return null;
  const { e, base, read, done, at, ended } = value;
  const { column, failed, step, sha } = value.seen;
  if (!isCount(e) || !isCount(base) || !isCount(read) || base > e || read > e) return null;
  if (typeof done !== 'boolean' || typeof at !== 'number' || !Number.isFinite(at)) return null;
  if (ended !== null && !(isRecord(ended) && isText(ended.step) && (ended.next === null || isText(ended.next))))
    return null;
  if (column !== null && !COLUMNS.includes(column as Column)) return null;
  if (typeof failed !== 'boolean' || (step !== null && !isText(step)) || (sha !== null && !isText(sha))) return null;
  return {
    e,
    base,
    read,
    done,
    at,
    ended:
      ended === null ? null : { step: (ended as { step: string }).step, next: (ended as { next: string | null }).next },
    seen: { column: column as Column | null, failed, step, sha },
  };
};

export function parseInbox(text: string | null): InboxState | null {
  if (text === null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(parsed)) return null;
  const entries: Record<IssueKey, Entry> = {};
  if (isRecord(parsed.entries))
    for (const [name, value] of Object.entries(parsed.entries)) {
      const number = parseKey(name);
      const entry = parseEntry(value);
      if (number !== null && entry !== null) entries[number] = entry;
    }
  return {
    looked: typeof parsed.looked === 'number' && Number.isFinite(parsed.looked) ? parsed.looked : null,
    entries,
  };
}
