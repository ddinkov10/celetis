import { cn } from 'cn';
import { useState } from 'react';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import {
  costText,
  endOf,
  foldedAxis,
  longestOf,
  moneyText,
  phaseOf,
  piecesOf,
  spanText,
  sumOf,
  sumText,
  tokenText,
  waitedText,
  waitOf,
  workOf,
} from '../../timeline.ts';
import type { TimelineAttempt } from '../../types.ts';
import { clock } from '../../view.ts';
import { FoldChevron } from '../board/parts.tsx';
import { FRAME } from '../board/row.tsx';
import { plural } from '../inbox/slots.ts';
import { Badge } from '../ui/badge.tsx';
import { FRAME_INSET } from '../ui/card.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible.tsx';
import { CostNote, FAILED, FAILED_FILL, PHASE_FILL, StepKey, WAIT } from './marks.tsx';
import { TimelineRead } from './read.tsx';

const QUIET = 'm-0 text-xs text-muted-foreground';
const CHILD = 'grid grid-cols-[minmax(0,34%)_minmax(0,1fr)_3.25rem_2.75rem] gap-x-2 text-xs';

type Axis = (at: number) => number;

export const nameOf = (attempt: TimelineAttempt) =>
  attempt.start === 'resume' ? `${attempt.work}, resumed` : attempt.work;

export const modelOf = (attempt: TimelineAttempt) =>
  `${attempt.model ?? attempt.host} · ${attempt.effort ?? 'default'}`;

const within = (attempt: TimelineAttempt, now: number): Axis => {
  const from = Date.parse(attempt.startedAt);
  const length = endOf(attempt, now) - from || 1;
  return (at) => Math.max(0, Math.min(100, ((at - from) / length) * 100));
};

const place = (x: Axis, from: number, to: number) => ({ left: `${x(from)}%`, width: `${x(to) - x(from)}%` });

function Totals({ attempts, now }: { attempts: readonly TimelineAttempt[]; now: number }) {
  const isTimed = attempts.some((attempt) => attempt.state !== 'unknown');
  const work = attempts.reduce((sum, attempt) => sum + workOf(attempt, now), 0);
  const values = [
    ['Cost', sumText(sumOf(attempts))],
    ['Agent work', isTimed ? spanText(work) : moneyText(null)],
    ['Waited for you', waitedText(attempts)],
  ] as const;
  return (
    <dl className={cn(FRAME, 'm-0 grid grid-cols-3 text-sm')}>
      {values.map(([name, value]) => (
        <div
          key={name}
          className={cn(FRAME_INSET, 'grid content-start gap-0.5 border-l border-border py-2.5 first:border-l-0')}
        >
          <dt className="text-xs text-muted-foreground">{name}</dt>
          <dd className="m-0 text-base font-medium text-foreground tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Track({ attempt, now, x }: { attempt: TimelineAttempt; now: number; x: Axis }) {
  return (
    <span className="relative block h-4 rounded-xs bg-secondary" aria-hidden="true">
      {attempt.state === 'unknown' && (
        <i
          className="absolute inset-y-0 w-0.5 bg-muted-foreground"
          style={{ left: `min(${x(Date.parse(attempt.startedAt))}%, 100% - 2px)` }}
        />
      )}
      {piecesOf(attempt, now).map((piece) => (
        <i
          key={piece.from}
          className={cn(
            'absolute inset-y-0 min-w-1 rounded-xs',
            piece.kind === 'wait' ? WAIT : PHASE_FILL[phaseOf(attempt.work)],
            attempt.failure !== null && (piece.kind === 'wait' ? FAILED : FAILED_FILL),
          )}
          style={place(x, piece.from, piece.to)}
        />
      ))}
    </span>
  );
}

export const timesOf = (attempt: TimelineAttempt) => {
  const start = clock(attempt.startedAt, true);
  const end = attempt.state === 'running' ? 'now' : attempt.endedAt && clock(attempt.endedAt);
  return end ? `${start}–${end}` : start;
};

function Facts({ attempt }: { attempt: TimelineAttempt }) {
  const waited = waitOf(attempt);
  return (
    <p className={cn(QUIET, 'flex flex-wrap gap-x-3 gap-y-1 tabular-nums')}>
      <span>{modelOf(attempt)}</span>
      <span>{timesOf(attempt)}</span>
      {attempt.tokens !== null && <span>{`${tokenText(attempt.tokens)} tokens`}</span>}
      {waited > 0 && <span>{`waited ${spanText(waited)} for you`}</span>}
      {attempt.waits === null && attempt.state !== 'unknown' && <span>Waiting time not recorded.</span>}
      {attempt.failure !== null && <span className="text-destructive">{`failed: ${attempt.failure}`}</span>}
    </p>
  );
}

function Children({ attempt, now }: { attempt: TimelineAttempt; now: number }) {
  const { children } = attempt;
  if (children === null) return <p className={QUIET}>The child agents are not recorded.</p>;
  if (children.length === 0) return <p className={QUIET}>This step started no child agent.</p>;
  const x = within(attempt, now);
  return (
    <ul className="m-0 grid list-none gap-0.5 p-0" aria-label={`Child agents of ${attempt.work}`}>
      <li className={cn(CHILD, 'pb-1 text-muted-foreground')} aria-hidden="true">
        <span className="col-span-2">{`${children.length} child ${plural(children.length, 'agent', 'agents')}`}</span>
        <span className="text-right">Time</span>
        <span className="text-right">Tokens</span>
      </li>
      {children.map((child, at) => {
        const name = child.name.replace(/^#\S+ /, '');
        const from = Date.parse(child.startedAt);
        const to = Date.parse(child.endedAt);
        return (
          <li key={at} className={cn(CHILD, 'min-h-6 items-center')}>
            <span className="truncate text-card-foreground" title={child.name}>
              {name}
            </span>
            <span className="relative block h-3 rounded-xs bg-secondary" aria-hidden="true">
              <i
                className={cn('absolute inset-y-0 min-w-1 rounded-xs opacity-65', PHASE_FILL[phaseOf(attempt.work)])}
                style={place(x, from, to)}
              />
            </span>
            <span className="text-right text-foreground tabular-nums">{spanText(to - from)}</span>
            <span className="text-right text-muted-foreground tabular-nums">
              <span>{tokenText(child.tokens)}</span>
              <span className="sr-only"> tokens</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Steps({ attempts, now }: { attempts: readonly TimelineAttempt[]; now: number }) {
  // The open step is picked one time, so that a new answer with a longer step does not move it.
  const [open, setOpen] = useState(() => longestOf(attempts, now)?.id ?? null);
  const longest = attempts.length > 1 ? longestOf(attempts, now) : undefined;
  const { x, pauses } = foldedAxis(attempts, now);
  const paused = pauses.reduce((sum, pause) => sum + pause.ms, 0);
  return (
    <>
      <Totals attempts={attempts} now={now} />
      <div className={FRAME}>
        <p className={cn(FRAME_INSET, QUIET, 'border-b border-border bg-secondary py-2')}>
          {pauses.length === 0
            ? 'All steps on one time axis.'
            : `All steps on one time axis. ${pauses.length} ${plural(pauses.length, 'pause', 'pauses')} cut out, ${spanText(paused)} in total.`}
        </p>
        <ol className="m-0 list-none p-0" aria-label="Steps">
          {attempts.map((attempt) => (
            <li key={attempt.id} className="border-t border-border first:border-t-0">
              <Collapsible open={open === attempt.id} onOpenChange={(isOpen) => setOpen(isOpen ? attempt.id : null)}>
                <CollapsibleTrigger
                  className={cn(
                    FRAME_INSET,
                    'grid w-full cursor-pointer gap-2 border-0 bg-transparent py-2.5 text-left transition-colors duration-150 hover:bg-secondary focus-visible:-outline-offset-2 phone:min-h-14',
                  )}
                >
                  <span className="flex items-center gap-2 text-sm">
                    <FoldChevron isOpen={open === attempt.id} />
                    <span className="font-medium text-foreground">{nameOf(attempt)}</span>
                    {attempt.id === longest?.id && <Badge variant="number">Longest</Badge>}
                    {attempt.state === 'unknown' ? (
                      <span className="ml-auto text-muted-foreground">end not recorded</span>
                    ) : (
                      <span className="ml-auto text-card-foreground tabular-nums">
                        {spanText(workOf(attempt, now))}
                      </span>
                    )}
                    <span className="min-w-14 text-right font-medium text-foreground tabular-nums">
                      {costText(attempt)}
                    </span>
                    {waitOf(attempt) > 0 && <span className="sr-only">{`waited ${spanText(waitOf(attempt))}`}</span>}
                    {attempt.failure !== null && <span className="sr-only">failed</span>}
                  </span>
                  <Track attempt={attempt} now={now} x={x} />
                </CollapsibleTrigger>
                <CollapsibleContent className={cn(FRAME_INSET, 'grid gap-3 pt-1 pb-3.5')}>
                  <Facts attempt={attempt} />
                  <Children attempt={attempt} now={now} />
                </CollapsibleContent>
              </Collapsible>
            </li>
          ))}
        </ol>
      </div>
      <StepKey
        hasOther={attempts.some((attempt) => phaseOf(attempt.work) === 'other')}
        hasFailed={attempts.some((attempt) => attempt.failure !== null)}
        hasUnknown={attempts.some((attempt) => attempt.state === 'unknown')}
      />
      <CostNote />
    </>
  );
}

export function IssueTimeline({ number }: { number: IssueKey }) {
  return (
    <TimelineRead issue={number} isShown>
      {({ now, issues }) => {
        const attempts = issues?.[0]?.attempts;
        return attempts ? (
          <Steps attempts={attempts} now={Date.parse(now)} />
        ) : (
          <p className="m-0 text-sm text-muted-foreground">No run of this issue is recorded.</p>
        );
      }}
    </TimelineRead>
  );
}
