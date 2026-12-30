import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { Fragment, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import type { Registry } from '../../../lib/host/names.ts';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { RowSource, StartPair } from '../../../lib/workflow/effort.ts';
import { commandHost, landCommand } from '../../commands.ts';
import { cardFacts, stepsForYou } from '../../facts.ts';
import { withoutIntent } from '../../heading.ts';
import { cardSign } from '../../tones.ts';
import type { Board, Card, CardFailure, HistoryRow } from '../../types.ts';
import {
  agentOf,
  clock,
  clockAt,
  diffText,
  failedRead,
  keyOf,
  LIVE,
  laneTrack,
  prFacts,
  readingOf,
  retryLead,
  shortPath,
} from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { handleRow, openRow, useInboxPlace } from '../inbox/rows.ts';
import { issueKey, readIssue } from '../query.ts';
import type { Opener } from '../shell.ts';
import { useShellStore } from '../store.ts';
import { IssueTimeline } from '../timeline/issue.tsx';
import { Badge } from '../ui/badge.tsx';
import { Button, buttonVariants } from '../ui/button.tsx';
import { TITLE_TRACKING } from '../ui/card.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../ui/dropdown-menu.tsx';
import { Entries, FirstFocus } from '../ui/menu-entries.tsx';
import { Separator } from '../ui/separator.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs.tsx';
import { capital, copy, safeUrl } from '../ui.ts';
import { detailActions, onTracker, pathOf, runEntries } from './actions.ts';
import { Command } from './command.tsx';
import { Conversation } from './conversation.tsx';
import { IssueState, MetaLine, StateText } from './meta.tsx';
import {
  ActionButton,
  CommitLink,
  FoldChevron,
  IconButton,
  Mark,
  Num,
  PrChips,
  SectionLabel,
  Timed,
  useKeptFocus,
  Value,
  WARNING,
} from './parts.tsx';
import { StepBar } from './row.tsx';
import { closeDetails, numberOf, screen, setDetailsTab, useScreen } from './state.ts';

const MONO_ASIDE = 'text-xs leading-none font-normal tabular-nums';
function Section({ title, aside = null, children }: { title: string; aside?: string | null; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <SectionLabel level="h3" className="flex items-center gap-2">
        {title}
        {aside && <span className={cn(MONO_ASIDE, 'ml-auto text-muted-foreground')}>{aside}</span>}
      </SectionLabel>
      {children}
    </section>
  );
}

const TEXT = 'm-0 text-sm text-card-foreground [overflow-wrap:anywhere]';

function Failure({ failure }: { failure: CardFailure }) {
  return (
    <>
      <Section title="Cause">
        <p className={cn(TEXT, 'text-foreground')}>{failure.label}</p>
      </Section>
      <Section title="What happened">
        <p className="m-0 max-h-48 max-w-[80ch] overflow-y-auto rounded-lg border border-border bg-secondary px-2.5 py-2 text-xs leading-[1.5] text-card-foreground [overflow-wrap:anywhere] whitespace-pre-wrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
          {failure.detail}
        </p>
      </Section>
      {failure.fix && (
        <Section title="How to fix">
          <p className={TEXT}>{failure.fix}</p>
        </Section>
      )}
      {failure.retry && (
        <Section title="Next retry">
          <p className={TEXT}>
            {retryLead(failure.retry)}
            <time dateTime={new Date(failure.retry.at).toISOString()}>{clockAt(failure.retry.at)}</time>
          </p>
        </Section>
      )}
    </>
  );
}

function Ask({ card, registry, children }: { card: Card; registry: Registry; children?: ReactNode }) {
  const name = agentOf(card, registry)?.name;
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[color-mix(in_srgb,var(--needs-tint)_34%,transparent)] bg-[color-mix(in_srgb,var(--needs-tint)_6%,var(--card))] px-3.5 py-3">
      <p className={TEXT}>
        {card.waitFor === 'dialog'
          ? `${name ?? 'The agent'} waits for your answer. Go opens its terminal pane.`
          : `The turn of ${name ?? 'the agent'} ended. Go opens its terminal pane.`}
      </p>
      {children}
    </div>
  );
}

type Control = { open: boolean; setOpen: (open: boolean) => void };

function Terminal({
  lines,
  what,
  control,
}: {
  lines: readonly string[];
  what: 'the last terminal lines' | 'what it asks';
  control: Control;
}) {
  return (
    <Collapsible open={control.open} onOpenChange={control.setOpen} className="flex flex-col items-start">
      <CollapsibleTrigger data-control="lines" render={<Button variant="quiet" size="action" className="-ml-3" />}>
        <FoldChevron isOpen={control.open} />
        {`${control.open ? 'Hide' : 'Show'} ${what}`}
      </CollapsibleTrigger>
      <CollapsibleContent className="h-(--collapsible-panel-height) w-full overflow-hidden motion-safe:transition-[height] motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.2,0.8,0.2,1)] data-starting-style:h-0 data-ending-style:h-0 motion-safe:data-ending-style:duration-150">
        <pre className="m-0 mt-2 rounded-lg border border-border bg-secondary px-3 py-2.5 font-mono text-xs leading-[1.55] font-normal [overflow-wrap:anywhere] whitespace-pre-wrap text-foreground">
          {lines.join('\n')}
        </pre>
      </CollapsibleContent>
    </Collapsible>
  );
}

type Fact = [string, string, [string, string]?];

function Facts({ rows }: { rows: (Fact | null | false | '' | undefined)[] }) {
  const shown = rows.filter((row): row is Fact => Boolean(row));
  if (!shown.length) return null;
  return (
    <dl className="m-0 grid grid-cols-[96px_minmax(0,1fr)_auto] items-start gap-x-2.5 gap-y-0.5 [&>dt]:py-1.5">
      {shown.map(([term, value, copyable]) => (
        <Fragment key={term}>
          <Value name={term} className="m-0 min-w-0 py-1.5 [overflow-wrap:anywhere] whitespace-normal">
            {value}
          </Value>
          {copyable ? (
            <IconButton
              name="copy"
              label={`Copy the ${copyable[1]}`}
              press={() => copy(copyable[0], copyable[1])}
              className="mt-1 [&_.icon]:size-[13px]"
            />
          ) : (
            <span />
          )}
        </Fragment>
      ))}
    </dl>
  );
}
const whyOf = (pair: StartPair<RowSource>) => {
  const pinned = (['model', 'level'] as const).filter((part) => pair.source[part] === 'pinned');
  const pin = pinned.length
    ? `The config pins ${pinned.length === 2 ? 'the model and the level' : `the ${pinned[0]}`} of this step.`
    : '';
  const decision = pair.decision
    ? pair.decision.reason || 'No reason given.'
    : pin
      ? ''
      : 'No decision on the issue; the default applies.';
  return [decision, pin].filter(Boolean).join(' ');
};

type Parts = Readonly<{
  number: IssueKey | null;
  head: ReactNode;
  open: ReactNode;
  title: ReactNode;
  status: ReactNode;
}>;

function cardParts(card: Card, isWaiting: boolean, control: Control): Parts {
  const board = screen.read() as Board;
  const { flow, registry, daemon } = board;
  const { state, effort, diff, rowHold } = card;
  const asks = state === 'waits' && (card.number !== null || card.waitFor === 'dialog');
  const isMuted = isWaiting || (state === 'waits' && !asks);
  const isSession = Boolean(card.sessionId);
  const path = pathOf(card);
  const track = laneTrack(card, flow);
  const waitLines = daemon.auto === 'on' ? stepsForYou(card, flow).map((step) => `${step} waits for your Run.`) : [];
  const { sign, note, step, hasAge } = cardFacts(card, { isGrouped: false, isAutoOn: daemon.auto === 'on' });
  const line = [
    ...(sign
      ? [
          {
            key: 'state',
            content: <StateText sign={isMuted ? { ...sign, tone: 'neutral' } : sign} note={note} isWhole />,
          },
        ]
      : []),
    ...(step && !track ? [{ key: 'step', content: <span>{step}</span> }] : []),
    ...(hasAge
      ? [{ key: 'age', content: <Timed iso={card.since} isFine={isSession && LIVE.has(state as string)} /> }]
      : []),
  ];
  const facts: (Fact | null | false | '' | undefined)[] = [
    card.type && ['Lane', card.type],
    isSession && ['Agent', agentOf(card, registry)?.name ?? 'unknown'],
    isSession && diff && ['Changes', `${diff.files} ${diff.files === 1 ? 'file' : 'files'}, ${diffText(diff)}`],
    isSession && card.cwd && ['Folder', card.cwd, [card.cwd, 'folder']],
    path && ['Worktree', shortPath(path), [path, 'path']],
    card.epicWait && ['Why', capital(card.epicWait.why)],
    rowHold?.open.length
      ? ['Waits for', rowHold.open.map((blocker) => blocker.ref).join(', ')]
      : rowHold?.closed.length
        ? ['Blockers closed', rowHold.closed.map((blocker) => blocker.ref).join(', ')]
        : null,
    !isSession && effort && ['Starts with', `${effort.model}, ${effort.level} effort`],
    !isSession && effort && ['Why', whyOf(effort)],
  ];
  const inAsk = asks && card.waitFor === 'dialog';
  const status = (
    <>
      {card.failure && <Failure failure={card.failure} />}
      {asks && (
        <Ask card={card} registry={registry}>
          {inAsk && isSession && card.screen?.length ? (
            <Terminal lines={card.screen} what="what it asks" control={control} />
          ) : null}
        </Ask>
      )}
      {card.actKind === 'land' && card.number !== null && (
        <Command command={landCommand(commandHost(board), card.number, 'trunk')} />
      )}
      {card.actKind === 'undefer' && (
        <p className={TEXT}>You deferred this issue. No step starts until you bring it back.</p>
      )}
      {card.actKind === 'sentence' && <p className={TEXT}>{card.act}</p>}
      {rowHold?.reason && capital(rowHold.reason) !== sign?.word && <p className={TEXT}>{rowHold.reason}</p>}
      {prFacts(card.pr).length > 0 && <PrChips pr={card.pr} />}
      {track && (
        <div>
          <StepBar steps={track} tone={cardSign(card, isMuted).tone} />
          {waitLines.length > 0 && <p className="mt-2 mb-0 text-xs text-muted-foreground">{waitLines.join(' ')}</p>}
        </div>
      )}
      <Facts rows={facts} />
      {isSession && card.screen?.length && !inAsk ? (
        <Terminal lines={card.screen} what="the last terminal lines" control={control} />
      ) : null}
    </>
  );
  return {
    number: card.number,
    head: (
      <>
        {isSession && <Mark card={card} registry={registry} identifiedByText />}
        {card.number === null ? (
          <span className="font-sans whitespace-nowrap text-muted-foreground tabular-nums">human session</span>
        ) : (
          <Num url={card.url}>{`#${card.number}`}</Num>
        )}
      </>
    ),
    open: <OpenLink url={safeUrl(card.url)} shortcut />,
    title: (
      <>
        <Title>{card.title || (card.number === null ? 'A session' : `Issue #${card.number}`)}</Title>
        <MetaLine parts={line} className="mt-2.5 block" />
        {card.warning && <p className={WARNING}>{card.warning}</p>}
      </>
    ),
    status,
  };
}

function Place({ number }: { number: IssueKey | null }) {
  const place = useInboxPlace(number);
  if (!place) return null;
  const { next, at, count } = place;
  return (
    <Button
      variant="quiet"
      className="tabular-nums phone:min-h-11 [&_.icon]:size-3.5"
      aria-disabled={!next}
      title={next ? 'Open the next one on Home' : 'The last one on Home'}
      onClick={() => next && openRow(next.number)}
    >
      {`${at} of ${count} on Home`}
      {next && <Icon name="chevron" />}
    </Button>
  );
}

function RunOptions({ card }: { card: Card }) {
  const [isOpen, setOpen] = useState(false);
  const name = `Run options of #${card.number}`;
  return (
    <DropdownMenu modal={false} open={isOpen} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        className={buttonVariants({
          variant: 'icon',
          size: 'icon',
          className: '[&_.i-chevron]:[transform:rotate(90deg)] phone:size-11',
        })}
        aria-label={name}
        title={name}
      >
        <Icon name="chevron" />
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label={name}>
        <FirstFocus />
        <Entries list={() => runEntries(card)} close={() => setOpen(false)} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ActionRow({ number, card }: { number: IssueKey | null; card: Card | null }) {
  const place = useInboxPlace(number);
  const actions = card ? detailActions(card) : [];
  const hasRuns = card !== null && runEntries(card).length > 0;
  if (!actions.length && !place) return null;
  return (
    <div data-slot="actions" className="flex flex-wrap items-center gap-2">
      {card &&
        actions.map((action) => (
          <Fragment key={action.id}>
            <ActionButton card={card} action={action} isQuiet={!action.isMain} className="phone:min-h-11" />
            {hasRuns && (action.id === 'run' || action.id === 'blocked') && <RunOptions card={card} />}
          </Fragment>
        ))}
      {place && (
        <Button
          variant="quiet"
          size="action"
          className="ml-auto phone:min-h-11"
          title={place.next ? 'Mark it as handled and open the next one on Home' : 'Mark it as handled'}
          onClick={(event) => {
            if (!place.next && document.activeElement === event.currentTarget)
              document.getElementById('details-close')?.focus();
            handleRow(place.row);
            if (place.next) openRow(place.next.number);
          }}
        >
          <Icon name="check" />
          {place.next ? 'Done, next' : 'Done'}
        </Button>
      )}
    </div>
  );
}

const Title = ({ children }: { children: ReactNode }) => (
  <h2
    tabIndex={-1}
    className={cn('m-0 text-lg font-semibold text-pretty text-foreground [overflow-wrap:anywhere]', TITLE_TRACKING)}
    id="panel-title"
  >
    {children}
  </h2>
);

const useIssue = (number: IssueKey) =>
  useQuery({
    queryKey: issueKey(number, screen.read()?.revisions[number] ?? null),
    queryFn: readIssue,
    placeholderData: keepPreviousData,
  });

function IssueTitle({ number }: { number: IssueKey }) {
  const { data, error } = useIssue(number);
  const status = error?.cause;
  useEffect(() => {
    if (status === 404 || status === 400) closeDetails(false);
  }, [status]);
  return (
    <>
      <Title>{data?.title ? withoutIntent(data.title) : `Issue #${number}`}</Title>
      {data && (
        <div className="mt-2.5 flex">
          <IssueState state={data.state} />
        </div>
      )}
    </>
  );
}

function IssueStatus({ number }: { number: IssueKey }) {
  const { data, error } = useIssue(number);
  const failure = error && (
    <p className={WARNING} role="status">
      {failedRead('issue', error.message, data ? true : undefined)}
    </p>
  );
  if (!data) return failure || <p className="m-0 text-sm text-muted-foreground">{readingOf('issue')}</p>;
  return (
    <>
      {failure}
      <p className={TEXT}>
        {data.state === 'open'
          ? 'This issue has no card on the board. No run belongs to it.'
          : 'This issue is closed. No run belongs to it.'}
      </p>
    </>
  );
}

function OpenLink({ url, shortcut }: { url: string | null; shortcut: boolean }) {
  const on = onTracker();
  return url ? (
    <a
      data-slot="button"
      className={buttonVariants({ variant: 'icon', size: 'icon', className: 'phone:size-11' })}
      href={url}
      target="_blank"
      rel="noreferrer"
      title={`Open the issue${on}${shortcut ? ' (o)' : ''}`}
      aria-label={`Open the issue${on}`}
    >
      <Icon name="open" />
    </a>
  ) : null;
}

const IssueOpen = ({ number }: { number: IssueKey }) => (
  <OpenLink url={safeUrl(useIssue(number).data?.url)} shortcut={false} />
);

const closedParts = (source: Exclude<Source, { kind: 'card' }>): Parts =>
  source.kind === 'landed'
    ? {
        number: source.entry.number,
        head: <Num url={source.entry.url}>{`#${source.entry.number}`}</Num>,
        open: <OpenLink url={safeUrl(source.entry.url)} shortcut={false} />,
        title: (
          <>
            <Title>{source.entry.title}</Title>
            <p className="mt-2.5 mb-0 text-sm text-muted-foreground">
              {`Landed on ${source.trunk} in `}
              <CommitLink sha={source.entry.sha} url={source.entry.commitUrl} />
              {`, ${clock(source.entry.committedAt, true)}`}
            </p>
          </>
        ),
        status: <p className={TEXT}>This issue is closed. No run belongs to it.</p>,
      }
    : {
        number: source.number,
        head: <Num url={null}>{`#${source.number}`}</Num>,
        open: <IssueOpen number={source.number} />,
        title: <IssueTitle number={source.number} />,
        status: <IssueStatus number={source.number} />,
      };

function Details({ source }: { source: Source }) {
  const [linesOpen, setLinesOpen] = useState(false);
  const control = { open: linesOpen, setOpen: setLinesOpen };
  const { number, head, open, title, status } =
    source.kind === 'card' ? cardParts(source.card, source.isWaiting, control) : closedParts(source);
  const tab = useShellStore((shell) => shell.shell.detailsTab);
  const revision = number === null ? null : (screen.read()?.revisions[number] ?? null);
  const [counted, setCounted] = useState<Readonly<{ revision: string | null; comments: number }> | null>(null);
  const onCount = useCallback((comments: number) => setCounted({ revision, comments }), [revision]);
  const comments =
    counted?.revision === revision ? counted.comments : source.kind === 'card' ? source.card.comments : null;
  return (
    <>
      <div className="relative flex min-h-12 flex-none items-center gap-1 pr-2.5 pb-px pl-4 phone:min-h-14">
        <div className="-my-1 -ml-1 flex min-w-0 flex-1 items-center gap-2 overflow-hidden py-1 pl-1 text-xs leading-none font-normal whitespace-nowrap text-muted-foreground phone:[&_a]:inline-flex phone:[&_a]:min-h-11 phone:[&_a]:items-center">
          {head}
        </div>
        <Place number={number} />
        {open}
        <IconButton
          id="details-close"
          name="close"
          label="Close the details (Esc)"
          press={() => closeDetails(true)}
          className="phone:size-11"
        />
        <Separator className="absolute inset-x-0 bottom-0" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-[22px] phone:scroll-pb-[calc(var(--dock)+8px)]">
        <div>{title}</div>
        <ActionRow number={number} card={source.kind === 'card' ? source.card : null} />
        {number === null ? (
          status
        ) : (
          <Tabs
            value={tab}
            onValueChange={(value) => {
              if (value === 'status' || value === 'timeline' || value === 'conversation') setDetailsTab(value);
            }}
            className="flex-col gap-4"
          >
            <TabsList aria-label="Card details" className="self-start phone:self-stretch">
              <TabsTrigger value="status">Status</TabsTrigger>
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
              <TabsTrigger value="conversation">
                Conversation {comments !== null && <Badge variant="number">{comments}</Badge>}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="status" className="flex flex-col gap-4">
              {status}
            </TabsContent>
            <TabsContent value="timeline" className="flex flex-col gap-4">
              <IssueTimeline number={number} />
            </TabsContent>
            <TabsContent value="conversation" className="flex flex-col gap-4">
              <Conversation number={number} revision={revision} onCount={onCount} />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </>
  );
}

export type Source =
  | { kind: 'card'; card: Card; isWaiting: boolean }
  | { kind: 'landed'; entry: HistoryRow; trunk: string }
  | { kind: 'issue'; number: IssueKey };

export const sourceOf = (key: string, opener: Opener | null): Source | null => {
  const shown = screen.index().byKey.get(key);
  if (shown) return { kind: 'card', card: shown.card, isWaiting: shown.column === 'waiting' };
  const history = screen.read()?.history;
  const entry = history?.entries.find((each) => keyOf({ number: each.number, sessionId: null }) === key);
  if (history && entry) return { kind: 'landed', entry, trunk: history.trunk };
  const number = opener === 'link' ? numberOf(key) : null;
  return number === null ? null : { kind: 'issue', number };
};

export function Panel() {
  const { details, opener } = useShellStore((state) => state.shell);
  useScreen((state) => state);
  const found = details === null ? null : sourceOf(details, opener);
  const last = useRef<{ key: string; card: Card } | null>(null);
  if (details !== null && found?.kind === 'card') last.current = { key: details, card: found.card };
  const source: Source | null =
    found ??
    (details !== null && last.current?.key === details
      ? { kind: 'card', card: last.current.card, isWaiting: false }
      : null);
  const kept = useKeptFocus<HTMLElement>((box, lost) => {
    if (lost.id === 'panel-title') return box.querySelector<HTMLElement>('#panel-title');
    if (lost.dataset.control === 'lines')
      return (
        box.querySelector<HTMLElement>('[data-control="lines"]') ?? box.querySelector<HTMLElement>('#details-close')
      );
    const label = lost.getAttribute('aria-label');
    if (!label) return null;
    return (
      box.querySelector<HTMLElement>(`[aria-label="${CSS.escape(label)}"]`) ??
      box.querySelector<HTMLElement>('#details-close')
    );
  });
  const state = source === null ? undefined : source.kind === 'card' ? (source.card.state ?? 'next') : 'closed';
  return (
    <section
      {...kept}
      className="flex min-h-0 min-w-0 flex-1 animate-panel-in flex-col overflow-hidden border-l border-border-strong bg-panel phone:scroll-pb-[calc(var(--dock)+8px)]"
      id="panel"
      role="dialog"
      aria-label="Card details"
      tabIndex={-1}
      hidden={source === null}
      aria-labelledby={source ? 'panel-title' : undefined}
      data-state={state}
      data-key={source ? (details ?? undefined) : undefined}
    >
      {source && <Details key={details} source={source} />}
    </section>
  );
}
