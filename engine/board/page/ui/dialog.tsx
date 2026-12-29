import { AlertDialog as Alert } from '@base-ui/react/alert-dialog';
import { Dialog as Plain } from '@base-ui/react/dialog';
import { cn } from 'cn';
import { type ComponentProps, type ReactNode, type Ref, useLayoutEffect, useRef } from 'react';
import { Icon } from '../app/icon.tsx';
import { Button } from './button.tsx';
import { TITLE_TRACKING } from './card.tsx';

const BACKDROP =
  'fixed inset-0 isolate z-[110] bg-black/50 backdrop-blur-[2px] transition-opacity ease-[cubic-bezier(0.2,0.8,0.2,1)] data-starting-style:opacity-0 data-ending-style:pointer-events-none data-ending-style:opacity-0';
const FADE = {
  center: 'duration-200 data-ending-style:duration-150',
  search: 'duration-[160ms] data-ending-style:duration-[120ms]',
};
const FRAME =
  'fixed z-[110] flex flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-float outline-none transition-[opacity,transform] ease-[cubic-bezier(0.2,0.8,0.2,1)] data-ending-style:pointer-events-none data-ending-style:opacity-0 data-ending-style:[transform:translateY(8px)_scale(0.98)]';
const SHEET =
  'phone:inset-x-0 phone:top-auto phone:bottom-0 phone:w-full phone:translate-x-0 phone:translate-y-0 phone:rounded-b-none phone:border-x-0 phone:border-b-0 phone:pb-[env(safe-area-inset-bottom)]';
const CENTER = `top-1/2 left-1/2 max-h-[calc(100dvh-32px)] -translate-x-1/2 -translate-y-1/2 animate-rise-in duration-150 ${SHEET}`;
const SIZE = {
  question: `${CENTER} w-[min(400px,calc(100vw-32px))]`,
  list: `${CENTER} w-[min(480px,calc(100vw-32px))]`,
  search:
    'top-[12vh] left-1/2 max-h-[min(70vh,560px)] w-[min(640px,calc(100vw-32px))] -translate-x-1/2 animate-rise-in-fast duration-[120ms] phone:top-3 phone:max-h-[calc(100dvh-24px)] phone:w-[calc(100vw-24px)]',
};

export function DialogCloseButton() {
  return (
    <Plain.Close
      render={
        <Button
          variant="icon"
          size="icon"
          className="-me-1.5 [border:0] focus-visible:-outline-offset-2 phone:size-11"
          aria-label="Close"
        />
      }
    >
      <Icon name="close" />
    </Plain.Close>
  );
}

export const DialogBody = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn('min-h-0 flex-1 overflow-y-auto p-4', className)} {...props} />
);

export const DialogFoot = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-none justify-end gap-2 border-t border-border px-4 py-3 phone:grid phone:auto-cols-fr phone:grid-flow-col [&_button]:min-h-8 [&_button]:px-3.5 phone:[&_button]:min-h-11">
    {children}
  </div>
);

export const DialogText = (props: Omit<Plain.Description.Props, 'className'>) => (
  <Plain.Description className="m-0 text-sm leading-normal text-pretty text-card-foreground" {...props} />
);

type DialogProps = {
  open: boolean;
  onOpenChange: Plain.Root.Props['onOpenChange'];
  isAlert?: boolean;
  isPersistent?: boolean;
  size: keyof typeof SIZE;
  title?: string;
  titleId?: string;
  titleRef?: Ref<HTMLHeadingElement>;
  initialFocus?: Plain.Popup.Props['initialFocus'];
  finalFocus?: () => HTMLElement | true | null;
  popup?: Omit<Plain.Popup.Props, 'className' | 'children' | 'initialFocus' | 'finalFocus'> & {
    [key: `data-${string}`]: string;
  };
  children: ReactNode;
};

export function Dialog({
  open,
  onOpenChange,
  isAlert,
  isPersistent,
  size,
  title,
  titleId,
  titleRef,
  initialFocus,
  finalFocus,
  popup,
  children,
}: DialogProps) {
  const prior = useRef<Element | null>(null);
  const wasOpen = useRef(false);
  const portal = useRef<HTMLDivElement>(null);
  if (open && !wasOpen.current) prior.current = document.activeElement;
  useLayoutEffect(() => {
    const focused = document.activeElement;
    // A dialog can close by itself under the open search, and the search then keeps the focus.
    const isFocusOurs = !focused || focused === document.body || portal.current?.contains(focused);
    if (!open && wasOpen.current && isFocusOurs) {
      const asked = finalFocus?.();
      const target = asked instanceof HTMLElement ? asked : prior.current;
      if (target instanceof HTMLElement && target.isConnected && target !== document.body)
        target.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  });
  const Part = (isAlert ? Alert : Plain) as typeof Plain;
  return (
    <Part.Root open={open} onOpenChange={onOpenChange} disablePointerDismissal={isPersistent}>
      <Part.Portal ref={portal}>
        <Part.Backdrop
          className={cn(BACKDROP, FADE[size === 'search' ? 'search' : 'center'])}
          onMouseDown={isPersistent ? (event) => event.preventDefault() : undefined}
        />
        <Part.Popup
          data-slot="dialog-content"
          initialFocus={initialFocus}
          finalFocus={false}
          {...popup}
          className={cn(FRAME, SIZE[size])}
        >
          {title !== undefined && (
            <div className="flex min-h-12 flex-none items-center gap-3 border-b border-border px-4">
              <Part.Title
                id={titleId}
                ref={titleRef}
                tabIndex={-1}
                className={cn(
                  'm-0 min-w-0 flex-1 py-2.5 text-base leading-[1.4] font-semibold text-balance text-foreground outline-none',
                  TITLE_TRACKING,
                )}
              >
                {title}
              </Part.Title>
              <DialogCloseButton />
            </div>
          )}
          {children}
        </Part.Popup>
      </Part.Portal>
    </Part.Root>
  );
}
