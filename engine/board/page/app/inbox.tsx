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
import { Card, CardTitle } from '../ui/card.tsx';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs.tsx';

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

function InboxCard({ row, read, now }: { row: Row; read: boolean; now: number }) {
  const name = `${row.number} ${row.title}`;
  const done = (
    <Button variant="ghost" className="h-6 px-2" aria-label={`Mark ${name} as handled`} onClick={() => handle([row], `Handled ${row.number}`)}>
      Done
    </Button>
  );
  return (
    <li className="rounded-[10px] border border-border bg-card shadow-raise" data-key={row.key} data-kind={row.kind}>
      <button type="button" className="flex w-full items-start gap-2 rounded-[10px] border-0 bg-transparent p-[10px_12px_4px] text-start focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid" aria-label={`Open ${name}`} onClick={() => openRow(row)}>
        <Mark kind={row.kind} />
        <span className="min-w-0 flex-1">
          <span className={cn('block text-[0.8125rem] leading-[1.35] wrap-anywhere', read ? 'font-normal text-muted-foreground' : 'font-medium text-foreground')}>
            {row.title}
            {!read && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-working align-[2px]" aria-label="Unread" role="img" />}
          </span>
          <span className="block text-[0.71875rem] text-muted-foreground wrap-anywhere">
            <span className="font-mono">{row.number}</span> · {row.detail}
          </span>
        </span>
      </button>
      {row.kind === 'failed' ? (
        <div className="m-[4px_8px_8px] flex items-center gap-2 rounded-lg bg-accent py-1 pr-1 pl-2.5">
          <span className="min-w-0 flex-1 text-[0.71875rem] text-muted-foreground">{row.step ? `Stopped in ${row.step}` : 'Stopped'}</span>
          {done}
          <Button className="h-6 px-2.5" aria-label={`Open ${name}`} onClick={() => openRow(row)}>
            Open
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2 pr-2 pb-1.5 pl-[34px]">
          <span className={cn('min-w-0 flex-1 text-[0.71875rem]', row.kind === 'needs' ? 'text-needs' : 'text-muted-foreground')}>
            {row.kind === 'needs' ? '△ Waiting for you · ' : '✓ '}
            <span className="font-mono">{row.kind === 'needs' ? age(row.at, now, true) : clock(row.at)}</span>
          </span>
          {done}
        </div>
      )}
    </li>
  );
}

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
};

function AgentCard({ card, state, board, now }: { card: BoardCard; state: keyof typeof BADGE; board: Board; now: number }) {
  const agent = agentOf(card, board.registry)?.name;
  const [label, tone] = BADGE[state] as [string, string];
  return (
    <li>
      <button
        type="button"
        className={cn(
          'flex h-full w-full flex-col gap-1 rounded-[10px] border border-border bg-card p-[10px_12px] text-start shadow-raise hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid',
          state !== 'running' && 'opacity-75',
        )}
        onClick={() => shellStore.handlers().open(keyOf(card))}
      >
        <span className="flex w-full items-start gap-2">
          <span className="min-w-0 flex-1">
            <span className="block text-[0.8125rem] leading-[1.35] font-medium text-foreground wrap-anywhere">{card.title}</span>
            <span className="block text-[0.71875rem] text-muted-foreground">{[agent, card.step].filter(Boolean).join(' · ')}</span>
          </span>
          <Badge variant="outline" className={cn('font-medium', tone)}>{label}</Badge>
        </span>
        <span className="mt-auto flex w-full justify-between pt-1 text-[0.71875rem] text-muted-foreground">
          <span className="font-mono">#{card.number}{card.diff ? ` · ${diffText(card.diff)}` : ''}</span>
          <span className="font-mono">{age(card.since, now, true)}</span>
        </span>
      </button>
    </li>
  );
}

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
    <div className="flex min-h-full flex-col gap-3">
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
      <Card className="flex flex-col gap-2 p-[14px_18px_10px] shadow-raise phone:p-[12px_14px_8px]" aria-labelledby="inbox-since-title">
        <div className="flex flex-wrap items-start gap-x-4 gap-y-1">
          <div className="mr-auto">
            <h3 className="m-0 text-[0.8125rem] leading-[1.4] font-medium text-foreground" id="inbox-since-title">Since you looked</h3>
            <p className="m-0 text-[0.71875rem] text-muted-foreground">
              Since {clock(lookedAt)} <span className="ml-1 rounded-[5px] bg-accent px-1.5 py-px font-mono text-foreground">{age(lookedAt, now)}</span>
            </p>
          </div>
          <p className="m-0 flex items-center gap-3.5 text-[0.71875rem] text-muted-foreground" aria-live="polite">
            {COUNT.map(([kind, mark, word]) => (
              <span key={kind} className="inline-flex items-center gap-1">
                <span aria-hidden="true">{mark}</span>
                <b className="font-medium text-foreground tabular-nums">{count(kind)}</b> {word}
              </span>
            ))}
            <Button variant="ghost" className="h-6 px-2" disabled={rows.length === 0} onClick={() => handle(rows, `Handled ${rows.length} ${rows.length === 1 ? 'item' : 'items'}`, Date.now())}>
              Got it
            </Button>
          </p>
        </div>
        <Curve board={board} rows={rows} now={now} />
      </Card>
      <div className={cn('grid flex-1 grid-cols-[minmax(0,1fr)] items-start gap-3 wide:items-stretch', showAgents && showInbox && 'wide:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]')}>
        {showInbox && (
          <section className="flex flex-col gap-2 rounded-xl bg-secondary p-2 wide:order-2" aria-labelledby="inbox-title">
            <h3 className="m-0 flex items-center gap-2 px-2 pt-1.5 pb-0.5 text-[0.6875rem] leading-none font-semibold tracking-[0.07em] text-muted-foreground uppercase" id="inbox-title">
              {tab === 'all' ? 'Needs you' : WORD[tab as Kind]}
              <Badge variant="column">{shown.length}</Badge>
            </h3>
            {shown.length > 0 ? (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {shown.map((row) => <InboxCard key={row.key} row={row} read={isRead(row)} now={now} />)}
              </ul>
            ) : (
              <p className="m-0 px-2 pb-1 text-[0.75rem] text-muted-foreground">{tab === 'done' ? 'Nothing finished since you looked.' : 'Nothing waits for you.'}</p>
            )}
            {tab === 'all' && done.length > 0 && (
              <>
                <button type="button" aria-expanded={isDoneOpen} className="flex min-h-8 items-center gap-1.5 rounded-lg border-0 bg-transparent px-2 text-start text-[0.71875rem] text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid" onClick={() => setDoneOpen(!isDoneOpen)}>
                  ✓ {done.length} done since you looked · {isDoneOpen ? 'Hide' : 'Show'}
                </button>
                {isDoneOpen && (
                  <ul className="m-0 flex list-none flex-col gap-2 p-0">
                    {done.map((row) => <InboxCard key={row.key} row={row} read={isRead(row)} now={now} />)}
                  </ul>
                )}
              </>
            )}
          </section>
        )}
        {showAgents && (
          <Card className="flex flex-col self-start p-0 shadow-raise wide:order-1 phone:p-0" aria-labelledby="inbox-agents-title">
            <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
              <h3 className="m-0 text-[0.8125rem] font-medium text-foreground" id="inbox-agents-title">Agents</h3>
              <span className="ml-auto text-[0.71875rem] text-muted-foreground">
                {running} running · {sessions.length - running} stopped
              </span>
            </div>
            {sessions.length > 0 ? (
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(220px,1fr))] content-start gap-2 p-2.5">
                {sessions.map(({ card, state }) => <AgentCard key={keyOf(card)} card={card} state={state} board={board} now={now} />)}
              </ul>
            ) : (
              <p className="m-0 px-4 py-3 text-[0.75rem] text-muted-foreground">No agent works now.</p>
            )}
            <p className="m-0 border-t border-border px-4 py-2 text-[0.71875rem] text-muted-foreground">{facts(board).map(([name, value]) => `${name} ${value}`).join(' · ')}</p>
          </Card>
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
