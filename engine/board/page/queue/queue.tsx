import { cn } from 'cn';
import { useLayoutEffect, useRef } from 'react';
import { queueSign } from '../../tones.ts';
import { clock, failedRead } from '../../view.ts';
import { BoardReading } from '../app/screen.tsx';
import { StateText } from '../board/meta.tsx';
import { WARNING } from '../board/parts.tsx';
import { queueSize, queueText } from '../home.ts';
import { TITLE_TRACKING } from '../ui/card.tsx';
import { useFocusedKey } from '../ui/focused-key.ts';
import { ViewBoundary } from '../ui/view-boundary.tsx';
import { AddList } from './add.tsx';
import { isEnabled, TextButton } from './controls.tsx';
import { StartedList } from './started.tsx';
import { queueStore, useQueue } from './state.ts';
import { WaitingList } from './waiting.tsx';

const SECTION = 'min-h-0 min-w-0 flex-1 overflow-y-auto text-foreground phone:scroll-pb-[calc(var(--dock)+8px)]';
const COLUMN = 'mx-auto w-full max-w-[920px] px-4 pb-5 phone:px-3 phone:pb-8';
const HEAD = 'flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-5 pb-5 phone:pt-4 phone:pb-4';
const TITLE = cn('m-0 text-lg font-semibold text-foreground', TITLE_TRACKING);

let scrollOffset = 0;

const controlKey = (node: HTMLElement) => node.dataset.control ?? null;

function QueueBody() {
  const root = useRef<HTMLElement>(null);
  const focused = useFocusedKey(root, controlKey);
  const queue = useQueue((state) => state);
  const { board, submitted, isBusy, isUncertain, state, isAuthoritative } = queue;
  useLayoutEffect(() => {
    if (!root.current) return;
    root.current.scrollTop = scrollOffset;
    // A clamp that keeps the position fires no scroll event, so read the offset back here.
    scrollOffset = root.current.scrollTop;
  }, []);
  useLayoutEffect(() => {
    const section = root.current;
    const key = focused.current;
    if (!section || key === null) return;
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      section.contains(active) &&
      controlKey(active) === key &&
      (isEnabled(active) || key.startsWith('agent-'))
    )
      return;
    const controls = [...section.querySelectorAll<HTMLElement>('[data-control]')].filter(isEnabled);
    const target =
      controls.find((control) => controlKey(control) === key) ??
      controls.find((control) => /^(up|down|remove|add)-/.test(controlKey(control) ?? '')) ??
      section.querySelector<HTMLElement>('[data-control="heading"]');
    target?.focus({ preventScroll: true });
  });
  if (!board)
    return (
      <section ref={root} className={SECTION} id="queue">
        <div className={COLUMN}>
          <header className={HEAD}>
            <h2 className={TITLE}>Issue queue</h2>
          </header>
          <BoardReading className="px-1" />
        </div>
      </section>
    );
  const sign = queueSign(state, isBusy);
  const warning = board.source.error
    ? failedRead('queue', board.source.error, board.source.readAt ? clock(board.source.readAt) : undefined)
    : !isAuthoritative
      ? 'The queue state is unavailable. Refresh before acting.'
      : (submitted?.error ?? board.noRun);
  return (
    <section
      ref={root}
      className={SECTION}
      id="queue"
      data-state={state}
      aria-busy={isBusy}
      onScroll={(event) => {
        scrollOffset = event.currentTarget.scrollTop;
      }}
    >
      <div className={COLUMN}>
        <header className={HEAD}>
          <h2 tabIndex={-1} data-control="heading" className={TITLE}>
            Issue queue
          </h2>
          <span className="flex min-w-0 phone:order-last phone:basis-full">
            <StateText sign={sign} note={null} />
          </span>
          <span className="ml-auto text-sm whitespace-nowrap text-muted-foreground tabular-nums">
            {queueText(queueSize(submitted))}
          </span>
          {isUncertain && (
            <TextButton
              text="Refresh queue"
              control="refresh"
              isDisabled={isBusy}
              action={() => queueStore.refresh()}
            />
          )}
        </header>
        {warning && (
          <p className={cn(WARNING, 'mb-4')} role="alert">
            {warning}
          </p>
        )}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <StartedList queue={queue} />
          <WaitingList queue={queue} />
          <AddList queue={queue} />
        </div>
      </div>
    </section>
  );
}

export function Queue() {
  const snapshot = useQueue((state) => state);
  return (
    <ViewBoundary snapshot={snapshot} fallback={<section className={SECTION} id="queue" />}>
      <QueueBody />
    </ViewBoundary>
  );
}
