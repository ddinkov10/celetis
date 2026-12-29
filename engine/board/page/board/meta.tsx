import { cn } from 'cn';
import type { ReactNode } from 'react';
import type { Sign, Tone } from '../../tones.ts';
import { Icon } from '../app/icon.tsx';

export const INK: Record<Tone, string> = {
  needs: 'text-needs',
  working: 'text-working',
  danger: 'text-destructive',
  caution: 'text-caution',
  neutral: 'text-card-foreground',
};

export function StateText({
  sign,
  note,
  isWhole,
  isTurning = false,
}: {
  sign: Sign;
  note: string | null;
  isWhole?: boolean;
  isTurning?: boolean;
}) {
  return (
    <span
      data-slot="state"
      className={cn('inline-flex min-w-0 items-start gap-1.5 text-xs leading-4 font-medium', INK[sign.tone])}
    >
      <span
        className={cn(
          'inline-flex h-4 items-center [&_.icon]:size-[13px]',
          isTurning
            ? 'motion-safe:[&>.icon]:animate-turn'
            : sign.icon === 'works' && 'motion-safe:[&>.icon]:animate-turn-slow',
        )}
        aria-hidden="true"
      >
        <Icon name={sign.icon} />
      </span>
      <span
        className={cn(note || isWhole ? 'text-pretty' : 'truncate', isWhole && 'wrap-anywhere')}
        title={note ? `${sign.word}, ${note}` : sign.word}
      >
        {sign.word}
        {note && <span className="font-normal text-muted-foreground">{`, ${note}`}</span>}
      </span>
    </span>
  );
}

export const IssueState = ({ state }: { state: string }) => (
  <StateText
    sign={{ tone: 'neutral', icon: state === 'open' ? 'pending' : 'clear', word: state === 'open' ? 'Open' : 'Closed' }}
    note={null}
  />
);

export function MetaLine({ parts, className }: { parts: { key: string; content: ReactNode }[]; className?: string }) {
  return (
    <span
      data-slot="meta"
      className={cn('min-w-0 overflow-x-clip text-xs text-muted-foreground tabular-nums', className)}
    >
      <span className="-ml-3 flex flex-wrap items-center">
        {parts.map(({ key, content }) => (
          <span
            key={key}
            className="relative inline-flex min-w-0 items-center pl-3 wrap-anywhere before:absolute before:left-[5px] before:content-['·'/'']"
          >
            {content}
          </span>
        ))}
      </span>
    </span>
  );
}
