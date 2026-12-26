import { cn } from 'cn';
import { type ReactNode, useState } from 'react';
import { Icon } from '../app/icon.tsx';
import { Segments } from '../ui/segments.tsx';
import {
  type Attempt,
  costOf,
  endOf,
  type IssueRuns,
  money,
  PHASE_FILL,
  phaseOf,
  piecesOf,
  span,
  sumWork,
  tickText,
  ticksOf,
  tokens,
  useRuns,
  waitOf,
  when,
  workOf,
} from './data.ts';
import { Key, WAIT } from './clock.tsx';

const nameOf = (attempt: Attempt) => (attempt.start === 'resume' ? `${attempt.step}, resumed` : attempt.step);
const costText = (attempt: Attempt) => (attempt.to === null ? 'at the end' : money(attempt.cost));
const useIssueRuns = (number: string) => {
  const runs = useRuns();
  return runs ? { now: runs.now, issue: runs.issues.find((each) => each.number === number) } : null;
};

function Totals({ issue, now }: { issue: IssueRuns; now: number }) {
  const { attempts } = issue;
  const waited = attempts.reduce((sum, each) => sum + waitOf(each), 0);
  return (
    <dl className="m-0 grid grid-cols-3 overflow-hidden rounded-xl border border-border bg-card text-sm">
      {(
        [
          ['Cost', money(costOf(attempts))],
          ['Agent work', span(sumWork(attempts, now))],
          ['Waited for you', waited ? span(waited) : 'none'],
        ] as const
      ).map(([name, value]) => (
        <div key={name} className="grid gap-0.5 border-l border-border px-3 py-2.5 first:border-l-0">
          <dt className="text-xs text-muted-foreground">{name}</dt>
          <dd className="m-0 font-mono text-base font-medium text-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const None = () => <p className="m-0 text-sm text-muted-foreground">No run of this issue is recorded.</p>;

function Ticks({ from, to, x, count = 4 }: { from: number; to: number; x(at: number): number; count?: number }) {
  return (
    <div className="relative h-4 font-mono text-xs text-muted-foreground" aria-hidden="true">
      {ticksOf(from, to, count).map((at) => (
        <span
          key={at}
          className={cn('absolute whitespace-nowrap', x(at) > 88 ? '-translate-x-full' : x(at) > 6 && '-translate-x-1/2')}
          style={{ left: `${x(at)}%` }}
        >
          {tickText(at)}
        </span>
      ))}
    </div>
  );
}

function Track({ attempt, now, x, className }: { attempt: Attempt; now: number; x(at: number): number; className?: string }) {
  return (
    <span className={cn('relative block h-4 rounded-xs bg-secondary', className)} aria-hidden="true">
      {piecesOf(attempt, now).map((piece) => (
        <i
          key={piece.from}
          className={cn(
            'absolute inset-y-0 min-w-1 rounded-xs',
            piece.kind === 'wait' ? WAIT : PHASE_FILL[phaseOf(attempt.step)],
            attempt.outcome === 'failed' && 'outline-2 -outline-offset-2 outline-destructive outline-solid',
          )}
          style={{ left: `${x(piece.from)}%`, width: `${x(piece.to) - x(piece.from)}%` }}
        />
      ))}
    </span>
  );
}

function Facts({ attempt, now }: { attempt: Attempt; now: number }) {
  return (
    <p className="m-0 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span className="font-mono">{`${attempt.model ?? attempt.host} · ${attempt.effort ?? 'default'}`}</span>
      <span className="font-mono">{`${when(attempt.from, true)}–${attempt.to === null ? 'now' : when(attempt.to)}`}</span>
      {attempt.tokens !== null && <span>{`${tokens(attempt.tokens)} tokens`}</span>}
      {waitOf(attempt) > 0 && <span>{`waited ${span(waitOf(attempt))} for you`}</span>}
      {endOf(attempt, now) > 0 && attempt.outcome === 'failed' && <span className="text-destructive">failed</span>}
    </p>
  );
}

function Agents({ attempt, x }: { attempt: Attempt; x(at: number): number }) {
  if (attempt.children.length === 0) return <p className="m-0 text-xs text-muted-foreground">This step started no child agent.</p>;
  return (
    <ul className="m-0 grid list-none gap-0.5 p-0" aria-label={`Child agents of ${attempt.step}`}>
      <li className="grid grid-cols-[minmax(0,34%)_minmax(0,1fr)_2.75rem_2.75rem] gap-x-2 pb-1 text-xs text-muted-foreground" aria-hidden="true">
        <span className="col-span-2">{`${attempt.children.length} child ${attempt.children.length === 1 ? 'agent' : 'agents'}`}</span>
        <span className="text-right">Time</span>
        <span className="text-right">Tokens</span>
      </li>
      {attempt.children.map((child, at) => (
        <li key={at} className="grid min-h-6 grid-cols-[minmax(0,34%)_minmax(0,1fr)_2.75rem_2.75rem] items-center gap-x-2 text-xs">
          <span className="truncate text-card-foreground" title={child.name}>
            {child.name}
          </span>
          <span className="relative block h-3 rounded-xs bg-secondary" aria-hidden="true">
            <i
              className={cn('absolute inset-y-0 min-w-1 rounded-xs opacity-65', PHASE_FILL[phaseOf(attempt.step)])}
              style={{ left: `${x(child.start)}%`, width: `${x(child.end) - x(child.start)}%` }}
            />
          </span>
          <span className="text-right font-mono text-foreground">{span(child.end - child.start)}</span>
          <span className="text-right font-mono text-muted-foreground">{tokens(child.tokens)}</span>
        </li>
      ))}
    </ul>
  );
}

const Mark = ({ children }: { children: ReactNode }) => (
  <span className="rounded-xs bg-accent px-1.5 py-0.5 text-[0.6875rem] leading-none font-medium text-card-foreground">{children}</span>
);

const FOLD = 10 * 60e3;
const foldedAxis = (attempts: Attempt[], now: number) => {
  const parts: [number, number][] = [];
  for (const piece of attempts.flatMap((each) => piecesOf(each, now)).filter((each) => each.kind !== 'wait')) {
    const last = parts.at(-1);
    if (last && piece.from - last[1] < FOLD) last[1] = Math.max(last[1], piece.to);
    else parts.push([piece.from, piece.to]);
  }
  const gap = parts.length > 1 ? Math.min(6, 30 / (parts.length - 1)) : 0;
  const total = parts.reduce((sum, [a, b]) => sum + b - a, 0) || 1;
  const room = 100 - gap * (parts.length - 1);
  let left = 0;
  const starts = parts.map(([a, b]) => {
    const start = left;
    left += ((b - a) / total) * room + gap;
    return start;
  });
  const x = (at: number) => {
    for (let i = 0; i < parts.length; i++) {
      const [a, b] = parts[i] as [number, number];
      const start = starts[i] as number;
      if (at < a) return i === 0 ? 0 : start - gap * 0.15;
      if (at <= b) return start + ((at - a) / total) * room;
    }
    return 100;
  };
  const folds = parts.slice(1).map(([a], i) => ({ left: (starts[i + 1] as number) - gap / 2, ms: a - (parts[i] as [number, number])[1] }));
  return { x, folds };
};

const longestOf = (attempts: Attempt[], now: number) =>
  attempts.length > 1 ? [...attempts].sort((a, b) => workOf(b, now) - workOf(a, now))[0] : undefined;

function StepButton({
  attempt,
  isOpen,
  toggle,
  id,
  children,
  now,
  mark,
}: {
  attempt: Attempt;
  isOpen: boolean;
  toggle(): void;
  id: string;
  children: ReactNode;
  now: number;
  mark?: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-controls={id}
      onClick={toggle}
      className="grid w-full cursor-pointer gap-2 border-0 bg-transparent px-3 py-2.5 text-left hover:bg-secondary focus-visible:-outline-offset-2 phone:min-h-14"
    >
      <span className="flex items-center gap-2 text-sm">
        <span className={cn('text-muted-foreground transition-transform duration-150 motion-reduce:transition-none [&_.icon]:size-3', isOpen && 'rotate-90')}>
          <Icon name="chevron" />
        </span>
        <span className="font-mono font-medium text-foreground">{nameOf(attempt)}</span>
        {mark}
        <span className="ml-auto font-mono text-card-foreground">{span(workOf(attempt, now))}</span>
        <span className="min-w-14 text-right font-mono font-medium text-foreground">{costText(attempt)}</span>
      </span>
      {children}
    </button>
  );
}

export function PlainSteps({ number }: { number: string }) {
  const data = useIssueRuns(number);
  if (!data) return null;
  if (!data.issue) return <None />;
  const { now, issue } = data;
  const from = issue.attempts[0]?.from ?? 0;
  const to = Math.max(...issue.attempts.map((each) => endOf(each, now)));
  const x = (at: number) => ((at - from) / (to - from || 1)) * 100;
  return (
    <div className="step-gantt grid gap-3">
      <ol className="m-0 grid list-none gap-3 p-0">
        {issue.attempts.map((attempt) => (
          <li key={attempt.id} className="grid gap-1.5">
            <span className="flex gap-2 text-sm">
              <span className="flex-1 font-mono text-foreground">{nameOf(attempt)}</span>
              <span className="font-mono">{span(workOf(attempt, now))}</span>
              <span className="font-mono">{costText(attempt)}</span>
            </span>
            <Track attempt={attempt} now={now} x={x} />
          </li>
        ))}
      </ol>
    </div>
  );
}

const within = (attempt: Attempt, now: number) => (at: number) =>
  Math.max(0, Math.min(100, ((at - attempt.from) / (endOf(attempt, now) - attempt.from || 1)) * 100));

export function TraceSteps({ number }: { number: string }) {
  const data = useIssueRuns(number);
  const [picked, setOpen] = useState<string | null | undefined>(undefined);
  if (!data) return null;
  if (!data.issue) return <None />;
  const { now, issue } = data;
  const { x, folds } = foldedAxis(issue.attempts, now);
  const longest = longestOf(issue.attempts, now);
  const open = picked === undefined ? (longest?.id ?? null) : picked;
  return (
    <div className="grid gap-4">
      <Totals issue={issue} now={now} />
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <p className="m-0 border-b border-border bg-secondary px-3 py-2 text-xs text-muted-foreground">
          {folds.length === 0
            ? 'All steps on one time axis.'
            : `All steps on one time axis. ${folds.length} ${folds.length === 1 ? 'pause' : 'pauses'} cut out, ${span(folds.reduce((sum, each) => sum + each.ms, 0))} in total.`}
        </p>
        <ol className="m-0 list-none p-0">
          {issue.attempts.map((attempt) => (
            <li key={attempt.id} className="border-t border-border first:border-t-0">
              <StepButton
                attempt={attempt}
                now={now}
                id={`step-${attempt.id}`}
                isOpen={open === attempt.id}
                toggle={() => setOpen(open === attempt.id ? null : attempt.id)}
                mark={attempt === longest && <Mark>Longest</Mark>}
              >
                <Track attempt={attempt} now={now} x={x} />
              </StepButton>
              <div id={`step-${attempt.id}`} hidden={open !== attempt.id} className="px-3 pt-1 pb-3.5">
                <div className="grid gap-3">
                  <Facts attempt={attempt} now={now} />
                  <Agents attempt={attempt} x={within(attempt, now)} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <Key />
    </div>
  );
}

export function FocusSteps({ number }: { number: string }) {
  const data = useIssueRuns(number);
  const [picked, setPicked] = useState<string | null>(null);
  if (!data) return null;
  if (!data.issue) return <None />;
  const { now, issue } = data;
  const { attempts } = issue;
  const step = attempts.find((each) => each.id === picked) ?? longestOf(attempts, now) ?? (attempts[0] as Attempt);
  const total = sumWork(attempts, now) || 1;
  const [from, to] = [step.from, endOf(step, now)];
  const x = (at: number) => Math.max(0, Math.min(100, ((at - from) / (to - from || 1)) * 100));
  return (
    <div className="grid gap-4">
      <Totals issue={issue} now={now} />
      {/* biome-ignore lint/a11y/useSemanticElements: prototype */}
      <div role="group" aria-label="Steps" className="flex gap-1.5 px-1">
        {attempts.map((attempt) => (
          <button
            key={attempt.id}
            type="button"
            aria-pressed={attempt === step}
            aria-label={`${nameOf(attempt)}, ${span(workOf(attempt, now))}, ${costText(attempt)}`}
            title={nameOf(attempt)}
            onClick={() => setPicked(attempt.id)}
            style={{ flexGrow: workOf(attempt, now) / total }}
            className="group/step grid min-w-11 basis-0 cursor-pointer gap-1.5 border-0 bg-transparent p-0 py-1 text-left"
          >
            <i className={cn('block h-9 rounded-xs', PHASE_FILL[phaseOf(attempt.step)], attempt === step ? 'outline-2 outline-offset-2 outline-foreground outline-solid' : 'opacity-55 group-hover/step:opacity-100')} />
            <span className={cn('truncate font-mono text-xs', attempt === step ? 'font-medium text-foreground' : 'text-muted-foreground')}>
              {nameOf(attempt)}
            </span>
          </button>
        ))}
      </div>
      <section aria-label={nameOf(step)} className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid gap-2 px-3 py-3">
          <p className="m-0 flex items-baseline gap-2 text-sm">
            <span className="flex-1 font-mono text-base font-medium text-foreground">{nameOf(step)}</span>
            <span className="font-mono">{span(workOf(step, now))}</span>
            <span className="font-mono font-medium text-foreground">{costText(step)}</span>
          </p>
          <Facts attempt={step} now={now} />
        </div>
        <div className="grid gap-3 border-t border-border px-3 py-3">
          <Ticks from={from} to={to} x={x} />
          <Track attempt={step} now={now} x={x} />
          <Agents attempt={step} x={x} />
        </div>
      </section>
    </div>
  );
}

export function ShareSteps({ number }: { number: string }) {
  const data = useIssueRuns(number);
  const [by, setBy] = useState<'cost' | 'time'>('cost');
  const [open, setOpen] = useState<string | null>(null);
  if (!data) return null;
  if (!data.issue) return <None />;
  const { now, issue } = data;
  const amount = (attempt: Attempt) => (by === 'cost' ? (attempt.cost ?? 0) : workOf(attempt, now));
  const total = issue.attempts.reduce((sum, each) => sum + amount(each), 0) || 1;
  let left = 0;
  const rows = issue.attempts.map((attempt) => {
    const row = { attempt, left: (left / total) * 100, width: (amount(attempt) / total) * 100 };
    left += amount(attempt);
    return row;
  });
  return (
    <div className="grid gap-4">
      <div className="flex items-end justify-between gap-3">
        <p className="m-0 grid gap-0.5">
          <span className="font-mono text-lg font-semibold text-foreground">
            {by === 'cost' ? money(costOf(issue.attempts)) : span(sumWork(issue.attempts, now))}
          </span>
          <span className="text-xs text-muted-foreground">
            {by === 'cost' ? `${span(sumWork(issue.attempts, now))} of agent work` : `cost ${money(costOf(issue.attempts))}`}
          </span>
        </p>
        <Segments<'cost' | 'time'>
          aria-label="Compare the steps by"
          value={by}
          onValueChange={setBy}
          items={[
            { value: 'cost', text: 'Cost' },
            { value: 'time', text: 'Time' },
          ]}
        />
      </div>
      <ol className="m-0 list-none overflow-hidden rounded-xl border border-border bg-card p-0">
        {rows.map(({ attempt, left: start, width }) => {
          const [from, to] = [attempt.from, endOf(attempt, now)];
          const x = (at: number) => Math.max(0, Math.min(100, ((at - from) / (to - from || 1)) * 100));
          return (
            <li key={attempt.id} className="border-t border-border first:border-t-0">
              <StepButton
                attempt={attempt}
                now={now}
                id={`step-${attempt.id}`}
                isOpen={open === attempt.id}
                toggle={() => setOpen(open === attempt.id ? null : attempt.id)}
                mark={<span className="font-mono text-xs text-muted-foreground">{`${Math.round(width)}%`}</span>}
              >
                <span className="relative block h-4 rounded-xs bg-secondary" aria-hidden="true">
                  <i
                    className={cn(
                      'absolute inset-y-0 min-w-[3px] rounded-xs',
                      PHASE_FILL[phaseOf(attempt.step)],
                    )}
                    style={{ left: `${start}%`, width: `${width}%` }}
                  />
                </span>
              </StepButton>
              <div id={`step-${attempt.id}`} hidden={open !== attempt.id} className="px-3 pt-1 pb-3.5">
                <div className="grid gap-3">
                  <Facts attempt={attempt} now={now} />
                  <Agents attempt={attempt} x={x} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
