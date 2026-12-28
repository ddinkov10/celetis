import { cn } from 'cn';
import type { ReactNode } from 'react';
import { cardFacts } from '../../facts.ts';
import type { Board } from '../../types.ts';
import { age, clock, diffText, keyOf } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { Empty, Mark, StateAge } from '../board/parts.tsx';
import { openDetails } from '../board/state.ts';
import { facts } from '../home.ts';
import { Button } from '../ui/button.tsx';
import { FRAME_INSET, FRAME_TITLE } from '../ui/card.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible.tsx';
import { curveOf, H, W } from './curve.ts';
import { cardOf, iso } from './issues.tsx';
import { agentSessions } from './slots.ts';

const SMALL = 'text-xs text-muted-foreground tabular-nums';
const NAME = cn(FRAME_TITLE, 'mr-auto');
const TITLE = 'line-clamp-2 text-sm leading-[1.35] wrap-anywhere';

function Panel({
  title,
  aside,
  isFocusTarget = false,
  children,
}: {
  title: string;
  aside?: ReactNode;
  isFocusTarget?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={cn(FRAME_INSET, 'grid gap-3 border-t border-border py-4 first:border-t-0')} aria-label={title}>
      <div className="flex min-h-7 flex-wrap items-center gap-x-2">
        <h3 className={NAME} {...(isFocusTarget && { tabIndex: -1, 'data-heading': '' })}>
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function AgentsPanel({ board, now }: { board: Board; now: number }) {
  const { working, max, error, line } = board.slots;
  const listed = agentSessions(board);
  const over = max !== null && working > max;
  return (
    <Panel
      title="Agents"
      isFocusTarget
      aside={
        max === null ? (
          <span className={SMALL}>{working} work</span>
        ) : (
          <Collapsible className="contents">
            <CollapsibleTrigger
              render={
                <Button
                  variant="quiet"
                  className={cn(
                    '-mr-2 h-7 gap-1 px-2 font-normal tabular-nums phone:h-11 phone:min-w-11',
                    over && 'text-needs hover:text-needs',
                  )}
                />
              }
            >
              {working} of {max} slots in use
              <span className="grid motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-[cubic-bezier(0.2,0.8,0.2,1)] group-data-[panel-open]/button:rotate-90">
                <Icon name="chevron" />
              </span>
            </CollapsibleTrigger>
            <CollapsibleContent className="basis-full h-(--collapsible-panel-height) overflow-hidden motion-safe:transition-[height] motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.2,0.8,0.2,1)] data-starting-style:h-0 data-ending-style:h-0 motion-safe:data-ending-style:duration-150">
              <p className="m-0 pt-2 text-xs text-pretty text-muted-foreground">
                {max} agents at the same time for this repository. Set by <code>maxAgents</code> in{' '}
                <code>.celetis.yaml</code>. A session that waits for you holds no slot.
              </p>
            </CollapsibleContent>
          </Collapsible>
        )
      }
    >
      {error !== null && <p className="m-0 text-sm wrap-anywhere text-destructive">{error}</p>}
      {max !== null && max <= 12 && (
        <div className="flex gap-1" aria-hidden="true">
          {Array.from({ length: max }, (_, at) => (
            <i key={at} className={cn('h-1 flex-1 rounded-full', at < working ? 'bg-working' : 'bg-accent')} />
          ))}
        </div>
      )}
      {listed.length + line.length === 0 ? (
        <Empty title="No agent runs" isFlush />
      ) : (
        <ol className="m-0 -mx-2 grid list-none p-0" data-list="agents">
          {listed.map((card) => (
            <li key={keyOf(card)} data-key={keyOf(card)}>
              <button
                type="button"
                className="flex min-h-11 w-full items-start gap-2.5 rounded-lg border-0 bg-transparent px-2 py-2 text-start hover:bg-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
                onClick={() => openDetails(keyOf(card))}
              >
                <Mark card={card} registry={board.registry} />
                <span className="grid min-w-0 gap-0.5">
                  <span className={cn(TITLE, 'font-medium text-foreground')}>{card.title}</span>
                  <span className={SMALL}>
                    {[
                      card.step ?? 'holds no slot',
                      `#${card.number}`,
                      card.diff ? diffText(card.diff) : 'no changes yet',
                    ].join(' · ')}
                    {cardFacts(card, { isGrouped: false, isAutoOn: false }).hasAge && (
                      <>
                        {' · '}
                        <StateAge card={card} />
                      </>
                    )}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {line.map((waiter, at) => (
            <li key={waiter.id} className="flex items-start gap-2.5 px-2 py-2" data-key={waiter.id}>
              <span className="grid size-[18px] flex-none place-items-center text-muted-foreground">
                <Icon name="clock" />
              </span>
              <span className="grid min-w-0 gap-0.5">
                <span className={cn(TITLE, 'text-card-foreground')}>
                  {cardOf(board, waiter.issue)?.title ?? `#${waiter.issue}`}
                </span>
                <span className={SMALL}>
                  <span className="font-medium text-card-foreground">
                    {at === 0 ? 'Starts next' : 'Waits for a slot'}
                  </span>
                  {' · '}
                  {[waiter.step, `#${waiter.issue}`, waiter.reason, age(iso(waiter.at), now)].join(' · ')}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

export function CurvePanel({ board, now, looked }: { board: Board; now: number; looked: number | null }) {
  const curve = curveOf(board.trends.live.needs, now, looked);
  return (
    <Panel title="Waited for you, last 24 hours">
      {curve ? (
        <>
          <figure className="m-0" aria-hidden="true">
            <svg
              className="block h-14 w-full overflow-visible"
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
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
            <figcaption className={cn(SMALL, 'mt-1.5 flex justify-between tabular-nums')}>
              <span>{clock(iso(curve.start), true)}</span>
              <span>Now</span>
            </figcaption>
          </figure>
          <p className="sr-only">
            Now {curve.last} {curve.last === 1 ? 'issue waits' : 'issues wait'} for you. The highest count of the last
            24 hours is {curve.peak}.
          </p>
        </>
      ) : (
        <Empty title="Too few samples yet for the last 24 hours" isFlush />
      )}
    </Panel>
  );
}

export function EnginePanel({ board }: { board: Board }) {
  return (
    <Panel title="Engine">
      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
        {facts(board).map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="m-0 text-right wrap-anywhere text-card-foreground tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
