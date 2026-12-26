import { cn } from 'cn';
import { Fragment, memo, type ReactNode, type RefObject, useEffect, useRef } from 'react';
import type { Registry } from '../../../lib/host/names.ts';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { RowSource, StartPair } from '../../../lib/workflow/effort.ts';
import type { Action, Board, Card as CardData, Column, MenuEntry } from '../../types.ts';
import { age, clockAt, LIVE, laneTrack, retryLead, shortPath, startName } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { dedupe, ProtoBody } from '../proto/card.tsx';
import { useV } from '../proto/v.ts';
import { buttonVariants } from '../ui/button.tsx';
import { Card as CardSurface } from '../ui/card.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../ui/dropdown-menu.tsx';
import { Entries, FirstFocus } from '../ui/menu-entries.tsx';
import { capital, copy } from '../ui.ts';
import { actionsOf, copyWhat, isFailureAction, menuName, menuOf, runEntries } from './actions.ts';
import { type Launch, SLOW_START, SLOW_START_TEXT } from './cards.ts';
import { HeldPanel } from './held.tsx';
import { columnId, columnStop, reachable } from './keys.ts';
import { ActionButton, GateLabel, IconButton, Link, Mark, Num, PrChips, StateLabel, Timed, WARNING } from './parts.tsx';
import { type MenuKind, type ScreenState, screen, useScreen } from './state.ts';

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

export function UnreadDot({ className }: { className?: string }) {
  return (
    <i
      className={cn(
        'size-[7px] flex-none rounded-[50%] bg-foreground shadow-[0_0_0_3px_color-mix(in_srgb,var(--fg)_14%,transparent)]',
        className,
      )}
      title="Changed since you last looked"
    >
      <span className="sr-only">Changed since you last looked</span>
    </i>
  );
}

const SEG_NOW: Record<string, string> = {
  works:
    'relative overflow-hidden [box-shadow:none] before:absolute before:inset-y-0 before:left-0 before:w-[600%] before:animate-slide before:content-[""] before:[background:linear-gradient(90deg,var(--working)_30%,color-mix(in_srgb,var(--working)_75%,var(--card))_50%,var(--working)_70%)_0_0/50%_100%]',
  waits: 'bg-needs [box-shadow:none]',
  blocked: 'bg-needs [box-shadow:none]',
  'no-progress': 'bg-destructive [box-shadow:none]',
  failed: 'bg-destructive [box-shadow:none]',
  'dirty-tree': 'bg-caution [box-shadow:none]',
  starts: 'bg-transparent [box-shadow:inset_0_0_0_1.5px_var(--working)]',
};

const segOf = (state: string, cardState: string | null) =>
  state === 'done'
    ? 'w-3.5 bg-muted-foreground [box-shadow:none] @max-[339px]:w-2'
    : state === 'now'
      ? `w-5 @max-[339px]:w-2 ${SEG_NOW[cardState ?? ''] ?? 'bg-foreground [box-shadow:none]'}`
      : 'w-3.5 bg-transparent [box-shadow:inset_0_0_0_1px_var(--fg3)] @max-[339px]:w-2';

function Track({ card, flow, isMuted }: { card: CardData; flow: Board['flow']; isMuted: boolean }) {
  const steps = laneTrack(card, flow);
  if (!steps) return null;
  const at = steps.findIndex((step) => step.state === 'now');
  return (
    <span
      className="ml-auto inline-flex flex-none items-center gap-[3px] @max-[219px]:hidden"
      data-track=""
      role="img"
      aria-label={`Step ${at + 1} of ${steps.length}: ${steps[at]?.name}`}
      title={steps
        .map((step) => (step.state === 'next' ? step.name : `${step.name} (${step.state === 'now' ? 'now' : 'done'})`))
        .join(' · ')}
    >
      {steps.map((step) => (
        <i key={step.name} className={`h-1.5 rounded-[3px] ${segOf(step.state, isMuted ? null : card.state)}`} />
      ))}
    </span>
  );
}

function StartLabel({ pair }: { pair: StartPair<RowSource> }) {
  const name = startName(pair);
  return (
    <span
      className="inline-flex cursor-help items-center gap-1.5 font-mono text-xs leading-4 font-normal whitespace-nowrap text-muted-foreground"
      title={name}
      role="img"
      aria-label={name}
    >
      {(['model', 'level'] as const).map((part) => (
        <span
          key={part}
          className="inline-flex items-center gap-[3px] [&_svg.icon]:size-[9px]"
          data-part={part}
          data-source={pair.source[part]}
        >
          {pair.source[part] === 'pinned' && <Icon name="pin" />}
          <span>{pair[part]}</span>
        </span>
      ))}
    </span>
  );
}

const ACT =
  'm-0 rounded-lg border border-[color-mix(in_srgb,var(--needs-tint)_22%,transparent)] bg-[color-mix(in_srgb,var(--needs-tint)_7%,transparent)] px-2.5 py-2 text-xs leading-[1.45] text-card-foreground [overflow-wrap:anywhere]';

function ActLine({ card }: { card: CardData }) {
  const what = copyWhat(card);
  const act = card.act as string;
  if (!what) return <p className={ACT}>{card.act}</p>;
  return (
    <p className={cn(ACT, 'flex items-center gap-1.5 border-border bg-secondary py-[3px] pr-[3px] pl-2.5')}>
      <code
        className="min-w-0 flex-1 font-mono text-xs leading-normal font-normal text-foreground [overflow-wrap:normal]"
        title={act}
      >
        {shortPath(act)
          .split('/')
          .map((part, index) => (
            <Fragment key={index}>{index ? [<wbr key="w" />, `/${part}`] : part}</Fragment>
          ))}
      </code>
      <IconButton
        name="copy"
        label={`Copy the ${what}`}
        title={`Copy the ${what} (c)`}
        className="phone:size-11"
        press={() => copy(act, what)}
      />
    </p>
  );
}

function EpicTrack({ wait }: { wait: NonNullable<CardData['epicWait']> }) {
  return (
    <div className="flex min-w-0 items-center gap-2 font-mono text-xs leading-[1.3] font-normal text-muted-foreground">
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
    <p className={cn(NOTE, 'text-card-foreground')} data-number={number} hidden={!isSlow}>
      {isSlow ? `${SLOW_START_TEXT} · ${age(new Date(launch.at).toISOString(), now, true)}` : null}
    </p>
  );
}

function StartNote({ card, failure, launch }: { card: CardData; failure?: string; launch?: Launch }) {
  if (failure !== undefined) return <p className={cn(NOTE, 'text-destructive')}>{`Last start failed: ${failure}`}</p>;
  if (card.state !== 'starts' || card.number === null || launch?.phase !== 'pending') return null;
  return <StartLine number={card.number} launch={launch} />;
}

function AsideChip({ action }: { action: Action }) {
  const isOpen = action.isBusy;
  return (
    <button
      type="button"
      className={cn(
        'group/chip inline-flex [&_.icon]:size-[13px] h-[26px] min-w-[26px] shrink-0 cursor-pointer items-center gap-0 py-0 rounded-[7px] border border-transparent bg-transparent px-1.5 text-xs font-medium text-muted-foreground transition-[background,border-color,color,gap] duration-150 ease-[ease] group-focus-within/card:text-card-foreground group-[:hover]/card:text-card-foreground focus-visible:gap-[5px] focus-visible:border-border focus-visible:bg-accent focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-ring no-hover:gap-[5px] phone:relative phone:before:absolute phone:before:top-1/2 phone:before:left-1/2 phone:before:h-[max(100%,44px)] phone:before:w-[max(100%,44px)] phone:before:content-[""] phone:before:[transform:translate(-50%,-50%)]',
        !action.isDisabled &&
          '[&:hover]:gap-[5px] [&:hover]:border-border [&:hover]:bg-accent [&:hover]:text-foreground',
        action.isDisabled && 'cursor-not-allowed opacity-[0.42]',
        isOpen && 'cursor-not-allowed gap-[5px] opacity-70',
      )}
      title={action.title}
      aria-label={action.name}
      aria-disabled={action.isDisabled ? 'true' : undefined}
      aria-busy={action.isBusy ? 'true' : undefined}
      onClick={() => void action.run?.()}
    >
      <Icon name={action.icon} />
      <span
        className={cn(
          'max-w-0 overflow-hidden whitespace-nowrap transition-[max-width] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-focus-visible/chip:max-w-[80px] no-hover:max-w-[80px]',
          !action.isDisabled && 'group-[:hover]/chip:max-w-[80px]',
          isOpen &&
            'max-w-[100px] group-focus-visible/chip:max-w-[100px] group-[:hover]/chip:max-w-[100px] no-hover:max-w-[100px]',
        )}
      >
        {action.label}
      </span>
    </button>
  );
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
  kind,
  card,
  cardKey,
  menu,
  anchor,
  trigger,
  column,
  list,
  children,
}: {
  kind: MenuKind;
  card: CardData;
  cardKey: string;
  menu: MenuKind | null;
  anchor: RefObject<HTMLElement | null>;
  trigger: RefObject<HTMLElement | null>;
  column: RefObject<string | null>;
  list: () => (MenuEntry | 'rule')[];
  children?: ReactNode;
}) {
  const close = () => screen.closeMenu(cardKey, kind);
  return (
    <DropdownMenu
      open={menu === kind}
      modal={false}
      onOpenChange={(isOpen) => (isOpen ? screen.openMenu(cardKey, kind) : close())}
    >
      {children}
      <DropdownMenuContent
        anchor={anchor}
        aria-label={menuName(card, kind === 'actions' ? 'Actions of' : 'Run options of')}
        finalFocus={finalFocus(trigger, cardKey, column)}
      >
        <FirstFocus />
        <Entries list={list} close={close} />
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

const META = 'font-mono text-xs leading-4 font-normal text-muted-foreground';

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
  const runWith = useRef<HTMLButtonElement>(null);
  const columnOf = useRef<string | null>(null);
  useEffect(() => {
    const col = node.current?.closest('.col');
    columnOf.current = col ? columnId(col) : null;
  });
  const actions = actionsOf(card);
  const failureActions = actions.filter(isFailureAction);
  const [main] = actions.filter((action) => !isFailureAction(action));
  const isQuiet = column !== 'needs';
  const isWaiting = column === 'waiting';
  const text = card.title || `Issue #${card.number}`;
  const Heading = level;
  const runs = runEntries(card);
  const hasTrigger = menu !== null && (menu.kind === 'run' ? runs.length > 0 : true);
  const open = hasTrigger ? menu.kind : null;
  useEffect(() => {
    if (menu !== null && !hasTrigger) screen.closeMenu(cardKey, menu.kind);
  });
  const runMenu =
    runs.length === 0 ? null : (
      <CardMenu
        kind="run"
        card={card}
        cardKey={cardKey}
        menu={open}
        anchor={runWith}
        trigger={runWith}
        column={columnOf}
        list={() => runEntries(card)}
      >
        <DropdownMenuTrigger
          ref={runWith}
          className={buttonVariants({
            variant: 'icon',
            size: 'icon',
            className: '[&_.i-chevron]:[transform:rotate(90deg)] phone:h-11 phone:min-w-11',
          })}
          aria-label={runs.includes('rule') ? 'Run with another agent or at another level' : 'Run with another agent'}
          title={runs.includes('rule') ? 'Run with another agent or at another level' : 'Run with another agent'}
        >
          <Icon name="chevron" />
        </DropdownMenuTrigger>
      </CardMenu>
    );
  const aside =
    card.state === 'set-aside' && card.path
      ? `The lane worktree has uncommitted changes: ${shortPath(card.path)}`
      : null;
  const headAct = actions.find((action) => action.id === 'aside' || action.id === 'stop');
  const chipAct = headAct === main ? undefined : headAct;
  const buttons = [...failureActions, ...(main ? [main] : [])];
  const diff = card.state === 'works' && card.diff;
  const v = useV();
  const dots = (
    <DropdownMenuTrigger
      ref={more}
      className={buttonVariants({ variant: 'icon', size: 'icon', className: 'phone:size-11' })}
      aria-label="More actions (m)"
      title="More actions (m)"
    >
      <Icon name="dots" />
    </DropdownMenuTrigger>
  );
  return (
    <CardMenu
      kind="actions"
      card={card}
      cardKey={cardKey}
      menu={open}
      anchor={more}
      trigger={more}
      column={columnOf}
      list={() => menuOf(card, cardKey)}
    >
      <CardSurface
        inset="none"
        render={<article />}
        ref={node}
        className={cn(
          'card @container relative flex flex-none cursor-default flex-col gap-2 rounded-xl px-3.5 py-3 transition-[border-color,background-color] duration-150 ease-[ease] [box-shadow:var(--raise)] [&:hover]:bg-card-hover',
          isSelected ? 'border-muted-foreground' : '[&:hover]:border-border-strong',
          v !== 0 && 'group/card',
          v === 1 && 'gap-1.5',
          v === 2 &&
            'gap-0.5 rounded-none border-0 border-b border-border bg-transparent px-3 py-2.5 [box-shadow:none]',
          v === 2 && isSelected && 'bg-accent',
        )}
        data-state={card.state ?? 'next'}
        data-key={cardKey}
        data-url={card.url ?? undefined}
        data-hidden={isBelow === undefined ? undefined : String(isBelow)}
        tabIndex={isStop ? 0 : -1}
        aria-labelledby={`t-${cardKey}`}
      >
        {v !== 0 ? (
          <ProtoBody
            v={v}
            card={card}
            cardKey={cardKey}
            column={column}
            Heading={level}
            env={env}
            isUnread={isUnread}
            track={<Track card={card} flow={env.flow} isMuted={isWaiting} />}
            buttons={dedupe(buttons, card)}
            more={dots}
            refusal={refusal}
            startNote={<StartNote card={card} failure={failure} launch={launch} />}
          />
        ) : (
          <>
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-5 min-w-0 flex-1 flex-wrap items-center gap-x-2.5 overflow-hidden">
                <StateLabel card={card} isMuted={isWaiting} />
                {card.state && card.step && (
                  <span className={cn(META, 'h-5 content-center whitespace-nowrap')}>{card.step}</span>
                )}
                {!card.state && card.gate === 'auto' && <GateLabel mode={env.auto} />}
              </div>
              <Track card={card} flow={env.flow} isMuted={isWaiting} />
            </div>
            <div className="flex items-start gap-2">
              {isUnread && <UnreadDot className="mt-[7px]" />}
              <Heading
                className="m-0 line-clamp-2 min-w-0 flex-1 font-sans text-base leading-5 font-semibold tracking-[-0.012em] text-pretty text-foreground [overflow-wrap:anywhere] [&_a:hover]:underline [&_a:hover]:decoration-border-strong [&_a:hover]:underline-offset-3"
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
                <p
                  className="m-0 flex min-w-0 text-xs leading-[1.45] text-card-foreground"
                  title={`${card.failure.label} · ${card.failure.detail}`}
                >
                  <span className="flex-none font-semibold text-destructive">{card.failure.label}</span>
                  <span className="flex-none whitespace-pre text-muted-foreground"> · </span>
                  <span className="min-w-0 truncate">{card.failure.detail}</span>
                </p>
                <p
                  className="m-0 flex items-center gap-1.5 text-xs leading-[1.45] text-card-foreground empty:hidden [&_.icon]:size-[13px]"
                  role="status"
                >
                  {card.failure.retry && (
                    <>
                      <Icon name="clock" />
                      <span>
                        {retryLead(card.failure.retry)}
                        <time dateTime={new Date(card.failure.retry.at).toISOString()}>
                          {clockAt(card.failure.retry.at)}
                        </time>
                      </span>
                    </>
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
            {card.act && card.state !== 'no-progress' && <ActLine card={card} />}
            {card.warning && <p className={WARNING}>{card.warning}</p>}
            {aside && <p className={WARNING}>{aside}</p>}
            {refusal && <p className={WARNING}>{refusal}</p>}
            {card.state === 'held' && <HeldPanel card={card} />}
            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <div
                className={cn(
                  'flex h-5 min-w-0 flex-[1_1_112px] flex-wrap items-center gap-x-2.5 overflow-hidden',
                  !card.state && card.effort && 'flex-[1_1_max-content]',
                )}
              >
                <Mark card={card} registry={env.registry} />
                <Num url={card.url}>{`#${card.number}`}</Num>
                {!card.state && card.effort && <StartLabel pair={card.effort} />}
                {card.state !== 'starts' && (
                  <Timed
                    iso={card.since}
                    isFine={Boolean(card.sessionId) && LIVE.has(card.state as string)}
                    className={cn(META, 'whitespace-nowrap normal-nums')}
                  />
                )}
                {diff && (
                  <span
                    className={cn(META, 'whitespace-nowrap tabular-nums')}
                    title={`${diff.files} ${diff.files === 1 ? 'file' : 'files'} changed since the branch left its base`}
                  >
                    <i className="text-card-foreground not-italic">{`+${diff.added}`}</i>
                    {` −${diff.removed}`}
                  </span>
                )}
              </div>
              <span className="ml-auto inline-flex max-w-full flex-none flex-wrap items-center justify-end gap-1">
                {buttons.map((action, at) => (
                  <ActionButton
                    card={card}
                    key={action.id}
                    action={action}
                    isQuiet={isQuiet || at > 0}
                    className="phone:h-11"
                  />
                ))}
                {runMenu}
                {chipAct && <AsideChip action={chipAct} />}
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
          </>
        )}
      </CardSurface>
    </CardMenu>
  );
});
