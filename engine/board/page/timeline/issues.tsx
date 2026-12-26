import { cn } from 'cn';
import { type CSSProperties, type ReactNode, useState } from 'react';
import { openIssue } from '../board/state.ts';
import { OverviewClock, PackedClock, TableClock } from './clock.tsx';
import { Segments } from '../ui/segments.tsx';
import {
  attemptsSince,
  costOf,
  endOf,
  factLine,
  FILL,
  HOUR,
  inRange,
  type IssueRuns,
  money,
  type Piece,
  piecesOf,
  plain,
  type Range,
  RANGES,
  type Runs,
  span,
  sumWork,
  tickText,
  ticksOf,
  useRuns,
  when,
  workOf,
} from './data.ts';

const CARD = 'rounded-xl border border-border bg-card shadow-raise';

function Head({ range, setRange, runs, children }: { range: Range; setRange(next: Range): void; runs: Runs; children?: ReactNode }) {
  const from = runs.now - Number(range) * HOUR;
  const attempts = inRange(runs, Number(range)).flatMap((issue) => attemptsSince(issue, from, runs.now));
  const count = new Set(inRange(runs, Number(range)).map((issue) => issue.number)).size;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 phone:px-4">
      <div className="grid min-w-0 flex-1 gap-1">
        <h3 className="m-0 text-sm font-semibold text-foreground">What ran when</h3>
        <p className="m-0 text-sm text-muted-foreground">
          {`${count} issues · ${span(sumWork(attempts, runs.now))} of agent work · `}
          <span className="font-mono text-foreground">{money(costOf(attempts))}</span>
        </p>
      </div>
      {children}
      <Segments aria-label="Time range" value={range} onValueChange={setRange} items={[...RANGES]} />
    </div>
  );
}

export function Legend({ className }: { className?: string }) {
  return (
    <ul className={cn('m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-xs text-muted-foreground', className)}>
      {(
        [
          ['work', 'Agent work'],
          ['now', 'Runs now'],
          ['wait', 'Waited for you'],
          ['failed', 'Failed'],
        ] as const
      ).map(([kind, text]) => (
        <li key={kind} className="flex items-center gap-1.5">
          <i className={cn('h-2 w-4 rounded-xs', FILL[kind])} aria-hidden="true" />
          {text}
        </li>
      ))}
    </ul>
  );
}

function Tip({ piece, now, isRight, isLow }: { piece: Piece; now: number; isRight: boolean; isLow: boolean }) {
  const { attempt } = piece;
  return (
    <span
      className={cn(
        'pointer-events-none absolute z-20 hidden w-max max-w-64 gap-1 rounded-lg border border-border-strong bg-popover px-3 py-2 text-left text-xs text-muted-foreground shadow-float group-hover/bar:grid',
        isRight ? 'right-0' : 'left-0',
        isLow ? 'bottom-full mb-2' : 'top-full mt-2',
      )}
    >
      <span className="font-mono font-medium text-foreground">
        {attempt.start === 'resume' ? `${attempt.step} (resumed)` : attempt.step}
      </span>
      <span>{`${when(attempt.from)}–${attempt.to === null ? 'now' : when(attempt.to)} · ${span(workOf(attempt, now))} of work`}</span>
      <span className="font-mono">{`${attempt.model ?? attempt.host} · ${attempt.effort ?? 'default'}`}</span>
      <span className="font-mono text-foreground">{attempt.to === null ? 'cost at the end of the step' : money(attempt.cost)}</span>
    </span>
  );
}

function Pieces({
  issue,
  now,
  x,
  from,
  bar,
  isLow = false,
  hasNames = false,
}: {
  issue: IssueRuns;
  now: number;
  x(at: number): number;
  from: number;
  bar: string;
  isLow?: boolean;
  hasNames?: boolean;
}) {
  return attemptsSince(issue, from, now).flatMap((attempt) =>
    piecesOf(attempt, now)
      .filter((piece) => piece.to > from)
      .map((piece, at) => {
        const left = x(Math.max(piece.from, from));
        const width = x(piece.to) - left;
        return (
          <span
            key={`${attempt.id}${at}`}
            aria-hidden="true"
            className={cn('group/bar absolute min-w-[3px] pr-px', bar)}
            style={{ left: `${left}%`, width: `${width}%` }}
          >
            <i className={cn('block h-full overflow-hidden rounded-xs', FILL[piece.kind])}>
              {hasNames && piece.kind !== 'wait' && width > 6 && (
                <span className="block truncate px-1.5 font-mono text-[0.6875rem] leading-[18px] text-background not-italic">
                  {attempt.step}
                </span>
              )}
            </i>
            <Tip piece={piece} now={now} isRight={left > 60} isLow={isLow} />
          </span>
        );
      }),
  );
}

function Grid({ ticks, x }: { ticks: number[]; x(at: number): number }) {
  return ticks.map((at) => (
    <i key={at} aria-hidden="true" className="absolute inset-y-0 w-px bg-border" style={{ left: `${x(at)}%` }} />
  ));
}

function Open({
  issue,
  now,
  className,
  style,
  children,
}: {
  issue: IssueRuns;
  now: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn(
        'cursor-pointer border-0 bg-transparent p-0 text-left before:absolute before:inset-0 before:content-[""] hover:underline hover:underline-offset-[3px] focus-visible:outline-none focus-visible:before:rounded-md focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-ring focus-visible:before:outline-solid',
        className,
      )}
      style={style}
      onClick={() => openIssue(issue.number as never, 'timeline', 'link')}
    >
      {children}
      <span className="sr-only">{`. ${issue.attempts.map((each) => factLine(each, now)).join('. ')}. Open the timeline.`}</span>
    </button>
  );
}

const ROW = 'group/row relative border-t border-border hover:bg-secondary';

export function PlainIssues() {
  const runs = useRuns();
  const [range, setRange] = useState<Range>('24');
  if (!runs) return null;
  const from = runs.now - Number(range) * HOUR;
  const x = (at: number) => ((at - from) / (runs.now - from)) * 100;
  const ticks = ticksOf(from, runs.now, 8);
  return (
    <section className="issue-gantt rounded-xl border border-border bg-card shadow-raise" aria-label="What ran when">
      <Head range={range} setRange={setRange} runs={runs} />
      <ol className="m-0 list-none p-0">
        {inRange(runs, Number(range)).map((issue) => (
          <li key={issue.number} className={cn(ROW, 'grid grid-cols-[220px_minmax(0,1fr)_72px] items-center gap-4 px-5 py-2 phone:grid-cols-[minmax(0,1fr)_auto] phone:px-4')}>
            <Open issue={issue} now={runs.now} className="truncate text-sm text-foreground">
              <span className="font-mono text-muted-foreground">{`#${issue.number}`}</span> {plain(issue.title)}
            </Open>
            <div className="relative h-5 phone:order-last phone:col-span-full">
              <Grid ticks={ticks} x={x} />
              <Pieces issue={issue} now={runs.now} x={x} from={from} bar="inset-y-1" />
            </div>
            <span className="text-right font-mono text-sm text-foreground">{money(costOf(issue.attempts))}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function AxisIssues() {
  const runs = useRuns();
  const [range, setRange] = useState<Range>('24');
  if (!runs) return null;
  const from = runs.now - Number(range) * HOUR;
  const x = (at: number) => ((at - from) / (runs.now - from)) * 100;
  const ticks = ticksOf(from, runs.now, range === '24' ? 8 : 7);
  const issues = inRange(runs, Number(range));
  const cols =
    'grid grid-cols-[minmax(180px,26%)_minmax(0,1fr)_64px_68px] gap-x-4 px-5 phone:grid-cols-[minmax(0,1fr)_auto_auto] phone:gap-x-3 phone:px-4';
  return (
    <section className={CARD} aria-label="What ran when">
      <Head range={range} setRange={setRange} runs={runs} />
      <div className={cn(cols, 'sticky top-0 z-10 items-end border-t border-border bg-panel py-2 text-xs text-muted-foreground')}>
        <span className="phone:hidden">Issue</span>
        <div className="relative h-4 phone:order-last phone:col-span-full" aria-hidden="true">
          {ticks.map((at, index) => (
            <span
              key={at}
              className={cn('absolute -translate-x-1/2 font-mono whitespace-nowrap', index % 2 === 1 && 'phone:hidden')}
              style={{ left: `${x(at)}%` }}
            >
              {tickText(at)}
            </span>
          ))}
        </div>
        <span className="text-right phone:hidden">Work</span>
        <span className="text-right phone:hidden">Cost</span>
      </div>
      <ol className="m-0 list-none p-0">
        {issues.map((issue, index) => (
          <li key={issue.number} className={cn(ROW, cols, 'min-h-[calc(38px*var(--p-density,1))] items-center phone:py-2.5')}>
            <Open issue={issue} now={runs.now} className="min-w-0 truncate text-sm text-foreground">
              <span className="mr-1.5 font-mono text-muted-foreground">{`#${issue.number}`}</span>
              {plain(issue.title)}
            </Open>
            <div className="relative h-full min-h-7 phone:order-last phone:col-span-full phone:mt-1.5 phone:h-4 phone:min-h-4">
              <Grid ticks={ticks} x={x} />
              <Pieces
                issue={issue}
                now={runs.now}
                x={x}
                from={from}
                bar="top-1/2 h-[calc(12px*var(--p-bar,1))] -translate-y-1/2"
                isLow={index > issues.length - 4 && index > 3}
              />
            </div>
            <span className="text-right font-mono text-sm text-muted-foreground">
              {span(sumWork(attemptsSince(issue, from, runs.now), runs.now))}
            </span>
            <span className="text-right font-mono text-sm font-medium text-foreground">
              {money(costOf(attemptsSince(issue, from, runs.now)))}
            </span>
          </li>
        ))}
      </ol>
      <Legend className="border-t border-border px-5 py-3 phone:px-4" />
    </section>
  );
}

const FOLD = 30 * 60e3;
const foldsOf = (runs: Runs, issues: IssueRuns[], from: number) => {
  const work = issues
    .flatMap((issue) => attemptsSince(issue, from, runs.now).flatMap((each) => piecesOf(each, runs.now)))
    .filter((piece) => piece.kind !== 'wait' && piece.to > from)
    .map((piece): [number, number] => [Math.max(piece.from, from), piece.to])
    .sort((a, b) => a[0] - b[0]);
  const parts: [number, number][] = [];
  for (const [a, b] of work) {
    const last = parts.at(-1);
    if (last && a - last[1] < FOLD) last[1] = Math.max(last[1], b);
    else parts.push([a, b]);
  }
  return parts;
};

export function FoldedIssues() {
  const runs = useRuns();
  const [range, setRange] = useState<Range>('24');
  if (!runs) return null;
  const from = runs.now - Number(range) * HOUR;
  const issues = inRange(runs, Number(range));
  const parts = foldsOf(runs, issues, from);
  const gap = Math.min(4, 40 / Math.max(1, parts.length));
  const total = parts.reduce((sum, [a, b]) => sum + b - a, 0) || 1;
  const room = 100 - gap * (parts.length - 1);
  const starts: number[] = [];
  parts.reduce((left, [a, b]) => {
    starts.push(left);
    return left + ((b - a) / total) * room + gap;
  }, 0);
  const x = (at: number) => {
    for (let i = 0; i < parts.length; i++) {
      const [a, b] = parts[i] as [number, number];
      const left = starts[i] as number;
      if (at < a) return i === 0 ? 0 : left - gap / 2;
      if (at <= b) return left + ((at - a) / total) * room;
    }
    return 100;
  };
  const folds = parts.slice(1).map(([a], i) => ({ left: (starts[i + 1] as number) - gap, ms: a - (parts[i] as [number, number])[1] }));
  return (
    <section className={CARD} aria-label="What ran when">
      <Head range={range} setRange={setRange} runs={runs}>
        <Legend />
      </Head>
      <div className="grid grid-cols-[52px_minmax(0,1fr)_68px] gap-x-3 border-t border-border px-5 phone:px-4">
        <div className="relative col-start-2 h-9 text-xs text-muted-foreground" aria-hidden="true">
          {parts.map(([a], i) =>
            i === 0 || (starts[i] as number) - (starts[i - 1] as number) > 9 ? (
              <span key={a} className="absolute bottom-1.5 font-mono whitespace-nowrap" style={{ left: `${starts[i]}%` }}>
                {range === '24' ? when(a) : when(a, true)}
              </span>
            ) : null,
          )}
        </div>
      </div>
      <ol className="relative m-0 list-none p-0">
        {issues.map((issue, index) => {
          const attempts = attemptsSince(issue, from, runs.now);
          const last = Math.max(...attempts.map((each) => x(endOf(each, runs.now))));
          const first = x(Math.max(attempts[0]?.from ?? from, from));
          const place = last < 58 ? 'after' : first > 42 ? 'before' : 'above';
          return (
            <li
              key={issue.number}
              className={cn(ROW, 'grid min-h-[calc(36px*var(--p-density,1))] grid-cols-[52px_minmax(0,1fr)_68px] items-center gap-x-3 px-5 phone:px-4')}
            >
              <span className="font-mono text-sm text-muted-foreground">{`#${issue.number}`}</span>
              <div className={cn('relative h-full min-h-7 phone:min-h-12', place === 'above' && 'min-h-13')}>
                {folds.map((fold) => (
                  <i
                    key={fold.left}
                    aria-hidden="true"
                    className="absolute inset-y-0 border-x border-dashed border-border-strong bg-panel"
                    style={{ left: `${fold.left + gap * 0.2}%`, width: `${gap * 0.6}%` }}
                  />
                ))}
                <Pieces
                  issue={issue}
                  now={runs.now}
                  x={x}
                  from={from}
                  bar={cn(
                    'h-[calc(18px*var(--p-bar,1))] phone:top-auto phone:bottom-1.5 phone:h-3 phone:translate-y-0',
                    place === 'above' ? 'bottom-1.5' : 'top-1/2 -translate-y-1/2',
                  )}
                  hasNames
                  isLow={index > issues.length - 4 && index > 3}
                />
                <Open
                  issue={issue}
                  now={runs.now}
                  className={cn(
                    'absolute z-1 truncate text-sm text-foreground phone:inset-x-0! phone:top-1.5! phone:max-w-full! phone:translate-y-0!',
                    place === 'above' ? 'inset-x-0 top-1.5' : 'top-1/2 -translate-y-1/2',
                  )}
                  style={
                    place === 'after'
                      ? { left: `calc(${last}% + 10px)`, maxWidth: `calc(${100 - last}% - 10px)` }
                      : place === 'before'
                        ? { right: `calc(${100 - first}% + 10px)`, maxWidth: `calc(${first}% - 10px)` }
                        : undefined
                  }
                >
                  {plain(issue.title)}
                </Open>
              </div>
              <span className="text-right font-mono text-sm font-medium text-foreground">{money(costOf(attempts))}</span>
            </li>
          );
        })}
      </ol>
      <p className="m-0 border-t border-border px-5 py-3 text-xs text-muted-foreground phone:px-4">
        {folds.length === 0
          ? 'An agent worked in the whole range.'
          : `${folds.length} ${folds.length === 1 ? 'pause' : 'pauses'} with no agent work ${folds.length === 1 ? 'is' : 'are'} folded, ${span(folds.reduce((sum, fold) => sum + fold.ms, 0))} in total.`}
      </p>
    </section>
  );
}

const DAY = 24 * HOUR;
const midnight = (at: number) => new Date(at).setHours(0, 0, 0, 0);
const dayName = (day: number, now: number) => {
  const back = Math.round((midnight(now) - day) / DAY);
  return back === 0 ? 'Today' : back === 1 ? 'Yesterday' : new Date(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
};

export function DayIssues() {
  const runs = useRuns();
  const [range, setRange] = useState<Range>('72');
  if (!runs) return null;
  const days = Array.from({ length: Number(range) / 24 }, (_, i) => midnight(midnight(runs.now) - i * DAY + HOUR * 2));
  return (
    <section className={CARD} aria-label="What ran when">
      <Head range={range} setRange={setRange} runs={runs} />
      {days.map((day) => {
        const end = midnight(day + 26 * HOUR);
        const x = (at: number) => (Math.min(1, Math.max(0, (at - day) / (end - day)))) * 100;
        const on = runs.issues
          .map((issue) => ({ issue, attempts: issue.attempts.filter((each) => each.from < end && endOf(each, runs.now) > day) }))
          .filter(({ attempts }) => attempts.length > 0)
          .sort((a, b) => (a.attempts[0]?.from ?? 0) - (b.attempts[0]?.from ?? 0));
        const all = on.flatMap(({ attempts }) => attempts);
        const ended = all.filter((each) => each.to !== null && each.to < end);
        return (
          <section key={day} aria-label={dayName(day, runs.now)}>
            <div className="sticky top-0 z-10 grid gap-2 border-t border-border bg-panel px-5 pt-3 pb-1.5 phone:px-4">
              <div className="flex items-baseline gap-3">
                <h4 className="m-0 flex-1 text-sm font-semibold text-foreground">{dayName(day, runs.now)}</h4>
                <span className="text-sm text-muted-foreground">{`${on.length} ${on.length === 1 ? 'issue' : 'issues'}`}</span>
                <span className="min-w-16 text-right font-mono text-sm font-medium text-foreground">{money(costOf(ended))}</span>
              </div>
              <div className="relative h-4 font-mono text-xs text-muted-foreground" aria-hidden="true">
                {[0, 6, 12, 18].map((hour) => (
                  <span key={hour} className="absolute" style={{ left: `${(hour / 24) * 100}%` }}>
                    {`${String(hour).padStart(2, '0')}:00`}
                  </span>
                ))}
              </div>
            </div>
            <ol className="m-0 list-none p-0">
              {on.map(({ issue, attempts }, index) => (
                <li key={issue.number} className={cn(ROW, 'grid gap-[calc(6px*var(--p-density,1))] px-5 py-[calc(8px*var(--p-density,1))] phone:px-4')}>
                  <div className="flex min-w-0 items-baseline gap-3">
                    <Open issue={issue} now={runs.now} className="min-w-0 flex-1 truncate text-sm text-foreground">
                      <span className="mr-1.5 font-mono text-muted-foreground">{`#${issue.number}`}</span>
                      {plain(issue.title)}
                    </Open>
                    <span className="font-mono text-sm text-muted-foreground">{span(sumWork(attempts, runs.now))}</span>
                    <span className="min-w-16 text-right font-mono text-sm font-medium text-foreground">
                      {money(costOf(attempts.filter((each) => each.to !== null && each.to < end)))}
                    </span>
                  </div>
                  <div className="relative h-[calc(8px*var(--p-bar,1))] rounded-xs bg-secondary">
                    <Pieces issue={{ ...issue, attempts }} now={Math.min(end, runs.now)} x={x} from={day} bar="inset-y-0" isLow={index > 3} />
                  </div>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
      <Legend className="border-t border-border px-5 py-3 phone:px-4" />
    </section>
  );
}
