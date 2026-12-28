import { cn } from 'cn';
import { Fragment, memo, type ReactNode, type RefObject, useEffect, useRef } from 'react';
import type { Registry } from '../../../lib/host/names.ts';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import { cardFacts } from '../../facts.ts';
import type { Board, Card as CardData, Column } from '../../types.ts';
import { age, clockAt, LIVE, retryLead, shortPath } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { buttonVariants } from '../ui/button.tsx';
import { Card as CardSurface } from '../ui/card.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../ui/dropdown-menu.tsx';
import { Entries, FirstFocus } from '../ui/menu-entries.tsx';
import { capital, copy } from '../ui.ts';
import { actionsOf, menuName, menuOf, pathOf } from './actions.ts';
import { type Launch, SLOW_START, SLOW_START_TEXT } from './cards.ts';
import { HeldPanel } from './held.tsx';
import { columnId, columnStop, reachable } from './keys.ts';
import { MetaLine, StateText } from './meta.tsx';
import { ActionButton, IconButton, Link, PrChips, Timed, UnreadDot, WARNING } from './parts.tsx';
import { pressId, type ScreenState, screen, useScreen } from './state.ts';

export type Env = Readonly<{
  registry: Registry;
  flow: Board['flow'];
  auto: Board['daemon']['auto'];
  agents: Board['agents'];
  noRun: Board['noRun'];
  record: unknown;
  next: Board['next'];
  starts: Board['starts'];
  tracker: Board['tracker'];
}>;

const LAND_BY_HAND = 'Its change waits for a landing by hand. Open the details for the command.';

function PathLine({ path }: { path: string }) {
  return (
    <p className="m-0 flex items-center gap-1.5 rounded-lg border border-border bg-secondary py-[3px] pr-[3px] pl-2.5 text-xs leading-[1.45] text-card-foreground [overflow-wrap:anywhere]">
      <code
        className="min-w-0 flex-1 text-xs leading-normal font-normal text-foreground [overflow-wrap:normal]"
        title={path}
      >
        {shortPath(path)
          .split('/')
          .map((part, index) => (
            <Fragment key={index}>{index ? [<wbr key="w" />, `/${part}`] : part}</Fragment>
          ))}
      </code>
      <IconButton
        name="copy"
        label="Copy the path"
        title="Copy the path (c)"
        className="phone:size-11"
        press={() => copy(path, 'path')}
      />
    </p>
  );
}

function EpicTrack({ wait }: { wait: NonNullable<CardData['epicWait']> }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-xs leading-[1.3] font-normal text-muted-foreground">
      <span
        className="inline-flex min-w-0 items-center gap-[3px]"
        role="img"
        aria-label={`${wait.closed} of ${wait.total} children closed`}
      >
        {Array.from({ length: wait.total }, (_, at) => (
          <i key={at} className="h-1.5 w-3.5 rounded-[3px] bg-ready" />
        ))}
      </span>
      <span className="flex-none tabular-nums" aria-hidden="true">{`${wait.closed}/${wait.total} closed`}</span>
    </div>
  );
}

const NOTE = 'm-0 text-xs leading-[1.45] [overflow-wrap:anywhere]';

function StartLine({ number, launch }: { number: IssueKey; launch: Launch }) {
  const now = useScreen((state) => state.now);
  const isSlow = launch.phase === 'pending' && now - launch.at >= SLOW_START;
  useEffect(() => {
    if (isSlow) screen.announceStart(number);
  }, [isSlow, number]);
  return (
    <p className={cn(NOTE, 'text-card-foreground tabular-nums')} data-number={number} hidden={!isSlow}>
      {isSlow ? `${SLOW_START_TEXT} · ${age(new Date(launch.at).toISOString(), now, true)}` : null}
    </p>
  );
}

function StartNote({ card, failure, launch }: { card: CardData; failure?: string; launch?: Launch }) {
  if (failure !== undefined) return <p className={cn(NOTE, 'text-destructive')}>{`Last start failed: ${failure}`}</p>;
  if (card.state !== 'starts' || card.number === null || launch?.phase !== 'pending') return null;
  return <StartLine number={card.number} launch={launch} />;
}

// Base UI asks after the menu closed; a pick or a click may have moved the focus by then.
const finalFocus = (trigger: RefObject<HTMLElement | null>, key: string, column: RefObject<string | null>) => () => {
  if (screen.get().menu !== null) return false;
  const active = document.activeElement;
  if (active !== null && active !== document.body && !active.closest('[data-slot="dropdown-menu-content"]'))
    return false;
  return (
    reachable(
      (trigger.current?.isConnected ? trigger.current : null) ??
        document.querySelector<HTMLElement>(`#tp-board .card[data-key="${CSS.escape(key)}"]`),
    ) ??
    columnStop(column.current) ??
    true
  );
};

function CardMenu({
  card,
  cardKey,
  isOpen,
  trigger,
  column,
  children,
}: {
  card: CardData;
  cardKey: string;
  isOpen: boolean;
  trigger: RefObject<HTMLElement | null>;
  column: RefObject<string | null>;
  children: ReactNode;
}) {
  const close = () => screen.closeMenu(cardKey);
  return (
    <DropdownMenu open={isOpen} modal={false} onOpenChange={(open) => (open ? screen.openMenu(cardKey) : close())}>
      {children}
      <DropdownMenuContent
        anchor={trigger}
        aria-label={menuName(card, 'Actions of')}
        finalFocus={finalFocus(trigger, cardKey, column)}
      >
        <FirstFocus />
        <Entries list={() => menuOf(card, cardKey)} close={close} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export type CardProps = Readonly<{
  card: CardData;
  cardKey: string;
  column: Column;
  level: 'h2' | 'h3' | 'h4';
  isSelected: boolean;
  isUnread: boolean;
  isStop: boolean;
  isBelow?: boolean;
  menu: ScreenState['menu'];
  env: Env;
  isAside: boolean;
  isStopping: boolean;
  refusal?: string;
  failure?: string;
  launch?: Launch;
}>;

export const Card = memo(function Card({
  card,
  cardKey,
  column,
  level,
  isSelected,
  isUnread,
  isStop,
  isBelow,
  menu,
  env,
  refusal,
  failure,
  launch,
}: CardProps) {
  const node = useRef<HTMLElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const columnOf = useRef<string | null>(null);
  useEffect(() => {
    const col = node.current?.closest('.col');
    columnOf.current = col ? columnId(col) : null;
  });
  const actions = actionsOf(card);
  const main = actions.find((action) => action.isMain);
  const pendingId = useScreen(({ pressing }) =>
    card.failure
      ? actions.find(
          (action) => action !== main && (action.isBusy || (action.busy && pressing.has(pressId(card, action)))),
        )?.id
      : undefined,
  );
  const pending = actions.find((action) => action.id === pendingId);
  const isQuiet = column !== 'needs';
  const isWaiting = column === 'waiting';
  const text = card.title || `Issue #${card.number}`;
  const Heading = level;
  const { sign, note, step, hasAge } = cardFacts(card, { isGrouped: level === 'h4', isAutoOn: env.auto === 'on' });
  const facts = [
    ...(sign
      ? [{ key: 'state', content: <StateText sign={isWaiting ? { ...sign, tone: 'neutral' } : sign} note={note} /> }]
      : []),
    ...(step ? [{ key: 'step', content: <span>{step}</span> }] : []),
    { key: 'number', content: <span>{`#${card.number}`}</span> },
    ...(hasAge
      ? [
          {
            key: 'age',
            content: <Timed iso={card.since} isFine={Boolean(card.sessionId) && LIVE.has(card.state as string)} />,
          },
        ]
      : []),
  ];
  const path = pathOf(card);
  const sentence =
    card.actKind === 'land'
      ? LAND_BY_HAND
      : card.actKind === 'sentence' && !isWaiting && card.state !== 'held'
        ? card.act
        : null;
  const aside =
    card.state === 'set-aside' && card.path
      ? `The lane worktree has uncommitted changes: ${shortPath(card.path)}`
      : null;
  return (
    <CardMenu card={card} cardKey={cardKey} isOpen={menu !== null} trigger={more} column={columnOf}>
      <CardSurface
        inset="none"
        render={<article />}
        ref={node}
        className={cn(
          'card relative flex flex-none cursor-default flex-col gap-1.5 rounded-xl px-3.5 py-3 transition-[border-color,background-color] duration-150 ease-[ease] [box-shadow:var(--raise)] [&:hover]:bg-card-hover',
          isSelected ? 'border-muted-foreground' : '[&:hover]:border-border-strong',
        )}
        data-state={card.state ?? 'next'}
        data-key={cardKey}
        data-url={card.url ?? undefined}
        data-hidden={isBelow === undefined ? undefined : String(isBelow)}
        tabIndex={isStop ? 0 : -1}
        aria-labelledby={`t-${cardKey}`}
      >
        <div className="relative">
          {isUnread && <UnreadDot className="absolute top-[7px] -left-[11px] size-1.5 shadow-none" />}
          <Heading
            className="m-0 line-clamp-2 min-w-0 font-sans text-base leading-5 font-semibold tracking-[-0.012em] text-pretty text-foreground [overflow-wrap:anywhere] [&_a:hover]:underline [&_a:hover]:decoration-border-strong [&_a:hover]:underline-offset-3"
            id={`t-${cardKey}`}
            title={text}
          >
            <Link className="" url={card.url}>
              {text}
            </Link>
          </Heading>
        </div>
        {card.failure && (
          <>
            <p className="m-0 text-sm leading-[1.45] text-pretty text-card-foreground" title={card.failure.detail}>
              {card.failure.summary}
            </p>
            <p
              className="m-0 flex items-center gap-1.5 text-xs leading-[1.45] text-card-foreground empty:hidden [&_.icon]:size-[13px]"
              role="status"
            >
              {pending ? (
                <>
                  <Icon name={pending.icon} />
                  <span>{pending.busy ?? pending.label}</span>
                </>
              ) : (
                card.failure.retry && (
                  <>
                    <Icon name="clock" />
                    <span>
                      {retryLead(card.failure.retry)}
                      <time dateTime={new Date(card.failure.retry.at).toISOString()}>
                        {clockAt(card.failure.retry.at)}
                      </time>
                    </span>
                  </>
                )
              )}
            </p>
          </>
        )}
        {card.epicWait && (
          <>
            <EpicTrack wait={card.epicWait} />
            <p className="m-0 text-xs leading-[1.45] text-pretty text-card-foreground [overflow-wrap:anywhere]">
              <span className="font-semibold text-foreground">Waits for its acceptance.</span>{' '}
              {capital(/[.!?]$/.test(card.epicWait.why) ? card.epicWait.why : `${card.epicWait.why}.`)}
            </p>
          </>
        )}
        <StartNote card={card} failure={failure} launch={launch} />
        <PrChips pr={card.pr} />
        {path && <PathLine path={path} />}
        {sentence && (
          <p className="m-0 text-sm leading-[1.45] text-pretty text-card-foreground [overflow-wrap:anywhere]">
            {sentence}
          </p>
        )}
        {card.warning && <p className={WARNING}>{card.warning}</p>}
        {aside && <p className={WARNING}>{aside}</p>}
        {refusal && <p className={WARNING}>{refusal}</p>}
        {card.state === 'held' && <HeldPanel card={card} />}
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
          <MetaLine parts={facts} className="flex-[1_1_112px]" />
          <span className="ml-auto inline-flex max-w-full flex-none flex-wrap items-center justify-end gap-1">
            {main && <ActionButton card={card} key={main.id} action={main} isQuiet={isQuiet} className="phone:h-11" />}
            <DropdownMenuTrigger
              ref={more}
              className={buttonVariants({ variant: 'icon', size: 'icon', className: 'phone:size-11' })}
              aria-label="More actions (m)"
              title="More actions (m)"
            >
              <Icon name="dots" />
            </DropdownMenuTrigger>
          </span>
        </div>
      </CardSurface>
    </CardMenu>
  );
});
