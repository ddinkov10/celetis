import { cn } from 'cn';
import { useState } from 'react';
import type { Host } from '../../../lib/host/names.ts';
import type { Step } from '../../../lib/workflow/workflow.ts';
import { isShown } from '../../domains.ts';
import { cardSign, type Sign } from '../../tones.ts';
import { useDomains } from '../board/domain.tsx';
import { FoldChevron, IssueCount, MISSES } from '../board/parts.tsx';
import { FRAME, IssueItems, IssueRow, StateSign } from '../board/row.tsx';
import { openIssue } from '../board/state.ts';
import { FRAME_HEAD, FRAME_INSET, FRAME_TITLE } from '../ui/card.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible.tsx';
import { Segments } from '../ui/segments.tsx';
import { TextButton } from './controls.tsx';
import { type QueueState, queueStore } from './state.ts';

const READY: Sign = { tone: 'neutral', icon: 'pending', word: 'Ready to add' };

let wasOpen = false;

export function AddList({ queue }: { queue: QueueState }) {
  const picked = useDomains();
  const [isOpen, setOpen] = useState(wasOpen);
  const { board, submitted, isBusy, isAuthoritative, chosen, available } = queue;
  if (!board) return null;
  const shown = available.filter((card) => isShown(card.domains, picked));
  const isRead = board.source.readAt !== null;
  const hasQueue = Boolean(submitted?.record?.numbers.length);
  const choices: [string, string, boolean][] = [['', 'Default order', true]];
  for (const host of Object.keys(board.registry) as Host[])
    choices.push([host, board.registry[host].name, board.agents?.[host]?.available === true]);
  return (
    <Collapsible
      open={isOpen}
      onOpenChange={(open) => {
        wasOpen = open;
        setOpen(open);
      }}
      render={<section className={FRAME} />}
    >
      <h3 className="m-0">
        <CollapsibleTrigger
          className={cn(
            FRAME_HEAD,
            'w-full cursor-pointer gap-3 border-0 bg-transparent text-left transition-colors duration-150 hover:bg-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid',
          )}
        >
          <span className="grid size-5 flex-none place-items-center">
            <FoldChevron isOpen={isOpen} />
          </span>
          <span className={FRAME_TITLE}>Add from the board</span>
          {isRead && <IssueCount count={shown.length} />}
        </CollapsibleTrigger>
      </h3>
      <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] data-starting-style:h-0 data-ending-style:h-0 data-ending-style:duration-150">
        <div
          className={cn(
            FRAME_INSET,
            'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border py-3',
          )}
        >
          <p className="m-0 text-xs text-muted-foreground">
            Add puts the issue at the end of the queue. It starts when a slot is free.
          </p>
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-card-foreground phone:flex-col phone:items-start phone:gap-1.5">
            <span>Agent</span>
            <Segments
              aria-label="Queue agent"
              value={chosen ?? ''}
              onValueChange={(value) => queueStore.setAgent(value)}
              items={choices.map(([value, text, isUsable]) => ({
                value,
                text,
                control: `agent-${value || 'default'}`,
                isDisabled: !isUsable || hasQueue || isBusy || !isAuthoritative,
              }))}
            />
          </div>
        </div>
        <IssueItems
          name="Add from the board"
          empty={
            shown.length ? null : !isRead ? 'Not read yet' : picked.length ? MISSES : 'No runnable issues are available'
          }
          hasTopBorder
        >
          {shown.map((card) => {
            const { number } = card;
            return (
              <IssueRow
                key={number}
                size="compact"
                lead={<StateSign sign={READY} isNamed />}
                number={number}
                title={card.title ?? `Issue #${number}`}
                control={`title-${number}`}
                onOpen={() => openIssue(number, 'status', 'history')}
                sign={cardSign(card)}
                step={card.state ? card.step : null}
                facts={card.failure ? [{ key: 'failure', content: card.failure.label }] : []}
                acts={
                  <TextButton
                    text="Add"
                    control={`add-${number}`}
                    label={`Add #${number} to queue`}
                    isDisabled={
                      isBusy ||
                      !isAuthoritative ||
                      !submitted?.actions.add ||
                      !queueStore.hostAvailable(chosen) ||
                      Boolean(board.noRun)
                    }
                    action={() =>
                      queueStore.act({
                        kind: 'add',
                        number,
                        step: card.step as Step,
                        expected: queueStore.expected(),
                      })
                    }
                  />
                }
              />
            );
          })}
        </IssueItems>
      </CollapsibleContent>
    </Collapsible>
  );
}
