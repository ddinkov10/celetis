import { cn } from 'cn';
import { type ComponentProps, type MouseEvent, type ReactNode, useState } from 'react';
import { Icon } from '../app/icon.tsx';
import { IssueCount } from '../board/parts.tsx';
import { FRAME } from '../board/row.tsx';
import { Button } from '../ui/button.tsx';
import { FRAME_HEAD, FRAME_TITLE } from '../ui/card.tsx';

const PHONE_TAP = 'phone:min-h-11 phone:min-w-11';

export const isEnabled = (node: HTMLElement) => node.getAttribute('aria-disabled') !== 'true';
const pressed = (action: () => unknown) => (event: MouseEvent<HTMLButtonElement>) => {
  if (isEnabled(event.currentTarget)) action();
};

function useRun(action: () => unknown) {
  const [isRunning, setRunning] = useState(false);
  const run = async () => {
    setRunning(true);
    try {
      await action();
    } finally {
      setRunning(false);
    }
  };
  return [isRunning, pressed(run)] as const;
}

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
  const [isRunning, press] = useRun(action);
  return (
    <Button
      variant={variant}
      size="action"
      className={PHONE_TAP}
      data-control={control}
      aria-label={label}
      aria-disabled={isDisabled}
      isBusy={isRunning}
      onClick={press}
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
  const [isRunning, press] = useRun(action);
  return (
    <Button
      variant="icon"
      size="icon"
      className={PHONE_TAP}
      aria-label={label}
      title={title}
      data-control={control}
      aria-disabled={isDisabled}
      aria-busy={isRunning || undefined}
      onClick={(event) => {
        event.stopPropagation();
        press(event);
      }}
    >
      <Icon name={isRunning ? 'works' : name} />
    </Button>
  );
}

export function QueueSection({ title, count, children }: { title: string; count: number | null; children: ReactNode }) {
  return (
    <section className={FRAME}>
      <div className={cn(FRAME_HEAD, 'gap-2')}>
        <h3 className={FRAME_TITLE}>{title}</h3>
        {count !== null && <IssueCount count={count} />}
      </div>
      {children}
    </section>
  );
}
