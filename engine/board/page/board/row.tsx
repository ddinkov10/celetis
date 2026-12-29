import { cn } from 'cn';
import { type ReactNode, useLayoutEffect, useRef } from 'react';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Sign, Tone } from '../../tones.ts';
import type { laneTrack } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { TAP } from '../ui/button.tsx';
import { FRAME_INSET } from '../ui/card.tsx';
import { INK, MetaLine } from './meta.tsx';
import { Empty } from './parts.tsx';

export const FRAME = 'overflow-hidden rounded-xl border border-border bg-card shadow-raise';

const SIZE = {
  large: { row: 'items-start py-[18px]', title: 'text-base' },
  compact: { row: 'items-center py-[9px] phone:items-start phone:py-3', title: 'text-sm' },
};

export function StateSign({ sign, isNamed = false }: { sign: Sign; isNamed?: boolean }) {
  return (
    <span
      className={cn(
        'grid size-5 flex-none place-items-center',
        INK[sign.tone],
        sign.icon === 'works' && 'motion-safe:[&>.icon]:animate-turn-slow',
      )}
      title={sign.word}
      {...(isNamed ? { role: 'img', 'aria-label': sign.word } : { 'aria-hidden': true })}
    >
      <Icon name={sign.icon} />
    </span>
  );
}

export function StepBar({ steps, tone }: { steps: NonNullable<ReturnType<typeof laneTrack>>; tone: Tone }) {
  const at = steps.findIndex((step) => step.state === 'now');
  return (
    <span
      className="mt-2 flex w-full max-w-[440px] gap-1.5"
      role="img"
      aria-label={`Step ${at + 1} of ${steps.length}: ${steps[at]?.name}`}
    >
      {steps.map((step) => (
        <span key={step.name} className="grid min-w-0 flex-1 content-start gap-1.5">
          <i
            className={cn(
              'h-1 rounded-full',
              step.state === 'done' && 'bg-muted-foreground',
              step.state === 'now' && (tone === 'neutral' ? 'bg-foreground' : ['bg-current', INK[tone]]),
              step.state === 'next' && 'bg-accent',
            )}
          />
          <span
            className={cn(
              'text-xs [overflow-wrap:anywhere]',
              step.state === 'now' ? 'font-medium text-foreground' : 'text-muted-foreground',
            )}
          >
            {step.name}
          </span>
        </span>
      ))}
    </span>
  );
}

type ListProps = { name: string; empty: string | null; children: ReactNode };

const listed = new Map<string, Set<string | undefined>>();

export function IssueItems({ name, empty, children, hasTopBorder = false }: ListProps & { hasTopBorder?: boolean }) {
  const list = useRef<HTMLOListElement>(null);
  const border = hasTopBorder ? 'border-t border-border' : undefined;
  // A CSS animation restarts when React moves a row or a hidden view shows again, so only a new row gets the rise.
  useLayoutEffect(() => {
    const before = listed.get(name);
    const rows = [...(list.current?.querySelectorAll<HTMLElement>(':scope > li') ?? [])];
    for (const row of rows) if (!before?.has(row.dataset.number)) row.dataset.new = '';
    listed.set(name, new Set(rows.map((row) => row.dataset.number)));
  });
  return empty === null ? (
    <ol
      ref={list}
      className={cn('m-0 list-none p-0', border)}
      aria-label={name}
      onAnimationEnd={(event) => {
        if (event.animationName === 'rise-in') delete (event.target as HTMLElement).dataset.new;
      }}
    >
      {children}
    </ol>
  ) : (
    <EmptyLine title={empty} className={border} />
  );
}

export function EmptyLine({
  title,
  text,
  isClear,
  className,
}: {
  title: string;
  text?: string;
  isClear?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('px-3 py-3 [overflow-wrap:anywhere] phone:px-2', className)}>
      <Empty title={title} text={text} isClear={isClear} />
    </div>
  );
}

export function IssueList(props: ListProps) {
  return (
    <div className={FRAME}>
      <IssueItems {...props} />
    </div>
  );
}

export function TitleButton({
  children,
  onOpen,
  className,
  textClassName,
  historyKey,
  control,
}: {
  children: ReactNode;
  onOpen: () => void;
  className?: string;
  textClassName?: string;
  historyKey?: IssueKey;
  control?: string;
}) {
  return (
    <button
      type="button"
      className={cn(
        TAP,
        'relative before:absolute before:top-1/2 before:left-1/2 before:h-[max(100%,24px)] before:w-[max(100%,24px)] before:content-[""] before:[transform:translate(-50%,-50%)]',
        'group/title cursor-pointer border-0 bg-transparent p-0 text-left hover:underline hover:underline-offset-[3px] focus-visible:outline-none',
        className,
      )}
      data-history-key={historyKey}
      data-control={control}
      onClick={onOpen}
    >
      <span
        className={cn(
          'block rounded-sm group-focus-visible/title:outline-2 group-focus-visible/title:outline-offset-2 group-focus-visible/title:outline-ring group-focus-visible/title:outline-solid',
          textClassName,
        )}
      >
        {children}
      </span>
    </button>
  );
}

export function IssueRow({
  size,
  lead,
  number,
  title,
  state,
  sign,
  step,
  facts = [],
  notes = [],
  steps,
  acts,
  onOpen,
  mark,
  itemKey,
  control,
  isRead = false,
}: {
  size: keyof typeof SIZE;
  lead: ReactNode;
  number: IssueKey;
  title: string;
  state?: string;
  sign?: Sign;
  step?: string | null;
  facts?: readonly { key: string; content: ReactNode }[];
  notes?: readonly string[];
  steps?: ReactNode;
  acts?: ReactNode;
  onOpen?: () => void;
  mark?: ReactNode;
  itemKey?: string;
  control?: string;
  isRead?: boolean;
}) {
  const name = cn(
    'min-w-0 [overflow-wrap:anywhere]',
    isRead ? 'font-normal text-muted-foreground' : 'font-medium text-foreground',
    SIZE[size].title,
  );
  const line = [
    ...(sign ? [{ key: 'sign', content: <span className={cn('font-medium', INK[sign.tone])}>{sign.word}</span> }] : []),
    ...(step ? [{ key: 'step', content: step }] : []),
    { key: 'number', content: <span className="tabular-nums">{`#${number}`}</span> },
    ...facts,
  ];
  return (
    <li
      className={cn(
        FRAME_INSET,
        'group/row flex gap-3 border-t border-border transition-colors duration-150 first:border-t-0 hover:bg-secondary motion-safe:data-new:animate-rise-in-fast',
        SIZE[size].row,
      )}
      data-number={number}
      data-key={itemKey}
      data-state={state}
    >
      <span className="grid size-5 flex-none place-items-center">{lead}</span>
      <div className="flex min-w-0 flex-1 items-center gap-x-4 gap-y-2 phone:flex-col phone:items-start">
        <div className="grid min-w-0 flex-1 justify-items-start gap-1 phone:w-full">
          <div className="relative flex min-w-0 max-w-full items-start">
            {mark && (
              <span className={cn('absolute -left-[11px] flex h-[1lh] items-center', SIZE[size].title)}>{mark}</span>
            )}
            {onOpen ? (
              <TitleButton
                className={name}
                historyKey={itemKey === undefined ? number : undefined}
                control={control}
                onOpen={onOpen}
              >
                {title}
              </TitleButton>
            ) : (
              <span className={name}>{title}</span>
            )}
          </div>
          <MetaLine parts={line} />
          {notes.map((note, at) => (
            <span key={`${at}:${note}`} className="text-sm text-card-foreground [overflow-wrap:anywhere]">
              {note}
            </span>
          ))}
          {steps}
        </div>
        {acts && <div className="flex flex-none items-center gap-0.5">{acts}</div>}
      </div>
    </li>
  );
}
