import { cn } from 'cn';
import { type ReactNode, useState } from 'react';
import type { Host } from '../../../lib/host/names.ts';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Step } from '../../../lib/workflow/workflow.ts';
import { isShown } from '../../domains.ts';
import type { Tone } from '../../tones.ts';
import { Icon } from '../app/icon.tsx';
import { useDomains } from '../board/domain.tsx';
import { laneTrack, stateLabel } from '../../view.ts';
import { Button } from '../ui/button.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible.tsx';
import { Segments } from '../ui/segments.tsx';
import { type EntryView, type QueueState, queueStore } from './state.ts';

// PROTOTYPE (#545), the accepted variant of round 2: "Now to later".

const TAP = 'phone:min-h-11';
const LOCKED = 'aria-disabled:opacity-50';
const INK: Record<Tone, string> = {
  needs: 'text-needs',
  working: 'text-working',
  danger: 'text-destructive',
  caution: 'text-caution',
  neutral: 'text-muted-foreground',
};
export const FRAME = 'overflow-hidden rounded-xl border border-border bg-card shadow-raise';
const TOOLS =
  'transition-opacity duration-150 [@media(hover:hover)]:opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100';

type Sign = readonly [Tone, string, string];
type Facts = readonly ReactNode[];

const Glyph = ({ sign: [tone, icon, word], isLabelled = false }: { sign: Sign; isLabelled?: boolean }) => (
  <span
    className={cn('grid size-5 flex-none place-items-center', INK[tone], icon === 'works' && 'motion-safe:[&>.icon]:animate-turn-slow')}
    title={word}
    {...(isLabelled ? { 'aria-hidden': true } : { role: 'img', 'aria-label': word })}
  >
    <Icon name={icon} />
  </span>
);

const Steps = ({ steps, tone }: { steps: readonly { name: string; state: string }[]; tone: Tone }) => {
  const at = steps.findIndex((step) => step.state === 'now');
  return (
    <span className={cn('flex', 'mt-3 w-full max-w-[440px] gap-1.5')} role="img" aria-label={`Step ${at + 1} of ${steps.length}: ${steps[at]?.name}`}>
      {steps.map((step) => (
        <span key={step.name} className="grid min-w-0 flex-1 gap-1.5">
          <i className={cn('h-1 rounded-full', step.state === 'now' ? cn('bg-current', INK[tone]) : step.state === 'done' ? 'bg-muted-foreground' : 'bg-accent')} />
          {(
            <span className={cn('truncate text-xs', step.state === 'now' ? 'font-medium text-foreground' : 'text-muted-foreground')}>{step.name}</span>
          )}
        </span>
      ))}
    </span>
  );
};

export function IssueRow({
  size = 'row',
  lead,
  sign,
  isWordShown = false,
  number,
  title,
  facts = [],
  note,
  below,
  acts,
  tools,
  onOpen,
}: {
  size?: 'lead' | 'row' | 'line';
  lead?: ReactNode;
  sign: Sign;
  isWordShown?: boolean;
  number: string;
  title: string;
  facts?: Facts;
  note?: string | null;
  below?: ReactNode;
  acts?: ReactNode;
  tools?: ReactNode;
  onOpen?: () => void;
}) {
  const name = cn('min-w-0 text-base font-medium text-foreground [overflow-wrap:anywhere]', size === 'line' && 'text-sm');
  const shown = facts.filter(Boolean);
  const meta = (
    <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
      {isWordShown && <span className={cn('font-medium', INK[sign[0]])}>{sign[2]}</span>}
      {isWordShown && <span aria-hidden="true">·</span>}
      <span className="font-mono">{`#${number}`}</span>
      {shown.map((fact, at) => (
        <span key={at} className="contents">
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{fact}</span>
        </span>
      ))}
    </span>
  );
  return (
    <li
      className={cn(
        'group/row relative flex gap-3 border-t border-border px-4 transition-colors duration-150 first:border-t-0 hover:bg-secondary phone:px-3 motion-safe:animate-rise-in-fast',
        size === 'line' ? 'items-center py-[9px] phone:items-start phone:py-3' : 'items-start py-[14px]',
        size === 'lead' && 'py-[18px]',
      )}
      data-number={number}
    >
      <span className={cn('relative flex-none')}>{lead ?? <Glyph sign={sign} isLabelled={isWordShown} />}</span>
      <div className={cn('flex min-w-0 flex-1 items-start gap-x-4 phone:flex-wrap', size === 'line' ? 'gap-y-1' : 'gap-y-3')}>
        <div className="grid min-w-0 flex-1 justify-items-start gap-1 phone:basis-full">
          {onOpen ? (
            <button
              type="button"
              data-history-key={number}
              onClick={onOpen}
              className={cn(name, 'cursor-pointer rounded-sm border-0 bg-transparent p-0 text-left hover:underline hover:underline-offset-[3px] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring')}
            >
              {title}
            </button>
          ) : (
            <span className={name}>{title}</span>
          )}
          {meta}
          {note && <span className="text-sm text-card-foreground [overflow-wrap:anywhere]">{note}</span>}
          {below}
        </div>
        {(acts || tools) && (
          <div className="flex flex-none items-center gap-0.5 self-center">
            {tools && <span className={cn('row-tools flex gap-0.5', TOOLS)}>{tools}</span>}
            {acts}
          </div>
        )}
      </div>
    </li>
  );
}

function Frame({
  title,
  count,
  side,
  help,
  empty,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  count?: number;
  side?: ReactNode;
  help?: ReactNode;
  empty?: string | null;
  className?: string;
  bodyClassName?: string;
  children?: ReactNode;
}) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-2', className)}>
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="m-0 text-sm font-semibold text-foreground">{title}</h3>
          {count !== undefined && <span className="text-sm text-muted-foreground tabular-nums">{count}</span>}
        </div>
        {side}
      </div>
      <div className={cn(FRAME, bodyClassName)}>
        {empty ? (
          <p className="m-0 px-4 py-5 text-sm text-muted-foreground phone:px-3">{empty}</p>
        ) : (
          <ol className="m-0 list-none p-0" aria-label={title}>
            {children}
          </ol>
        )}
      </div>
      {help && <p className="m-0 px-1 text-xs text-muted-foreground">{help}</p>}
    </section>
  );
}

const Act = ({ text, control, label, isLocked, isPrimary = false, press }: { text: string; control: string; label: string; isLocked: boolean; isPrimary?: boolean; press: () => unknown }) => (
  <Button
    variant={isPrimary ? 'primary' : 'secondary'}
    size="action"
    className={cn(TAP, LOCKED)}
    data-control={control}
    aria-label={label}
    aria-disabled={isLocked}
    onClick={() => !isLocked && press()}
  >
    {text}
  </Button>
);

const Tool = ({ icon, control, label, title = label, isLocked, press }: { icon: string; control: string; label: string; title?: string; isLocked: boolean; press: () => unknown }) => (
  <Button
    variant="icon"
    size="icon"
    className={cn('phone:size-11', LOCKED)}
    data-control={control}
    aria-label={label}
    title={title}
    aria-disabled={isLocked}
    onClick={() => !isLocked && press()}
  >
    <Icon name={icon} />
  </Button>
);

const statusOf = ({ isBusy, state }: QueueState): Sign => {
  if (isBusy) return ['neutral', 'pending', 'Saving the queue'];
  if (state === 'me-gate') return ['needs', 'person', 'Your approval is needed'];
  if (state === 'error') return ['danger', 'alert', 'An issue of the queue stopped'];
  return state === 'empty' ? ['neutral', 'clear', 'Ready for work'] : ['working', 'works', 'The queue runs'];
};

const entryOf = ({ entry, item }: EntryView): Sign => {
  if (entry.state === 'me-gate') return ['needs', 'person', 'Waiting for approval'];
  if (entry.state === 'error' || item?.error) return ['danger', 'alert', 'Stopped'];
  if (entry.state === 'quota-wait') return ['caution', 'clock', 'Waiting for quota'];
  return ['working', 'works', entry.state === 'running' ? 'Running' : 'Starting'];
};

const PENDING: Sign = ['neutral', 'pending', 'Waiting'];

export function QueueLook({ queue }: { queue: QueueState }) {
  const picked = useDomains();
  const [isOpen, setOpen] = useState(false);
  const { board, submitted, isBusy, isUncertain, isAuthoritative, chosen, available } = queue;
  if (!board) return <div />;
  const numbers = submitted?.record?.numbers ?? [];
  const isFiltered = picked.length > 0;
  const isMatch = (number: IssueKey) => isShown(queueStore.find(number)?.domains, picked);
  const titleOf = (number: IssueKey) => queueStore.find(number)?.title ?? `Issue #${number}`;
  const waiting = numbers.filter((number) => !queueStore.entry(number));
  const started = numbers.flatMap((number) => {
    const view = queueStore.entry(number);
    return view && isMatch(number) ? [{ number, view }] : [];
  });
  const next = waiting.filter(isMatch);
  const open = available.filter((card) => !numbers.includes(card.number) && isShown(card.domains, picked));
  const isLocked = isBusy || !isAuthoritative;
  const isEditLocked = isLocked || !submitted?.actions.edit;
  const misses = 'No issue matches the filter.';
  const warning = !isAuthoritative ? 'The queue state is unavailable. Refresh before acting.' : (submitted?.error ?? board.noRun);
  const status = statusOf(queue);
  const expected = queueStore.expected();
  const choices: [string, string, boolean][] = [['', 'Default order', true]];
  for (const host of Object.keys(board.registry) as Host[])
    choices.push([host, board.registry[host].short, board.agents?.[host]?.available === true]);

  const startedRows = started.map(({ number, view }) => {
    const sign = entryOf(view);
    const { item, entry } = view;
    const run = item?.next?.kind === 'run' ? item.next : null;
    const step = run?.step ?? entry.current?.step;
    const card = queueStore.find(number);
    const steps = card && step ? laneTrack({ ...card, step }, board.flow) : null;
    const track = steps && <Steps steps={steps} tone={sign[0]}  />;
    return (
      <IssueRow
        key={number}
        size="lead"
        sign={sign}
        isWordShown
        number={number}
        title={titleOf(number)}
        facts={[entry.activeHost ? board.registry[entry.activeHost].short : null]}
        note={item?.error ?? entry.act}
        below={track}
        acts={
          item?.actions.continue && run ? (
            <Act text="Continue" isPrimary control={`continue-${number}`} label={`Continue #${number}`} isLocked={isLocked} press={() => queueStore.act({ kind: 'continue', number, step: run.step, expected })} />
          ) : item?.actions.retry ? (
            <Act text="Try again" control={`retry-${number}`} label={`Try again #${number}`} isLocked={isLocked} press={() => queueStore.act({ kind: 'retry', number, step: run?.step ?? null, expected })} />
          ) : null
        }
      />
    );
  });

  const nextRows = next.map((number) => {
    const index = waiting.indexOf(number);
    const card = queueStore.find(number);
    return (
      <IssueRow
        key={number}
        size="line"
        sign={PENDING}
        lead={
          <span className="grid h-5 min-w-5 place-items-center text-xs font-medium text-card-foreground tabular-nums">{index + 1}</span>
        }
        number={number}
        title={titleOf(number)}
        facts={[card?.step ? `Next: ${card.step}` : null]}
        tools={
          <>
            {(['up', 'down'] as const).map((direction) => (
              <Tool
                key={direction}
                icon={`move-${direction}`}
                control={`${direction}-${number}`}
                label={`Move #${number} ${direction}`}
                title={isFiltered ? 'Clear the filter to move an issue' : undefined}
                isLocked={isEditLocked || isFiltered || (direction === 'up' ? index === 0 : index === waiting.length - 1)}
                press={() => queueStore.act({ kind: 'move', number, direction, expected })}
              />
            ))}
            <Tool icon="close" control={`remove-${number}`} label={`Remove #${number} from queue`} isLocked={isEditLocked} press={() => queueStore.act({ kind: 'remove', number, expected })} />
          </>
        }
      />
    );
  });

  const addRows = open.map((card) => (
    <IssueRow
      key={card.number}
      size="line"
      sign={PENDING}
      number={card.number}
      title={card.title ?? `Issue #${card.number}`}
      facts={[card.step ? `Next: ${card.step}` : null, card.state ? stateLabel(card) : null]}
      acts={
        <Act
          text="Add"
          control={`add-${card.number}`}
          label={`Add #${card.number} to queue`}
          isLocked={isLocked || !submitted?.actions.add || !queueStore.hostAvailable(chosen) || Boolean(board.noRun)}
          press={() => queueStore.act({ kind: 'add', number: card.number, step: card.step as Step, expected })}
        />
      }
    />
  ));

  const agent = (
    <div className="flex max-w-full flex-wrap items-center gap-2 text-xs text-card-foreground">
      <span>Agent</span>
      <Segments
        aria-label="Queue agent"
        value={chosen ?? ''}
        onValueChange={(value) => queueStore.setAgent(value)}
        items={choices.map(([value, text, isUsable]) => ({
          value,
          text,
          control: `agent-${value || 'default'}`,
          isDisabled: !isUsable || numbers.length > 0 || isLocked,
        }))}
      />
    </div>
  );
  const help = 'Add puts the issue at the end of the queue. It starts when a slot is free.';
  const noStarted = started.length ? null : isFiltered ? misses : 'No issue is running.';
  const noNext = next.length ? null : isFiltered ? misses : 'No issue waits.';
  const noOpen = open.length ? null : isFiltered ? misses : 'No runnable issues are available.';

  return (
    <div className={cn('mx-auto w-full px-4 pb-8 phone:px-3', 'max-w-[920px]')}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-6 pb-5 phone:pt-4 phone:pb-4">
        <h2 tabIndex={-1} data-control="heading" className="m-0 text-lg font-semibold tracking-[-0.012em] text-foreground">
          Issue queue
        </h2>
        <span className={cn('inline-flex items-center gap-1 text-sm font-medium phone:order-last phone:basis-full', INK[status[0]])}>
          <Glyph sign={status} isLabelled />
          {status[2]}
        </span>
        <span className="ml-auto text-sm text-muted-foreground tabular-nums">{`${numbers.length} remaining`}</span>
        {isUncertain && <Act text="Refresh queue" control="refresh" label="Refresh queue" isLocked={isBusy} press={() => queueStore.refresh()} />}
      </header>
      {warning && (
        <p className="mt-0 mb-4 px-1 text-sm text-card-foreground [overflow-wrap:anywhere]" role="alert">
          {warning}
        </p>
      )}
        <div className="grid gap-[24px]">
          <Frame title="Started" count={started.length} empty={noStarted}>{startedRows}</Frame>
          <Frame title="Up next" count={next.length} empty={noNext}>{nextRows}</Frame>
          <Collapsible open={isOpen} onOpenChange={setOpen} render={<section className={FRAME} />}>
            <h3 className="m-0">
              <CollapsibleTrigger className="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-4 py-3.5 text-left text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring phone:px-3">
                <span className={cn('grid size-5 place-items-center text-muted-foreground transition-transform duration-150', isOpen && 'rotate-90')}>
                  <Icon name="chevron" />
                </span>
                Add from the board
                <span className="font-normal text-muted-foreground tabular-nums">{open.length}</span>
              </CollapsibleTrigger>
            </h3>
            <CollapsibleContent>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border px-4 py-3 phone:px-3">
                <p className="m-0 text-xs text-muted-foreground">{help}</p>
                {agent}
              </div>
              {noOpen ? (
                <p className="m-0 border-t border-border px-4 py-5 text-sm text-muted-foreground">{noOpen}</p>
              ) : (
                <ol className="m-0 list-none border-t border-border p-0" aria-label="Add from the board">{addRows}</ol>
              )}
            </CollapsibleContent>
          </Collapsible>
        </div>
    </div>
  );
}
