import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';
import { Card, CardTitle, FRAME_INSET } from './card.tsx';

export const SETTINGS_ROW = 'ms-4 border-t border-border pe-4 phone:ms-3 phone:pe-3';

export function SettingsCard({
  id,
  title,
  note,
  children,
  ...props
}: Omit<ComponentProps<'section'>, 'ref' | 'title'> & { id: string; title: string; note?: string }) {
  return (
    <Card
      id={id}
      inset="none"
      className="min-w-0 flex-none overflow-hidden shadow-raise"
      aria-labelledby={`${id}-title`}
      {...props}
    >
      <div className={cn(FRAME_INSET, 'pt-3.5 pb-2.5')}>
        <CardTitle id={`${id}-title`}>{title}</CardTitle>
        {note && <p className="m-0 mt-0.5 max-w-[65ch] text-xs text-pretty text-muted-foreground">{note}</p>}
      </div>
      {children}
    </Card>
  );
}

export function SettingsRow({
  id,
  label,
  help,
  value,
  className,
  children,
}: {
  id: string;
  label: string;
  help?: ReactNode;
  value?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn(SETTINGS_ROW, 'py-2.5', className)}>
      <div className="flex min-h-7 items-center gap-4 phone:min-h-11">
        <span id={`${id}-label`} className="min-w-0 flex-1 text-sm text-foreground">
          {label}
        </span>
        {value !== undefined && (
          <span className="min-w-0 text-end text-sm wrap-anywhere text-muted-foreground tabular-nums">{value}</span>
        )}
        {children}
      </div>
      {help && (
        <p id={`${id}-help`} className="m-0 max-w-[52ch] text-xs text-pretty text-muted-foreground">
          {help}
        </p>
      )}
    </div>
  );
}
