import { cn } from 'cn';
import type { ReactNode } from 'react';
import type { Action, Card, Column } from '../../types.ts';
import { clockAt, LIVE, retryLead } from '../../view.ts';
import type { Env } from '../board/card.tsx';
import { HeldPanel } from '../board/held.tsx';
import { ActionButton, Link, Mark, Num, PrChips, StateLabel, Timed, WARNING } from '../board/parts.tsx';
import { capital } from '../ui.ts';
import { isDeferred, MetaLine, StateText, startsItself, waitsForRun } from './bits.tsx';

const META = 'text-xs leading-5 font-normal text-muted-foreground tabular-nums';
const NOTE = 'm-0 text-sm leading-[1.45] text-pretty text-card-foreground [overflow-wrap:anywhere]';

const actOf = (card: Card) =>
  card.act?.includes('celetis ')
    ? 'Its change waits for a landing by hand. Open the details for the command.'
    : card.act;

export function ProtoBody({
  v,
  card,
  cardKey,
  column,
  Heading,
  env,
  isUnread,
  track,
  buttons,
  more,
  refusal,
  startNote,
}: {
  v: number;
  card: Card;
  cardKey: string;
  column: Column;
  Heading: 'h2' | 'h3' | 'h4';
  env: Env;
  isUnread: boolean;
  track: ReactNode;
  buttons: Action[];
  more: ReactNode;
  refusal?: string;
  startNote: ReactNode;
}) {
  const isGrouped = column === 'waiting';
  const isQuiet = column !== 'needs';
  const text = card.title.replace(/^Intent: /, '') || `Issue #${card.number}`;
  const note = startsItself(card, env.flow, env.auto) ? 'starts by itself' : undefined;
  const act =
    isGrouped || card.state === 'no-progress' || card.state === 'dirty-tree' || card.state === 'held'
      ? null
      : actOf(card);
  const title = (
    <div className="relative">
      {isUnread && (
        <i
          className="absolute top-[7px] -left-[11px] size-1.5 rounded-full bg-foreground"
          title="Changed since you last looked"
        >
          <span className="sr-only">Changed since you last looked</span>
        </i>
      )}
      <Heading
        id={`t-${cardKey}`}
        title={text}
        className={cn(
          'm-0 min-w-0 text-base leading-5 font-semibold tracking-[-0.012em] text-pretty text-foreground [overflow-wrap:anywhere] [&_a:hover]:underline [&_a:hover]:decoration-border-strong [&_a:hover]:underline-offset-3',
          v === 2 ? 'line-clamp-1 font-medium phone:line-clamp-2' : 'line-clamp-2',
        )}
      >
        <Link className="" url={card.url}>
          {text}
        </Link>
      </Heading>
    </div>
  );
  const facts = (
    <>
      {card.agent && <Mark card={card} registry={env.registry} />}
      <Num url={card.url} className="text-xs leading-5 text-muted-foreground">{`#${card.number}`}</Num>
      {card.state !== 'starts' && (
        <Timed
          iso={card.since}
          isFine={Boolean(card.sessionId) && LIVE.has(card.state as string)}
          className={cn(META, 'whitespace-nowrap')}
        />
      )}
    </>
  );
  const notes = (
    <>
      {card.failure && (
        <p className={NOTE} title={card.failure.detail}>
          <span className="font-medium text-destructive">{card.failure.label}.</span>{' '}
          <span className="line-clamp-2">{card.failure.detail}</span>
        </p>
      )}
      {card.failure?.retry && (
        <p className={NOTE}>
          {retryLead(card.failure.retry)}
          {clockAt(card.failure.retry.at)}
        </p>
      )}
      {card.epicWait && (
        <p
          className={NOTE}
        >{`${card.epicWait.closed} of ${card.epicWait.total} children closed. ${capital(card.epicWait.why)}`}</p>
      )}
      {startNote}
      <PrChips pr={card.pr} />
      {act && <p className={NOTE}>{act}</p>}
      {card.warning && <p className={WARNING}>{card.warning}</p>}
      {refusal && <p className={WARNING}>{refusal}</p>}
      {card.state === 'held' && <HeldPanel card={card} />}
    </>
  );
  const acts = (
    <span
      className={cn(
        'ml-auto inline-flex flex-none items-center gap-1',
        v === 2 &&
          isQuiet &&
          'not-phone:absolute not-phone:top-2 not-phone:right-2 not-phone:rounded-lg not-phone:bg-card-hover not-phone:opacity-0 not-phone:group-focus-within/card:opacity-100 not-phone:group-[:hover]/card:opacity-100 no-hover:static no-hover:opacity-100',
      )}
    >
      {buttons.map((action, at) => (
        <ActionButton key={action.id} card={card} action={action} isQuiet={isQuiet || at > 0} className="phone:h-11" />
      ))}
      {more}
    </span>
  );
  if (v === 3)
    return (
      <>
        {!isGrouped && (
          <div className="flex min-w-0 items-center gap-2.5">
            <StateLabel card={card} />
            {card.state && card.step && <span className={META}>{card.step}</span>}
            {note && <span className={META}>{note}</span>}
            <span className="ml-auto">{card.sessionId && track}</span>
          </div>
        )}
        {title}
        {notes}
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
          {facts}
          {acts}
        </div>
      </>
    );
  const isSaid = isGrouped || (Heading === 'h4' && card.waitFor === 'dialog');
  const line = [
    ...(isSaid
      ? []
      : [
          {
            key: 'state',
            content: (
              <StateText
                card={card}
                note={v !== 1 ? note : waitsForRun(card, env.flow, env.auto) ? 'waits for your Run' : undefined}
              />
            ),
          },
        ]),
    ...(card.state && card.step ? [{ key: 'step', content: <span>{card.step}</span> }] : []),
    { key: 'number', content: <span>{`#${card.number}`}</span> },
    ...(card.state === 'starts'
      ? []
      : [
          {
            key: 'time',
            content: <Timed iso={card.since} isFine={Boolean(card.sessionId) && LIVE.has(card.state as string)} />,
          },
        ]),
  ];
  return (
    <>
      {title}
      {notes}
      <div className="flex min-w-0 items-center gap-3">
        <MetaLine parts={line} className="flex-1" />
        {acts}
      </div>
    </>
  );
}

export const dedupe = (buttons: Action[], card: Card): Action[] =>
  isDeferred(card)
    ? [
        {
          id: 'undefer',
          label: 'Bring back',
          icon: 'refresh',
          name: `Bring back #${card.number}`,
          title: 'Remove the deferral: the issue goes back to its former state (Enter)',
          isMain: true,
          run: () => undefined,
        },
      ]
    : column0(buttons, card);

const column0 = (buttons: Action[], card: Card) => (card.rowHold?.place === 'waiting' ? [] : buttons);
