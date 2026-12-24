import { cn } from 'cn';
import { type ReactNode, useState } from 'react';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Sign } from '../../tones.ts';
import type { Board, Card } from '../../types.ts';
import { age, agentOf, clock, diffText, keyOf, laneTrack, stateLabel } from '../../view.ts';
import { Mark } from '../board/parts.tsx';
import { FRAME, INK, IssueRow, StateSign, StepBar } from '../board/row.tsx';
import { openDetails } from '../board/state.ts';
import { facts } from '../home.ts';
import { curveOf, H, W } from '../inbox/curve.ts';
import type { Kind, Row } from '../inbox/inbox.ts';
import { handleAll, handleRow, openRow } from '../inbox/rows.ts';
import { agentSessions } from '../inbox/slots.ts';
import { Button } from '../ui/button.tsx';
import { Icon } from './icon.tsx';

// PROTOTYPE (#546): the accepted look of Home.
export type LookProps = {
  board: Board;
  rows: readonly Row[];
  now: number;
  looked: number | null;
  tab: 'all' | 'running' | Kind;
};

const DAY = 24 * 60 * 60 * 1000;
const TITLE = 'm-0 text-base leading-[1.38] font-semibold tracking-[-0.01em] text-foreground';
const SMALL = 'text-xs text-muted-foreground';
const QUIET = 'h-7 px-2 phone:h-11 phone:min-w-11';
const LARGE = '[&>li]:py-4';
const COMPACT = '[&>li]:py-2.5';

const iso = (at: number) => new Date(at).toISOString();

const cardOf = (board: Board, number: IssueKey): Card | undefined =>
  (['needs', 'waiting', 'running', 'idle'] as const)
    .flatMap((column) => board.columns[column])
    .find((card) => card.number === number);

const viewOf = (board: Board, row: Row) => {
  const card = cardOf(board, row.number);
  const landed = board.history?.entries.find((entry) => entry.number === row.number);
  const title = (card?.title ?? landed?.title ?? `#${row.number}`).replace(/^Intent: /, '');
  const sign: Sign =
    row.kind === 'needs'
      ? { tone: 'needs', icon: 'target', word: (card && (stateLabel(card) ?? card.reason)) || 'Waits for your step' }
      : row.kind === 'failed'
        ? { tone: 'danger', icon: 'alert', word: card?.failure?.label ?? 'The run failed' }
        : { tone: 'neutral', icon: 'check', word: row.ended ? `${row.ended.step} ended` : 'Landed' };
  return { card, landed, title, sign: { ...sign, word: sign.word.charAt(0).toUpperCase() + sign.word.slice(1) } };
};

const Unread = () => (
  <>
    &nbsp;
    <span className="inline-block size-1.5 rounded-full bg-working align-[2px]" role="img" aria-label="Unread" />
  </>
);

const Handle = ({ row, title }: { row: Row; title: string }) => (
  <Button variant="quiet" className={QUIET} aria-label={`Done: ${title}`} onClick={() => handleRow(row)}>
    Done
  </Button>
);

const GotIt = ({ rows }: { rows: readonly Row[] }) => (
  <Button variant="secondary" className="phone:h-11" aria-disabled={rows.length === 0} onClick={() => rows.length > 0 && handleAll(rows)}>
    Got it
  </Button>
);

const Looked = ({ looked, now }: { looked: number | null; now: number }) =>
  looked === null ? null : (
    <span className={cn(SMALL, 'whitespace-nowrap')}>
      You looked at <time dateTime={iso(looked)}>{clock(iso(looked), now - looked > DAY / 2)}</time>
    </span>
  );

function Clear({ board, className }: { board: Board; className?: string }) {
  const working = agentSessions(board).length;
  return (
    <div className={cn('flex items-start gap-3 px-4 py-5 phone:px-3', className)}>
      <span className="grid size-5 flex-none place-items-center text-ready">
        <Icon name="clear" />
      </span>
      <div className="grid gap-1">
        <p className="m-0 text-base leading-5 font-medium text-foreground">Nothing waits for you</p>
        <p className="m-0 text-sm text-muted-foreground">
          {working === 0
            ? 'No agent works now.'
            : `${working} ${working === 1 ? 'agent works' : 'agents work'}. A session shows here when it needs you.`}
        </p>
      </div>
    </div>
  );
}

function SlotsText({ board, isOpen, toggle }: { board: Board; isOpen: boolean; toggle: () => void }) {
  const { working, max } = board.slots;
  if (max === null) return <span className={SMALL}>{working} work</span>;
  return (
    <Button
      variant="quiet"
      className={cn(QUIET, '-mr-2 gap-1 font-normal')}
      aria-expanded={isOpen}
      aria-controls="home-slots-note"
      onClick={toggle}
    >
      {working} of {max} slots in use
      <span
        className={cn('grid transition-transform duration-150 motion-reduce:transition-none', isOpen ? '-rotate-90' : 'rotate-90')}
      >
        <Icon name="chevron" />
      </span>
    </Button>
  );
}

const SlotsNote = ({ board }: { board: Board }) => (
  <p className="m-0 text-xs text-pretty text-muted-foreground" id="home-slots-note">
    {board.slots.max} agents at the same time for this repository. Set by <code className="font-mono">maxAgents</code> in{' '}
    <code className="font-mono">.celetis.yaml</code>. A session that waits for you holds no slot.
  </p>
);

function Trend({ board, now, looked, height }: { board: Board; now: number; looked: number | null; height: string }) {
  const curve = curveOf(board.trends.live.needs, now, looked);
  if (!curve) return <p className={cn('m-0', SMALL)}>Too few samples yet for the last 24 hours.</p>;
  return (
    <figure className="m-0" aria-hidden="true">
      <svg className={cn('block w-full overflow-visible', height)} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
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
        <path d={curve.line} className="fill-none stroke-muted-foreground stroke-[1.5]" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className={cn(SMALL, 'mt-1.5 flex justify-between tabular-nums')}>
        <span>{clock(iso(curve.start), true)}</span>
        <span>Now</span>
      </figcaption>
    </figure>
  );
}

function AttentionRow({ board, row, now, isRich = false }: { board: Board; row: Row; now: number; isRich?: boolean }) {
  const { card, title, sign } = viewOf(board, row);
  const steps = isRich && card ? laneTrack(card, board.flow) : null;
  return (
    <IssueRow
      size="large"
      itemKey={keyOf({ number: row.number, sessionId: null })}
      lead={<StateSign sign={sign} />}
      sign={sign}
      number={row.number}
      title={title}
      mark={row.isUnread && <Unread />}
      onOpen={() => openRow(row.number)}
      facts={[
        ...(card?.step && !steps ? [{ key: 'step', content: card.step }] : []),
        { key: 'age', content: <time dateTime={iso(row.at)}>{age(iso(row.at), now)}</time> },
      ]}
      steps={steps && <StepBar steps={steps as never} tone={sign.tone} />}
      acts={
        <>
          {isRich && (
            <Button variant="secondary" className="phone:h-11" onClick={() => openRow(row.number)}>
              Open
            </Button>
          )}
          <Handle row={row} title={title} />
        </>
      }
    />
  );
}

function DoneRow({ board, row }: { board: Board; row: Row }) {
  const { landed, title, sign } = viewOf(board, row);
  return (
    <IssueRow
      size="compact"
      itemKey={keyOf({ number: row.number, sessionId: null })}
      lead={<StateSign sign={sign} />}
      number={row.number}
      title={title}
      mark={row.isUnread && <Unread />}
      onOpen={() => openRow(row.number)}
      facts={[
        { key: 'word', content: sign.word },
        ...(landed && !row.ended ? [{ key: 'sha', content: <span className="font-mono">{landed.sha.slice(0, 7)}</span> }] : []),
        { key: 'at', content: clock(iso(row.at)) },
      ]}
      acts={<Handle row={row} title={title} />}
    />
  );
}

const lineOf = (board: Board) =>
  board.slots.line.map((waiter, index) => ({
    ...waiter,
    index,
    title: (cardOf(board, waiter.issue)?.title ?? `#${waiter.issue}`).replace(/^Intent: /, ''),
    word: index === 0 ? 'Starts next' : 'Waits for a slot',
  }));

const attentionOf = (rows: readonly Row[], tab: LookProps['tab']) =>
  rows.filter((row) => row.kind !== 'done' && (tab === 'all' || row.kind === tab));
const doneOf = (rows: readonly Row[]) => rows.filter((row) => row.kind === 'done');

const Panel = ({ title, act, children }: { title: string; act?: ReactNode; children: ReactNode }) => (
  <section className="grid gap-3 border-t border-border px-4 py-4 first:border-t-0" aria-label={title}>
    <header className="flex min-h-7 items-center gap-2">
      <h3 className="m-0 mr-auto text-sm font-semibold text-foreground">{title}</h3>
      {act}
    </header>
    {children}
  </section>
);

export function HomeSplit({ board, rows, now, looked, tab }: LookProps) {
  const [isNoteOpen, setNoteOpen] = useState(false);
  const attention = attentionOf(rows, tab);
  const done = doneOf(rows);
  const running = agentSessions(board);
  const line = lineOf(board);
  const { working, max } = board.slots;
  const isAside = tab === 'all' || tab === 'running';
  return (
    <div
      className={cn(
        'mx-auto grid w-full max-w-[1280px] grid-cols-[minmax(0,1fr)] content-start gap-x-6 gap-y-6',
        tab === 'all' && 'wide:grid-cols-[minmax(0,1fr)_336px] wide:grid-rows-[auto_1fr]',
      )}
    >
      {(tab === 'all' || tab === 'needs' || tab === 'failed') && (
        <section aria-label="Needs you" className={cn(FRAME, 'self-start')}>
          <header className="flex min-h-[52px] flex-wrap items-center gap-x-3 border-b border-border px-4 py-2 phone:px-3">
            <h3 className={cn(TITLE, 'mr-auto')}>{tab === 'failed' ? 'Failed' : 'Needs you'}</h3>
            <Looked looked={looked} now={now} />
            <GotIt rows={rows} />
          </header>
          {attention.length > 0 && (
            <ol className={cn('m-0 list-none p-0', LARGE)} data-list="inbox">
              {attention.map((row) => (
                <AttentionRow key={row.number} board={board} row={row} now={now} isRich />
              ))}
            </ol>
          )}
          {attention.length === 0 && <Clear board={board} />}
        </section>
      )}
      {isAside && (
        <aside className={cn(FRAME, 'self-start', tab === 'all' && 'wide:col-start-2 wide:row-span-2 wide:row-start-1')}>
          <Panel title="Agents" act={<SlotsText board={board} isOpen={isNoteOpen} toggle={() => setNoteOpen(!isNoteOpen)} />}>
            {isNoteOpen && <SlotsNote board={board} />}
            {board.slots.error !== null && (
              <p className="m-0 text-sm text-destructive [overflow-wrap:anywhere]">{board.slots.error}</p>
            )}
            {max !== null && max <= 12 && (
              <div className="flex gap-1" aria-hidden="true">
                {Array.from({ length: max }, (_, at) => (
                  <i key={at} className={cn('h-1 flex-1 rounded-full', at < working ? 'bg-working' : 'bg-accent')} />
                ))}
              </div>
            )}
            {running.length + line.length > 0 ? (
              <ol className="m-0 -mx-2 grid list-none p-0" data-list="agents">
                {running.map((card) => (
                  <li key={keyOf(card)} data-key={keyOf(card)}>
                    <button
                      type="button"
                      className="flex min-h-11 w-full items-start gap-2.5 rounded-lg border-0 bg-transparent px-2 py-2 text-start hover:bg-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
                      onClick={() => openDetails(keyOf(card))}
                    >
                      <Mark card={card} registry={board.registry} />
                      <span className="grid min-w-0 gap-0.5">
                        <span className="line-clamp-2 text-sm leading-[1.35] font-medium text-foreground">
                          {card.title.replace(/^Intent: /, '')}
                        </span>
                        <span className={SMALL}>
                          <span className="font-mono">#{card.number}</span> ·{' '}
                          {[card.step ?? 'holds no slot', card.diff ? diffText(card.diff) : 'no changes yet', age(card.since, now)].join(' · ')}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
                {line.map((waiter) => (
                  <li key={waiter.id} className="flex items-start gap-2.5 px-2 py-2" data-key={waiter.id}>
                    <span className="grid size-[18px] flex-none place-items-center text-muted-foreground">
                      <Icon name="clock" />
                    </span>
                    <span className="grid min-w-0 gap-0.5">
                      <span className="line-clamp-2 text-sm leading-[1.35] text-card-foreground">{waiter.title}</span>
                      <span className={SMALL}>
                        <span className="font-mono">#{waiter.issue}</span> ·{' '}
                        {[waiter.word, waiter.step, waiter.reason, age(iso(waiter.at), now)].join(' · ')}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="m-0 text-sm text-muted-foreground">No agent works now.</p>
            )}
          </Panel>
          {tab === 'all' && (
            <>
              <Panel title="Waited for you, last 24 hours">
                <Trend board={board} now={now} looked={looked} height="h-14" />
              </Panel>
              <Panel title="Engine">
                <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
                  {facts(board).map(([name, value]) => (
                    <div key={name} className="contents">
                      <dt className="text-muted-foreground">{name}</dt>
                      <dd className="m-0 text-right text-card-foreground">{value}</dd>
                    </div>
                  ))}
                </dl>
              </Panel>
            </>
          )}
        </aside>
      )}
      {(tab === 'done' || (tab === 'all' && done.length > 0)) && (
        <section aria-label="Done" className={cn(FRAME, 'self-start')}>
          <header className="flex min-h-[44px] items-center px-4 phone:px-3">
            <h3 className="m-0 text-sm font-semibold text-foreground">Done since you looked</h3>
          </header>
          {done.length > 0 ? (
            <ol className={cn('m-0 list-none border-t border-border p-0', COMPACT)} data-list="done">
              {done.map((row) => (
                <DoneRow key={row.number} board={board} row={row} />
              ))}
            </ol>
          ) : (
            <p className="m-0 px-4 pb-4 text-sm text-muted-foreground">Nothing finished since you looked.</p>
          )}
        </section>
      )}
    </div>
  );
}
