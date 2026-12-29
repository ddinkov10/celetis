import type { IssueKey } from '../../../lib/tracker/key.ts';
import { isShown } from '../../domains.ts';
import { useDomains } from '../board/domain.tsx';
import { MISSES } from '../board/parts.tsx';
import { IssueItems, IssueRow } from '../board/row.tsx';
import { openIssue } from '../board/state.ts';
import { queueSize, queueText } from '../home.ts';
import { IconControl, QueueSection } from './controls.tsx';
import { type QueueState, queueStore } from './state.ts';

function WaitingRow({
  number,
  waiting,
  isFiltered,
  queue,
}: {
  number: IssueKey;
  waiting: readonly IssueKey[];
  isFiltered: boolean;
  queue: QueueState;
}) {
  const { submitted, isBusy, isAuthoritative } = queue;
  const isLocked = isBusy || !isAuthoritative || !submitted?.actions.edit;
  const index = waiting.indexOf(number);
  const card = queueStore.find(number);
  return (
    <IssueRow
      size="compact"
      lead={<span className="text-xs font-medium text-card-foreground tabular-nums">{index + 1}</span>}
      number={number}
      title={card?.title ?? `Issue #${number}`}
      control={`title-${number}`}
      onOpen={card ? () => openIssue(number, 'status', 'history') : undefined}
      sign={card?.step ? { tone: 'neutral', icon: 'pending', word: `Next: ${card.step}` } : undefined}
      acts={
        <span className="flex gap-0.5 opacity-0 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 no-hover:opacity-100">
          {(['up', 'down'] as const).map((direction) => (
            <IconControl
              key={direction}
              name={`move-${direction}`}
              label={`Move #${number} ${direction}`}
              control={`${direction}-${number}`}
              title={isFiltered ? 'Clear the filter to move an issue' : undefined}
              isDisabled={isLocked || isFiltered || (direction === 'up' ? index === 0 : index === waiting.length - 1)}
              action={() => queueStore.act({ kind: 'move', number, direction, expected: queueStore.expected() })}
            />
          ))}
          <IconControl
            name="close"
            label={`Remove #${number} from queue`}
            control={`remove-${number}`}
            isDisabled={isLocked}
            action={() => queueStore.act({ kind: 'remove', number, expected: queueStore.expected() })}
          />
        </span>
      }
    />
  );
}

export function WaitingList({ queue }: { queue: QueueState }) {
  const picked = useDomains();
  const waiting = (queue.submitted?.record?.numbers ?? []).filter((number) => !queueStore.entry(number));
  const shown = waiting.filter((number) => isShown(queueStore.find(number)?.domains, picked));
  const isRead = queueSize(queue.submitted) !== null;
  const empty = shown.length ? null : !isRead ? queueText(null) : picked.length ? MISSES : 'No issue waits';
  return (
    <QueueSection title="Up next" count={isRead ? shown.length : null}>
      <IssueItems name="Up next" empty={empty} hasTopBorder>
        {shown.map((number) => (
          <WaitingRow key={number} number={number} waiting={waiting} isFiltered={picked.length > 0} queue={queue} />
        ))}
      </IssueItems>
    </QueueSection>
  );
}
