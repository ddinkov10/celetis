import { cn } from 'cn';
import { numberOf } from '../board/state.ts';
import { useShellStore } from '../store.ts';
import { Button } from '../ui/button.tsx';
import { handleRow, openRow, useRows } from './rows.ts';

const DOT = { needs: 'bg-needs', failed: 'bg-destructive', done: 'bg-ready' };

export function InboxBar() {
  const details = useShellStore((state) => state.shell.details);
  const rows = useRows();
  const number = details === null ? null : numberOf(details);
  const index = rows.findIndex((row) => row.number === number);
  const row = rows[index];
  if (!row) return null;
  const next = rows[index + 1];
  return (
    <div className="flex flex-none items-center gap-2 border-b border-border bg-secondary py-1.5 pr-2.5 pl-4">
      <span className={cn('size-1.5 rounded-full', DOT[row.kind])} aria-hidden="true" />
      <span className="mr-auto text-[0.75rem] text-muted-foreground">
        Inbox · {index + 1} of {rows.length}
      </span>
      <Button variant="ghost" disabled={!next} onClick={() => next && openRow(next.number)}>
        Next
      </Button>
      <Button
        onClick={(event) => {
          if (!next && document.activeElement === event.currentTarget)
            document.getElementById('details-close')?.focus();
          handleRow(row);
          if (next) openRow(next.number);
        }}
      >
        {next ? 'Done, next' : 'Done'}
      </Button>
    </div>
  );
}
