import { cn } from 'cn';
import { type RefObject, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { Icon } from '../app/icon.tsx';
import { Value } from '../board/parts.tsx';
import { Button } from '../ui/button.tsx';
import { withCode } from '../ui/code.tsx';
import { Dialog, DialogBody, DialogFoot, DialogText } from '../ui/dialog.tsx';
import { ViewBoundary } from '../ui/view-boundary.tsx';
import { type UpdateShown, updateStore } from './state.ts';

const NOTE = 'm-0 mt-2.5 text-xs whitespace-pre-wrap wrap-anywhere';

export const useUpdate = () => useSyncExternalStore(updateStore.subscribe, updateStore.get);
const control = () => document.getElementById('update-open');
const whileOpen = (act: () => unknown) => () => void (updateStore.get().isOpen && act());

function ControlBody({ shown }: { shown: UpdateShown }) {
  const name = `${shown.label}, Celetis`;
  return (
    <Button
      variant="secondary"
      className={cn(
        'aria-disabled:cursor-wait aria-disabled:opacity-70 phone:min-h-11 phone:min-w-11',
        shown.isAccent &&
          'bg-[color-mix(in_srgb,var(--needs-tint)_10%,transparent)] text-needs [&:hover:not([aria-disabled=true])]:bg-[color-mix(in_srgb,var(--needs-tint)_13%,transparent)]',
      )}
      id="update-open"
      aria-controls="update-dialog"
      aria-expanded={shown.isOpen}
      aria-disabled={shown.isChecking}
      aria-label={name}
      aria-describedby={shown.value === null ? undefined : 'update-value'}
      title={name}
      onClick={updateStore.press}
    >
      <Icon name="refresh" />
      <span className="label">{shown.label}</span>
    </Button>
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
        <DialogText id="update-description">{shown.description}</DialogText>
        {shown.release && (
          <dl id="update-release" className="m-0 mt-2.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 [&_dd]:m-0">
            <Value name="Version" className="wrap-anywhere">
              {shown.release.version}
            </Value>
            <Value name="Revision" className="wrap-anywhere">
              {shown.release.revision}
            </Value>
            <Value name="Integrity" className="break-all">
              {shown.release.integrity}
            </Value>
          </dl>
        )}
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
            {withCode(shown.recovery)}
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
