import type { KeyboardEvent } from 'react';
import type { Card as CardData } from '../../types.ts';
import { Icon } from '../app/icon.tsx';
import { toast } from '../toast/toast.ts';
import { Button } from '../ui/button.tsx';
import { Card as CardSurface } from '../ui/card.tsx';
import { type Env, UnreadDot } from './card.tsx';
import { Link, Mark, Num } from './parts.tsx';

// PROTOTYPE #515: the card of an epic that waits for its acceptance. Throwaway.
export function EpicWaitCard({ card, cardKey, env }: { card: CardData & { reason: string }; cardKey: string; env: Env }) {
  const children = { closed: 4, total: 4 };
  const why = 'Combined acceptance requires a current submission.';
  const runAcceptance = () =>
    toast(`Prototype: this press opens the acceptance session of #${card.number} in a new herdr tab`, {
      detail: 'No session starts in the prototype.',
    });
  const onKey = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' && event.target === event.currentTarget) runAcceptance();
  };
  return (
    <CardSurface
      inset="none"
      render={<article />}
      className="card @container compact relative grid flex-none cursor-default grid-cols-[18px_minmax(0,1fr)_auto] items-start gap-x-2.5 gap-y-1.5 py-2.5 pr-2.5 pl-3 is-needs is-unread [box-shadow:var(--raise)]"
      data-state="blocked"
      data-key={cardKey}
      data-url={card.url ?? undefined}
      tabIndex={0}
      aria-labelledby={`t-${cardKey}`}
      onKeyDown={onKey}
    >
      <Mark card={card} registry={env.registry} />
      <h3
        className="m-0 line-clamp-2 min-w-0 font-sans text-[0.8125rem] leading-[1.125rem] font-medium tracking-[-0.012em] text-pretty text-foreground"
        id={`t-${cardKey}`}
        title={card.title}
      >
        <Link className="" url={card.url}>
          {card.title}
        </Link>
      </h3>
      <Button
        variant="primary"
        size="action"
        className="[grid-area:1/3] self-start phone:h-11"
        title="Open the acceptance session in a new herdr tab (Enter)"
        aria-label={`Run the acceptance of #${card.number}`}
        onClick={(event) => {
          event.stopPropagation();
          runAcceptance();
        }}
      >
        <Icon name="run" />
        <span className="label">Accept</span>
      </Button>
      <div className="col-[2/-1] flex min-w-0 items-center gap-2 font-mono text-[0.75rem] leading-[1.3] text-muted-foreground">
        <Num className="flex-none" url={card.url}>{`#${card.number}`}</Num>
        <span
          className="inline-flex flex-none items-center gap-[3px]"
          role="img"
          aria-label={`${children.closed} of ${children.total} children closed`}
        >
          {Array.from({ length: children.total }, (_, index) => (
            <i
              key={index}
              className={
                index < children.closed
                  ? 'h-1.5 w-3.5 rounded-[3px] bg-ready'
                  : 'h-1.5 w-3.5 rounded-[3px] [box-shadow:inset_0_0_0_1px_var(--fg3)]'
              }
            />
          ))}
        </span>
        <span className="flex-none tabular-nums" aria-hidden="true">{`${children.closed}/${children.total} closed`}</span>
      </div>
      <p className="col-[2/-1] m-0 text-[0.75rem] leading-[1.45] text-card-foreground">
        <span className="font-semibold text-needs">Waits for its acceptance.</span> {why}
      </p>
      <UnreadDot className="absolute top-[9px] left-[5px]" />
    </CardSurface>
  );
}
