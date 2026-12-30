import { cn } from 'cn';
import { useLayoutEffect, useRef, useState } from 'react';
import { withoutIntent } from '../../heading.ts';
import {
  costText,
  factsOf,
  HOUR,
  inView,
  phaseOf,
  piecesOf,
  rangeOf,
  rowsOf,
  spanText,
  sumOf,
  sumParts,
  sumText,
  ticksOf,
  WEEK_HOURS,
  waitOf,
  workOf,
} from '../../timeline.ts';
import type { TimelineAttempt, TimelineIssue, Timelines } from '../../types.ts';
import { clock, clockAt, keyOf } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { FRAME } from '../board/row.tsx';
import { areaStop, openIssue } from '../board/state.ts';
import { plural } from '../inbox/slots.ts';
import { useShellStore } from '../store.ts';
import { Button } from '../ui/button.tsx';
import { FRAME_HEAD, FRAME_INSET, FRAME_TITLE } from '../ui/card.tsx';
import { useFocusedKey } from '../ui/focused-key.ts';
import { createPreviewCard, PreviewCard, PreviewCardContent, PreviewCardTrigger } from '../ui/preview-card.tsx';
import { Segments } from '../ui/segments.tsx';
import { modelOf, nameOf, timesOf } from './issue.tsx';
import { CostNote, FAILED, FAILED_FILL, PHASE_FILL, StepKey, WAIT } from './marks.tsx';
import { type Hours, moveTo, setHours, useRange } from './range.ts';
import { TimelineRead } from './read.tsx';
import { Strip, type View } from './strip.tsx';

const COLUMNS = cn(
  FRAME_INSET,
  'grid grid-cols-[minmax(190px,24%)_minmax(0,1fr)_76px] gap-x-4 phone:grid-cols-[minmax(0,1fr)_auto] phone:gap-x-3',
);
const HOURS: { value: `${Hours}`; text: string }[] = [
  { value: '3', text: '3 h' },
  { value: '6', text: '6 h' },
  { value: '12', text: '12 h' },
];
// The least width of a bar with its gap, and the padding that a text needs around it.
const BAR = 8;
const PAD = 18;

type Box = Readonly<{ width: number; font: string }>;

const tip = createPreviewCard<TimelineAttempt>();
const pen = document.createElement('canvas').getContext('2d');
const widthOf = (text: string, font: string) => {
  if (!pen) return Number.POSITIVE_INFINITY;
  pen.font = font;
  return pen.measureText(text).width;
};

const iso = (at: number) => new Date(at).toISOString();
const textOf = (from: number, to: number) => {
  const isOneDay = new Date(from).toDateString() === new Date(to).toDateString();
  return `${clock(iso(from), true)}–${clock(iso(to), !isOneDay)}`;
};
const place = ({ from, to }: View, at: number) => ((Math.min(to, Math.max(from, at)) - from) / (to - from)) * 100;
const rowKey = (node: HTMLElement) => node.closest<HTMLElement>('[data-key]')?.dataset.key ?? null;

function useBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box>({ width: 0, font: '' });
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const read = () => {
      const { width } = node.getBoundingClientRect();
      const { fontSize, fontFamily } = getComputedStyle(node);
      if (width > 0) setBox({ width, font: `500 ${fontSize} ${fontFamily}` });
    };
    const observer = new ResizeObserver(read);
    observer.observe(node);
    read();
    document.fonts.addEventListener('loadingdone', read);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', read);
    };
  }, []);
  return [ref, box] as const;
}

function Head({ view, rows }: { view: View; rows: readonly TimelineIssue[] }) {
  const { from, to, now, hours, isFollowing, text } = view;
  const half = (hours * HOUR) / 2;
  const sum = sumOf(rows.flatMap((issue) => inView(issue, from, to, now)));
  return (
    <header className={cn(FRAME_HEAD, 'flex-wrap gap-x-4 gap-y-3 py-4')}>
      <div className="grid min-w-0 flex-1 gap-1">
        <h3 className={FRAME_TITLE}>What ran when</h3>
        <p className="m-0 text-sm text-muted-foreground tabular-nums">
          {`${text} · ${rows.length} ${plural(rows.length, 'issue', 'issues')}`}
          {rows.length > 0 && (
            <>
              {' · '}
              <span className="font-medium text-foreground">{sumText(sum)}</span>
            </>
          )}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Segments
          aria-label="Hours in view"
          value={`${hours}` as const}
          onValueChange={(next) => setHours(Number(next) as Hours)}
          items={HOURS}
        />
        <Button
          variant="secondary"
          className="w-7 px-0 [&_.icon]:size-3.5 [&_.icon]:rotate-180"
          aria-label="Earlier"
          title="Earlier"
          aria-disabled={from <= now - WEEK_HOURS * HOUR || undefined}
          onClick={() => moveTo(to - half, now)}
        >
          <Icon name="chevron" />
        </Button>
        <Button
          variant="secondary"
          className="w-7 px-0 [&_.icon]:size-3.5"
          aria-label="Later"
          title="Later"
          aria-disabled={isFollowing || undefined}
          onClick={() => moveTo(to + half, now)}
        >
          <Icon name="chevron" />
        </Button>
        <Button variant="secondary" aria-disabled={isFollowing || undefined} onClick={() => moveTo(null, now)}>
          Now
        </Button>
      </div>
    </header>
  );
}

function Axis({ view, isPhone }: { view: View; isPhone: boolean }) {
  const { from, to, now } = view;
  const line = now < to ? place(view, now) : null;
  return (
    <div className="relative h-5 text-xs text-muted-foreground tabular-nums" aria-hidden="true">
      {ticksOf(from, to, isPhone ? 4 : 7).map((at) => {
        const left = place(view, at);
        if (left > 97 || (line !== null && Math.abs(left - line) < (isPhone ? 14 : 5))) return null;
        return (
          <span
            key={at}
            className={cn('absolute top-0.5 whitespace-nowrap', left > 4 && '-translate-x-1/2')}
            style={{ left: `${left}%` }}
          >
            {clockAt(at)}
          </span>
        );
      })}
      {line !== null && (
        <span
          className="absolute top-0 -translate-x-1/2 rounded-xs bg-working px-1.5 py-0.5 leading-4 font-medium text-background"
          style={{ left: `${line}%` }}
        >
          now
        </span>
      )}
    </div>
  );
}

function Lines({ view }: { view: View }) {
  const { from, to, now, hours } = view;
  return (
    <span aria-hidden="true">
      {ticksOf(from, to, hours * 2).map((at) => (
        <i
          key={at}
          className={cn('absolute inset-y-0 w-px bg-border', new Date(at).getMinutes() !== 0 && 'opacity-50')}
          style={{ left: `${place(view, at)}%` }}
        />
      ))}
      {now < to && (
        <i
          data-now=""
          className="absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-working"
          style={{ left: `${place(view, now)}%` }}
        />
      )}
    </span>
  );
}

const barsOf = (attempt: TimelineAttempt, { from, to, now }: View) => {
  const start = Date.parse(attempt.startedAt);
  const pieces = piecesOf(attempt, now);
  return (pieces.length > 0 ? pieces : [{ from: start, to: start, kind: 'work' as const }])
    .map((piece, at) => ({ ...piece, id: `${attempt.id}-${at}` }))
    .filter((piece) => piece.from < to && (piece.from >= from || piece.to > from));
};

function Bars({ attempt, view, box, onOpen }: { attempt: TimelineAttempt; view: View; box: Box; onOpen(): void }) {
  return barsOf(attempt, view).map(({ id, from, to, kind }) => {
    const left = place(view, from);
    const share = place(view, to) - left;
    const width = (share / 100) * box.width;
    const isWait = kind === 'wait';
    const name = isWait ? 'waited' : attempt.work;
    // The border of a wait takes one pixel of each side.
    const room = width - PAD - (isWait ? 2 : 0);
    const isKnown = attempt.state !== 'unknown';
    const text = [`${name} ${spanText(to - from)}`, name].find((each) => isKnown && widthOf(each, box.font) <= room);
    return (
      <PreviewCardTrigger
        key={id}
        id={id}
        handle={tip}
        payload={attempt}
        aria-hidden="true"
        onClick={onOpen}
        render={<span />}
        className="pointer-events-auto absolute inset-y-0 min-w-2 cursor-pointer pr-0.5"
        style={{ left: `min(${left}%, 100% - ${BAR}px)`, width: `${share}%` }}
      >
        <i
          className={cn(
            'flex h-full items-center rounded-xs px-2 text-xs leading-none font-medium whitespace-nowrap not-italic',
            width < PAD && 'px-0',
            isWait ? WAIT : PHASE_FILL[phaseOf(attempt.work)],
            attempt.failure !== null && (isWait ? FAILED : FAILED_FILL),
            !isKnown && 'w-0.5 rounded-none bg-muted-foreground',
          )}
        >
          {text}
        </i>
      </PreviewCardTrigger>
    );
  });
}

function Cost({ attempts }: { attempts: readonly TimelineAttempt[] }) {
  const sum = sumOf(attempts);
  const { money, note } = sumParts(sum);
  return (
    <span data-cost="" className="text-right text-sm leading-tight font-semibold text-foreground tabular-nums">
      {money}
      {note && ' '}
      {note && (
        <span className={cn('block text-xs font-medium', sum.isRunning ? 'text-working' : 'text-muted-foreground')}>
          {note}
        </span>
      )}
    </span>
  );
}

function Row({ issue, view, box }: { issue: TimelineIssue; view: View; box: Box }) {
  const { from, to, now } = view;
  const { number, title } = issue;
  const attempts = inView(issue, from, to, now);
  const name = title === null ? null : withoutIntent(title);
  const facts = attempts.map((attempt) =>
    [attempt.work, ...factsOf(attempt, now), timesOf(attempt), modelOf(attempt)].join(', '),
  );
  const show = () => openIssue(number, 'timeline', 'link');
  return (
    <li
      data-key={keyOf({ number, sessionId: null })}
      className={cn(
        COLUMNS,
        'relative items-center border-t border-border transition-colors duration-150 hover:bg-secondary phone:gap-y-2 phone:py-2.5',
      )}
    >
      <button
        type="button"
        aria-label={`${[[`#${number}`, name].filter(Boolean).join(' '), ...facts].join('. ')}. Open the timeline.`}
        className="min-w-0 cursor-pointer scroll-mt-12 border-0 bg-transparent p-0 py-2 text-left text-sm leading-snug text-foreground before:absolute before:inset-0 before:content-[''] hover:underline hover:underline-offset-[3px] focus-visible:outline-none focus-visible:before:rounded-lg focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-ring focus-visible:before:outline-solid phone:py-0"
        onClick={show}
      >
        <span className="line-clamp-2 wrap-anywhere phone:line-clamp-1">
          <span className="mr-1.5 text-muted-foreground tabular-nums">{`#${number}`}</span>
          {name}
        </span>
      </button>
      <div
        data-track=""
        className="pointer-events-none relative h-full min-h-13 phone:order-last phone:col-span-full phone:min-h-8"
      >
        <Lines view={view} />
        <div className="absolute inset-x-0 top-1/2 h-6.5 -translate-y-1/2">
          {attempts.map((attempt) => (
            <Bars key={attempt.id} attempt={attempt} view={view} box={box} onOpen={show} />
          ))}
        </div>
      </div>
      <Cost attempts={attempts} />
    </li>
  );
}

function Tip({ attempt, now }: { attempt: TimelineAttempt; now: number }) {
  const isKnown = attempt.state !== 'unknown';
  const waited = waitOf(attempt);
  return (
    <div className="grid gap-1 tabular-nums">
      <p className="m-0 flex items-center gap-2 text-sm font-medium text-foreground">
        <i className={cn('size-2.5 flex-none rounded-xs', PHASE_FILL[phaseOf(attempt.work)])} aria-hidden="true" />
        <span>{nameOf(attempt)}</span>
        <span className="ml-auto pl-4">{costText(attempt)}</span>
      </p>
      <p className="m-0">
        {isKnown ? `${timesOf(attempt)} · ${spanText(workOf(attempt, now))} of work` : timesOf(attempt)}
      </p>
      {!isKnown && <p className="m-0">end not recorded</p>}
      {waited > 0 && <p className="m-0">{`waited ${spanText(waited)} for you`}</p>}
      <p className="m-0">{modelOf(attempt)}</p>
      {attempt.failure !== null && <p className="m-0 font-medium text-destructive">{`failed: ${attempt.failure}`}</p>}
    </div>
  );
}

function Chart({ data, isShown }: { data: Timelines; isShown: boolean }) {
  const { end, hours } = useRange();
  const isPhone = useShellStore((state) => state.isPhone);
  const root = useRef<HTMLOListElement>(null);
  const focused = useFocusedKey(root, rowKey);
  const [ref, box] = useBox();
  const now = Date.parse(data.now);
  const { from, to, isFollowing } = rangeOf(end, hours, now);
  const view: View = { from, to, isFollowing, hours, now, text: textOf(from, Math.min(to, now)) };
  const issues = data.issues;
  const rows = rowsOf(issues, from, to, now);
  const attempts = rows.flatMap((issue) => inView(issue, from, to, now));

  useLayoutEffect(() => {
    const key = focused.current;
    if (!isShown || key === null || document.activeElement !== document.body) return;
    const button = root.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"] button`);
    (button ?? areaStop()).focus({ preventScroll: true });
  });

  return (
    <section className={cn(FRAME, 'isolate flex-none overflow-clip')} aria-label="What ran when">
      <Head view={view} rows={rows} />
      <Strip issues={issues} view={view} />
      <div className={cn(COLUMNS, 'sticky -top-5 z-20 border-t border-border bg-panel py-1.5 phone:block')}>
        <span className="self-center text-xs text-muted-foreground phone:hidden">Issue</span>
        <div ref={ref} className="text-xs">
          <Axis view={view} isPhone={isPhone} />
        </div>
        <span className="self-center text-right text-xs text-muted-foreground phone:hidden">Cost in view</span>
      </div>
      <ol ref={root} className="m-0 list-none p-0" aria-label="Issues">
        {rows.map((issue) => (
          <Row key={issue.number} issue={issue} view={view} box={box} />
        ))}
      </ol>
      {rows.length === 0 && (
        <p className={cn(FRAME_INSET, 'm-0 border-t border-border py-10 text-center text-sm text-muted-foreground')}>
          No agent ran in these hours.
        </p>
      )}
      <div className={cn(FRAME_INSET, 'grid gap-2 border-t border-border py-3')}>
        <StepKey
          hasOther={attempts.some((attempt) => phaseOf(attempt.work) === 'other')}
          hasFailed={attempts.some((attempt) => attempt.failure !== null)}
          hasUnknown={attempts.some((attempt) => attempt.state === 'unknown')}
        />
        <CostNote />
      </div>
      <PreviewCard handle={tip}>
        {({ payload }) => <PreviewCardContent>{payload && <Tip attempt={payload} now={now} />}</PreviewCardContent>}
      </PreviewCard>
    </section>
  );
}

export function IssueChart() {
  const isShown = useShellStore((state) => state.shell.area === 'throughput');
  return (
    <TimelineRead issue={null} isShown={isShown}>
      {(data) => <Chart data={data} isShown={isShown} />}
    </TimelineRead>
  );
}
