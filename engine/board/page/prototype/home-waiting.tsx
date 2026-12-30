// PROTOTYPE of #573, throwaway. Not for the trunk.
import { cn } from 'cn';
import { useState } from 'react';
import { age } from '../../view.ts';
import { FoldChevron, IssueCount } from '../board/parts.tsx';
import { FRAME } from '../board/row.tsx';
import { FRAME_HEAD, FRAME_INSET, FRAME_TITLE } from '../ui/card.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible.tsx';
import { FOR_OTHERS, IN_WORK, people, PersonRows } from './requests.tsx';

const TRIGGER = cn(
  FRAME_INSET,
  'flex min-h-11 w-full cursor-pointer items-center gap-3 border-0 border-solid border-border bg-transparent text-start text-sm text-foreground transition-colors duration-150 hover:bg-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid',
);
const PANEL =
  'h-(--collapsible-panel-height) overflow-hidden motion-safe:transition-[height] motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.2,0.8,0.2,1)] data-starting-style:h-0 data-ending-style:h-0 motion-safe:data-ending-style:duration-150';

function Lines({ hasWork, isFirstPlain }: { hasWork: boolean; isFirstPlain: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const longest = (since: string | undefined) => age(since ?? '', Date.now());
  const lines = [
    ...people().map(({ name, requests }) => ({
      key: name,
      label: isFirstPlain ? `Waits for ${name}` : name,
      note: `${requests.length === 1 ? '1 question' : `${requests.length} questions`}, longest wait ${longest(requests[0]?.since)}`,
      requests,
    })),
    ...(hasWork
      ? [{ key: 'work', label: 'In work', note: `${IN_WORK.length} requests`, requests: IN_WORK }]
      : []),
  ];
  return lines.map(({ key, label, note, requests }, at) => (
    <Collapsible key={key} open={open === key} onOpenChange={(isOpen) => setOpen(isOpen ? key : null)}>
      <CollapsibleTrigger className={cn(TRIGGER, !(isFirstPlain && at === 0) && 'border-t')}>
        <span className="grid size-5 flex-none place-items-center">
          <FoldChevron isOpen={open === key} />
        </span>
        <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
        <span className="flex-none text-xs text-muted-foreground tabular-nums">{note}</span>
      </CollapsibleTrigger>
      <CollapsibleContent className={PANEL}>
        <PersonRows requests={requests} />
      </CollapsibleContent>
    </Collapsible>
  ));
}

export function HomeWaiting() {
  return (
    <section aria-label="Waiting for others" className="border-t border-border">
      <div className={cn(FRAME_INSET, 'flex min-h-[44px] items-center gap-2 py-1.5')}>
        <h3 className={FRAME_TITLE}>Waiting for others</h3>
        <IssueCount count={FOR_OTHERS.length} />
      </div>
      <Lines hasWork={false} isFirstPlain={false} />
    </section>
  );
}

export function ExternalFrame({ hasWork }: { hasWork: boolean }) {
  return (
    <section aria-label="External requests" className={cn(FRAME, 'self-start')}>
      <header className={cn(FRAME_HEAD, 'gap-x-3 border-b border-border')}>
        <h2 className={cn(FRAME_TITLE, 'flex-1')}>External requests</h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {FOR_OTHERS.length} wait for others{hasWork && `, ${IN_WORK.length} in work`}
        </span>
      </header>
      <Lines hasWork={hasWork} isFirstPlain />
    </section>
  );
}
