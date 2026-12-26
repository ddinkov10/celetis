import { cn } from 'cn';
import type { MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import { withoutIntent } from '../../heading.ts';
import { homeSign } from '../../tones.ts';
import type { Board, Card } from '../../types.ts';
import { age, clock, keyOf, laneTrack } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { FRAME, IssueRow, StateSign, StepBar } from '../board/row.tsx';
import { Button } from '../ui/button.tsx';
import type { Kind, Row } from './inbox.ts';
import { handleAll, handleRow, openRow } from './rows.ts';
import { agentSessions } from './slots.ts';

const DAY = 24 * 60 * 60 * 1000;
const EMPTY = 'm-0 px-4 py-4 text-sm text-muted-foreground phone:px-3';
const LIST = 'm-0 list-none p-0';

export const iso = (at: number) => new Date(at).toISOString();

export const cardOf = (board: Board, number: IssueKey): Card | undefined =>
  Object.values(board.columns)
    .flat()
    .find((card) => card.number === number);

function Unread() {
  return (
    <span className="ml-1.5 inline-block size-1.5 rounded-full bg-working align-[2px]" role="img" aria-label="Unread" />
  );
}

function RowItem({ row, board, now }: { row: Row; board: Board; now: number }) {
  const card = cardOf(board, row.number);
  const landed = board.history?.entries.find((entry) => entry.number === row.number);
  const title = withoutIntent(card?.title ?? landed?.title ?? `#${row.number}`);
  const sign = homeSign(row, card);
  const isDone = row.kind === 'done';
  const steps = !isDone && card ? laneTrack(card, board.flow) : null;
  const when = <time dateTime={iso(row.at)}>{isDone ? clock(iso(row.at)) : age(iso(row.at), now)}</time>;
  const facts = isDone
    ? [
        { key: 'word', content: sign.word },
        ...(row.ended?.next ? [{ key: 'next', content: `next ${row.ended.next}` }] : []),
        ...(landed && !row.ended
          ? [{ key: 'sha', content: <span className="font-mono">{landed.sha.slice(0, 7)}</span> }]
          : []),
        { key: 'at', content: when },
      ]
    : [...(card?.step && !steps ? [{ key: 'step', content: card.step }] : []), { key: 'age', content: when }];
  const open = () => openRow(row.number);
  return (
    <IssueRow
      size={isDone ? 'compact' : 'large'}
      itemKey={keyOf({ number: row.number, sessionId: null })}
      lead={<StateSign sign={sign} />}
      sign={isDone ? undefined : sign}
      number={row.number}
      title={title}
      mark={row.isUnread && <Unread />}
      isRead={!row.isUnread}
      onOpen={open}
      facts={facts}
      steps={steps && <StepBar steps={steps} tone={sign.tone} />}
      acts={
        <>
          {!isDone && (
            <Button variant="secondary" className="phone:h-11" aria-label={`Open: ${title}`} onClick={open}>
              Open
            </Button>
          )}
          <Button
            variant="quiet"
            className={cn('h-7 px-2 phone:h-11 phone:min-w-11', isDone && 'phone:-ml-2')}
            aria-label={`Done: ${title}`}
            onClick={() => handleRow(row)}
          >
            Done
          </Button>
        </>
      }
    />
  );
}

function Looked({ looked, now }: { looked: number | null; now: number }) {
  if (looked === null) return null;
  return (
    <span className="text-xs whitespace-nowrap text-muted-foreground">
      You looked at <time dateTime={iso(looked)}>{clock(iso(looked), now - looked > DAY / 2)}</time>
    </span>
  );
}

function GotIt({ rows }: { rows: readonly Row[] }) {
  const gotIt = (event: MouseEvent<HTMLButtonElement>) => {
    if (rows.length === 0) return;
    const frame = event.currentTarget.closest('section');
    const held = document.activeElement === event.currentTarget;
    flushSync(() => handleAll(rows));
    if (held) frame?.querySelector<HTMLElement>('[data-heading]')?.focus();
  };
  return (
    <Button variant="secondary" className="phone:h-11" aria-disabled={rows.length === 0} onClick={gotIt}>
      Got it
    </Button>
  );
}

type FrameProps = { board: Board; rows: readonly Row[]; looked: number | null; now: number };

export function NeedsFrame({ board, rows, looked, now, kind }: FrameProps & { kind: Kind | 'all' }) {
  const waiting = rows.filter((row) => row.kind !== 'done');
  const shown = kind === 'all' ? waiting : waiting.filter((row) => row.kind === kind);
  const title = kind === 'failed' ? 'Failed' : 'Needs you';
  const working = agentSessions(board).length;
  return (
    <section aria-label={title} className={cn(FRAME, 'self-start')}>
      <header className="flex min-h-[52px] flex-wrap items-center gap-x-3 border-b border-border px-4 py-2 phone:px-3">
        <h3
          className="m-0 mr-auto text-base leading-[1.38] font-semibold tracking-[-0.01em] text-foreground"
          tabIndex={-1}
          data-heading=""
        >
          {title}
        </h3>
        <Looked looked={looked} now={now} />
        <GotIt rows={rows} />
      </header>
      {shown.length > 0 ? (
        <ol className={LIST} data-list="inbox">
          {shown.map((row) => (
            <RowItem key={row.number} row={row} board={board} now={now} />
          ))}
        </ol>
      ) : waiting.length > 0 ? (
        <p className={EMPTY}>{kind === 'failed' ? 'No run failed.' : 'No issue needs you.'}</p>
      ) : (
        <div className="flex items-start gap-3 px-4 py-5 phone:px-3">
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
      )}
    </section>
  );
}

export function DoneFrame({ board, rows, looked, now, isAlone }: FrameProps & { isAlone: boolean }) {
  const done = rows.filter((row) => row.kind === 'done');
  return (
    <section aria-label="Done" className={cn(FRAME, 'self-start')}>
      <header className="flex min-h-[44px] items-center gap-x-3 px-4 py-2 phone:px-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="m-0 text-sm font-semibold text-foreground" tabIndex={-1} data-heading="">
            Done since you looked
          </h3>
          {isAlone && <Looked looked={looked} now={now} />}
        </div>
        {isAlone && <GotIt rows={rows} />}
      </header>
      {done.length > 0 ? (
        <ol className={cn(LIST, 'border-t border-border')} data-list="done">
          {done.map((row) => (
            <RowItem key={row.number} row={row} board={board} now={now} />
          ))}
        </ol>
      ) : (
        <p className="m-0 px-4 pb-4 text-sm text-muted-foreground phone:px-3">Nothing finished since you looked.</p>
      )}
    </section>
  );
}
