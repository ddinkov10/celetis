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
  return (
    <li className="rounded-[10px] border border-border bg-card p-[10px_12px] shadow-raise" data-key={row.key} data-kind={row.kind}>
      <div className="flex items-start gap-2">
        <Mark kind={row.kind} />
        <div className="min-w-0 flex-1">
          <p className={cn('m-0 text-[0.8125rem] leading-[1.4] wrap-anywhere text-pretty', read ? 'font-normal text-muted-foreground' : 'font-medium text-foreground')}>
            {!read && <span className="mr-1.5 inline-block size-1.5 rounded-full bg-foreground align-[2px]" aria-label="Unread" role="img" />}
            {row.title}
          </p>
          <p className="m-0 mt-0.5 text-[0.75rem] leading-[1.4] text-muted-foreground wrap-anywhere">
            <span className="font-mono">{row.number}</span> · {row.detail}
          </p>
        </div>
      </div>
      {row.kind === 'failed' ? (
        <div className="mt-2 ml-[22px] flex items-center gap-2 rounded-lg bg-accent py-1.5 pr-1.5 pl-2.5">
          <span className="min-w-0 flex-1 text-[0.75rem] text-muted-foreground">
            {row.step ? `Stopped in ${row.step}` : 'Stopped'} · <span className="font-mono">{age(row.at, now)}</span> ago
          </span>
          <Button variant="ghost" aria-label={`Mark ${name} as handled`} onClick={() => handle([row], `Handled ${row.number}`)}>
            Done
          </Button>
          <Button aria-label={`Open ${name}`} onClick={() => openRow(row)}>
            Open
          </Button>
        </div>
      ) : (
        <div className="mt-1.5 ml-[22px] flex items-center gap-2">
          <span className={cn('min-w-0 flex-1 text-[0.75rem]', row.kind === 'needs' ? 'text-needs' : 'text-muted-foreground')}>
            {row.kind === 'needs' ? 'Waiting for you · ' : ''}
            <span className="font-mono">{row.kind === 'needs' ? age(row.at, now, true) : clock(row.at)}</span>
          </span>
          <Button variant="ghost" aria-label={`Mark ${name} as handled`} onClick={() => handle([row], `Handled ${row.number}`)}>
            Done
          </Button>
          <Button variant="outline" aria-label={`Open ${name}`} onClick={() => openRow(row)}>
            Open
          </Button>
        </div>
      )}
    </li>
  );
}

const W = 1000;
const H = 72;

function Curve({ board, rows, now }: { board: Board; rows: Row[]; now: number }) {
  const series = board.trends.live.needs;
  const known = series.filter((each): each is number => each !== null);
  if (known.length < 2) return <p className="m-0 text-[0.78125rem] text-muted-foreground">Too few samples yet for the curve of the last 24 hours.</p>;
  const max = Math.max(1, ...known);
  const x = (i: number) => (i * W) / (series.length - 1);
  const y = (value: number) => 4 + ((max - value) / max) * (H - 10);
  let d = '';
  series.forEach((value, i) => {
    if (value === null) return;
    d += `${series[i - 1] == null ? 'M' : 'L'}${x(i).toFixed(1)} ${y(value).toFixed(1)} `;
  });
  const start = now - DAY;
  const at = (iso: string) => {
    const t = Date.parse(iso);
    if (t < start) return null;
    const i = Math.round(((t - start) / DAY) * (series.length - 1));
    let near = i;
    for (let step = 0; step < series.length; step++) {
      if (series[i - step] != null) { near = i - step; break; }
      if (series[i + step] != null) { near = i + step; break; }
    }
    return { cx: x(i), cy: y(series[near] ?? 0) };
  };
  const looked = saved.looked > start ? ((saved.looked - start) / DAY) * W : null;
  const DOT: Record<Kind, string> = { needs: 'fill-needs', failed: 'fill-destructive', done: 'fill-ready' };
  return (
    <figure className="m-0">
      <svg className="block h-[72px] w-full overflow-visible phone:h-12" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Issues that need you over the last 24 hours, peak ${Math.max(...known)}`}>
        {looked !== null && <line x1={looked} x2={looked} y1="0" y2={H} className="stroke-border-strong [stroke-dasharray:3_3]" vectorEffect="non-scaling-stroke" />}
        <path d={d} className="fill-none stroke-muted-foreground stroke-[1.5] [stroke-linejoin:round]" vectorEffect="non-scaling-stroke" />
        {rows.map((row) => {
          const point = at(row.at);
          return point && <ellipse key={row.key} cx={point.cx} cy={point.cy} rx="3.5" ry="3.5" className={cn(DOT[row.kind], 'stroke-card stroke-[1.5]')} vectorEffect="non-scaling-stroke" />;
        })}
      </svg>
      <figcaption className="mt-1 flex justify-between font-mono text-[0.6875rem] text-muted-foreground">
        <span>24 h ago</span>
        {looked !== null && <span>you looked {clock(new Date(saved.looked).toISOString())}</span>}
        <span>now</span>
      </figcaption>
    </figure>
  );
}

function AgentCard({ card, board, now }: { card: BoardCard; board: Board; now: number }) {
  const agent = agentOf(card, board.registry)?.name;
  return (
    <li>
      <button type="button" className="flex h-full w-full flex-col gap-2 rounded-[10px] border border-border bg-card p-[12px_14px] text-start shadow-raise hover:border-border-strong" onClick={() => shellStore.handlers().open(keyOf(card))}>
        <span className="flex w-full items-start gap-2">
          <span className="min-w-0 flex-1 text-[0.8125rem] leading-[1.4] font-medium text-foreground wrap-anywhere">{card.title}</span>
          <Badge className="border-[color-mix(in_srgb,var(--working)_28%,transparent)] bg-[color-mix(in_srgb,var(--working)_10%,transparent)] font-medium text-working">Works</Badge>
        </span>
        <span className="text-[0.75rem] text-muted-foreground">{[`#${card.number}`, card.step, agent].filter(Boolean).join(' · ')}</span>
        <span className="mt-auto flex w-full justify-between font-mono text-[0.6875rem] text-muted-foreground">
          <span>{card.diff ? `${diffText(card.diff)} · ${card.diff.files} files` : 'no changes yet'}</span>
          <span>{age(card.since, now, true)}</span>
        </span>
      </button>
    </li>
  );
}

type Tab = 'all' | 'running' | Kind;

export function Inbox() {
  const board = useShellStore((state) => state.inputs.board);
  const s = useSaved();
  const now = useNow();
  const [tab, setTab] = useState<Tab>('all');
  const [isDoneOpen, setDoneOpen] = useState(false);
  if (!board) return null;
  const rows = allRows(board);
  void s;
  const running = board.columns.running.filter((card) => card.number !== null);
  const count = (kind: Kind) => rows.filter((row) => row.kind === kind).length;
  const open = rows.filter((row) => row.kind !== 'done');
  const done = rows.filter((row) => row.kind === 'done');
  const shown = tab === 'all' ? open : tab === 'running' ? [] : rows.filter((row) => row.kind === tab);
  const showDone = tab === 'all' && done.length > 0;
  const isRead = (row: Row) => saved.read[row.key] === row.sig;
  const lookedAt = new Date(saved.looked).toISOString();
  const showAgents = tab === 'all' || tab === 'running';
  const showInbox = tab !== 'running';
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm leading-[1.38] font-semibold tracking-[-0.012em] text-foreground" id="area-home-title">Home</h2>
        <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
          <TabsList aria-label="Show">
            {(['all', 'running', 'needs', 'failed', 'done'] as Tab[]).map((each) => (
              <TabsTrigger key={each} value={each}>
                {each === 'all' ? 'All' : each === 'running' ? 'Running' : WORD[each]}
                <span className="font-mono text-[0.6875rem] text-muted-foreground">
                  {each === 'all' ? rows.length + running.length : each === 'running' ? running.length : count(each)}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <Card className="flex flex-col gap-3 p-[14px_18px] shadow-raise phone:p-[12px_14px]" aria-labelledby="inbox-since-title">
        <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
          <div className="mr-auto">
            <CardTitle id="inbox-since-title">Since you looked</CardTitle>
            <p className="m-0 text-[0.75rem] text-muted-foreground">
              {clock(lookedAt, true)} · <span className="rounded-[5px] bg-accent px-1.5 py-px font-mono">{age(lookedAt, now, true)}</span>
            </p>
          </div>
          <p className="m-0 flex gap-3 self-center text-[0.75rem] text-muted-foreground" aria-live="polite">
            {(['needs', 'failed', 'done'] as Kind[]).map((kind) => (
              <span key={kind} className="inline-flex items-center gap-1.5">
                <span className={cn('size-1.5 rounded-full', kind === 'needs' ? 'bg-needs' : kind === 'failed' ? 'bg-destructive' : 'bg-ready')} />
                <b className="font-medium text-foreground">{count(kind)}</b> {kind === 'needs' ? 'need you' : kind === 'failed' ? 'failed' : 'done'}
              </span>
            ))}
          </p>
          <Button variant="outline" disabled={rows.length === 0} onClick={() => handle(rows, `Handled ${rows.length} ${rows.length === 1 ? 'item' : 'items'}`, Date.now())}>
            Got it
          </Button>
        </div>
        <Curve board={board} rows={rows} now={now} />
      </Card>
      <div className={cn('grid grid-cols-[minmax(0,1fr)] items-start gap-3', showAgents && showInbox && 'wide:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]')}>
        {showInbox && (
          <section className="flex flex-col gap-2 rounded-xl bg-secondary p-2.5 wide:order-2" aria-labelledby="inbox-title">
            <h3 className="m-0 flex items-center justify-between px-1.5 pt-0.5 text-[0.6875rem] leading-none font-semibold tracking-[0.07em] text-muted-foreground uppercase" id="inbox-title">
              {tab === 'all' ? 'Needs you' : WORD[tab as Kind]}
              <Badge variant="column">{tab === 'all' ? open.length : shown.length}</Badge>
            </h3>
            {shown.length > 0 ? (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {shown.map((row) => <InboxCard key={row.key} row={row} read={isRead(row)} now={now} />)}
              </ul>
            ) : (
              <p className="m-0 px-1.5 pb-1 text-[0.78125rem] text-muted-foreground">{tab === 'done' ? 'Nothing finished since you looked.' : 'Nothing waits for you.'}</p>
            )}
            {showDone && (
              <>
                <button type="button" aria-expanded={isDoneOpen} className="flex min-h-8 items-center gap-1.5 rounded-lg border-0 bg-transparent px-1.5 text-start focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid text-[0.75rem] text-muted-foreground hover:text-foreground" onClick={() => setDoneOpen(!isDoneOpen)}>
                  <span className="text-ready" aria-hidden="true">✓</span>
                  {done.length} done since you looked · {isDoneOpen ? 'Hide' : 'Show'}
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
          <Card className="p-0 shadow-raise wide:order-1 phone:p-0" aria-labelledby="inbox-agents-title">
            <div className="flex items-center gap-2 border-b border-border p-[12px_16px]">
              <CardTitle id="inbox-agents-title">Agents</CardTitle>
              <span className="ml-auto text-[0.75rem] text-muted-foreground">{running.length} running</span>
            </div>
            {running.length > 0 ? (
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-2.5 p-3">
                {running.map((card) => <AgentCard key={keyOf(card)} card={card} board={board} now={now} />)}
              </ul>
            ) : (
              <p className="m-0 p-[12px_16px] text-[0.78125rem] text-muted-foreground">No agent works now.</p>
            )}
            <p className="m-0 px-4 pb-3 text-[0.75rem] text-muted-foreground">{facts(board).map(([name, value]) => `${name} ${value}`).join(' · ')}</p>
          </Card>
        )}
      </div>
    </>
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
