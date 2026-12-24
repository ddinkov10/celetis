import type { IssueKey } from '../../lib/tracker/key.ts';
import type { Board, Card } from '../types.ts';
import type { Row } from './inbox/inbox.ts';

// PROTOTYPE (#546): example data. `?data=live` shows the board as it is, `?data=rest` shows no wait and no failure.
const mode = new URLSearchParams(location.search).get('data') ?? 'busy';
const T0 = Date.now();
const MIN = 60 * 1000;
const at = (minutes: number) => new Date(T0 - minutes * MIN).toISOString();
const times = new Map<string, number>();

const waits = (card: Card, step: string, waitFor: string, minutes: number): Card => ({
  ...card,
  sessionId: `example-${card.number}`,
  agent: 'claude',
  type: 'feature',
  step,
  state: 'waits',
  waitFor,
  since: at(minutes),
});

export const example = (board: Board): Board => {
  if (mode !== 'busy') return board;
  const free = board.columns.idle.filter((card) => card.number !== null && !card.sessionId);
  const [a, b, c, d] = free.slice(0, 4);
  if (!a || !b || !c || !d) return board;
  const needs = [waits(a, 'plan', 'dialog', 38), waits(b, 'specify', 'turn', 134)];
  const failed: Card = {
    ...c,
    type: 'bug',
    step: 'verify',
    state: 'failed',
    since: at(61),
    failure: { cause: 'unknown' as never, label: 'The verify gate failed', detail: '', fix: null, retry: null, actions: [] },
  };
  times.set(String(a.number), T0 - 38 * MIN);
  times.set(String(b.number), T0 - 134 * MIN);
  times.set(String(c.number), T0 - 61 * MIN);
  const taken = new Set([a, b, c]);
  return {
    ...board,
    columns: {
      ...board.columns,
      needs: [...needs, ...board.columns.needs],
      idle: [failed, ...board.columns.idle.filter((card) => !taken.has(card))],
    },
    slots: {
      ...board.slots,
      line: [{ id: 'example', issue: d.number, step: 'plan', reason: 'no free slot', at: T0 - 12 * MIN } as never],
    },
  };
};

export const exampleRows = (rows: Row[]): Row[] =>
  mode === 'busy'
    ? rows.map((row) => ({ ...row, at: times.get(String(row.number as IssueKey)) ?? row.at }))
    : rows;
export const exampleLooked = (looked: number | null) =>
  mode === 'live' || looked === null || looked > T0 + 2000 ? looked : T0 - 13.4 * 60 * MIN;
