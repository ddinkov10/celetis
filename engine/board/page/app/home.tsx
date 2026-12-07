import { cn } from 'cn';
import { type FocusEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Board } from '../../types.ts';
import { age, clock } from '../../view.ts';
import { AgentsPanel, Curve, HEAD, InboxPanel, NAME, PANEL, WORD } from '../inbox/home.tsx';
import type { Kind } from '../inbox/inbox.ts';
import { handleAll, useRows } from '../inbox/rows.ts';
import { useInbox } from '../inbox/store.ts';
import { CountPanel, HoldPanel } from '../inbox/slots.tsx';
import { useShellStore } from '../store.ts';
import { Button } from '../ui/button.tsx';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs.tsx';
import { AREA_SCREEN } from './area.ts';

type Tab = 'all' | 'running' | Kind;
type Spot = { list: string; index: number; key: string; node: HTMLElement };

const TABS: readonly Tab[] = ['all', 'running', 'needs', 'failed', 'done'];
const COUNTS: readonly [Kind, string, string][] = [
  ['done', '✓', 'done'],
  ['needs', '◌', 'need you'],
  ['failed', '△', 'failed'],
];

const rowOf = (event: FocusEvent<HTMLElement>) => {
  const node = (event.target as HTMLElement).closest<HTMLElement>('li[data-key]');
  return node?.parentElement?.dataset.list ? node : null;
};

function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

const VARIANTS = [
  { key: 0, name: 'Today' },
  { key: 1, name: 'Count' },
  { key: 2, name: 'Tagged' },
  { key: 3, name: 'Split' },
  { key: 4, name: 'Inbox' },
] as const;
type PanelProps = { board: Board; now: number };
const PANELS = {
  1: CountPanel,
  2: (props: PanelProps) => <HoldPanel {...props} shape="tagged" />,
  3: (props: PanelProps) => <HoldPanel {...props} shape="split" />,
  4: (props: PanelProps) => <HoldPanel {...props} shape="inbox" />,
} as const;

const firstVariant = () => {
  const keys: number[] = VARIANTS.map((each) => each.key);
  const asked = new URLSearchParams(location.search).get('v');
  const given = (window as Window & { protoVariant?: number }).protoVariant;
  if (asked !== null && keys.includes(Number(asked)) && asked.trim() !== '') return Number(asked);
  if (asked === null && given !== undefined && keys.includes(given)) return given;
  return 1;
};

function Picker({ current, set }: { current: number; set: (key: number) => void }) {
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const item = nav.current?.querySelector<HTMLElement>(`[data-key="${current}"]`);
    if (!item || !highlight.current) return;
    highlight.current.style.width = `${item.offsetWidth}px`;
    highlight.current.style.transform = `translateX(${item.offsetLeft}px)`;
  }, [current]);
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => nav.current?.setAttribute('data-ready', '')));
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (target.getAttribute('role') === 'spinbutton') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (!document.getElementById('area-home')?.checkVisibility()) return;
      const keys: number[] = VARIANTS.map((each) => each.key);
      const at = keys.indexOf(current);
      if (keys.includes(Number(event.key)) && event.key.trim() !== '') set(Number(event.key));
      else if (event.key === 'ArrowRight') set(keys[(at + 1) % keys.length] as number);
      else if (event.key === 'ArrowLeft') set(keys[(at - 1 + keys.length) % keys.length] as number);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [current, set]);
  return (
    <nav
      className="proto-picker"
      aria-label="Prototype variants"
      ref={nav}
      data-position={matchMedia('(max-width: 719px)').matches ? 'top' : undefined}
    >
      <span className="proto-picker-highlight" aria-hidden="true" ref={highlight} />
      {VARIANTS.map((each) => (
        <button
          key={each.key}
          type="button"
          className="proto-picker-item"
          data-key={each.key}
          data-active={each.key === current ? '' : undefined}
          aria-current={each.key === current ? 'true' : undefined}
          onClick={() => set(each.key)}
        >
          {each.name}
        </button>
      ))}
    </nav>
  );
}

export function Home() {
  const [variant, setVariant] = useState(firstVariant);
  const pick = (key: number) => {
    setVariant(key);
    const url = new URL(location.href);
    url.searchParams.set('v', String(key));
    history.replaceState(history.state, '', url);
  };
  const Panel = variant === 0 ? AgentsPanel : PANELS[variant as 1 | 2 | 3 | 4];
  const board = useShellStore((state) => state.inputs.board);
  const looked = useInbox((state) => state?.looked ?? null);
  const rows = useRows();
  const now = useNow();
  const [tab, setTab] = useState<Tab>('all');
  const root = useRef<HTMLElement>(null);
  const spot = useRef<Spot | null>(null);
  const count = (kind: Kind) => rows.filter((row) => row.kind === kind).length;
  const running = board?.columns.running.filter((card) => card.number !== null).length ?? 0;
  const isAgents = tab === 'all' || tab === 'running';
  const isInbox = tab !== 'running';
  const shown = tab === 'all' ? rows.filter((row) => row.kind !== 'done') : rows.filter((row) => row.kind === tab);
  const lookedAt = looked === null ? null : new Date(looked).toISOString();
  const focusIn = (event: FocusEvent<HTMLElement>) => {
    const node = rowOf(event);
    const list = node?.parentElement as HTMLElement | null;
    if (node && list)
      spot.current = {
        list: list.dataset.list ?? '',
        index: [...list.children].indexOf(node),
        key: node.dataset.key ?? '',
        node,
      };
  };
  const focusOut = (event: FocusEvent<HTMLElement>) => {
    const node = rowOf(event);
    queueMicrotask(() => {
      if (spot.current?.node === node && node?.isConnected) spot.current = null;
    });
  };
  useLayoutEffect(() => {
    const was = spot.current;
    const home = root.current;
    if (!was || !home) return;
    if (was.node.isConnected) {
      was.index = [...(was.node.parentElement?.children ?? [])].indexOf(was.node);
      return;
    }
    spot.current = null;
    if (document.activeElement !== document.body || !home.checkVisibility()) return;
    const mine = [...home.querySelectorAll<HTMLElement>(`[data-list="${was.list}"] > li`)];
    const row = mine.find((each) => each.dataset.key === was.key) ?? mine[Math.min(was.index, mine.length - 1)];
    (
      row?.querySelector('button') ??
      home.querySelector<HTMLElement>('#inbox-title') ??
      document.getElementById('work')
    )?.focus();
  });
  return (
    <section
      className={cn(
        AREA_SCREEN,
        'flex flex-col place-items-stretch gap-3 overflow-auto p-5 scroll-pb-24 phone:scroll-pb-[calc(var(--dock)+88px)] phone:p-3',
      )}
      id="area-home"
      aria-labelledby="area-home-title"
      ref={root}
      onFocus={focusIn}
      onBlur={focusOut}
    >
      <div className="flex flex-none flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm leading-[1.38] font-semibold tracking-[-0.012em] text-foreground" id="area-home-title">
          Home
        </h2>
        <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
          <TabsList aria-label="Show">
            {TABS.map((each) => (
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
      {board && (
        <>
          <section className={cn(PANEL, 'flex-none')} aria-labelledby="inbox-since-title">
            <header className={cn(HEAD, 'flex-wrap gap-y-1 py-2')}>
              <h3 className={cn(NAME, 'phone:basis-full')} id="inbox-since-title">
                Since you looked{' '}
                {lookedAt && (
                  <span className="ml-1 text-xs font-normal whitespace-nowrap text-muted-foreground">
                    {clock(lookedAt)} · <span className="font-mono">{age(lookedAt, now)}</span>
                  </span>
                )}
              </h3>
              <p className="m-0 flex items-center gap-3.5 text-xs text-muted-foreground">
                {COUNTS.map(([kind, mark, word]) => (
                  <span key={kind} className="inline-flex items-center gap-1">
                    <span aria-hidden="true">{mark}</span>
                    <b className="font-medium text-foreground tabular-nums">{count(kind)}</b> {word}
                  </span>
                ))}
              </p>
              <Button
                variant="ghost"
                className="h-6 px-2 phone:h-11 phone:min-w-11"
                disabled={rows.length === 0}
                onClick={(event) => {
                  const held = document.activeElement === event.currentTarget;
                  flushSync(() => handleAll(rows));
                  if (!held) return;
                  const home = root.current;
                  (
                    home?.querySelector<HTMLElement>('#inbox-fold') ??
                    home?.querySelector<HTMLElement>('#inbox-title') ??
                    home?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
                  )?.focus();
                }}
              >
                Got it
              </Button>
            </header>
            <div className="mx-2.5 mb-2.5 rounded-xl border border-border bg-card p-[12px_14px_8px] shadow-raise">
              <Curve board={board} rows={rows} now={now} looked={looked} />
            </div>
          </section>
          <div
            className={cn(
              'grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-3 phone:flex-none',
              isAgents && isInbox && 'wide:grid-cols-2',
            )}
          >
            {isAgents && <Panel key={variant} board={board} now={now} />}
            {isInbox && (
              <InboxPanel
                board={board}
                rows={rows}
                shown={shown}
                kind={tab === 'all' ? 'all' : (tab as Kind)}
                now={now}
              />
            )}
          </div>
        </>
      )}
      <Picker current={variant} set={pick} />
    </section>
  );
}
