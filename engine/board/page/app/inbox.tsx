import { cn } from 'cn';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Board, Card as BoardCard } from '../../types.ts';
import { openIssue } from '../board/state.ts';
import { age, agentOf, clock, diffText, keyOf, signature, stateLabel } from '../../view.ts';
import { facts } from '../home.ts';
import { shellStore, useShellStore } from '../store.ts';
import { Badge } from '../ui/badge.tsx';
import { Button } from '../ui/button.tsx';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs.tsx';
import { Icon } from './icon.tsx';

type Kind = 'needs' | 'failed' | 'done';
type Row = { key: string; issue: IssueKey; kind: Kind; sig: string; title: string; number: string; detail: string; at: string; step: string | null };
type Saved = { looked: number; handled: Record<string, string>; read: Record<string, string> };

const KEY = 'prototype-374-inbox';
const DAY = 24 * 3600 * 1000;
const listeners = new Set<() => void>();
let saved: Saved = load();

function load(): Saved {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (value) return value;
  } catch {}
  return { looked: Date.now() - DAY, handled: {}, read: {} };
}
const save = (next: Saved) => {
  saved = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  for (const each of listeners) each();
};
addEventListener('storage', (event) => {
  if (event.key !== KEY) return;
  saved = load();
  for (const each of listeners) each();
});
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const useSaved = () => useSyncExternalStore(subscribe, () => saved);

const isFailed = (card: BoardCard) => Boolean(card.failure) || card.state === 'no-progress' || card.state === 'failed';

const allRows = (board: Board): Row[] => {
  const rows: Row[] = [];
  for (const [column, cards] of Object.entries(board.columns)) {
    if (column === 'human') continue;
    for (const card of cards) {
      if (card.number === null) continue;
      const kind = isFailed(card) ? 'failed' : column === 'needs' ? 'needs' : null;
      if (!kind) continue;
      rows.push({
        key: keyOf(card),
        issue: card.number,
        kind,
        sig: signature(card, column),
        title: card.title,
        number: `#${card.number}`,
        detail: kind === 'failed' ? (card.failure?.label ?? stateLabel(card) ?? 'The run failed') : (stateLabel(card) ?? card.reason ?? 'Waits for your step'),
        at: card.since,
        step: card.step,
      });
    }
  }
  const trunk = board.history?.trunk ?? 'main';
  for (const entry of board.history?.entries ?? []) {
    if (Date.parse(entry.committedAt) < saved.looked) continue;
    rows.push({
      key: keyOf({ number: entry.number, sessionId: null }),
      issue: entry.number,
      kind: 'done',
      sig: `landed|${entry.sha}`,
      title: entry.title,
      number: `#${entry.number}`,
      detail: `Landed on ${trunk} · ${entry.sha.slice(0, 7)}`,
      at: entry.committedAt,
      step: null,
    });
  }
  return rows.filter((row) => saved.handled[row.key] !== row.sig).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
};

const ORDER: Record<Kind, number> = { needs: 0, failed: 1, done: 2 };
const ordered = (rows: Row[]) => [...rows].sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);

let undo: { text: string; before: Saved; timer: ReturnType<typeof setTimeout> } | null = null;
const undoListeners = new Set<() => void>();
const setUndo = (next: typeof undo) => {
  if (undo) clearTimeout(undo.timer);
  undo = next;
  for (const each of undoListeners) each();
};
const useUndo = () =>
  useSyncExternalStore(
    (listener) => {
      undoListeners.add(listener);
      return () => undoListeners.delete(listener);
    },
    () => undo,
  );

const handle = (rows: Row[], text: string, looked?: number) => {
  const before = saved;
  const handled = { ...saved.handled };
  for (const row of rows) handled[row.key] = row.sig;
  save({ ...saved, handled, looked: looked ?? saved.looked });
  setUndo({ text, before, timer: setTimeout(() => setUndo(null), 10000) });
};
const markRead = (row: Row) => {
  if (saved.read[row.key] !== row.sig) save({ ...saved, read: { ...saved.read, [row.key]: row.sig } });
};
const openRow = (row: Row) => {
  markRead(row);
  if (row.kind === 'done') openIssue(row.issue, 'status', 'history');
  else shellStore.handlers().open(row.key);
};

function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

const TONE: Record<Kind, string> = { needs: 'text-needs', failed: 'text-destructive', done: 'text-ready' };
const WORD: Record<Kind, string> = { needs: 'Needs you', failed: 'Failed', done: 'Done' };

function Mark({ kind }: { kind: Kind }) {
  if (kind === 'needs') return <span className="mt-[3px] size-3 flex-none rounded-full border-2 border-needs" aria-hidden="true" />;
  return (
    <span
      className={cn(
        'mt-[2px] grid size-3.5 flex-none place-items-center rounded-full text-[9px] leading-none font-bold text-primary-foreground',
        kind === 'failed' ? 'bg-destructive' : 'bg-ready',
      )}
      aria-hidden="true"
    >
      {kind === 'failed' ? '!' : '✓'}
    </span>
  );
}

const PANEL = 'flex min-h-0 min-w-0 flex-col rounded-3xl border border-border bg-panel';
const HEAD = 'flex min-h-[46px] flex-none items-center gap-2.5 pr-3.5 pl-4';
const NAME = 'm-0 min-w-0 flex-1 text-[0.84375rem] leading-[1.125rem] font-semibold tracking-[-0.01em] text-foreground';
const LIST = 'm-0 flex min-h-0 list-none flex-col gap-2 overflow-y-auto p-[0_10px_10px]';

type ItemProps = {
  title: string;
  meta: string;
  badge: keyof typeof BADGE;
  status: string;
  tone: string;
  time: string;
  isUnread?: boolean;
  isDim?: boolean;
  open: () => void;
  done?: () => void;
};

function Item({ title, meta, badge, status, tone, time, isUnread, isDim, open, done }: ItemProps) {
  const [label, badgeTone] = BADGE[badge] as [string, string];
  return (
    <li className={cn('rounded-xl border border-border bg-card shadow-raise', isDim && 'opacity-75')}>
      <button
        type="button"
        className="flex w-full flex-col gap-0.5 rounded-xl border-0 bg-transparent p-[10px_12px_6px] text-start focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
        aria-label={`Open ${title}`}
        onClick={open}
      >
        <span className="flex w-full items-start gap-2">
          <span className={cn('min-w-0 flex-1 text-[0.8125rem] leading-[1.35] wrap-anywhere', isUnread === false ? 'font-normal text-muted-foreground' : 'font-medium text-foreground')}>
            {title}
            {isUnread && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-working align-[2px]" aria-label="Unread" role="img" />}
          </span>
          <Badge variant="outline" className={cn('font-medium', badgeTone)}>{label}</Badge>
        </span>
        <span className="text-[0.71875rem] text-muted-foreground wrap-anywhere">{meta}</span>
      </button>
      <div className="flex min-h-8 items-center gap-2 pr-1.5 pb-1.5 pl-3 text-[0.71875rem]">
        <span className={cn('min-w-0 flex-1', tone)}>
          {status} · <span className="font-mono">{time}</span>
        </span>
        {done && (
          <Button variant="ghost" className="h-6 px-2" aria-label={`Mark ${title} as handled`} onClick={done}>
            Done
          </Button>
        )}
      </div>
    </li>
  );
}

const rowItem = (row: Row, read: boolean, now: number) => (
  <Item
    key={row.key}
    title={row.title}
    meta={`${row.number} · ${row.detail}`}
    badge={row.kind === 'done' ? 'done' : row.kind}
    status={row.kind === 'needs' ? 'Waiting for you' : row.kind === 'failed' ? `Stopped${row.step ? ` in ${row.step}` : ''}` : 'Finished'}
    tone={row.kind === 'needs' ? 'text-needs' : row.kind === 'failed' ? 'text-destructive' : 'text-muted-foreground'}
    time={row.kind === 'done' ? clock(row.at) : age(row.at, now, true)}
    isUnread={!read}
    open={() => openRow(row)}
    done={() => handle([row], `Handled ${row.number}`)}
  />
);

const W = 1000;
const H = 120;

const smooth = (points: [number, number][]) => {
  const slope = (i: number) => {
    const [ax, ay] = points[i] as [number, number];
    const [bx, by] = points[i + 1] as [number, number];
    return (by - ay) / (bx - ax || 1);
  };
  const tangent = (i: number) => {
    if (i === 0) return slope(0);
    if (i === points.length - 1) return slope(i - 1);
    const [a, b] = [slope(i - 1), slope(i)];
    if (a * b <= 0) return 0;
    const mean = (a + b) / 2;
    return Math.sign(mean) * Math.min(Math.abs(mean), 3 * Math.min(Math.abs(a), Math.abs(b)));
  };
  let d = `M${points[0]?.[0] ?? 0} ${points[0]?.[1] ?? 0}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i] as [number, number];
    const [bx, by] = points[i + 1] as [number, number];
    const third = (bx - ax) / 3;
    d += ` C${(ax + third).toFixed(1)} ${(ay + tangent(i) * third).toFixed(1)} ${(bx - third).toFixed(1)} ${(by - tangent(i + 1) * third).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  }
  return d;
};

function Curve({ board, rows, now }: { board: Board; rows: Row[]; now: number }) {
  const series = board.trends.live.needs;
  const known = series.flatMap((value, i) => (value === null ? [] : [[i, value] as const]));
  if (known.length < 2) return <p className="m-0 text-[0.78125rem] text-muted-foreground">Too few samples yet for the curve of the last 24 hours.</p>;
  const max = Math.max(1, ...known.map(([, value]) => value));
  const first = known[0]?.[0] ?? 0;
  const last = series.length - 1;
  const x = (i: number) => ((i - first) * W) / (last - first || 1);
  const y = (value: number) => 8 + ((max - value) / max) * (H - 16);
  const points = known.map(([i, value]) => [x(i), y(value)] as [number, number]);
  const line = smooth(points);
  const start = now - DAY + (first / last) * DAY;
  const span = now - start;
  const yAt = (px: number) => {
    const after = points.findIndex(([each]) => each >= px);
    if (after <= 0) return (points[after === 0 ? 0 : points.length - 1] as [number, number])[1];
    const [ax, ay] = points[after - 1] as [number, number];
    const [bx, by] = points[after] as [number, number];
    return ay + ((by - ay) * (px - ax)) / (bx - ax || 1);
  };
  const looked = saved.looked > start ? ((saved.looked - start) / span) * W : null;
  const DOT: Record<Kind, string> = { needs: 'fill-needs', failed: 'fill-destructive', done: 'fill-foreground' };
  return (
    <figure className="m-0">
      <svg className="block h-[120px] w-full overflow-visible phone:h-16" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Issues that need you over the last 24 hours, peak ${max}`}>
        {[0.25, 0.5, 0.75].map((at) => (
          <line key={at} x1="0" x2={W} y1={H * at} y2={H * at} className="stroke-border" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={`${line} L${points.at(-1)?.[0]} ${H} L${points[0]?.[0]} ${H}Z`} className="fill-[color-mix(in_srgb,var(--fg)_5%,transparent)]" />
        {looked !== null && <line x1={looked} x2={looked} y1="0" y2={H} className="stroke-border-strong [stroke-dasharray:3_3]" vectorEffect="non-scaling-stroke" />}
        <path d={line} className="fill-none stroke-muted-foreground stroke-[1.5]" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="relative -mt-[120px] h-[120px] phone:-mt-16 phone:h-16" aria-hidden="true">
        {rows.map((row) => {
          const t = Date.parse(row.at);
          if (t < start) return null;
          const px = ((t - start) / span) * W;
          return (
            <span
              key={row.key}
              className={cn('absolute size-[7px] -translate-1/2 rounded-full ring-2 ring-card', DOT[row.kind].replace('fill-', 'bg-'))}
              style={{ left: `${(px / W) * 100}%`, top: `${(yAt(px) / H) * 100}%` }}
            />
          );
        })}
      </div>
      <figcaption className="mt-1.5 flex justify-between text-[0.6875rem] text-muted-foreground">
        <span>{clock(new Date(start).toISOString())}</span>
        <span>{clock(new Date(now).toISOString())}</span>
      </figcaption>
    </figure>
  );
}

const BADGE: Record<string, [string, string]> = {
  running: ['Running', 'text-working border-[color-mix(in_srgb,var(--working)_28%,transparent)] bg-[color-mix(in_srgb,var(--working)_9%,transparent)]'],
  needs: ['Needs you', 'text-needs border-[color-mix(in_srgb,var(--needs)_28%,transparent)] bg-[color-mix(in_srgb,var(--needs-tint)_10%,transparent)]'],
  failed: ['Failed', 'text-destructive border-[color-mix(in_srgb,var(--danger)_28%,transparent)] bg-[color-mix(in_srgb,var(--danger)_9%,transparent)]'],
  done: ['Done', 'text-ready border-[color-mix(in_srgb,var(--ready)_28%,transparent)] bg-[color-mix(in_srgb,var(--ready)_9%,transparent)]'],
};

type Tab = 'all' | 'running' | Kind;

export function Inbox() {
  const board = useShellStore((state) => state.inputs.board);
  useSaved();
  const now = useNow();
  const [tab, setTab] = useState<Tab>('all');
  const [isDoneOpen, setDoneOpen] = useState(false);
  if (!board) return null;
  const rows = allRows(board);
  const sessions = [
    ...board.columns.running.map((card) => ({ card, state: isFailed(card) ? 'failed' : 'running' })),
    ...board.columns.needs.map((card) => ({ card, state: isFailed(card) ? 'failed' : 'needs' })),
  ].filter(({ card }) => card.number !== null);
  const running = sessions.filter(({ state }) => state === 'running').length;
  const count = (kind: Kind) => rows.filter((row) => row.kind === kind).length;
  const open = rows.filter((row) => row.kind !== 'done');
  const done = rows.filter((row) => row.kind === 'done');
  const shown = tab === 'all' ? open : tab === 'running' ? [] : rows.filter((row) => row.kind === tab);
  const isRead = (row: Row) => saved.read[row.key] === row.sig;
  const lookedAt = new Date(saved.looked).toISOString();
  const showAgents = tab === 'all' || tab === 'running';
  const showInbox = tab !== 'running';
  const COUNT: [Kind, string, string][] = [
    ['done', '✓', 'done'],
    ['needs', '◌', 'need you'],
    ['failed', '△', 'failed'],
  ];
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 phone:h-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm leading-[1.38] font-semibold tracking-[-0.012em] text-foreground" id="area-home-title">Home</h2>
        <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
          <TabsList aria-label="Show">
            {(['all', 'running', 'needs', 'failed', 'done'] as Tab[]).map((each) => (
              <TabsTrigger key={each} value={each}>
                {each === 'all' ? 'All' : each === 'running' ? 'Running' : WORD[each]}
                <span className="text-[0.6875rem] text-muted-foreground tabular-nums">
                  {each === 'all' ? rows.length + running : each === 'running' ? running : count(each)}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <section className={cn(PANEL, 'flex-none')} aria-labelledby="inbox-since-title">
        <header className={cn(HEAD, 'flex-wrap gap-y-1 py-2')}>
          <h3 className={cn(NAME, 'phone:basis-full')} id="inbox-since-title">
            Since you looked{' '}
            <span className="ml-1 text-[0.71875rem] font-normal whitespace-nowrap text-muted-foreground">
              {clock(lookedAt)} · <span className="font-mono">{age(lookedAt, now)}</span>
            </span>
          </h3>
          <p className="m-0 flex items-center gap-3.5 text-[0.71875rem] text-muted-foreground" aria-live="polite">
            {COUNT.map(([kind, mark, word]) => (
              <span key={kind} className="inline-flex items-center gap-1">
                <span aria-hidden="true">{mark}</span>
                <b className="font-medium text-foreground tabular-nums">{count(kind)}</b> {word}
              </span>
            ))}
          </p>
          <Button variant="ghost" className="h-6 px-2" disabled={rows.length === 0} onClick={() => handle(rows, `Handled ${rows.length} ${rows.length === 1 ? 'item' : 'items'}`, Date.now())}>
            Got it
          </Button>
        </header>
        <div className="mx-2.5 mb-2.5 rounded-xl border border-border bg-card p-[12px_14px_8px] shadow-raise">
          <Curve board={board} rows={rows} now={now} />
        </div>
      </section>
      <div className={cn('grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-3 phone:flex-none', showAgents && showInbox && 'wide:grid-cols-2')}>
        {showAgents && (
          <section className={PANEL} aria-labelledby="inbox-agents-title">
            <header className={HEAD}>
              <span className="grid size-[18px] flex-none place-items-center text-working"><Icon name="col-running" /></span>
              <h3 className={NAME} id="inbox-agents-title">Agents</h3>
              <Badge variant="column">{sessions.length}</Badge>
            </header>
            {sessions.length > 0 ? (
              <ul className={LIST}>
                {sessions.map(({ card, state }) => (
                  <Item
                    key={keyOf(card)}
                    title={card.title}
                    meta={[`#${card.number}`, card.step, agentOf(card, board.registry)?.name].filter(Boolean).join(' · ')}
                    badge={state}
                    status={state === 'running' ? (card.diff ? diffText(card.diff) : 'No changes yet') : state === 'failed' ? 'Stopped' : 'Waits for you'}
                    tone="text-muted-foreground"
                    time={age(card.since, now, true)}
                    isDim={state !== 'running'}
                    open={() => shellStore.handlers().open(keyOf(card))}
                  />
                ))}
              </ul>
            ) : (
              <p className="m-0 px-4 pb-3 text-[0.75rem] text-muted-foreground">No agent works now.</p>
            )}
            <p className="m-0 mt-auto px-4 pt-1 pb-3 text-[0.71875rem] text-muted-foreground">{facts(board).map(([name, value]) => `${name} ${value}`).join(' · ')}</p>
          </section>
        )}
        {showInbox && (
          <section className={cn(PANEL, 'phone:-order-1')} aria-labelledby="inbox-title">
            <header className={HEAD}>
              <span className="grid size-[18px] flex-none place-items-center text-needs"><Icon name="col-needs" /></span>
              <h3 className={NAME} id="inbox-title">{tab === 'all' ? 'Needs you' : WORD[tab as Kind]}</h3>
              <Badge variant="column">{shown.length}</Badge>
            </header>
            {shown.length > 0 ? (
              <ul className={LIST}>{shown.map((row) => rowItem(row, isRead(row), now))}</ul>
            ) : (
              <p className="m-0 px-4 pb-3 text-[0.75rem] text-muted-foreground">{tab === 'done' ? 'Nothing finished since you looked.' : 'Nothing waits for you.'}</p>
            )}
            {tab === 'all' && done.length > 0 && (
              <>
                <button type="button" aria-expanded={isDoneOpen} className="mx-2.5 mb-2.5 flex min-h-8 items-center gap-1.5 rounded-lg border-0 bg-transparent px-1.5 text-start text-[0.71875rem] text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid" onClick={() => setDoneOpen(!isDoneOpen)}>
                  ✓ {done.length} done since you looked · {isDoneOpen ? 'Hide' : 'Show'}
                </button>
                {isDoneOpen && <ul className={LIST}>{done.map((row) => rowItem(row, isRead(row), now))}</ul>}
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

export const UndoLayer = () => createPortal(<UndoBar />, document.body);

function UndoBar() {
  const current = useUndo();
  return (
    <div className="pointer-events-none fixed right-6 bottom-6 z-50 phone:right-3 phone:bottom-[calc(var(--dock)+12px)]" role="status">
      {current && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-border-strong bg-popover py-2 pr-2 pl-4 text-[0.8125rem] text-popover-foreground shadow-float">
          {current.text}
          <Button
            variant="outline"
            onClick={() => {
              save({ ...current.before, read: saved.read });
              setUndo(null);
            }}
          >
            Undo
          </Button>
        </div>
      )}
    </div>
  );
}

export function InboxBar() {
  const board = useShellStore((state) => state.inputs.board);
  const details = useShellStore((state) => state.shell.details);
  useSaved();
  if (!board || details === null) return null;
  const rows = ordered(allRows(board));
  const index = rows.findIndex((row) => row.key === details);
  if (index < 0) return null;
  const row = rows[index] as Row;
  const next = rows[index + 1] ?? rows[index - 1] ?? null;
  return (
    <div className="flex flex-none items-center gap-2 border-b border-border bg-secondary py-1.5 pr-2.5 pl-4">
      <span className={cn('size-1.5 rounded-full', row.kind === 'needs' ? 'bg-needs' : row.kind === 'failed' ? 'bg-destructive' : 'bg-ready')} aria-hidden="true" />
      <span className="mr-auto text-[0.75rem] text-muted-foreground">
        Inbox · {index + 1} of {rows.length}
      </span>
      <Button variant="ghost" disabled={!next} onClick={() => next && openRow(next)}>
        Next
      </Button>
      <Button
        onClick={() => {
          handle([row], `Handled ${row.number}`);
          if (next) openRow(next);
          else shellStore.handlers().open(row.key);
        }}
      >
        {next ? 'Done, next' : 'Done'}
      </Button>
    </div>
  );
}
