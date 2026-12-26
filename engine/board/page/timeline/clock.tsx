import { cn } from 'cn';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '../app/icon.tsx';
import { openIssue } from '../board/state.ts';
import { Segments } from '../ui/segments.tsx';
import {
  type Attempt, between, costOf, endOf, factLine, HOUR, type IssueRuns, money, type Phase, PHASE_FILL, phaseOf, piecesOf, plain, type Runs, span,
  tickText, ticksOf, useRuns, waitOf, when, workOf,
} from './data.ts';

const CARD = 'rounded-xl border border-border bg-card shadow-raise';
type Zoom = '3' | '6' | '12';
type View = { runs: Runs; from: number; to: number; now: number; zoom: Zoom; x(at: number): number; move(to: number): void; setZoom(next: Zoom): void };

function useClock(): View | null {
  const runs = useRuns();
  const [zoom, setZoom] = useState<Zoom>(() => (window.innerWidth < 720 ? '3' : '6'));
  const [end, setEnd] = useState<number | null>(null);
  if (!runs) return null;
  const { now } = runs;
  const size = Number(zoom) * HOUR;
  // The free part at the right keeps the now line and the running bars off the edge.
  const last = now + size * 0.04;
  const to = Math.min(end ?? last, last);
  const from = to - size;
  return { runs, now, zoom, setZoom, from, to, x: (at) => ((Math.min(to, Math.max(from, at)) - from) / size) * 100, move: (next) => setEnd(next >= last ? null : next) };
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const observer = new ResizeObserver(() => setWidth(box.clientWidth));
    observer.observe(box);
    setWidth(box.clientWidth);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

const shownIssues = ({ runs, from, to, now }: View) =>
  runs.issues
    .filter((issue) => between(issue, from, to, now).length > 0)
    .sort((a, b) => (between(a, from, to, now)[0]?.from ?? 0) - (between(b, from, to, now)[0]?.from ?? 0));

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();
const rangeText = (from: number, to: number) => `${when(from, true)}–${sameDay(from, to) ? when(to) : when(to, true)}`;

function Head({ view, children }: { view: View; children?: ReactNode }) {
  const { from, to, now } = view;
  const issues = shownIssues(view);
  const attempts = issues.flatMap((issue) => between(issue, from, to, now));
  const size = to - from;
  const isLast = to >= now;
  const arrow =
    'grid size-8 cursor-pointer place-items-center rounded-lg border border-border bg-secondary text-foreground hover:bg-accent disabled:cursor-default disabled:opacity-40 phone:size-11';
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 phone:px-4">
      <div className="grid min-w-0 flex-1 gap-1">
        <h3 className="m-0 text-base font-semibold text-foreground">What ran when</h3>
        <p className="m-0 text-sm text-muted-foreground">
          {`${rangeText(from, Math.min(to, now))} · ${issues.length} ${issues.length === 1 ? 'issue' : 'issues'} · `}
          <span className="font-mono font-medium text-foreground">{money(costOf(attempts))}</span>
        </p>
      </div>
      {children}
      <div className="flex flex-wrap items-center gap-2">
        <Segments<Zoom>
          aria-label="Hours in view"
          value={view.zoom}
          onValueChange={view.setZoom}
          items={[
            { value: '3', text: '3 h' },
            { value: '6', text: '6 h' },
            { value: '12', text: '12 h' },
          ]}
        />
        <button type="button" className={cn(arrow, '[&_.icon]:rotate-180')} aria-label="Earlier" title="Earlier" onClick={() => view.move(to - size / 2)}>
          <Icon name="chevron" />
        </button>
        <button type="button" className={arrow} aria-label="Later" title="Later" disabled={isLast} onClick={() => view.move(to + size / 2)}>
          <Icon name="chevron" />
        </button>
        <button
          type="button"
          className="h-8 cursor-pointer rounded-lg border border-border bg-secondary px-3 text-sm font-medium text-foreground hover:bg-accent disabled:cursor-default disabled:opacity-40 phone:h-11"
          disabled={isLast}
          onClick={() => view.move(now * 2)}
        >
          Now
        </button>
      </div>
    </div>
  );
}

const KEY: [Phase, string][] = [
  ['define', 'Triage, specify, bug'],
  ['plan', 'Plan'],
  ['build', 'Implement, chore'],
  ['verify', 'Verify'],
];
export const WAIT =
  'border border-dashed border-muted-foreground bg-[repeating-linear-gradient(135deg,transparent_0_4px,var(--line)_4px_5px)] text-muted-foreground';

export function Key({ className }: { className?: string }) {
  return (
    <ul className={cn('m-0 flex list-none flex-wrap gap-x-5 gap-y-1.5 p-0 text-xs text-muted-foreground', className)}>
      {KEY.map(([phase, text]) => (
        <li key={phase} className="flex items-center gap-1.5">
          <i className={cn('size-3 rounded-xs', PHASE_FILL[phase])} aria-hidden="true" />
          {text}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <i className={cn('h-3 w-5 rounded-xs', WAIT)} aria-hidden="true" />
        Waited for you
      </li>
    </ul>
  );
}

function Tip({ attempt, now, side, isLow }: { attempt: Attempt; now: number; side: 'left' | 'right'; isLow: boolean }) {
  return (
    <span
      className={cn(
        'pointer-events-none absolute z-30 hidden w-max max-w-72 gap-1 rounded-lg border border-border-strong bg-popover px-3 py-2 text-left text-xs text-muted-foreground shadow-float group-hover/bar:grid',
        side === 'right' ? 'right-0' : 'left-0',
        isLow ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
      )}
    >
      <span className="flex items-center gap-2 text-sm font-medium text-foreground">
        <i className={cn('size-2.5 rounded-xs', PHASE_FILL[phaseOf(attempt.step)])} />
        {attempt.start === 'resume' ? `${attempt.step}, resumed` : attempt.step}
        <span className="ml-auto pl-4 font-mono">{attempt.to === null ? 'runs now' : money(attempt.cost)}</span>
      </span>
      <span className="font-mono">{`${when(attempt.from)}–${attempt.to === null ? 'now' : when(attempt.to)} · ${span(workOf(attempt, now))} of work`}</span>
      {waitOf(attempt) > 0 && <span className="font-mono">{`waited ${span(waitOf(attempt))} for you`}</span>}
      <span className="font-mono">{`${attempt.model ?? attempt.host} · ${attempt.effort ?? 'default'}`}</span>
      {attempt.outcome === 'failed' && <span className="font-medium text-destructive">failed</span>}
    </span>
  );
}

function Steps({ issue, view, width, isLow, className }: { issue: IssueRuns; view: View; width: number; isLow: boolean; className?: string }) {
  const { from, to, now, x } = view;
  return between(issue, from, to, now).flatMap((attempt) =>
    piecesOf(attempt, now)
      .filter((piece) => piece.to > from && piece.from < to)
      .map((piece, at) => {
        const left = x(piece.from);
        const share = x(piece.to) - left;
        const px = (share / 100) * width;
        const time = span(piece.to - piece.from);
        const isWait = piece.kind === 'wait';
        const name = isWait ? 'waited' : attempt.step;
        const full = `${name} ${time}`;
        const text = px > full.length * 7.2 + 18 ? full : px > name.length * 7.2 + 18 ? name : null;
        return (
          <span
            key={`${attempt.id}${at}`}
            aria-hidden="true"
            className={cn('group/bar absolute inset-y-0 min-w-1.5 pr-0.5', className)}
            style={{ left: `${left}%`, width: `${share}%` }}
          >
            <i
              className={cn(
                'flex h-full items-center gap-1.5 rounded-xs px-2 font-mono text-xs leading-none font-medium whitespace-nowrap not-italic',
                isWait ? WAIT : PHASE_FILL[phaseOf(attempt.step)],
                px < 18 && 'px-0',
                attempt.outcome === 'failed' && !isWait && 'outline-2 -outline-offset-2 outline-destructive outline-solid',
              )}
            >
              {text}
            </i>
            <Tip attempt={attempt} now={now} side={left > 60 ? 'right' : 'left'} isLow={isLow} />
          </span>
        );
      }),
  );
}

function Lines({ view }: { view: View }) {
  const { from, to, now, x, zoom } = view;
  return (
    <span aria-hidden="true">
      {ticksOf(from, to, Number(zoom) * 2).map((at) => (
        <i key={at} className={cn('absolute inset-y-0 w-px bg-border', new Date(at).getMinutes() !== 0 && 'opacity-50')} style={{ left: `${x(at)}%` }} />
      ))}
      {now < to && <i className="absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-working" style={{ left: `${x(now)}%` }} />}
    </span>
  );
}

function Axis({ view, className }: { view: View; className?: string }) {
  const { from, to, now, x } = view;
  return (
    <div className={cn('relative h-5 font-mono text-xs text-muted-foreground', className)} aria-hidden="true">
      {ticksOf(from, to, window.innerWidth < 720 ? 4 : 7).map((at) =>
        x(at) > 97 || (now < to && Math.abs(x(at) - x(now)) < (window.innerWidth < 720 ? 14 : 5)) ? null : (
          <span key={at} className={cn('absolute top-0.5 whitespace-nowrap', x(at) > 4 && '-translate-x-1/2')} style={{ left: `${x(at)}%` }}>
            {tickText(at)}
          </span>
        ),
      )}
      {now < to && (
        <span className="absolute top-0 -translate-x-1/2 rounded-xs bg-working px-1.5 py-0.5 leading-4 font-medium text-background" style={{ left: `${x(now)}%` }}>
          now
        </span>
      )}
    </div>
  );
}

function Open({ issue, now, className, children }: { issue: IssueRuns; now: number; className?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      className={cn(
        'cursor-pointer border-0 bg-transparent p-0 text-left before:absolute before:inset-0 before:content-[""] hover:underline hover:underline-offset-[3px] focus-visible:outline-none focus-visible:before:rounded-md focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-ring focus-visible:before:outline-solid',
        className,
      )}
      onClick={() => openIssue(issue.number as never, 'timeline', 'link')}
    >
      {children}
      <span className="sr-only">{`. ${issue.attempts.map((each) => factLine(each, now)).join('. ')}. Open the timeline.`}</span>
    </button>
  );
}

const costText = (issue: IssueRuns, view: View) => {
  const attempts = between(issue, view.from, view.to, view.now);
  const cost = costOf(attempts);
  const isRunning = attempts.some((each) => each.to === null);
  return cost === null ? (isRunning ? 'runs now' : '–') : `${money(cost)}${isRunning ? ' so far' : ''}`;
};

const Cost = ({ issue, view }: { issue: IssueRuns; view: View }) => {
  const attempts = between(issue, view.from, view.to, view.now);
  const isRunning = attempts.some((each) => each.to === null);
  const cost = costOf(attempts);
  return (
    <span className="text-right font-mono text-sm leading-tight font-semibold text-foreground">
      {cost !== null && money(cost)}
      {isRunning && <span className="block text-xs font-medium text-working">{cost === null ? 'runs now' : 'so far'}</span>}
    </span>
  );
};
const Empty = () => <p className="m-0 border-t border-border px-5 py-10 text-center text-sm text-muted-foreground">No agent ran in these hours.</p>;

export function TableClock() {
  const view = useClock();
  const [ref, width] = useWidth();
  const cols = 'grid grid-cols-[minmax(190px,24%)_minmax(0,1fr)_76px] gap-x-4 px-5 phone:grid-cols-[minmax(0,1fr)_auto] phone:gap-x-3 phone:px-4';
  const issues = view ? shownIssues(view) : [];
  return (
    <section className={CARD} aria-label="What ran when">
      {view && <Head view={view} />}
      <div className={cn(cols, 'sticky top-0 z-20 border-t border-border bg-panel py-1.5 phone:block')}>
        <span className="self-center text-xs text-muted-foreground phone:hidden">Issue</span>
        <div ref={ref}>{view && <Axis view={view} />}</div>
        <span className="self-center text-right text-xs text-muted-foreground phone:hidden">Cost</span>
      </div>
      {view && (
        <ol className="m-0 list-none p-0">
          {issues.map((issue, index) => (
            <li key={issue.number} className={cn(cols, 'relative items-center border-t border-border hover:bg-secondary phone:gap-y-2 phone:py-2.5')}>
              <Open issue={issue} now={view.now} className="min-w-0 py-2 text-sm leading-snug text-foreground phone:py-0">
                <span className="line-clamp-2 phone:line-clamp-1">
                  <span className="mr-1.5 font-mono text-muted-foreground">{`#${issue.number}`}</span>
                  {plain(issue.title)}
                </span>
              </Open>
              <div className="relative h-full min-h-[calc(52px*var(--p-density,1))] phone:order-last phone:col-span-full phone:min-h-8">
                <Lines view={view} />
                <div className="absolute inset-x-0 top-1/2 h-[calc(26px*var(--p-bar,1))] -translate-y-1/2">
                  <Steps issue={issue} view={view} width={width} isLow={index > 2 && index > issues.length - 3} />
                </div>
              </div>
              <Cost issue={issue} view={view} />
            </li>
          ))}
        </ol>
      )}
      {view && issues.length === 0 && <Empty />}
      <Key className="border-t border-border px-5 py-3 phone:px-4" />
    </section>
  );
}

export function IssueClock() {
  const view = useClock();
  const [ref, width] = useWidth();
  const cols = 'grid grid-cols-[minmax(190px,24%)_minmax(0,1fr)_76px] gap-x-4 px-5 phone:grid-cols-[minmax(0,1fr)_auto] phone:gap-x-3 phone:px-4';
  const issues = view ? shownIssues(view) : [];
  return (
    <section className={CARD} aria-label="What ran when">
      {view && <Head view={view} />}
      {view && <Overview view={view} />}
      <div className={cn(cols, 'sticky top-0 z-20 border-t border-border bg-panel py-1.5 phone:block')}>
        <span className="self-center text-xs text-muted-foreground phone:hidden">Issue</span>
        <div ref={ref}>{view && <Axis view={view} />}</div>
        <span className="self-center text-right text-xs text-muted-foreground phone:hidden">Cost</span>
      </div>
      {view && (
        <ol className="m-0 list-none p-0">
          {issues.map((issue, index) => (
            <li key={issue.number} className={cn(cols, 'relative items-center border-t border-border hover:bg-secondary phone:gap-y-2 phone:py-2.5')}>
              <Open issue={issue} now={view.now} className="min-w-0 py-2 text-sm leading-snug text-foreground phone:py-0">
                <span className="line-clamp-2 phone:line-clamp-1">
                  <span className="mr-1.5 font-mono text-muted-foreground">{`#${issue.number}`}</span>
                  {plain(issue.title)}
                </span>
              </Open>
              <div className="relative h-full min-h-[calc(52px*var(--p-density,1))] phone:order-last phone:col-span-full phone:min-h-8">
                <Lines view={view} />
                <div className="absolute inset-x-0 top-1/2 h-[calc(26px*var(--p-bar,1))] -translate-y-1/2">
                  <Steps issue={issue} view={view} width={width} isLow={index > 2 && index > issues.length - 3} />
                </div>
              </div>
              <Cost issue={issue} view={view} />
            </li>
          ))}
        </ol>
      )}
      {view && issues.length === 0 && <Empty />}
      <Key className="border-t border-border px-5 py-3 phone:px-4" />
    </section>
  );
}

export function PackedClock() {
  const view = useClock();
  const [ref, width] = useWidth();
  const lanes: { end: number; blocks: { issue: IssueRuns; left: number; room: number }[] }[] = [];
  if (view && width > 0) {
    for (const issue of shownIssues(view)) {
      const attempts = between(issue, view.from, view.to, view.now);
      const start = (Math.min(...attempts.map((each) => view.x(each.from))) / 100) * width;
      const end = (Math.max(...attempts.map((each) => view.x(endOf(each, view.now)))) / 100) * width;
      const needs = Math.min(width, Math.max(end - start, Math.min(300, width * 0.6)));
      const left = Math.min(start, width - needs);
      const lane = lanes.find((each) => each.end + 16 <= left);
      const block = { issue, left, room: needs };
      if (lane) {
        lane.blocks.push(block);
        lane.end = left + needs;
      } else lanes.push({ end: left + needs, blocks: [block] });
    }
  }
  return (
    <section className={CARD} aria-label="What ran when">
      {view && <Head view={view} />}
      <div className="border-t border-border bg-panel px-5 py-1.5 phone:px-4">
        <div ref={ref}>{view && <Axis view={view} />}</div>
      </div>
      {view && (
        <div className="border-t border-border px-5 phone:px-4">
          <div className="relative py-3">
            <Lines view={view} />
            <ol className="relative m-0 grid list-none gap-[calc(14px*var(--p-density,1))] p-0">
              {lanes.flatMap((lane, row) =>
                lane.blocks.map(({ issue, left, room }) => (
                  <li key={issue.number} className="group/row relative" style={{ gridRow: row + 1, gridColumn: 1 }}>
                    <div className="relative z-11 mb-1 flex w-fit items-baseline gap-2 text-sm" style={{ marginLeft: left, maxWidth: room }}>
                      <button
                        type="button"
                        className="min-w-0 flex-initial cursor-pointer truncate border-0 bg-card p-0 text-left font-medium text-foreground hover:underline hover:underline-offset-[3px]"
                        onClick={() => openIssue(issue.number as never, 'timeline', 'link')}
                      >
                        <span className="mr-1.5 font-mono font-normal text-muted-foreground">{`#${issue.number}`}</span>
                        {plain(issue.title)}
                        <span className="sr-only">{`. ${issue.attempts.map((each) => factLine(each, view.now)).join('. ')}. Open the timeline.`}</span>
                      </button>
                      <span className="flex-none bg-card font-mono font-semibold text-foreground">
                        {costText(issue, view)}
                      </span>
                    </div>
                    <div className="relative h-[calc(28px*var(--p-bar,1))]">
                      <Steps issue={issue} view={view} width={width} isLow={row > 1 && row > lanes.length - 3} />
                    </div>
                  </li>
                )),
              )}
            </ol>
          </div>
        </div>
      )}
      {view && lanes.length === 0 && width > 0 && <Empty />}
      <Key className="border-t border-border px-5 py-3 phone:px-4" />
    </section>
  );
}

const WEEK = 7 * 24;
function Overview({ view }: { view: View }) {
  const { runs, now, from, to } = view;
  const start = now - WEEK * HOUR;
  const attempts = runs.issues.flatMap((issue) => issue.attempts);
  const slots = Array.from({ length: WEEK }, (_, i) => {
    const [a, b] = [start + i * HOUR, start + (i + 1) * HOUR];
    const parts = { define: 0, plan: 0, build: 0, verify: 0, other: 0 };
    for (const attempt of attempts)
      for (const piece of piecesOf(attempt, now))
        if (piece.kind !== 'wait') parts[phaseOf(attempt.step)] += Math.max(0, Math.min(b, piece.to) - Math.max(a, piece.from));
    return parts;
  });
  const peak = Math.max(...slots.map((parts) => Object.values(parts).reduce((sum, each) => sum + each, 0)), 1);
  const at = (time: number) => Math.min(100, Math.max(0, ((time - start) / (WEEK * HOUR)) * 100));
  const size = to - from;
  return (
    <div className="grid gap-1 border-t border-border bg-panel px-5 pt-3 pb-2 phone:px-4">
      <div className="relative h-14 rounded-xs has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-focus-visible:outline-solid">
        <div className="absolute inset-0 flex items-end gap-px" aria-hidden="true">
          {slots.map((parts, i) => (
            <span key={i} className="flex h-full min-w-0 flex-1 flex-col-reverse">
              {(Object.entries(parts) as [Phase, number][]).map(([phase, ms]) =>
                ms > 0 ? <i key={phase} className={PHASE_FILL[phase]} style={{ height: `${(ms / peak) * 100}%` }} /> : null,
              )}
            </span>
          ))}
        </div>
        <span aria-hidden="true" className="absolute inset-y-0 left-0 rounded-l-xs bg-panel opacity-65" style={{ width: `${at(from)}%` }} />
        <span aria-hidden="true" className="absolute inset-y-0 right-0 rounded-r-xs bg-panel opacity-65" style={{ width: `${100 - at(to)}%` }} />
        <span
          aria-hidden="true"
          className="absolute -inset-y-1 rounded-sm border-2 border-foreground"
          style={{ left: `${at(from)}%`, width: `${at(to) - at(from)}%` }}
        />
        <input
          type="range"
          aria-label="Hours in view, over the last 7 days"
          aria-valuetext={rangeText(from, Math.min(to, now))}
          className="absolute inset-0 m-0 h-full w-full cursor-ew-resize opacity-0"
          min={0}
          max={WEEK}
          step={1}
          value={Math.round((to - size / 2 - start) / HOUR)}
          onChange={(event) => view.move(start + Number(event.currentTarget.value) * HOUR + size / 2)}
        />
      </div>
      <div className="relative h-4 text-xs text-muted-foreground" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => new Date(now - i * 24 * HOUR).setHours(0, 0, 0, 0)).map((day) =>
          day > start && at(day) < 95 ? (
            <span key={day} className="absolute whitespace-nowrap" style={{ left: `${at(day)}%` }}>
              {new Date(day).toLocaleDateString('en-GB', { weekday: 'short' })}
              <span className="phone:hidden">{` ${new Date(day).getDate()}`}</span>
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}

export function OverviewClock() {
  const view = useClock();
  const [ref, width] = useWidth();
  const issues = view ? shownIssues(view) : [];
  return (
    <section className={CARD} aria-label="What ran when">
      {view && <Head view={view} />}
      {view && <Overview view={view} />}
      <div className="border-t border-border px-5 py-1.5 phone:px-4">
        <div ref={ref}>{view && <Axis view={view} />}</div>
      </div>
      {view && (
        <ol className="m-0 list-none p-0">
          {issues.map((issue, index) => (
            <li key={issue.number} className="group/row relative border-t border-border px-5 hover:bg-secondary phone:px-4">
              <div className="relative grid grid-cols-[minmax(0,1fr)] gap-1 py-[calc(8px*var(--p-density,1))]">
                <Lines view={view} />
                <div className="relative z-11 flex items-baseline gap-2.5 text-sm">
                  <Open issue={issue} now={view.now} className="min-w-0 truncate bg-card font-medium text-foreground group-hover/row:bg-transparent before:-inset-x-5 before:-top-2 before:-bottom-10">
                    <span className="mr-1.5 font-mono font-normal text-muted-foreground">{`#${issue.number}`}</span>
                    {plain(issue.title)}
                  </Open>
                  <span className="flex-none bg-card font-mono font-semibold text-foreground group-hover/row:bg-transparent">{costText(issue, view)}</span>
                </div>
                <div className="relative h-[calc(26px*var(--p-bar,1))]">
                  <Steps issue={issue} view={view} width={width} isLow={index > 2 && index > issues.length - 3} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      {view && issues.length === 0 && <Empty />}
      <Key className="border-t border-border px-5 py-3 phone:px-4" />
    </section>
  );
}
