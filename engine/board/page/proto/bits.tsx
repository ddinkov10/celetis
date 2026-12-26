import { cn } from 'cn';
import type { ReactNode } from 'react';
import { type Tone, toneOf } from '../../tones.ts';
import type { Board, Card } from '../../types.ts';
import { gateOf, stateLabel } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { capital } from '../ui.ts';

const INK: Record<Tone, string> = {
  needs: 'text-needs',
  working: 'text-working',
  danger: 'text-destructive',
  caution: 'text-caution',
  neutral: 'text-card-foreground',
};

export const isDeferred = (card: Card) => card.rowHold?.group === 'deferred';
export const startsItself = (card: Card, flow: Board['flow'], auto: string) =>
  !card.state && auto === 'on' && gateOf(flow, card.type, card.step) === 'auto';

export const waitsForRun = (card: Card, flow: Board['flow'], auto: string) =>
  !card.state && Boolean(card.step) && auto === 'on' && gateOf(flow, card.type, card.step) !== 'auto';

export function StateText({ card, isMuted, note }: { card: Card; isMuted?: boolean; note?: string }) {
  const { tone, icon } = toneOf(card.state, Boolean(isMuted));
  const word = card.state ? capital(stateLabel(card) ?? '') : card.step ? `Next: ${card.step}` : 'No step';
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5 text-xs leading-5 font-medium', INK[tone])}>
      <span
        className={cn(
          'inline-flex [&_.icon]:size-[13px]',
          card.state === 'works' && 'motion-safe:[&>.icon]:animate-turn-slow',
        )}
        aria-hidden="true"
      >
        <Icon name={icon} />
      </span>
      <span className="truncate">
        {word}
        {note && <span className="font-normal text-muted-foreground">{`, ${note}`}</span>}
      </span>
    </span>
  );
}

export function MetaLine({ parts, className }: { parts: { key: string; content: ReactNode }[]; className?: string }) {
  return (
    <span className={cn('min-w-0 overflow-hidden text-xs text-muted-foreground tabular-nums', className)}>
      <span className="-ml-3 flex flex-wrap items-center">
        {parts.map(({ key, content }) => (
          <span
            key={key}
            className="relative inline-flex min-w-0 items-center pl-3 whitespace-nowrap before:absolute before:left-[5px] before:content-['·'/'']"
          >
            {content}
          </span>
        ))}
      </span>
    </span>
  );
}
