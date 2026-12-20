// PROTOTYPE #544: one frame for each dialog of the board.
import { AlertDialog as Alert } from '@base-ui/react/alert-dialog';
import { Dialog as Plain } from '@base-ui/react/dialog';
import { cn } from 'cn';
import { type ComponentProps, type ReactNode, type Ref, useEffect, useRef } from 'react';
import { Icon } from '../app/icon.tsx';
import { Button } from './button.tsx';

const BACKDROP = 'fixed inset-0 isolate z-[110] bg-black/50 backdrop-blur-[2px] data-ending-style:pointer-events-none';
const FRAME =
  'fixed z-[110] flex flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-float outline-none data-ending-style:pointer-events-none';
const PLACE = {
  center:
    'top-1/2 left-1/2 max-h-[calc(100dvh-32px)] w-[min(400px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 animate-rise-in phone:inset-x-0 phone:top-auto phone:bottom-0 phone:w-full phone:translate-x-0 phone:translate-y-0 phone:rounded-b-none phone:border-x-0 phone:border-b-0 phone:pb-[env(safe-area-inset-bottom)]',
  top: 'top-[12vh] left-1/2 max-h-[min(70vh,560px)] w-[min(640px,calc(100vw-32px))] -translate-x-1/2 animate-rise-in-fast phone:top-3 phone:max-h-[calc(100dvh-24px)] phone:w-[calc(100vw-24px)]',
};

export const CloseButton = () => (
  <Plain.Close render={<Button variant="icon" size="icon" className="-me-1.5 [border:0] focus-visible:-outline-offset-2 phone:size-11" aria-label="Close" />}>
    <Icon name="close" />
  </Plain.Close>
);

export function DialogHead({ children }: { children: ReactNode }) {
  return <div className="flex min-h-12 flex-none items-center gap-3 border-b border-border px-4">{children}</div>;
}

export function DialogFoot({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex flex-none justify-end gap-2 border-t border-border px-4 py-3 phone:grid phone:auto-cols-fr phone:grid-flow-col [&_button]:min-h-8 [&_button]:px-3.5 [&_button[hidden]]:hidden phone:[&_button]:min-h-11',
        className,
      )}
      {...props}
    />
  );
}

type Props = {
  open: boolean;
  onOpenChange: Plain.Root.Props['onOpenChange'];
  onOpenChangeComplete?: Plain.Root.Props['onOpenChangeComplete'];
  isAlert?: boolean;
  isPersistent?: boolean;
  place?: keyof typeof PLACE;
  title?: string;
  titleRef?: Ref<HTMLHeadingElement>;
  className?: string;
  popup?: Omit<Plain.Popup.Props, 'className' | 'children'> & { [key: `data-${string}`]: string };
  children: ReactNode;
};

export function ProtoDialog({ open, onOpenChange, onOpenChangeComplete, isAlert, isPersistent, place = 'center', title, titleRef, className, popup, children }: Props) {
  const prior = useRef<Element | null>(null);
  const wasOpen = useRef(false);
  if (open && !wasOpen.current) prior.current = document.activeElement;
  useEffect(() => void (wasOpen.current = open), [open]);
  const Part = (isAlert ? Alert : Plain) as typeof Plain;
  const back = () => (prior.current instanceof HTMLElement && prior.current.isConnected ? prior.current : true);
  return (
    <Part.Root open={open} onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete} {...(isPersistent && { disablePointerDismissal: true })}>
      <Part.Portal>
        <Part.Backdrop className={BACKDROP} />
        <Part.Popup finalFocus={back} {...popup} className={cn(FRAME, PLACE[place], className)}>
          {title !== undefined && (
            <DialogHead>
              <Part.Title ref={titleRef} tabIndex={-1} className="m-0 min-w-0 flex-1 py-2.5 text-sm leading-[1.4] font-semibold text-balance text-foreground outline-none">
                {title}
              </Part.Title>
              <CloseButton />
            </DialogHead>
          )}
          {children}
        </Part.Popup>
      </Part.Portal>
    </Part.Root>
  );
}

export const DialogText = ({ className, ...props }: Plain.Description.Props) => (
  <Plain.Description className={cn('m-0 text-[0.78125rem] leading-normal text-pretty text-card-foreground', className)} {...props} />
);
