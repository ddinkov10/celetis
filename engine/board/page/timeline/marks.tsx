import { cn } from 'cn';
import type { Phase } from '../../timeline.ts';

export const PHASE_FILL: Record<Phase, string> = {
  define: 'bg-(--step-define) text-(--step-define-on)',
  plan: 'bg-(--step-plan) text-(--step-plan-on)',
  build: 'bg-(--step-build) text-(--step-build-on)',
  verify: 'bg-(--step-verify) text-(--step-verify-on)',
  other: 'bg-muted-foreground text-background',
};

export const WAIT =
  'border border-dashed border-muted-foreground bg-[repeating-linear-gradient(135deg,transparent_0_4px,var(--line)_4px_5px)] text-card-foreground';

export const FAILED = 'outline-2 -outline-offset-2 outline-destructive outline-solid';
// The outline covers 2px of this 3px ring, so 1px of the panel color stays between the red and the fill.
export const FAILED_FILL = cn(FAILED, 'inset-ring-3 inset-ring-panel');

const KEY: readonly [Phase, string][] = [
  ['define', 'Triage, specify, bug'],
  ['plan', 'Plan'],
  ['build', 'Implement, chore, hotfix, quick'],
  ['verify', 'Verify'],
];

export function StepKey({
  hasOther,
  hasFailed,
  hasUnknown,
  className,
}: {
  hasOther: boolean;
  hasFailed: boolean;
  hasUnknown: boolean;
  className?: string;
}) {
  const entry = (text: string, swatch: string) => (
    <li key={text} className="flex items-center gap-1.5">
      <i className={cn('size-3 rounded-xs', swatch)} aria-hidden="true" />
      {text}
    </li>
  );
  return (
    <ul className={cn('m-0 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0 text-xs text-muted-foreground', className)}>
      {KEY.map(([phase, text]) => entry(text, PHASE_FILL[phase]))}
      {hasOther && entry('Assist, epic acceptance', PHASE_FILL.other)}
      {entry('Waited for you', cn('w-5', WAIT))}
      {hasFailed && entry('Failed', cn('bg-secondary', FAILED_FILL))}
      {hasUnknown && entry('End not recorded', 'w-0.5 rounded-none bg-muted-foreground')}
    </ul>
  );
}

export function CostNote() {
  return (
    <p className="m-0 text-xs text-muted-foreground">The cost is the list-price estimate of the host, not the bill.</p>
  );
}
