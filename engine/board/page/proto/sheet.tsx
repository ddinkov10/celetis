import { cn } from 'cn';
import { type ReactNode, useCallback, useState } from 'react';
import type { Board, Card } from '../../types.ts';
import { Icon } from '../app/icon.tsx';
import { detailActions, runEntries } from '../board/actions.ts';
import { Conversation } from '../board/conversation.tsx';
import { Facts, OpenLink, Title } from '../board/panel.tsx';
import { ActionButton, IconButton, Mark, PrChips, SectionLabel, Timed, WARNING } from '../board/parts.tsx';
import { StepBar } from '../board/row.tsx';
import { closeDetails, screen, setDetailsTab } from '../board/state.ts';
import { handleRow, openRow, useRows } from '../inbox/rows.ts';
import { useShellStore } from '../store.ts';
import { Badge } from '../ui/badge.tsx';
import { Button, buttonVariants } from '../ui/button.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../ui/dropdown-menu.tsx';
import { Entries, FirstFocus } from '../ui/menu-entries.tsx';
import { Separator } from '../ui/separator.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs.tsx';
import { copy, safeUrl } from '../ui.ts';
import { isDeferred, MetaLine, StateText, startsItself, waitsForRun } from './bits.tsx';
import { dedupe } from './card.tsx';
import { agentOf, gateOf, LIVE, laneTrack, prFacts, toneName } from './view.ts';

const TEXT = 'm-0 text-sm leading-[1.45] text-pretty text-card-foreground [overflow-wrap:anywhere]';

function Lines({ card }: { card: Card }) {
  return (
    <pre className="m-0 max-h-80 overflow-auto rounded-lg border border-border bg-secondary px-3 py-2.5 text-xs leading-[1.55] whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">
      {card.screen?.join('\n')}
    </pre>
  );
}

function Terminal({ card, name }: { card: Card; name: string }) {
  const [isOpen, setOpen] = useState(false);
  if (!card.screen?.length) return null;
  return (
    <Collapsible open={isOpen} onOpenChange={setOpen}>
      <CollapsibleTrigger className="-mx-1 inline-flex min-h-7 items-center gap-1.5 rounded-lg border-0 bg-transparent px-1 text-sm font-medium text-card-foreground phone:min-h-11 [&_.icon]:size-3 [&_.icon]:transition-transform data-panel-open:[&_.icon]:rotate-90 [&:hover]:text-foreground">
        <Icon name="chevron" />
        {isOpen ? `Hide ${name}` : `Show ${name}`}
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-2">
        <Lines card={card} />
      </CollapsibleContent>
    </Collapsible>
  );
}

function Command({ does, line, after }: { does: string; line: string; after?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className={TEXT}>{does}</p>
      <div className="flex items-start gap-1.5 rounded-lg border border-border bg-secondary py-1 pr-1 pl-2.5">
        <span className="min-w-0 flex-1 py-1 text-sm leading-[1.45] text-foreground [overflow-wrap:anywhere]">
          {line}
        </span>
        <IconButton
          name="copy"
          label="Copy the command"
          press={() => copy(line, 'command')}
          className="phone:size-11"
        />
      </div>
      {after && <p className={TEXT}>{after}</p>}
    </div>
  );
}

function Steps({ card, flow, auto }: { card: Card; flow: Board['flow']; auto: string }) {
  const track = laneTrack(card, flow);
  if (!track) return null;
  return (
    <section className="flex flex-col gap-2">
      <SectionLabel level="h3">{`Steps of the ${card.type} lane`}</SectionLabel>
      <ol className="m-0 grid list-none gap-0 p-0">
        {track.map((step) => {
          const waits = step.state === 'next' && !(auto === 'on' && gateOf(flow, card.type, step.name) === 'auto');
          return (
            <li
              key={step.name}
              aria-current={step.state === 'now' ? 'step' : undefined}
              className="flex min-h-7 items-center gap-2.5 text-sm"
            >
              <span
                className={cn(
                  'grid size-4 place-items-center [&_.icon]:size-3.5',
                  step.state === 'now' ? toneName(card) : 'text-muted-foreground',
                )}
                aria-hidden="true"
              >
                <Icon
                  name={step.state === 'done' ? 'check' : step.state === 'now' ? toneName(card, true) : 'pending'}
                />
              </span>
              <span className={step.state === 'now' ? 'font-medium text-foreground' : 'text-card-foreground'}>
                {step.name}
                <span className="sr-only">
                  {step.state === 'done' ? ', done' : step.state === 'now' ? ', now' : ', not started'}
                </span>
              </span>
              {waits && <span className="ml-auto text-xs text-muted-foreground">waits for your Run</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function useInboxRow(number: Card['number']) {
  const rows = useRows();
  const at = rows.findIndex((row) => row.number === number);
  return { row: rows[at], next: rows[at + 1], at, count: rows.length };
}

export function ProtoSheet({ v, card, isWaiting }: { v: number; card: Card; isWaiting: boolean }) {
  const { flow, registry, daemon } = screen.read() as Board;
  const tab = useShellStore((shell) => shell.shell.detailsTab);
  const [isTerminal, setTerminal] = useState(false);
  const { row, next, at, count } = useInboxRow(card.number);
  const revision = card.number === null ? null : (screen.read()?.revisions[card.number] ?? null);
  const [comments, setComments] = useState(card.comments);
  const onCount = useCallback((n: number) => setComments(n), []);
  const isSession = Boolean(card.sessionId);
  const asks = card.state === 'waits';
  const all = dedupe(detailActions(card), card);
  const runs = runEntries(card);
  const actions = all.filter((action) => !action.id.startsWith('run:'));
  const isHand = card.act?.includes(' land ');
  const pair = card.effort;
  const done = row && (
    <Button
      variant="quiet"
      size="action"
      className="ml-auto phone:min-h-11"
      title={next ? 'Mark it as handled and open the next one of the inbox' : 'Mark it as handled'}
      onClick={() => {
        handleRow(row);
        if (next) openRow(next.number);
      }}
    >
      <Icon name="check" />
      {next ? 'Done, next' : 'Done'}
    </Button>
  );
  const bar = (
    <div className={cn('flex flex-wrap items-center gap-2', v === 3 && 'w-full')}>
      {actions.map((action, index) => (
        <ActionButton key={action.id} card={card} action={action} isQuiet={index > 0} className="phone:min-h-11" />
      ))}
      {runs.length > 0 && (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger
            className={buttonVariants({
              variant: 'icon',
              size: 'icon',
              className: '[&_.i-chevron]:[transform:rotate(90deg)] phone:size-11',
            })}
            aria-label="Run with another agent or at another level"
            title="Run with another agent or at another level"
          >
            <Icon name="chevron" />
          </DropdownMenuTrigger>
          <DropdownMenuContent aria-label={`Run options of #${card.number}`}>
            <FirstFocus />
            <Entries list={() => runs} close={() => undefined} />
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {done}
    </div>
  );
  const note =
    v !== 1
      ? startsItself(card, flow, daemon.auto)
        ? 'starts by itself'
        : undefined
      : waitsForRun(card, flow, daemon.auto)
        ? 'waits for your Run'
        : undefined;
  const status: ReactNode = (
    <>
      {card.failure && (
        <div className="flex flex-col gap-1.5">
          <p className={cn(TEXT, 'font-medium text-destructive')}>{card.failure.label}</p>
          <p className={TEXT}>{card.failure.detail}</p>
          {card.failure.fix && <p className={TEXT}>{card.failure.fix}</p>}
        </div>
      )}
      {asks && (
        <div className="flex flex-col gap-1.5 rounded-xl border border-[color-mix(in_srgb,var(--needs-tint)_34%,transparent)] bg-[color-mix(in_srgb,var(--needs-tint)_6%,var(--card))] px-3.5 py-3">
          <p className={cn(TEXT, 'text-foreground')}>
            {`${agentOf(card, registry)?.name ?? 'The agent'} waits for your answer. Go opens its terminal pane.`}
          </p>
          <Terminal card={card} name="what it asks" />
        </div>
      )}
      {isDeferred(card) && <p className={TEXT}>You deferred this issue. No step starts until you bring it back.</p>}
      {isHand && (
        <Command
          does="This command puts the change on the trunk. Run it in a terminal, in the main checkout:"
          line={`celetis --agent claude land ${card.number} 'your subject'`}
          after="Replace your subject with the subject line of the commit."
        />
      )}
      {!isDeferred(card) && !isHand && card.act && <p className={TEXT}>{card.act}</p>}
      {card.rowHold?.reason && <p className={TEXT}>{card.rowHold.reason}</p>}
      {prFacts(card.pr).length > 0 && <PrChips pr={card.pr} />}
      {v !== 3 ? (
        laneTrack(card, flow) && (
          <StepBar steps={laneTrack(card, flow) ?? []} tone={isWaiting ? 'neutral' : toneOfCard(card)} />
        )
      ) : (
        <Steps card={card} flow={flow} auto={daemon.auto} />
      )}
      <div className="[&_dd]:text-sm">
        <Facts
          rows={[
            card.type && ['Lane', card.type],
            isSession && ['Agent', agentOf(card, registry)?.name ?? 'unknown'],
            card.diff && [
              'Changes',
              `${card.diff.files} ${card.diff.files === 1 ? 'file' : 'files'}, +${card.diff.added} −${card.diff.removed}`,
            ],
            card.cwd && ['Folder', card.cwd, [card.cwd, 'folder']],
            !isSession &&
              Boolean(card.rowHold?.open.length) && [
                'Waits for',
                card.rowHold?.open.map((each) => each.ref).join(', ') ?? '',
              ],
            !isSession && pair && ['Starts with', `${pair.model}, ${pair.level} effort`],
            !isSession &&
              pair?.decision?.reason && [
                'Why',
                <span key="why" className="block py-1.5 leading-[1.125rem]">
                  {pair.decision.reason}
                </span>,
              ],
          ]}
        />
      </div>
      {isSession && !asks && v !== 2 && <Terminal card={card} name="the last terminal lines" />}
    </>
  );
  return (
    <>
      <div className="relative flex min-h-12 flex-none items-center gap-1 pr-2.5 pb-px pl-4 phone:min-h-14">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted-foreground tabular-nums">
          {isSession && <Mark card={card} registry={registry} identifiedByText />}
          <span>{`#${card.number}`}</span>
        </div>
        {row && (
          <Button
            variant="quiet"
            disabled={!next}
            title={next ? 'Open the next one of the inbox' : undefined}
            className="font-normal tabular-nums phone:min-h-11"
            onClick={() => next && openRow(next.number)}
          >
            {`${at + 1} of ${count} in the inbox`}
            {next && <Icon name="chevron" />}
          </Button>
        )}
        <OpenLink url={safeUrl(card.url)} shortcut />
        <IconButton
          id="details-close"
          name="close"
          label="Close the details (Esc)"
          press={() => closeDetails(true)}
          className="phone:size-11"
        />
        <Separator className="absolute inset-x-0 bottom-0" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-[22px]">
        <div className="flex flex-col gap-1.5">
          <Title>{card.title.replace(/^Intent: /, '')}</Title>
          <MetaLine
            parts={[
              { key: 'state', content: <StateText card={card} isMuted={isWaiting} note={note} /> },
              ...(card.state && card.step && !laneTrack(card, flow)
                ? [{ key: 'step', content: <span>{card.step}</span> }]
                : []),
              { key: 'time', content: <Timed iso={card.since} isFine={isSession && LIVE.has(card.state as string)} /> },
            ]}
          />
          {card.warning && <p className={WARNING}>{card.warning}</p>}
        </div>
        {v !== 3 && bar}
        <Tabs
          value={isTerminal ? 'terminal' : tab}
          onValueChange={(value) => {
            setTerminal(value === 'terminal');
            if (value !== 'terminal') setDetailsTab(value === 'conversation' ? 'conversation' : 'status');
          }}
          className="flex-col gap-4"
        >
          <TabsList loopFocus aria-label="Card details" className="self-start phone:self-stretch">
            <TabsTrigger value="status">Status</TabsTrigger>
            <TabsTrigger value="conversation">
              Conversation {comments !== null && <Badge variant="number">{comments}</Badge>}
            </TabsTrigger>
            {v === 2 && card.screen?.length && <TabsTrigger value="terminal">Terminal</TabsTrigger>}
          </TabsList>
          <TabsContent value="status" className="flex flex-col gap-4">
            {status}
          </TabsContent>
          <TabsContent value="conversation" className="flex flex-col gap-4">
            {card.number !== null && <Conversation number={card.number} revision={revision} onCount={onCount} />}
          </TabsContent>
          {v === 2 && (
            <TabsContent value="terminal">
              <Lines card={card} />
            </TabsContent>
          )}
        </Tabs>
      </div>
      {v === 3 && (actions.length > 0 || row) && (
        <div className="flex flex-none items-center border-t border-border bg-panel px-4 py-2.5">{bar}</div>
      )}
    </>
  );
}

const toneOfCard = (card: Card) => (card.state === 'works' ? 'working' : card.state === null ? 'neutral' : 'needs');
