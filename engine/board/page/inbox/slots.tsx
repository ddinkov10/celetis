import { cn } from 'cn';
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import type { Board, Card, IssueKey } from '../../types.ts';
import { age, agentOf, diffText, keyOf } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { openDetails } from '../board/state.ts';
import { facts } from '../home.ts';
import { announce } from '../ui.ts';
import { Badge } from '../ui/badge.tsx';
import { Button } from '../ui/button.tsx';
import { FOCUS, HEAD, Item, LIST, NAME, NOTE, PANEL } from './home.tsx';

type Why = 'next' | 'run' | 'queue' | 'auto';
type Wait = { number: IssueKey; title: string; step: string; why: Why; since: string };
type Slots = { max: number; waits: Wait[] };
type Session = { card: Card; state: 'running' | 'needs' | 'starting' };

const LOWEST = 1;
const HIGHEST = 8;
const WHY: Record<Why, string> = {
  next: 'Next step of an issue in progress',
  run: 'You pressed Run',
  queue: 'From the queue',
  auto: 'Auto mode',
};
const WAITS =
  'text-muted-foreground border-[color-mix(in_srgb,var(--muted-foreground)_30%,transparent)] bg-[color-mix(in_srgb,var(--muted-foreground)_8%,transparent)]';
const OVER = 'text-needs';
const untilEnds = (count: number) => `no new agent starts until ${count} ${count === 1 ? 'agent ends' : 'agents end'}`;

const startOf = (wait: Wait, now: number): Card => ({
  sessionId: `start-${wait.number}`,
  number: wait.number,
  title: wait.title,
  url: null,
  type: 'feature',
  agent: 'claude',
  step: wait.step,
  gate: 'auto',
  state: 'running',
  since: new Date(now).toISOString(),
  createdAt: null,
  comments: null,
  act: null,
  reason: null,
  urgent: false,
  assist: false,
  run: false,
  resume: false,
  go: false,
  aside: false,
  epic: null,
  pr: null,
  rowHold: null,
});

function useSlots(board: Board, now: number) {
  const given = (board as Board & { slots?: Slots }).slots ?? { max: 3, waits: [] };
  const [max, setMaxValue] = useState(given.max);
  const [started, setStarted] = useState<Wait[]>([]);
  const base: Session[] = [
    ...board.columns.running.map((card) => ({ card, state: 'running' as const })),
    ...board.columns.needs.map((card) => ({ card, state: 'needs' as const })),
  ].filter(({ card }) => card.number !== null);
  const waits = given.waits.filter((wait) => !started.some((each) => each.number === wait.number));
  const sessions = [...base, ...started.map((wait) => ({ card: startOf(wait, now), state: 'starting' as const }))];
  const working = sessions.length;
  const setMax = (value: number) => {
    const next = Math.min(HIGHEST, Math.max(LOWEST, value));
    if (next === max) return;
    const free = Math.max(0, next - working);
    const starts = waits.slice(0, free);
    setMaxValue(next);
    if (starts.length > 0) setStarted([...started, ...starts]);
    const count = working + starts.length;
    announce(
      starts.length > 0
        ? `Maximum ${next}. ${starts.map((each) => `#${each.number}`).join(', ')} starts. ${count} of ${next} agents work.`
        : count > next
          ? `Maximum ${next}. ${count} of ${next} agents work: ${untilEnds(count - next + 1)}.`
          : `Maximum ${next}. ${count} of ${next} agents work.`,
    );
  };
  return { max, setMax, sessions, waits, working, isOver: working > max, isFull: working >= max };
}

function Stepper({ value, set, label, className }: { value: number; set: (value: number) => void; label: string; className?: string }) {
  const id = useId();
  const keys = (event: KeyboardEvent) => {
    const to = {
      ArrowUp: value + 1,
      ArrowRight: value + 1,
      ArrowDown: value - 1,
      ArrowLeft: value - 1,
      PageUp: value + 2,
      PageDown: value - 2,
      Home: LOWEST,
      End: HIGHEST,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    set(to);
  };
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span id={id} className="text-xs text-muted-foreground">
        {label}
      </span>
      <span className="inline-flex items-center rounded-lg border border-border bg-card">
        <Button
          variant="icon"
          size="icon"
          tabIndex={-1}
          aria-label={`Lower to ${value - 1}`}
          disabled={value <= LOWEST}
          className="phone:size-11"
          onClick={() => set(value - 1)}
        >
          −
        </Button>
        <span
          role="spinbutton"
          tabIndex={0}
          aria-labelledby={id}
          aria-valuemin={LOWEST}
          aria-valuemax={HIGHEST}
          aria-valuenow={value}
          aria-valuetext={`${value} agents`}
          className={cn(
            'grid h-[26px] min-w-7 place-items-center rounded-md px-1 text-[0.8125rem] font-semibold text-foreground tabular-nums phone:h-11',
            FOCUS,
          )}
          onKeyDown={keys}
        >
          {value}
        </span>
        <Button
          variant="icon"
          size="icon"
          tabIndex={-1}
          aria-label={`Raise to ${value + 1}`}
          disabled={value >= HIGHEST}
          className="phone:size-11"
          onClick={() => set(value + 1)}
        >
          +
        </Button>
      </span>
    </span>
  );
}

function Gauge({ working, max }: { working: number; max: number }) {
  return (
    <span
      role="meter"
      aria-label="Agents that work"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(working, max)}
      aria-valuetext={`${working} of ${max} agents work`}
      className="inline-flex h-1.5 w-14 overflow-hidden rounded-full bg-accent"
    >
      <span
        className={cn('h-full rounded-full', working > max ? 'bg-needs' : 'bg-working')}
        style={{ width: `${Math.min(1, working / max) * 100}%` }}
      />
    </span>
  );
}

function SessionItem({ session, board, now, note, className }: { session: Session; board: Board; now: number; note?: string; className?: string }) {
  const { card, state } = session;
  return (
    <Item
      itemKey={keyOf(card)}
      title={card.title}
      meta={[`#${card.number}`, card.step, agentOf(card, board.registry)?.name].filter(Boolean).join(' · ')}
      badge={state === 'needs' ? 'needs' : 'running'}
      status={
        note ??
        (state === 'starting'
          ? 'Starting'
          : state === 'needs'
            ? 'Waits for you'
            : card.diff
              ? diffText(card.diff)
              : 'No changes yet')
      }
      tone="text-muted-foreground"
      time={age(card.since, now, true)}
      open={() => openDetails(keyOf(card))}
      className={className}
    />
  );
}

function WaitRow({ wait, at, now, isNext }: { wait: Wait; at: number; now: number; isNext: boolean }) {
  return (
    <li className="flex items-start gap-3 rounded-xl border border-dashed border-border px-3 py-2.5" data-key={`wait-${wait.number}`}>
      <span className="grid size-5 flex-none place-items-center rounded-full bg-accent text-[0.6875rem] font-semibold text-muted-foreground tabular-nums">
        {at}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-start gap-2">
          <span className="min-w-0 flex-1 text-[0.8125rem] leading-[1.35] text-foreground wrap-anywhere">{wait.title}</span>
          <Badge variant="outline" className={cn('font-medium', WAITS)}>
            {isNext ? 'Starts next' : 'Waits'}
          </Badge>
        </span>
        <span className="text-xs text-muted-foreground wrap-anywhere">
          #{wait.number} · {wait.step} · {WHY[wait.why]} · <span className="font-mono">{age(wait.since, now, true)}</span>
        </span>
      </span>
    </li>
  );
}

const Facts = ({ board }: { board: Board }) => (
  <p className="m-0 mt-auto px-4 pt-1 pb-3 text-xs text-pretty text-muted-foreground">
    {facts(board)
      .map(([name, value]) => `${name} ${value}`)
      .join(' · ')}
  </p>
);

const Head = ({ count, children }: { count?: number; children?: ReactNode }) => (
  <header className={cn(HEAD, 'flex-wrap gap-y-1.5 py-2')}>
    <span className="grid size-[18px] flex-none place-items-center text-working">
      <Icon name="col-running" />
    </span>
    <h3 className={NAME} id="inbox-agents-title">
      Agents
    </h3>
    {count !== undefined && <Badge variant="column">{count}</Badge>}
    {children}
  </header>
);

export function CountPanel({ board, now }: { board: Board; now: number }) {
  const slots = useSlots(board, now);
  const [isOpen, setOpen] = useState(false);
  const pop = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const close = (event: MouseEvent | globalThis.KeyboardEvent) => {
      if (event instanceof globalThis.KeyboardEvent ? event.key !== 'Escape' : pop.current?.contains(event.target as Node))
        return;
      setOpen(false);
      if (event instanceof globalThis.KeyboardEvent) trigger.current?.focus();
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    pop.current?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus();
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', close);
    };
  }, [isOpen]);
  return (
    <section className={PANEL} aria-labelledby="inbox-agents-title">
      <Head>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <Gauge working={slots.working} max={slots.max} />
          <span className={cn('tabular-nums', slots.isOver && OVER)}>
            <b className="font-medium text-foreground">{slots.working}</b> of {slots.max} work
          </span>
        </span>
        <div className="relative" ref={pop}>
          <Button
            ref={trigger}
            variant="ghost"
            className="h-6 px-2 phone:h-11"
            aria-expanded={isOpen}
            aria-haspopup="dialog"
            onClick={() => setOpen(!isOpen)}
          >
            Max {slots.max}
          </Button>
          {isOpen && (
            <div
              role="dialog"
              aria-label="Most agents at the same time"
              className="absolute top-full right-0 z-20 mt-1.5 flex w-64 flex-col gap-2 rounded-xl border border-border bg-popover p-3 shadow-raise"
            >
              <Stepper value={slots.max} set={slots.setMax} label="At the same time" className="justify-between" />
              <p className="m-0 text-xs text-pretty text-muted-foreground">
                For this machine. A lower value stops no agent: no new agent starts until the count is below it.
              </p>
            </div>
          )}
        </div>
      </Head>
      {slots.sessions.length > 0 ? (
        <ul className={cn(LIST, 'flex-none')} data-list="agents">
          {slots.sessions.map((session) => (
            <SessionItem key={keyOf(session.card)} session={session} board={board} now={now} />
          ))}
        </ul>
      ) : (
        <p className={NOTE}>No agent works now.</p>
      )}
      {slots.waits.length > 0 && (
        <>
          <h4 className="m-0 px-4 pt-1 pb-2 text-xs font-medium text-muted-foreground">
            Waits for a free slot · {slots.waits.length}
          </h4>
          <ol className={cn(LIST, 'min-h-[4.75rem]')} data-list="waits">
            {slots.waits.map((wait, index) => (
              <WaitRow key={wait.number} wait={wait} at={index + 1} now={now} isNext={index === 0} />
            ))}
          </ol>
        </>
      )}
      <Facts board={board} />
    </section>
  );
}

export function SlotPanel({ board, now }: { board: Board; now: number }) {
  const slots = useSlots(board, now);
  const free = Math.max(0, slots.max - slots.working);
  return (
    <section className={PANEL} aria-labelledby="inbox-agents-title">
      <Head>
        <span className={cn('text-xs text-muted-foreground tabular-nums', slots.isOver && OVER)}>
          {slots.working} of {slots.max} slots used
        </span>
      </Head>
      <ol className={cn(LIST, 'flex-none')} data-list="agents" aria-label="Slots">
        {slots.sessions.map((session, index) => (
          <li key={keyOf(session.card)} className="grid grid-cols-[3.25rem_minmax(0,1fr)] items-start gap-2 phone:grid-cols-1">
            <span className={cn('pt-3 text-xs text-muted-foreground tabular-nums phone:pt-0', index >= slots.max && OVER)}>
              {index < slots.max ? `Slot ${index + 1}` : 'Over'}
            </span>
            <ul className="m-0 list-none p-0">
              <SessionItem
                session={session}
                board={board}
                now={now}
                note={index >= slots.max ? 'Over the maximum · works to its end' : undefined}
              />
            </ul>
          </li>
        ))}
        {Array.from({ length: free }, (_, index) => (
          <li key={`free-${index}`} className="grid grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-2 phone:grid-cols-1">
            <span className="text-xs text-muted-foreground tabular-nums">Slot {slots.working + index + 1}</span>
            <span className="grid min-h-14 place-items-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
              Free
            </span>
          </li>
        ))}
      </ol>
      <section className="mx-2.5 mb-2.5 flex min-h-0 flex-col rounded-2xl bg-accent/50 pb-0.5" aria-labelledby="slots-waits-title">
        <h4 className="m-0 flex items-center gap-2 px-3.5 pt-2.5 pb-2 text-xs font-medium text-foreground" id="slots-waits-title">
          Waiting
          <Badge variant="column">{slots.waits.length}</Badge>
        </h4>
        {slots.waits.length > 0 ? (
          <ol className={cn(LIST, 'min-h-[4.75rem] px-2')}>
            {slots.waits.map((wait, index) => (
              <WaitRow key={wait.number} wait={wait} at={index + 1} now={now} isNext={index === 0} />
            ))}
          </ol>
        ) : (
          <p className={NOTE}>Nothing waits for a slot.</p>
        )}
      </section>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border px-4 pt-2.5">
        <Stepper value={slots.max} set={slots.setMax} label="Most agents at the same time, on this machine" />
      </div>
      <Facts board={board} />
    </section>
  );
}

export function LinePanel({ board, now }: { board: Board; now: number }) {
  const slots = useSlots(board, now);
  const inside = slots.sessions.slice(0, slots.max);
  const over = slots.sessions.slice(slots.max);
  return (
    <section className={PANEL} aria-labelledby="inbox-agents-title">
      <Head count={slots.sessions.length + slots.waits.length} />
      <ul className={cn(LIST, 'flex-none')} data-list="agents">
        {inside.map((session) => (
          <SessionItem key={keyOf(session.card)} session={session} board={board} now={now} />
        ))}
      </ul>
      <div
        className={cn(
          'mx-2.5 mb-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border px-3 py-1.5',
          slots.isOver
            ? 'border-[color-mix(in_srgb,var(--needs)_40%,transparent)]'
            : 'border-[color-mix(in_srgb,var(--working)_40%,transparent)]',
        )}
      >
        <span className={cn('min-w-0 flex-1 text-xs font-medium tabular-nums', slots.isOver ? OVER : 'text-working')}>
          {slots.isOver
            ? `${slots.working} of ${slots.max} work · ${untilEnds(slots.working - slots.max + 1)}`
            : slots.isFull
              ? `${slots.working} of ${slots.max} work · full, the next starts when one ends`
              : `${slots.working} of ${slots.max} work · ${slots.max - slots.working} free`}
        </span>
        <Stepper value={slots.max} set={slots.setMax} label="At most" />
      </div>
      {(over.length > 0 || slots.waits.length > 0) && (
        <ol className={cn(LIST, 'min-h-[4.75rem]')} data-list="waits" aria-label="Below the line">
          {over.map((session) => (
            <SessionItem
              key={keyOf(session.card)}
              session={session}
              board={board}
              now={now}
              note="Below the line · works to its end"
            />
          ))}
          {slots.waits.map((wait, index) => (
            <WaitRow key={wait.number} wait={wait} at={index + 1} now={now} isNext={index === 0} />
          ))}
        </ol>
      )}
      <Facts board={board} />
    </section>
  );
}

type Shape = 'tagged' | 'split' | 'inbox';
const NO_SLOT = 'Waits for you · holds no slot';

function MaxInfo({ max }: { max: number }) {
  const [isOpen, setOpen] = useState(false);
  const pop = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const close = (event: MouseEvent | globalThis.KeyboardEvent) => {
      if (event instanceof globalThis.KeyboardEvent ? event.key !== 'Escape' : pop.current?.contains(event.target as Node))
        return;
      setOpen(false);
      if (event instanceof globalThis.KeyboardEvent) trigger.current?.focus();
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', close);
    };
  }, [isOpen]);
  return (
    <div className="relative" ref={pop}>
      <Button
        ref={trigger}
        variant="ghost"
        className="h-6 px-2 phone:h-11"
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
      >
        Max {max}
      </Button>
      {isOpen && (
        <p className="absolute top-full right-0 z-20 m-0 mt-1.5 w-64 rounded-xl border border-border bg-popover p-3 text-xs text-pretty text-muted-foreground shadow-raise">
          <b className="font-medium text-foreground">{max} agents</b> at the same time for this repository. Set by{' '}
          <code className="font-mono">maxAgents</code> in <code className="font-mono">.celetis.yaml</code>. A session
          that waits for you holds no slot.
        </p>
      )}
    </div>
  );
}

export function HoldPanel({ board, now, shape }: { board: Board; now: number; shape: Shape }) {
  const given = (board as Board & { slots?: Slots }).slots ?? { max: 3, waits: [] };
  const sessions: Session[] = [
    ...board.columns.running.map((card) => ({ card, state: 'running' as const })),
    ...board.columns.needs.map((card) => ({ card, state: 'needs' as const })),
  ].filter(({ card }) => card.number !== null);
  const working = sessions.filter((each) => each.state !== 'needs');
  const yours = sessions.filter((each) => each.state === 'needs');
  const max = given.max;
  const item = (session: Session, className?: string) => (
    <SessionItem
      key={keyOf(session.card)}
      session={session}
      board={board}
      now={now}
      note={session.state === 'needs' ? NO_SLOT : undefined}
      className={className}
    />
  );
  const sub = 'm-0 flex items-center gap-2 px-4 pt-1 pb-2 text-xs font-medium text-muted-foreground';
  return (
    <section className={PANEL} aria-labelledby="inbox-agents-title">
      <Head>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <Gauge working={working.length} max={max} />
          <span className={cn('tabular-nums', working.length > max && OVER)}>
            <b className="font-medium text-foreground">{working.length}</b> of {max} work
          </span>
        </span>
        <MaxInfo max={max} />
      </Head>
      {shape === 'tagged' && (
        <ul className={cn(LIST, 'flex-none')} data-list="agents">
          {working.map((session) => item(session))}
          {yours.map((session) => item(session, 'border-dashed bg-transparent shadow-none'))}
        </ul>
      )}
      {shape === 'split' && (
        <>
          <h4 className={sub}>
            Hold a slot
            <Badge variant="column">{working.length}</Badge>
          </h4>
          <ul className={cn(LIST, 'flex-none')} data-list="agents">
            {working.map((session) => item(session))}
          </ul>
          {yours.length > 0 && (
            <>
              <h4 className={sub}>
                Wait for you · no slot
                <Badge variant="column">{yours.length}</Badge>
              </h4>
              <ul className={cn(LIST, 'flex-none')} data-list="yours">
                {yours.map((session) => item(session))}
              </ul>
            </>
          )}
        </>
      )}
      {shape === 'inbox' && (
        <>
          <ul className={cn(LIST, 'flex-none')} data-list="agents">
            {working.map((session) => item(session))}
          </ul>
          {yours.length > 0 && (
            <button
              type="button"
              className={cn(
                'mx-2.5 mb-2 flex min-h-8 items-center gap-1.5 rounded-lg border-0 bg-transparent px-1.5 text-start text-xs text-muted-foreground hover:text-foreground phone:min-h-11',
                FOCUS,
              )}
              onClick={() => {
                const title = document.getElementById('inbox-title');
                title?.scrollIntoView({ block: 'nearest' });
                title?.focus();
              }}
            >
              ◌ {yours.length} {yours.length === 1 ? 'session waits' : 'sessions wait'} for you and{' '}
              {yours.length === 1 ? 'holds' : 'hold'} no slot · See Needs you
            </button>
          )}
        </>
      )}
      {given.waits.length > 0 && (
        <>
          <h4 className="m-0 px-4 pt-1 pb-2 text-xs font-medium text-muted-foreground">
            Waits for a free slot · {given.waits.length}
          </h4>
          <ol className={cn(LIST, 'min-h-[4.75rem]')} data-list="waits">
            {given.waits.map((wait, index) => (
              <WaitRow key={wait.number} wait={wait} at={index + 1} now={now} isNext={index === 0} />
            ))}
          </ol>
        </>
      )}
      <Facts board={board} />
    </section>
  );
}
