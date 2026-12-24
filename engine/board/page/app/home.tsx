import { cn } from 'cn';
import { type FocusEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { age, clock } from '../../view.ts';
import { AgentsPanel, Curve, HEAD, InboxPanel, NAME, PANEL, WORD } from '../inbox/home.tsx';
import type { Kind } from '../inbox/inbox.ts';
import { handleAll, useRows } from '../inbox/rows.ts';
import { agentSessions } from '../inbox/slots.ts';
import { useInbox } from '../inbox/store.ts';
import { useShellStore } from '../store.ts';
import { Button } from '../ui/button.tsx';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs.tsx';
import { exampleLooked, exampleRows } from '../example.ts';
import { HomeSplit } from './home-looks.tsx';
import { useVariant } from './variant.ts';
import { SCREEN, ScreenBody, ScreenHeader } from './screen.tsx';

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

export function Home() {
  const board = useShellStore((state) => state.inputs.board);
  const looked = exampleLooked(useInbox((state) => state?.looked ?? null));
  const rows = exampleRows(useRows());
  const variant = useVariant();
  const now = useNow();
  const [tab, setTab] = useState<Tab>('all');
  const root = useRef<HTMLElement>(null);
  const spot = useRef<Spot | null>(null);
  const count = (kind: Kind) => rows.filter((row) => row.kind === kind).length;
  const running = board ? agentSessions(board).length : 0;
  const isAgents = tab === 'all' || tab === 'running';
  const isInbox = tab !== 'running';
  const shown = tab === 'all' ? rows.filter((row) => row.kind !== 'done') : rows.filter((row) => row.kind === tab);
  const seeNeeds = () => {
    flushSync(() => setTab((was) => (was === 'needs' || was === 'all' ? was : 'all')));
    const title = root.current?.querySelector<HTMLElement>('#inbox-title');
    title?.focus();
    title?.scrollIntoView({ block: 'nearest' });
  };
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
      className={SCREEN}
      id="area-home"
      aria-labelledby="area-home-title"
      ref={root}
      onFocus={focusIn}
      onBlur={focusOut}
    >
      <ScreenHeader
        id="area-home-title"
        title="Home"
        views={
          <Tabs className="min-w-0 flex-1" value={tab} onValueChange={(value) => setTab(value as Tab)}>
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
        }
      />
      <ScreenBody>
        {board && variant === 1 && <HomeSplit board={board} rows={rows} now={now} looked={looked} tab={tab} />}
        {board && variant === 0 && (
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
                  variant="quiet"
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
              {isAgents && <AgentsPanel board={board} now={now} onSeeNeeds={seeNeeds} />}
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
      </ScreenBody>
    </section>
  );
}
