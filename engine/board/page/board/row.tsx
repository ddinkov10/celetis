import { cn } from 'cn';
import { Fragment, type ReactNode, useLayoutEffect, useRef } from 'react';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Sign, Tone } from '../../tones.ts';
import type { laneTrack } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { TAP } from '../ui/button.tsx';

export const INK: Record<Tone, string> = {
  needs: 'text-needs',
  working: 'text-working',
  danger: 'text-destructive',
  caution: 'text-caution',
  neutral: 'text-muted-foreground',
};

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
              step.state === 'now' && ['bg-current', INK[tone]],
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

export function IssueItems({ name, empty, children, className }: ListProps & { className?: string }) {
  const list = useRef<HTMLOListElement>(null);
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
      className={cn('m-0 list-none p-0', className)}
      aria-label={name}
      onAnimationEnd={(event) => {
        if (event.animationName === 'rise-in') delete (event.target as HTMLElement).dataset.new;
      }}
    >
      {children}
    </ol>
  ) : (
    <p className={cn('m-0 px-4 py-5 text-sm text-muted-foreground [overflow-wrap:anywhere] phone:px-3', className)}>
      {empty}
    </p>
  );
}

export function IssueList(props: ListProps) {
  return (
    <div className={FRAME}>
      <IssueItems {...props} />
    </div>
  );
}

export function IssueRow({
  size,
  lead,
  number,
  title,
  state,
  sign,
  facts = [],
  notes = [],
  steps,
  acts,
  onOpen,
  mark,
  itemKey,
  isRead = false,
}: {
  size: keyof typeof SIZE;
  lead: ReactNode;
  number: IssueKey;
  title: string;
  state?: string;
  sign?: Sign;
  facts?: readonly { key: string; content: ReactNode }[];
  notes?: readonly string[];
  steps?: ReactNode;
  acts?: ReactNode;
  onOpen?: () => void;
  mark?: ReactNode;
  itemKey?: string;
  isRead?: boolean;
}) {
  const name = cn(
    'min-w-0 [overflow-wrap:anywhere]',
    isRead ? 'font-normal text-muted-foreground' : 'font-medium text-foreground',
    SIZE[size].title,
  );
  const cut = title.lastIndexOf(' ') + 1;
  // A longer last word must wrap, or it scrolls the phone page.
  const isTailKept = title.length - cut <= 24;
  const line = [
    ...(sign ? [{ key: 'sign', content: <span className={cn('font-medium', INK[sign.tone])}>{sign.word}</span> }] : []),
    { key: 'number', content: <span className="font-mono">{`#${number}`}</span> },
    ...facts,
  ];
  return (
    <li
      className={cn(
        'group/row flex gap-3 border-t border-border px-4 transition-colors duration-150 first:border-t-0 hover:bg-secondary phone:px-3 motion-safe:data-new:animate-rise-in-fast',
        SIZE[size].row,
      )}
      data-number={number}
      data-key={itemKey}
      data-state={state}
    >
      <span className="grid size-5 flex-none place-items-center">{lead}</span>
      <div className="flex min-w-0 flex-1 items-center gap-x-4 gap-y-2 phone:flex-col phone:items-start">
        <div className="grid min-w-0 flex-1 justify-items-start gap-1 phone:w-full">
          {onOpen ? (
            <button
              type="button"
              className={cn(
                name,
                TAP,
                'relative before:absolute before:top-1/2 before:left-1/2 before:h-[max(100%,24px)] before:w-[max(100%,24px)] before:content-[""] before:[transform:translate(-50%,-50%)]',
                'group/title cursor-pointer border-0 bg-transparent p-0 text-left hover:underline hover:underline-offset-[3px] focus-visible:outline-none',
              )}
              data-history-key={itemKey === undefined ? number : undefined}
              onClick={onOpen}
            >
              <span className="block rounded-sm group-focus-visible/title:outline-2 group-focus-visible/title:outline-offset-2 group-focus-visible/title:outline-ring group-focus-visible/title:outline-solid">
                {mark && isTailKept ? (
                  <>
                    {title.slice(0, cut)}
                    <span className="whitespace-nowrap">
                      {title.slice(cut)}
                      {mark}
                    </span>
                  </>
                ) : (
                  <>
                    {title}
                    {mark}
                  </>
                )}
              </span>
            </button>
          ) : (
            <span className={name}>{title}</span>
          )}
          <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            {line.map(({ key, content }, at) => (
              <Fragment key={key}>
                {at > 0 && <span aria-hidden="true">·</span>}
                {content}
              </Fragment>
            ))}
          </span>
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
