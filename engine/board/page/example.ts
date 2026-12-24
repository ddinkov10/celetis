import type { QueueAction, QueueView } from '../../lib/queue/types.ts';
import type { Board, Card } from '../types.ts';

// PROTOTYPE: example data. The dev server refuses each POST, so the queue acts change this record in memory.
const ID = '00000000-0000-4000-8000-000000000545';
let numbers: string[] | null = null;
const entries = new Map<string, { state: string; step: string; act: string | null; error: string | null }>();
let revision = 1;
let cards: Card[] = [];
const stepOf = (n: string) => cards.find((card) => card.number === n)?.step ?? 'implement';
const run = (step: string) => ({ kind: 'run', step, lane: 'feature', state: 'defined' });

const view = (): QueueView =>
  ({
    error: null,
    actions: { add: true, edit: (numbers ?? []).length > 0 },
    record: {
      schema: 5,
      id: ID,
      revision,
      choice: numbers?.length ? { kind: 'default' } : null,
      numbers: [...(numbers ?? [])],
      entries: (numbers ?? []).flatMap((number) => {
        const entry = entries.get(number);
        return entry
          ? [{ number, state: entry.state, activeHost: 'claude', waitId: null, current: run(entry.step), last: null, reason: null, act: entry.act, request: null, launch: null }]
          : [];
      }),
    },
    items: (numbers ?? []).map((number) => {
      const entry = entries.get(number);
      return {
        number,
        owner: null,
        next: run(entry?.step ?? stepOf(number)),
        error: entry?.error ?? null,
        actions: { continue: entry?.state === 'me-gate', retry: entry?.state === 'error' },
      };
    }),
  }) as unknown as QueueView;

export const exampleAct = async (action: QueueAction): Promise<QueueView> => {
  await new Promise((done) => setTimeout(done, 350));
  const list = numbers ?? [];
  const at = list.indexOf(action.number);
  if (action.kind === 'add') list.push(action.number);
  if (action.kind === 'remove') list.splice(at, 1);
  if (action.kind === 'move') {
    const waiting = list.filter((n) => !entries.has(n));
    const other = waiting[waiting.indexOf(action.number) + (action.direction === 'up' ? -1 : 1)];
    if (other) {
      const to = list.indexOf(other);
      list[to] = action.number;
      list[at] = other;
    }
  }
  if (action.kind === 'continue' || action.kind === 'retry') {
    const entry = entries.get(action.number);
    if (entry) entries.set(action.number, { ...entry, state: 'running', act: null, error: null });
  }
  numbers = list;
  revision += 1;
  return view();
};

export const example = (board: Board): Board => {
  const query = new URLSearchParams(location.search);
  if (query.get('data') === 'live') return board;
  cards = Object.values(board.columns).flat();
  if (numbers === null) {
    const pool = cards.filter((card) => card.number !== null && !card.sessionId && card.run && card.step);
    numbers = query.get('data') === 'empty' ? [] : pool.slice(0, 6).map((card) => card.number as string);
    const [a, b, c] = numbers;
    if (a) entries.set(a, { state: 'running', step: stepOf(a), act: null, error: null });
    if (b) entries.set(b, { state: 'me-gate', step: 'plan', act: 'Approve the spec, then continue.', error: null });
    if (c) entries.set(c, { state: 'error', step: 'verify', act: null, error: 'The verify gate failed.' });
  }
  const history = board.history && {
    ...board.history,
    entries: board.history.entries.map((entry, at) => (at === 1 ? { ...entry, visual: 'ready' as const } : at === 2 ? { ...entry, visual: 'making' as const } : entry)),
  };
  return { ...board, history, queue: view() } as Board;
};
