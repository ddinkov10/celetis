// PROTOTYPE #576: the failure text and the acts of a failed card. Throwaway.
import type { ReactNode } from 'react';
import type { Card } from '../../types.ts';
import { clockAt, retryLead } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { actionsOf, isFailureAction } from './actions.ts';
import { ActionButton } from './parts.tsx';
import { useVariant } from './prototype-picker.tsx';

type Props = Readonly<{
  card: Card;
  today: ReactNode;
  meta: ReactNode;
  moreButton: ReactNode;
}>;

const SENTENCES: Record<string, string> = {
  'provider-fault': 'The model provider stopped the session.',
  'setup-fault': 'The setup of this step failed.',
  'setup-no-start': 'The session did not start.',
  'broken-session': 'This session cannot go on.',
  unknown: 'The session ended before the step was done.',
};

const sentenceOf = (card: Card) => SENTENCES[card.failure?.cause ?? 'unknown'];

const mainOf = (card: Card) => {
  const actions = actionsOf(card);
  return actions.find(isFailureAction) ?? actions.find((action) => action.id !== 'aside' && action.id !== 'stop');
};

function Retry({ card }: { card: Card }) {
  return (
    <p
      className="m-0 flex items-center gap-1.5 text-xs leading-[1.45] text-card-foreground empty:hidden [&_.icon]:size-[13px]"
      role="status"
    >
      {card.failure?.retry && (
        <>
          <Icon name="clock" />
          <span>
            {retryLead(card.failure.retry)}
            <time dateTime={new Date(card.failure.retry.at).toISOString()}>{clockAt(card.failure.retry.at)}</time>
          </span>
        </>
      )}
    </p>
  );
}

export function FailedBody({ card, today, meta, moreButton }: Props) {
  const variant = useVariant();
  if (variant === 0) return today;
  const main = mainOf(card);
  return (
    <>
      <p className="m-0 text-sm leading-[1.45] text-pretty text-card-foreground" title={card.failure?.detail}>
        {sentenceOf(card)}
      </p>
      <Retry card={card} />
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
        {meta}
        <span className="ml-auto inline-flex max-w-full flex-none items-center justify-end gap-1">
          {main && <ActionButton card={card} action={main} className="phone:h-11" />}
          {moreButton}
        </span>
      </div>
    </>
  );
}
