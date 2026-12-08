import { cn } from 'cn';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Board, Card } from '../../types.ts';
import { age, agentOf, clock, diffText, keyOf, stateLabel } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { openDetails } from '../board/state.ts';
import { facts } from '../home.ts';
import { Badge } from '../ui/badge.tsx';
import { Button } from '../ui/button.tsx';
import { Meter } from '../ui/meter.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover.tsx';
import { announce } from '../ui.ts';
import { curveOf, H, W } from './curve.ts';
import type { Kind, Row } from './inbox.ts';
import { handleRow, openRow } from './rows.ts';

export const PANEL = 'flex min-h-0 min-w-0 flex-col rounded-3xl border border-border bg-panel';
export const HEAD = 'flex min-h-[46px] flex-none items-center gap-2.5 pr-3.5 pl-4';
export const NAME =
  'm-0 min-w-0 flex-1 text-[0.84375rem] leading-[1.125rem] font-semibold tracking-[-0.01em] text-foreground';
const LIST = 'm-0 flex min-h-0 list-none flex-col gap-2 overflow-y-auto p-[0_10px_10px]';
const NOTE = 'm-0 px-4 pb-3 text-[0.75rem] text-muted-foreground';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid';

const BADGE = {
  running:
    'text-working border-[color-mix(in_srgb,var(--working)_28%,transparent)] bg-[color-mix(in_srgb,var(--working)_9%,transparent)]',
  needs:
    'text-needs border-[color-mix(in_srgb,var(--needs)_28%,transparent)] bg-[color-mix(in_srgb,var(--needs-tint)_10%,transparent)]',
  failed:
    'text-destructive border-[color-mix(in_srgb,var(--danger)_28%,transparent)] bg-[color-mix(in_srgb,var(--danger)_9%,transparent)]',
  done: 'text-ready border-[color-mix(in_srgb,var(--ready)_28%,transparent)] bg-[color-mix(in_srgb,var(--ready)_9%,transparent)]',
};
const LABEL = { running: 'Running', needs: 'Needs you', failed: 'Failed', done: 'Done' };
export const WORD: Record<Kind, string> = { needs: 'Needs you', failed: 'Failed', done: 'Done' };
const DOT = { needs: 'bg-needs', failed: 'bg-destructive', done: 'bg-ready' };

type ItemProps = {
  itemKey: string;
  title: string;
  meta: string;
  badge: keyof typeof BADGE;
  status: string;
  tone: string;
  time: string;
  isUnread?: boolean;
  open: () => void;
  done?: () => void;
};

function Item({ itemKey, title, meta, badge, status, tone, time, isUnread, open, done }: ItemProps) {
  return (
    <li className="rounded-xl border border-border bg-card shadow-raise" data-key={itemKey}>
      <button
        type="button"
        className={cn(
          'flex w-full flex-col gap-0.5 rounded-xl border-0 bg-transparent p-[10px_12px_6px] text-start',
          FOCUS,
        )}
        onClick={open}
      >
        <span className="flex w-full items-start gap-2">
          <span
            className={cn(
              'min-w-0 flex-1 text-[0.8125rem] leading-[1.35] wrap-anywhere',
              isUnread === false ? 'font-normal text-muted-foreground' : 'font-medium text-foreground',
            )}
          >
            {title}
            {isUnread && (
              <span
                className="ml-1.5 inline-block size-1.5 rounded-full bg-working align-[2px]"
                aria-label="Unread"
                role="img"
              />
            )}
          </span>
          <Badge variant="outline" className={cn('font-medium', BADGE[badge])}>
            {LABEL[badge]}
          </Badge>
        </span>
        <span className="text-xs text-muted-foreground wrap-anywhere">{meta}</span>
      </button>
      <div className="flex min-h-8 items-center gap-2 pr-1.5 pb-1.5 pl-3 text-xs phone:min-h-11">
        <span className={cn('min-w-0 flex-1', tone)}>
          {status} · <span className="font-mono">{time}</span>
        </span>
        {done && (
          <Button
            variant="ghost"
            className="h-6 min-w-6 px-2 phone:h-11 phone:min-w-11"
            aria-label={`Done: ${title}`}
            onClick={done}
          >
            Done
          </Button>
        )}
      </div>
    </li>
  );
}

const cardOf = (board: Board, number: IssueKey): Card | undefined => {
  for (const column of ['needs', 'waiting', 'running', 'idle'] as const) {
    const found = board.columns[column].find((card) => card.number === number);
    if (found) return found;
  }
  return undefined;
};

function RowItem({ row, board, now }: { row: Row; board: Board; now: number }) {
  const card = cardOf(board, row.number);
  const landed = board.history?.entries.find((entry) => entry.number === row.number);
  const title = card?.title ?? landed?.title ?? `#${row.number}`;
  const detail =
    row.kind === 'needs'
      ? ((card && (stateLabel(card) ?? card.reason)) ?? 'Waits for your step')
      : row.kind === 'failed'
        ? (card?.failure?.label ?? (card && stateLabel(card)) ?? 'The run failed')
        : row.ended
          ? `${row.ended.step} ended${row.ended.next ? ` · next ${row.ended.next}` : ''}`
          : `Landed on ${board.history?.trunk ?? 'main'}${landed ? ` · ${landed.sha.slice(0, 7)}` : ''}`;
  const at = new Date(row.at).toISOString();
  return (
    <Item
      itemKey={keyOf({ number: row.number, sessionId: null })}
      title={title}
      meta={`#${row.number} · ${detail}`}
      badge={row.kind}
      status={
        row.kind === 'needs'
          ? 'Waiting for you'
          : row.kind === 'failed'
            ? `Stopped${card?.step ? ` in ${card.step}` : ''}`
            : 'Finished'
      }
      tone={row.kind === 'needs' ? 'text-needs' : row.kind === 'failed' ? 'text-destructive' : 'text-muted-foreground'}
      time={row.kind === 'done' ? clock(at) : age(at, now, true)}
      isUnread={row.isUnread}
      open={() => openRow(row.number)}
      done={() => handleRow(row)}
    />
  );
}

export function Curve({
  board,
  rows,
  now,
  looked,
}: {
  board: Board;
  rows: readonly Row[];
  now: number;
  looked: number | null;
}) {
  const curve = curveOf(board.trends.live.needs, now, looked);
  if (!curve)
    return (
      <p className="m-0 text-[0.78125rem] text-muted-foreground">
        Too few samples yet for the curve of the last 24 hours.
      </p>
    );
  return (
    <figure className="m-0" aria-hidden="true">
      <svg
        className="block h-[120px] w-full overflow-visible phone:h-16"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {[0.25, 0.5, 0.75].map((at) => (
          <line
            key={at}
            x1="0"
            x2={W}
            y1={H * at}
            y2={H * at}
            className="stroke-border"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <path d={curve.area} className="fill-[color-mix(in_srgb,var(--fg)_5%,transparent)]" />
        {curve.looked !== null && (
          <line
            x1={curve.looked}
            x2={curve.looked}
            y1="0"
            y2={H}
            className="stroke-border-strong [stroke-dasharray:3_3]"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <path
          d={curve.line}
          className="fill-none stroke-muted-foreground stroke-[1.5]"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="relative -mt-[120px] h-[120px] phone:-mt-16 phone:h-16">
        {rows.map((row) => {
          const dot = curve.dot(row.at);
          return (
            dot && (
              <span
                key={row.number}
                className={cn('absolute size-[7px] -translate-1/2 rounded-full ring-2 ring-card', DOT[row.kind])}
                style={{ left: `${dot.left * 100}%`, top: `${dot.top * 100}%` }}
              />
            )
          );
        })}
      </div>
      <figcaption className="mt-1.5 flex justify-between text-[0.6875rem] text-muted-foreground">
        <span>{clock(new Date(curve.start).toISOString())}</span>
        <span>{clock(new Date(now).toISOString())}</span>
      </figcaption>
    </figure>
  );
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export function AgentsPanel({ board, now, onSeeNeeds }: { board: Board; now: number; onSeeNeeds: () => void }) {
  const { working, max, line } = board.slots;
  const listed = board.columns.running.filter((card) => card.number !== null);
  const waiting = board.columns.needs.filter(
    (card) => card.number !== null && card.step !== null && card.state === 'waits',
  ).length;
  const over = max !== null && working > max;
  const count = max === null ? `${working} work` : `${working} of ${max} work`;
  const lineRef = useRef<HTMLButtonElement>(null);
  const hadFocus = useRef(false);
  const seen = useRef<string | null>(null);
  hadFocus.current = document.activeElement === lineRef.current && lineRef.current !== null;
  useLayoutEffect(() => {
    if (waiting === 0 && hadFocus.current) document.getElementById('inbox-agents-title')?.focus();
  }, [waiting]);
  useEffect(() => {
    const key = `${working}|${max}|${waiting}|${line.length}`;
    if (seen.current !== null && seen.current !== key) {
      announce(
        [
          `${count}.`,
          waiting > 0 ? `${waiting} ${plural(waiting, 'session waits', 'sessions wait')} for you.` : '',
          line.length > 0 ? `${line.length} ${plural(line.length, 'start waits', 'starts wait')} for a free slot.` : '',
        ]
          .filter(Boolean)
          .join(' '),
      );
    }
    seen.current = key;
  }, [working, max, waiting, line.length, count]);
  return (
    <section className={PANEL} aria-labelledby="inbox-agents-title">
      <header className={HEAD}>
        <span className="grid size-[18px] flex-none place-items-center text-working">
          <Icon name="col-running" />
        </span>
        <h3 className={NAME} id="inbox-agents-title" tabIndex={-1}>
          Agents
        </h3>
        {max !== null && (
          <Meter
            aria-label="Agents that work"
            value={Math.min(working, max)}
            max={max}
            getAriaValueText={() => `${working} of ${max} agents work`}
          />
        )}
        <span className={cn('text-xs text-muted-foreground', over && 'text-needs')}>
          <b className={cn('font-medium', over ? 'text-needs' : 'text-foreground')}>{working}</b>
          {max === null ? ' work' : ` of ${max} work`}
        </span>
        {max !== null && (
          <Popover>
            <PopoverTrigger render={<Button variant="ghost" className="h-6 px-2 phone:h-11 phone:min-w-11" />}>
              Max {max}
            </PopoverTrigger>
            <PopoverContent>
              <p className="m-0">
                {max} agents at the same time for this repository. Set by <code className="font-mono">maxAgents</code>{' '}
                in <code className="font-mono">.celetis.yaml</code>. A session that waits for you holds no slot.
              </p>
            </PopoverContent>
          </Popover>
        )}
      </header>
      {waiting > 0 && (
        <button
          type="button"
          ref={lineRef}
          className={cn(
            'mx-2.5 mb-2 flex min-h-8 items-center gap-1.5 rounded-lg border-0 bg-transparent px-1.5 text-start text-xs text-muted-foreground hover:text-foreground phone:min-h-11',
            FOCUS,
          )}
          onClick={onSeeNeeds}
        >
          <span aria-hidden="true">◌</span>
          <span>
            {waiting} {plural(waiting, 'session waits', 'sessions wait')} for you and {plural(waiting, 'holds', 'hold')}{' '}
            no slot <span aria-hidden="true">·</span> See Needs you
          </span>
        </button>
      )}
      {listed.length > 0 ? (
        <ul className={LIST} data-list="agents">
          {listed.map((card) => (
            <Item
              key={keyOf(card)}
              itemKey={keyOf(card)}
              title={card.title}
              meta={[`#${card.number}`, card.step, agentOf(card, board.registry)?.name].filter(Boolean).join(' · ')}
              badge="running"
              status={card.step === null ? 'Holds no slot' : card.diff ? diffText(card.diff) : 'No changes yet'}
              tone="text-muted-foreground"
              time={age(card.since, now, true)}
              open={() => openDetails(keyOf(card))}
            />
          ))}
        </ul>
      ) : (
        <p className={NOTE}>No agent works now.</p>
      )}
      {line.length > 0 && (
        <>
          <h4 className="m-0 px-4 pt-1 pb-2 text-xs font-medium text-muted-foreground">
            Waits for a free slot · {line.length}
          </h4>
          <ol className={cn(LIST, 'min-h-[4.75rem]')} data-list="waits">
            {line.map((waiter, index) => {
              const card = [...board.columns.waiting, ...board.columns.idle, ...board.columns.needs].find(
                (each) => each.number === waiter.issue,
              );
              return (
                <li
                  key={waiter.id}
                  className="flex items-start gap-2 rounded-xl border border-border bg-card p-[10px_12px] shadow-raise"
                  data-key={waiter.id}
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-[0.8125rem] leading-[1.35] font-medium text-foreground wrap-anywhere">
                      {card?.title ?? `#${waiter.issue}`}
                    </span>
                    <span className="text-xs text-muted-foreground wrap-anywhere">
                      #{waiter.issue} · {waiter.step} · {waiter.reason} ·{' '}
                      <span className="font-mono">{age(new Date(waiter.at).toISOString(), now, true)}</span>
                    </span>
                  </span>
                  <Badge variant="outline" className="font-medium">
                    {index === 0 ? 'Starts next' : 'Waits'}
                  </Badge>
                </li>
              );
            })}
          </ol>
        </>
      )}
      <p className="m-0 mt-auto px-4 pt-1 pb-3 text-xs text-pretty text-muted-foreground">
        {facts(board)
          .map(([name, value]) => `${name} ${value}`)
          .join(' · ')}
      </p>
    </section>
  );
}

export function InboxPanel({
  board,
  rows,
  shown,
  kind,
  now,
}: {
  board: Board;
  rows: readonly Row[];
  shown: readonly Row[];
  kind: Kind | 'all';
  now: number;
}) {
  const [isDoneOpen, setDoneOpen] = useState(false);
  const done = kind === 'all' ? rows.filter((row) => row.kind === 'done') : [];
  const doneList = useRef<HTMLUListElement>(null);
  const toggle = () => {
    flushSync(() => setDoneOpen(!isDoneOpen));
    if (!isDoneOpen) doneList.current?.querySelector('button')?.focus();
  };
  const item = (row: Row) => <RowItem key={row.number} row={row} board={board} now={now} />;
  return (
    <section className={cn(PANEL, 'phone:-order-1')} aria-labelledby="inbox-title">
      <header className={HEAD}>
        <span className="grid size-[18px] flex-none place-items-center text-needs">
          <Icon name="col-needs" />
        </span>
        <h3 className={NAME} id="inbox-title" tabIndex={-1}>
          {kind === 'all' ? 'Needs you' : WORD[kind]}
        </h3>
        <Badge variant="column">{shown.length}</Badge>
      </header>
      {shown.length > 0 ? (
        <ul className={LIST} data-list="inbox">
          {shown.map(item)}
        </ul>
      ) : (
        <p className={NOTE}>{kind === 'done' ? 'Nothing finished since you looked.' : 'Nothing waits for you.'}</p>
      )}
      {done.length > 0 && (
        <>
          <button
            type="button"
            id="inbox-fold"
            aria-expanded={isDoneOpen}
            className={cn(
              'mx-2.5 mb-2.5 flex min-h-8 items-center gap-1.5 rounded-lg border-0 bg-transparent px-1.5 text-start text-xs text-muted-foreground hover:text-foreground phone:min-h-11',
              FOCUS,
            )}
            onClick={toggle}
          >
            ✓ {done.length} done since you looked · {isDoneOpen ? 'Hide' : 'Show'}
          </button>
          {isDoneOpen && (
            <ul className={LIST} data-list="done" ref={doneList}>
              {done.map(item)}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
