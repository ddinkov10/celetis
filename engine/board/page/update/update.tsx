import { cn } from 'cn';
import { type RefObject, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { Icon } from '../app/icon.tsx';
import { Button } from '../ui/button.tsx';
import { Dialog, DialogBody, DialogFoot, DialogText } from '../ui/dialog.tsx';
import { ViewBoundary } from '../ui/view-boundary.tsx';
import { type UpdateShown, updateStore } from './state.ts';

const NOTE = 'm-0 mt-2.5 text-xs whitespace-pre-wrap wrap-anywhere';

const useUpdate = () => useSyncExternalStore(updateStore.subscribe, updateStore.get);
const control = () => document.getElementById('update-open');
const whileOpen = (act: () => unknown) => () => void (updateStore.get().isOpen && act());

function ControlBody({ shown }: { shown: UpdateShown }) {
  const name = `${shown.label}, Celetis`;
  return (
    <button
      type="button"
      className={cn(
        'inline-flex min-h-6 flex-none items-center gap-[7px] rounded-[6px] [border:0] px-2 py-0 font-sans text-[0.75rem] leading-none font-normal aria-disabled:cursor-wait aria-disabled:bg-[var(--fill)] aria-disabled:text-working phone:min-h-11 phone:min-w-11 [&_.icon]:size-[13px]',
        shown.isAccent
          ? 'bg-[color-mix(in_srgb,var(--needs-tint)_10%,transparent)] text-needs [&:hover]:bg-[color-mix(in_srgb,var(--needs-tint)_13%,transparent)]'
          : 'bg-transparent text-muted-foreground [&:hover:not([aria-disabled=true])]:bg-accent [&:hover:not([aria-disabled=true])]:text-foreground',
        !shown.isAccent && !shown.isChecking && '-me-2',
      )}
      id="update-open"
      aria-controls="update-dialog"
      aria-expanded={shown.isOpen}
      aria-disabled={shown.isChecking}
      aria-label={name}
      title={name}
      onClick={updateStore.press}
    >
      <Icon name="refresh" />
      <span className="label">{shown.label}</span>
    </button>
  );
}

export function UpdateControl() {
  const shown = useUpdate();
  return (
    <ViewBoundary snapshot={shown} fallback={null}>
      <ControlBody shown={shown} />
    </ViewBoundary>
  );
}

function Content({ shown, title }: { shown: UpdateShown; title: RefObject<HTMLHeadingElement | null> }) {
  const focusedBefore = document.activeElement;
  const start = useRef<HTMLButtonElement>(null);
  const check = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if ((focusedBefore === start.current && !shown.showStart) || (focusedBefore === check.current && !shown.showCheck))
      title.current?.focus();
  });
  return (
    <>
      <DialogBody>
        <DialogText id="update-description">
          {shown.description}
          {shown.release && (
            <span
              id="update-release"
              className="mt-2.5 block font-mono text-[0.6875rem] leading-[1.6] whitespace-pre-line wrap-anywhere text-muted-foreground"
            >
              {shown.release}
            </span>
          )}
        </DialogText>
        {shown.isProgressBusy && (
          <p
            id="update-progress"
            aria-hidden="true"
            className="m-0 mt-3 flex items-center gap-2 text-xs text-working before:size-[7px] before:flex-none before:rounded-full before:bg-current before:content-['']"
          >
            {shown.progress}
          </p>
        )}
        {shown.diagnostic && (
          <p id="update-error" className={cn(NOTE, 'text-[color:var(--danger)]')}>
            {shown.diagnostic}
          </p>
        )}
        {shown.recovery && (
          <p id="update-recovery" className={cn(NOTE, 'text-card-foreground')}>
            {shown.recovery}
          </p>
        )}
      </DialogBody>
      <DialogFoot>
        <Button variant="secondary" size="action" id="update-later" onClick={updateStore.close}>
          {shown.later}
        </Button>
        <Button
          ref={check}
          variant="primary"
          size="action"
          id="update-check"
          hidden={!shown.showCheck}
          aria-disabled={shown.isCheckDisabled}
          onClick={whileOpen(updateStore.check)}
        >
          Check again
        </Button>
        <Button
          ref={start}
          variant="primary"
          size="action"
          id="update-start"
          hidden={!shown.showStart}
          aria-disabled={shown.isStartDisabled}
          onClick={whileOpen(updateStore.confirm)}
        >
          {shown.startLabel}
        </Button>
      </DialogFoot>
    </>
  );
}

export function UpdateDialog() {
  const shown = useUpdate();
  const title = useRef<HTMLHeadingElement>(null);
  return (
    <>
      <p className="sr-only" id="update-status" role="status" aria-live="polite">
        {shown.status}
      </p>
      <Dialog
        open={shown.isOpen}
        onOpenChange={(next) => !next && updateStore.close()}
        isPersistent
        size="question"
        title={shown.title}
        titleId="update-title"
        titleRef={title}
        initialFocus={title}
        finalFocus={control}
        popup={{ id: 'update-dialog' }}
      >
        <ViewBoundary snapshot={shown} fallback={null}>
          <Content shown={shown} title={title} />
        </ViewBoundary>
      </Dialog>
    </>
  );
}
