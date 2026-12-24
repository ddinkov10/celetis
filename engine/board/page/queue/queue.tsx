import { cn } from 'cn';
import { useLayoutEffect, useRef } from 'react';
import { queueSign } from '../../tones.ts';
import { INK, StateSign } from '../board/row.tsx';
import { useFocusedKey } from '../ui/focused-key.ts';
import { ViewBoundary } from '../ui/view-boundary.tsx';
import { AddList } from './add.tsx';
import { isEnabled, TextButton } from './controls.tsx';
import { StartedList } from './started.tsx';
import { queueStore, useQueue } from './state.ts';
import { WaitingList } from './waiting.tsx';

const SECTION = 'min-h-0 min-w-0 flex-1 overflow-y-auto text-foreground phone:scroll-pb-[calc(var(--dock)+8px)]';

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
  if (!board) return <section ref={root} className={SECTION} id="queue" />;
  const sign = queueSign(state, isBusy);
  const warning = !isAuthoritative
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
      <div className="mx-auto w-full max-w-[920px] px-4 pb-8 phone:px-3">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-6 pb-5 phone:pt-4 phone:pb-4">
          <h2 tabIndex={-1} data-control="heading" className="m-0 text-lg font-semibold text-foreground">
            Issue queue
          </h2>
          <span
            className={cn(
              'inline-flex items-center gap-1 text-sm font-medium phone:order-last phone:basis-full',
              INK[sign.tone],
            )}
          >
            <StateSign sign={sign} />
            {sign.word}
          </span>
          <span className="ml-auto text-sm whitespace-nowrap text-muted-foreground tabular-nums">
            {`${submitted?.record?.numbers.length ?? 0} remaining`}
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
          <p className="mt-0 mb-4 px-1 text-sm text-card-foreground [overflow-wrap:anywhere]" role="alert">
            {warning}
          </p>
        )}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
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
