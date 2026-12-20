import { type MouseEvent, useLayoutEffect, useRef } from 'react';
import type { Host } from '../../../lib/host/names.ts';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Step } from '../../../lib/workflow/workflow.ts';
import { isShown } from '../../domains.ts';
import { stateLabel } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { useDomains } from '../board/domain.tsx';
import { Button } from '../ui/button.tsx';
import { Segments } from '../ui/proto-settings.tsx';
import { useVariant } from '../ui/proto-variant.tsx';
import { useFocusedKey } from '../ui/focused-key.ts';
import { ViewBoundary } from '../ui/view-boundary.tsx';
import { type EntryView, type QueueState, queueStore, useQueue } from './state.ts';

const DISABLED = 'aria-disabled:cursor-default aria-disabled:opacity-50';
const PHONE_TAP = 'phone:min-h-11 phone:min-w-11';
const PRESS =
  'active:scale-none active:[transform:scale(0.97)] aria-disabled:active:scale-none aria-disabled:active:[transform:none]';
const ICON_PRESS = 'active:scale-none aria-disabled:active:scale-none';
const NUMBER = 'block font-mono text-[0.6875rem] leading-[normal] text-muted-foreground';
const TITLE = 'block font-medium wrap-anywhere text-foreground';
const EMPTY = 'm-0 border-t border-t-border px-4 py-5 text-muted-foreground';
const NOTE = 'mt-1.5 mb-0 max-w-[65ch] text-card-foreground';
const LIST = 'm-0 list-none';
const PICKER_NOTE = 'mt-1 mb-5 text-muted-foreground';
const SUBHEAD = 'text-[0.8125rem]';
const MISSES = 'No issue matches the filter.';
const SECTION =
  'group/queue min-h-0 min-w-0 flex-1 overflow-y-auto text-foreground phone:scroll-pb-[calc(var(--dock)+8px)]';
const SEGMENT = `min-h-[26px] rounded-[7px] border-0 bg-transparent px-2.5 py-0 text-[0.78125rem] leading-none font-medium whitespace-nowrap text-card-foreground phone:min-h-11 phone:px-2 [&:hover:not([aria-disabled=true])]:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:[box-shadow:var(--raise)] ${DISABLED}`;

let scrollOffset = 0;

const controlKey = (node: HTMLElement) => node.dataset.control ?? null;
const isEnabled = (node: HTMLElement) => node.getAttribute('aria-disabled') !== 'true';
const pressed = (action: () => unknown) => (event: MouseEvent<HTMLButtonElement>) => {
  if (isEnabled(event.currentTarget)) action();
};

function TextButton({
  text,
  control,
  label,
  isDisabled = false,
  action,
}: {
  text: string;
  control: string;
  label?: string;
  isDisabled?: boolean;
  action: () => unknown;
}) {
  return (
    <Button
      variant="secondary"
      size="action"
      className={`${PHONE_TAP} ${DISABLED} ${PRESS}`}
      data-control={control}
      aria-label={label}
      aria-disabled={isDisabled}
      onClick={pressed(action)}
    >
      {text}
    </Button>
  );
}

function IconControl({
  name,
  label,
  control,
  className = '',
  title = label,
  isDisabled,
  action,
}: {
  name: string;
  label: string;
  control: string;
  className?: string;
  title?: string;
  isDisabled: boolean;
  action: () => unknown;
}) {
  return (
    <Button
      variant="icon"
      size="icon"
      className={`size-[30px] p-1.5 ${PHONE_TAP} ${DISABLED} ${ICON_PRESS} ${className}`}
      aria-label={label}
      title={title}
      data-control={control}
      aria-disabled={isDisabled}
      onClick={(event) => {
        event.stopPropagation();
        pressed(action)(event);
      }}
    >
      <Icon name={name} />
    </Button>
  );
}

const entryLabel = ({ entry, item }: EntryView) => {
  if (entry.state === 'me-gate') return 'Waiting for approval';
  if (entry.state === 'error' || item?.error) return 'Stopped';
  if (entry.state === 'quota-wait') return 'Waiting for quota';
  return entry.state === 'running' ? 'Running' : 'Starting';
};

function StartedRow({ number, view, queue }: { number: IssueKey; view: EntryView; queue: QueueState }) {
  const { isBusy, isAuthoritative } = queue;
  const { entry, item } = view;
  const next = item?.next;
  const step = next?.kind === 'run' ? next.step : entry.current?.step;
  const isLocked = isBusy || !isAuthoritative;
  const tone =
    entry.state === 'me-gate'
      ? 'text-needs'
      : entry.state === 'error' || item?.error
        ? 'text-destructive'
        : 'text-working';
  return (
    <li
      className="flex min-w-0 flex-wrap items-center gap-3 border-t border-t-border py-4 first:border-t-0"
      data-number={number}
      data-state={entry.state}
    >
      <div className="grid min-w-0 flex-1 grid-cols-[1fr] gap-1">
        <span className={NUMBER}>{`#${number}`}</span>
        <span className={TITLE}>{queueStore.find(number)?.title ?? `Issue #${number}`}</span>
        <span className={`text-[0.6875rem] ${tone}`}>{`${entryLabel(view)}${step ? ` · ${step}` : ''}`}</span>
        {item?.error && <span className="text-[0.75rem] wrap-anywhere text-card-foreground">{item.error}</span>}
        {entry.act && <span className="text-[0.75rem] wrap-anywhere text-card-foreground">{entry.act}</span>}
      </div>
      {item?.actions.continue && next?.kind === 'run' ? (
        <TextButton
          text="Continue"
          control={`continue-${number}`}
          label={`Continue #${number}`}
          isDisabled={isLocked}
          action={() => queueStore.act({ kind: 'continue', number, step: next.step, expected: queueStore.expected() })}
        />
      ) : item?.actions.retry ? (
        <TextButton
          text="Try again"
          control={`retry-${number}`}
          label={`Try #${number} again`}
          isDisabled={isLocked}
          action={() =>
            queueStore.act({
              kind: 'retry',
              number,
              step: next?.kind === 'run' ? next.step : null,
              expected: queueStore.expected(),
            })
          }
        />
      ) : null}
    </li>
  );
}

function WaitingRow({
  number,
  index,
  waiting,
  isFiltered,
  queue,
}: {
  number: IssueKey;
  index: number;
  waiting: readonly IssueKey[];
  isFiltered: boolean;
  queue: QueueState;
}) {
  const { submitted, isBusy, isAuthoritative } = queue;
  const isLocked = isBusy || !isAuthoritative || !submitted?.actions.edit;
  return (
    <li className="flex min-w-0 items-center gap-3 border-t border-t-border py-4 first:border-t-0" data-number={number}>
      <span className="w-5 flex-[0_0_20px] text-center font-mono text-[0.75rem] leading-[normal] text-muted-foreground">
        {index + 1}
      </span>
      <div className="grid min-w-0 flex-1 grid-cols-[1fr] gap-1">
        <span className={NUMBER}>{`#${number}`}</span>
        <span className={TITLE}>{queueStore.find(number)?.title ?? `Issue #${number}`}</span>
        <span className="text-[0.6875rem] text-muted-foreground">Waiting</span>
      </div>
      <div className="flex flex-none gap-0.5">
        {(['up', 'down'] as const).map((direction) => (
          <IconControl
            key={direction}
            name="chevron"
            label={`Move #${number} ${direction}`}
            control={`${direction}-${number}`}
            className={
              direction === 'up' ? '[&_.icon]:[transform:rotate(-90deg)]' : '[&_.icon]:[transform:rotate(90deg)]'
            }
            title={isFiltered ? 'Clear the filter to move an issue' : undefined}
            isDisabled={isLocked || isFiltered || (direction === 'up' ? index === 0 : index === waiting.length - 1)}
            action={() => queueStore.act({ kind: 'move', number, direction, expected: queueStore.expected() })}
          />
        ))}
        <IconControl
          name="close"
          label={`Remove #${number} from queue`}
          control={`remove-${number}`}
          isDisabled={isLocked}
          action={() => queueStore.act({ kind: 'remove', number, expected: queueStore.expected() })}
        />
      </div>
    </li>
  );
}

const headingText = ({ isBusy, state }: QueueState) => {
  if (isBusy) return 'Saving the queue';
  if (state === 'empty') return 'Ready for work';
  if (state === 'me-gate') return 'Your approval is needed';
  return state === 'error' ? 'An issue of the queue stopped' : 'The queue runs';
};

function QueueBody() {
  const root = useRef<HTMLElement>(null);
  const focused = useFocusedKey(root, controlKey);
  const queue = useQueue((state) => state);
  const { board, submitted, isBusy, isUncertain, state, isAuthoritative, chosen, available } = queue;
  const picked = useDomains();
  const isFiltered = picked.length > 0;
  const isMatch = (number: IssueKey) => isShown(queueStore.find(number)?.domains, picked);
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
    if (active instanceof HTMLElement && section.contains(active) && controlKey(active) === key && isEnabled(active))
      return;
    const controls = [...section.querySelectorAll<HTMLElement>('[data-control]')].filter(isEnabled);
    const target =
      controls.find((control) => controlKey(control) === key) ??
      controls.find((control) => /^(up|down|remove|add)-/.test(controlKey(control) ?? '')) ??
      section.querySelector<HTMLElement>('[data-control="heading"]');
    target?.focus({ preventScroll: true });
  });
  const variant = useVariant();
  if (!board) return <section ref={root} className={SECTION} id="queue" />;
  const record = submitted?.record;
  const numbers = record?.numbers ?? [];
  const started = numbers.flatMap((number) => {
    const view = queueStore.entry(number);
    return view ? [{ number, view }] : [];
  });
  const waiting = numbers.filter((number) => !queueStore.entry(number));
  const shownStarted = started.filter(({ number }) => isMatch(number));
  const shownWaiting = waiting.filter(isMatch);
  const shownAvailable = available.filter((card) => isShown(card.domains, picked));
  const warning = !isAuthoritative
    ? 'The queue state is unavailable. Refresh before acting.'
    : (submitted?.error ?? board.noRun);
  const choices: [string, string, boolean][] = [['', 'Default order', true]];
  for (const host of Object.keys(board.registry) as Host[])
    choices.push([host, board.registry[host].short, board.agents?.[host]?.available === true]);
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
      <div className="mx-auto w-full max-w-[920px]">
        <header className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h2 className="text-[0.875rem] font-semibold">Issue queue</h2>
            <span className="whitespace-nowrap text-muted-foreground tabular-nums">{`${numbers.length} remaining`}</span>
          </div>
        </header>
        <div className="px-4 pt-4">
          <h3
            tabIndex={-1}
            data-control="heading"
            className="text-[1.03125rem] font-semibold group-data-[state=error]/queue:text-destructive group-data-[state=me-gate]/queue:text-needs group-data-[state=running]/queue:text-working"
          >
            {headingText(queue)}
          </h3>
          <p className={NOTE}>
            {state === 'me-gate'
              ? 'Continue starts the displayed step. The other issues go on.'
              : 'Each issue runs in its own slot. Finished issues leave automatically.'}
          </p>
          {warning && (
            <p className={`${NOTE} wrap-anywhere`} role="alert">
              {warning}
            </p>
          )}
          <section className="mt-6">
            <h4 id="queue-started" className={SUBHEAD}>
              Started issues
            </h4>
            {shownStarted.length ? (
              <ul className={`${LIST} p-0`} aria-labelledby="queue-started">
                {shownStarted.map(({ number, view }) => (
                  <StartedRow key={number} number={number} view={view} queue={queue} />
                ))}
              </ul>
            ) : (
              <p className={`${NOTE} pt-4`}>{isFiltered ? MISSES : 'No issue is running.'}</p>
            )}
          </section>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-card-foreground phone:flex-col phone:items-start phone:gap-1.5">
            <span>Agent</span>
            {variant === 0 ? (
            <div
              className="inline-flex max-w-full gap-0.5 rounded-[9px] bg-secondary p-0.5"
              role="group"
              aria-label="Queue agent"
            >
              {choices.map(([value, text, isUsable]) => (
                <button
                  key={value || 'default'}
                  type="button"
                  className={SEGMENT}
                  data-control={`agent-${value || 'default'}`}
                  aria-pressed={(chosen ?? '') === value}
                  aria-disabled={!isUsable || numbers.length > 0 || isBusy || !isAuthoritative}
                  onClick={pressed(() => queueStore.setAgent(value))}
                >
                  {text}
                </button>
              ))}
            </div>
            ) : (
              <Segments
                aria-label="Queue agent"
                value={chosen ?? ''}
                onChange={(next) => queueStore.setAgent(next)}
                items={choices.map(([value, text, isUsable]) => ({
                  value,
                  text,
                  control: `agent-${value || 'default'}`,
                  isDisabled: !isUsable || numbers.length > 0 || isBusy || !isAuthoritative,
                }))}
              />
            )}
          </div>
          {isUncertain && (
            <TextButton
              text="Refresh queue"
              control="refresh"
              isDisabled={isBusy}
              action={() => queueStore.refresh()}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-col border-t border-t-border">
          <section className="pt-4">
            <h3 className={`px-4 ${SUBHEAD}`}>Up next</h3>
            {shownWaiting.length ? (
              <ol className={`${LIST} px-4 pb-4`} aria-label="Waiting issues">
                {shownWaiting.map((number) => (
                  <WaitingRow
                    key={number}
                    number={number}
                    index={waiting.indexOf(number)}
                    waiting={waiting}
                    isFiltered={isFiltered}
                    queue={queue}
                  />
                ))}
              </ol>
            ) : (
              <p className={EMPTY}>{isFiltered ? MISSES : 'No issue waits.'}</p>
            )}
          </section>
          <section className="min-w-0 border-t border-t-border p-4">
            <h3 className={SUBHEAD}>Add from the board</h3>
            <p className={PICKER_NOTE}>Add puts the issue at the end of the queue. It starts when a slot is free.</p>
            {shownAvailable.map((card) => {
              const { number } = card;
              const isSelected = numbers.includes(number);
              return (
                <div className="flex items-center gap-5 border-t border-t-border py-3.5" key={number}>
                  <div className="min-w-0 flex-1">
                    <span className={NUMBER}>{`#${number}`}</span>
                    <span className={`${TITLE} mt-1`}>{card.title}</span>
                    <span className="mt-[3px] block font-mono text-xs leading-[1.2] text-muted-foreground">{`next ${card.step} · ${card.state ? stateLabel(card) : 'ready'}`}</span>
                  </div>
                  <TextButton
                    text={isSelected ? 'In queue' : 'Add'}
                    control={`add-${number}`}
                    label={`Add #${number} to queue`}
                    isDisabled={
                      isSelected ||
                      isBusy ||
                      !isAuthoritative ||
                      !submitted?.actions.add ||
                      !queueStore.hostAvailable(chosen) ||
                      Boolean(board.noRun)
                    }
                    action={() =>
                      queueStore.act({ kind: 'add', number, step: card.step as Step, expected: queueStore.expected() })
                    }
                  />
                </div>
              );
            })}
            {!shownAvailable.length && (
              <p className={PICKER_NOTE}>{isFiltered ? MISSES : 'No runnable issues are available.'}</p>
            )}
          </section>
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
