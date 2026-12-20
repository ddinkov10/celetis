// PROTOTYPE #544: one settings row and one pick-one control.
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';
import { Icon } from '../app/icon.tsx';
import { Card, CardTitle } from './card.tsx';

export const SEGMENTS = 'flex w-fit max-w-full gap-0.5 rounded-[9px] border border-border bg-secondary p-0.5';
export const SEGMENT =
  'inline-flex h-[26px] flex-none cursor-pointer items-center justify-center rounded-[7px] border border-transparent px-2.5 text-[0.78125rem] leading-none font-medium whitespace-nowrap text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2 data-checked:border-border-strong data-checked:bg-card data-checked:text-foreground data-checked:shadow-raise data-disabled:cursor-not-allowed data-disabled:opacity-45 phone:h-11 phone:min-w-11 [&_.icon]:size-3.5';

export function SettingsCard({ id, title, note, children, ...props }: Omit<ComponentProps<'section'>, 'ref' | 'title'> & { id: string; title: string; note?: string }) {
  return (
    <Card id={id} inset="none" className="min-w-0 flex-none overflow-hidden shadow-raise" aria-labelledby={`${id}-title`} {...props}>
      <div className="px-4 pt-3.5 pb-2.5">
        <CardTitle id={`${id}-title`}>{title}</CardTitle>
        {note && <p className="m-0 mt-0.5 max-w-[65ch] text-xs text-pretty text-muted-foreground">{note}</p>}
      </div>
      {children}
    </Card>
  );
}

export function SettingsRow({ id, label, help, value, className, children }: { id: string; label: string; help?: ReactNode; value?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <div className={cn('ms-4 border-t border-border py-2.5 pe-4', className)}>
      <div className="flex min-h-7 items-center gap-4 phone:min-h-11">
        <span id={`${id}-label`} className="min-w-0 flex-1 text-[0.8125rem] text-foreground">{label}</span>
        {value !== undefined && <span className="min-w-0 text-end text-[0.8125rem] wrap-anywhere text-muted-foreground tabular-nums">{value}</span>}
        {children}
      </div>
      {help && <p id={`${id}-help`} className="m-0 max-w-[52ch] text-xs text-pretty text-muted-foreground">{help}</p>}
    </div>
  );
}

export type Segment<T extends string> = { value: T; text: string; icon?: string; control?: string; isDisabled?: boolean };
export function Segments<T extends string>({ value, onChange, items, ...props }: { value: T; onChange(next: T): void; items: Segment<T>[] } & Pick<ComponentProps<'div'>, 'aria-label' | 'aria-labelledby'>) {
  return (
    <RadioGroup value={value} onValueChange={(next) => onChange(next as T)} className={SEGMENTS} {...props}>
      {items.map((item) => (
        <Radio.Root key={item.value} value={item.value} disabled={item.isDisabled} data-control={item.control} aria-label={item.icon && item.text} title={item.icon && item.text} className={cn(SEGMENT, item.icon && 'w-9 px-0 phone:w-11')}>
          {item.icon ? <Icon name={item.icon} /> : item.text}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
