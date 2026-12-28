import { cn } from 'cn';
import type { ComponentProps, MouseEvent, ReactNode } from 'react';
import { Icon } from '../app/icon.tsx';
import { IssueCount } from '../board/parts.tsx';
import { FRAME } from '../board/row.tsx';
import { Button } from '../ui/button.tsx';
import { FRAME_INSET, FRAME_TITLE } from '../ui/card.tsx';

const PHONE_TAP = 'phone:min-h-11 phone:min-w-11';
const PRESS =
  'active:scale-none active:[transform:scale(0.97)] aria-disabled:active:scale-none aria-disabled:active:[transform:none]';
const ICON_PRESS = 'active:scale-none aria-disabled:active:scale-none';

export const isEnabled = (node: HTMLElement) => node.getAttribute('aria-disabled') !== 'true';
const pressed = (action: () => unknown) => (event: MouseEvent<HTMLButtonElement>) => {
  if (isEnabled(event.currentTarget)) action();
};

export function TextButton({
  text,
  control,
  label,
  variant = 'secondary',
  isDisabled = false,
  action,
}: {
  text: string;
  control: string;
  label?: string;
  variant?: ComponentProps<typeof Button>['variant'];
  isDisabled?: boolean;
  action: () => unknown;
}) {
  return (
    <Button
      variant={variant}
      size="action"
      className={`${PHONE_TAP} ${PRESS}`}
      data-control={control}
      aria-label={label}
      aria-disabled={isDisabled}
      onClick={pressed(action)}
    >
      {text}
    </Button>
  );
}

export function IconControl({
  name,
  label,
  control,
  title = label,
  isDisabled,
  action,
}: {
  name: string;
  label: string;
  control: string;
  title?: string;
  isDisabled: boolean;
  action: () => unknown;
}) {
  return (
    <Button
      variant="icon"
      size="icon"
      className={`${PHONE_TAP} ${ICON_PRESS}`}
      aria-label={label}
      title={title}
      data-control={control}
      aria-disabled={isDisabled}
      onClick={(event) => {
        event.stopPropagation();
        pressed(action)(event);
      }}
    >
      <Icon name={name} />
    </Button>
  );
}

export function QueueSection({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <section className={FRAME}>
      <div className={cn(FRAME_INSET, 'flex items-center gap-2 py-3')}>
        <h3 className={FRAME_TITLE}>{title}</h3>
        <IssueCount count={count} />
      </div>
      {children}
    </section>
  );
}
