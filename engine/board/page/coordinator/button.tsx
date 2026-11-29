import { cn } from 'cn';
import type { Mirror } from './rules.ts';

const MARKS: Record<Mirror['state'], string> = {
  none: 'bg-transparent shadow-[inset_0_0_0_1.5px_var(--fg3)]',
  starting: 'bg-transparent shadow-[inset_0_0_0_1.5px_var(--working)]',
  works: 'bg-working',
  'turn-ended': 'bg-card-foreground',
  dialog: 'rounded-[1.5px] bg-needs [transform:rotate(45deg)]',
};

export function ChatMark({ state, stale, className }: Pick<Mirror, 'state' | 'stale'> & { className?: string }) {
  return (
    <i
      className={cn('size-[7px] flex-none rounded-[50%]', MARKS[state], stale && 'opacity-55', className)}
      aria-hidden="true"
    />
  );
}
