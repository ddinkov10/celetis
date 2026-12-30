// PROTOTYPE of #573, throwaway. Not for the trunk.
import { cn } from 'cn';
import { useState } from 'react';
import { age } from '../../view.ts';
import { FoldChevron, IssueCount } from '../board/parts.tsx';
import { FRAME_INSET, FRAME_TITLE } from '../ui/card.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible.tsx';
import { FOR_OTHERS, people, PersonRows } from './requests.tsx';

export function HomeWaiting() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section aria-label="Waiting for others" className="border-t border-border">
      <div className={cn(FRAME_INSET, 'flex min-h-[44px] items-center gap-2 py-1.5')}>
        <h3 className={FRAME_TITLE}>Waiting for others</h3>
        <IssueCount count={FOR_OTHERS.length} />
      </div>
      {people().map(({ name, requests }) => (
        <Collapsible key={name} open={open === name} onOpenChange={(isOpen) => setOpen(isOpen ? name : null)}>
          <CollapsibleTrigger
            className={cn(
              FRAME_INSET,
              'flex min-h-11 w-full cursor-pointer items-center gap-3 border-0 border-t border-solid border-border bg-transparent text-start text-sm text-foreground transition-colors duration-150 hover:bg-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid',
            )}
          >
            <span className="grid size-5 flex-none place-items-center">
              <FoldChevron isOpen={open === name} />
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
            <span className="flex-none text-xs text-muted-foreground tabular-nums">
              {requests.length === 1 ? '1 question' : `${requests.length} questions`}, longest wait{' '}
              {age(requests[0]?.since ?? '', Date.now())}
            </span>
          </CollapsibleTrigger>
          <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden motion-safe:transition-[height] motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.2,0.8,0.2,1)] data-starting-style:h-0 data-ending-style:h-0 motion-safe:data-ending-style:duration-150">
            <PersonRows requests={requests} />
          </CollapsibleContent>
        </Collapsible>
      ))}
    </section>
  );
}
