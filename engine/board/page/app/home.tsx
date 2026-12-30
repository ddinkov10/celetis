import { cn } from 'cn';
import { type FocusEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { IssueCount } from '../board/parts.tsx';
import { FRAME } from '../board/row.tsx';
import type { Kind } from '../inbox/inbox.ts';
import { DoneFrame, NeedsFrame } from '../inbox/issues.tsx';
import { useRows } from '../inbox/rows.ts';
import { AgentsPanel, CurvePanel, EnginePanel } from '../inbox/side.tsx';
import { agentSessions } from '../inbox/slots.ts';
import { useInbox } from '../inbox/store.ts';
import { useShellStore } from '../store.ts';
import { ExternalFrame } from '../prototype/home-waiting.tsx';
import { FOR_YOU } from '../prototype/requests.tsx';
import { useVariant } from '../prototype/variant.ts';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs.tsx';
import { BoardReading, SCREEN, ScreenBody, ScreenHeader } from './screen.tsx';

type Tab = 'all' | 'running' | Kind;
type Spot = { list: string; index: number; key: string; node: HTMLElement };

const TABS: readonly Tab[] = ['all', 'running', 'needs', 'failed', 'done'];
const WORD: Record<Kind, string> = { needs: 'Needs you', failed: 'Failed', done: 'Done' };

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
  const looked = useInbox((state) => state?.looked ?? null);
  const rows = useRows();
  const now = useNow();
  const [tab, setTab] = useState<Tab>('all');
  const root = useRef<HTMLElement>(null);
  const spot = useRef<Spot | null>(null);
  const { v } = useVariant();
  const extra = v > 0 ? FOR_YOU.length : 0;
  const count = (kind: Kind) => rows.filter((row) => row.kind === kind).length + (kind === 'needs' ? extra : 0);
  const running = board ? agentSessions(board).length : 0;
  const isTracked = board !== null && board.source.readAt !== null;
  const isLogged = board !== null && board.history !== null;
  const isListed = board !== null && board.terminal.ok !== false;
  const counts: Record<Tab, number | null> = {
    all: isTracked && isLogged && isListed ? rows.length + extra + running : null,
    running: isListed ? running : null,
    needs: isTracked && isListed ? count('needs') : null,
    failed: isTracked && isListed ? count('failed') : null,
    done: isLogged ? count('done') : null,
  };
  const isDone = tab === 'done' || (tab === 'all' && rows.some((row) => row.kind === 'done'));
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
    const mine = [...home.querySelectorAll<HTMLElement>(`[data-list="${was.list}"] > li`)].filter((each) =>
      each.querySelector('button'),
    );
    const row = mine.find((each) => each.dataset.key === was.key) ?? mine[Math.min(was.index, mine.length - 1)];
    (
      row?.querySelector('button') ??
      home.querySelector<HTMLElement>('[data-heading]') ??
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
                  {counts[each] !== null && <IssueCount count={counts[each]} />}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        }
      />
      <ScreenBody>
        {!board && <BoardReading />}
        {board && (
          <div
            className={cn(
              'grid flex-none grid-cols-[minmax(0,1fr)] content-start gap-4',
              tab === 'all' && 'wide:grid-cols-[minmax(0,1fr)_336px] wide:grid-rows-[auto_1fr]', tab === 'all' && v > 1 && 'wide:grid-rows-[auto_auto_1fr]',
            )}
          >
            {tab !== 'running' && tab !== 'done' && (
              <NeedsFrame board={board} rows={rows} looked={looked} now={now} kind={tab} />
            )}
            {tab === 'all' && v > 1 && <ExternalFrame hasWork={v === 3} />}
            {(tab === 'all' || tab === 'running') && (
              <aside
                className={cn(
                  FRAME,
                  'self-start',
                  tab === 'all' && 'wide:col-start-2 wide:row-span-2 wide:row-start-1', tab === 'all' && v > 1 && 'wide:row-span-3',
                )}
              >
                <AgentsPanel board={board} now={now} />
                {tab === 'all' && (
                  <>
                    <CurvePanel board={board} now={now} looked={looked} />
                    <EnginePanel board={board} />
                  </>
                )}
              </aside>
            )}
            {isDone && <DoneFrame board={board} rows={rows} looked={looked} now={now} isAlone={tab === 'done'} />}
          </div>
        )}
      </ScreenBody>
    </section>
  );
}
