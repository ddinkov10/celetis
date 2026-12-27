import { cn } from 'cn';
import { type ReactNode, useRef, useState } from 'react';
import { Icon } from '../app/icon.tsx';
import { Button } from '../ui/button.tsx';
import { Dialog, DialogBody, DialogFoot, DialogText } from '../ui/dialog.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu.tsx';
import { pauseAll, resumeAll, type Session, stopAll, useDemo } from './demo.ts';

const sessions = (count: number) => (count === 1 ? '1 session' : `${count} sessions`);

const useCounts = () => {
  const { phase, sessions: all } = useDemo();
  return {
    phase,
    all,
    works: all.filter((each) => each.at === 'works').length,
    waits: all.filter((each) => each.at === 'waits').length,
    live: all.filter((each) => each.at !== 'paused').length,
    cut: all.filter((each) => each.isCut).length,
  };
};

function StopAll({ isOpen, close }: { isOpen: boolean; close: () => void }) {
  const { live } = useCounts();
  const count = useRef(live);
  if (isOpen) count.current = live;
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !open && close()}
      isAlert
      isPersistent
      size="question"
      title={`Stop ${sessions(count.current)} now?`}
      initialFocus={cancel}
    >
      <DialogBody>
        <DialogText>
          Each agent ends in the middle of its step and loses the work of its current turn. The files stay in the
          worktree. A landing that runs finishes first. Resume all continues each step from its files.
        </DialogText>
      </DialogBody>
      <DialogFoot>
        <Button ref={cancel} variant="secondary" size="action" onClick={close}>
          Cancel
        </Button>
        <Button
          variant="primary"
          size="action"
          onClick={() => {
            close();
            stopAll();
          }}
        >
          Stop all now
        </Button>
      </DialogFoot>
    </Dialog>
  );
}

const useStop = (): [ReactNode, () => void] => {
  const [isOpen, setOpen] = useState(false);
  return [<StopAll key="stop" isOpen={isOpen} close={() => setOpen(false)} />, () => setOpen(true)];
};

const Entry = ({ icon, name, note, run }: { icon: string; name: string; note: string; run: () => void }) => (
  <DropdownMenuItem onClick={run} className="items-start [&_.icon]:mt-px">
    <Icon name={icon} />
    <span className="grid gap-0.5">
      <span className="text-foreground">{name}</span>
      <span className="text-xs text-pretty text-muted-foreground">{note}</span>
    </span>
  </DropdownMenuItem>
);

function HeaderMenu() {
  const { phase, live } = useCounts();
  const [stop, askStop] = useStop();
  const label = {
    run: 'Pause all',
    pausing: `Pausing, ${live} left`,
    stopping: 'Stopping',
    paused: 'Resume all',
  }[phase];
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="secondary" aria-label={`Sessions: ${label}`} className="phone:h-9 phone:px-2.5" />
          }
        >
          <Icon name={phase === 'paused' ? 'run' : phase === 'stopping' ? 'stop' : 'aside'} />
          <span className="phone:hidden">{label}</span>
          {phase === 'pausing' && <span className="not-phone:hidden">{live}</span>}
          <span className="-mr-1 grid rotate-90">
            <Icon name="chevron" />
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-[320px]">
          {phase === 'run' && (
            <Entry
              icon="aside"
              name="Pause all"
              note="Each session finishes its step and stops. Auto mode starts nothing new."
              run={pauseAll}
            />
          )}
          {phase !== 'run' && (
            <Entry icon="run" name="Resume all" note="Each session continues. Auto mode starts issues again." run={resumeAll} />
          )}
          {phase !== 'paused' && phase !== 'stopping' && (
            <Entry
              icon="stop"
              name="Stop all now…"
              note="Each session ends in the middle of its step."
              run={askStop}
            />
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {stop}
    </>
  );
}

function Bar() {
  const { phase, works, waits, live, cut, all } = useCounts();
  const [stop, askStop] = useStop();
  const [title, note] = {
    run: [`${sessions(works)} working`, waits > 0 ? `${waits} waits for you` : ''],
    pausing: [`Pausing, ${live} of ${all.length} left`, 'Each one finishes its step. Auto mode starts nothing new.'],
    stopping: [`Stopping ${sessions(live)}`, 'The files stay in the worktrees.'],
    paused: [
      `All ${all.length} sessions are paused`,
      cut > 0 ? `${cut} stopped in the middle of a step. Auto mode starts nothing new.` : 'Auto mode starts nothing until you resume.',
    ],
  }[phase] as [string, string];
  const isPaused = phase === 'paused';
  return (
    <section
      aria-label="Sessions"
      className="flex min-h-11 flex-none flex-wrap items-center gap-x-2.5 gap-y-2 rounded-xl border border-border bg-panel py-1.5 pr-2 pl-3 phone:p-3"
    >
      <span className={cn('grid flex-none', phase === 'run' ? 'text-working' : 'text-muted-foreground')}>
        <Icon name={phase === 'run' ? 'works' : phase === 'stopping' ? 'stop' : 'aside'} />
      </span>
      <p role="status" className="m-0 flex min-w-0 flex-1 flex-wrap gap-x-2.5 text-sm leading-[1.4]">
        <span className="font-medium text-foreground tabular-nums">{title}</span>
        {note && <span className="text-pretty text-muted-foreground">{note}</span>}
      </p>
      <div className="flex gap-1.5 phone:grid phone:w-full phone:auto-cols-fr phone:grid-flow-col phone:gap-2 phone:[&_button]:h-11">
        {phase === 'pausing' && (
          <Button variant="quiet" className="phone:border-border" onClick={resumeAll}>
            <Icon name="run" />
            Resume all
          </Button>
        )}
        {(phase === 'run' || phase === 'pausing') && (
          <Button variant={phase === 'run' ? 'quiet' : 'secondary'} className="phone:border-border" onClick={askStop}>
            <Icon name="stop" />
            Stop all now
          </Button>
        )}
        {phase === 'run' && (
          <Button variant="secondary" onClick={pauseAll}>
            <Icon name="aside" />
            Pause all
          </Button>
        )}
        {isPaused && (
          <Button variant="primary" onClick={resumeAll}>
            <Icon name="run" />
            Resume all
          </Button>
        )}
      </div>
      {stop}
    </section>
  );
}

const fate = (each: Session, phase: string): [string, string] => {
  if (each.at === 'paused') return ['check', each.isCut ? 'Stopped in the step' : 'Paused'];
  if (each.at === 'stopping') return ['stop', 'Stopping'];
  if (each.at === 'waits') return ['aside', 'Closes now, keeps the chat'];
  return phase === 'run' ? ['aside', `Finishes ${each.step}`] : ['works', `Finishes ${each.step}`];
};

function Checklist() {
  const { phase, all, live, cut } = useCounts();
  const [isOpen, setOpen] = useState(false);
  const [stop, askStop] = useStop();
  const text = {
    run: 'Each session finishes its step and stops there. Auto mode starts nothing until you resume.',
    pausing: `${live} of ${all.length} sessions still finish their step. You can close this window.`,
    stopping: 'The agents end now. The files stay in the worktrees.',
    paused:
      cut > 0
        ? `${cut} stopped in the middle of a step. Auto mode starts nothing until you resume.`
        : 'Each session finished its step. Auto mode starts nothing until you resume.',
  }[phase];
  const title = {
    run: `Pause ${sessions(all.length)}?`,
    pausing: 'Pausing all sessions',
    stopping: 'Stopping all sessions',
    paused: 'All sessions are paused',
  }[phase];
  return (
    <>
      <Button variant="secondary" className="phone:h-9" aria-label={phase === 'run' ? 'Pause all' : undefined} onClick={() => setOpen(true)}>
        <Icon name="aside" />
        <span className={phase === 'run' ? 'phone:hidden' : ''}>
          {{ run: 'Pause all', pausing: `Pausing, ${live} left`, stopping: 'Stopping', paused: 'Paused' }[phase]}
        </span>
      </Button>
      <Dialog open={isOpen} onOpenChange={setOpen} size="list" title={title}>
        <DialogBody>
          <DialogText>{text}</DialogText>
          <ul className="m-0 mt-4 grid list-none rounded-lg border border-border p-0">
            {all.map((each) => {
              const [icon, word] = fate(each, phase);
              return (
                <li
                  key={each.number}
                  className="flex min-w-0 items-center gap-3 border-t border-border px-3 py-2.5 first:border-t-0"
                >
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="truncate text-sm font-medium text-foreground">{each.title}</span>
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="font-mono">#{each.number}</span>
                      <span>{word}</span>
                    </span>
                  </span>
                  <span className={cn('flex-none', icon === 'works' ? 'text-working' : 'text-muted-foreground')}>
                    <Icon name={icon} />
                  </span>
                </li>
              );
            })}
          </ul>
        </DialogBody>
        <DialogFoot>
          {phase === 'pausing' && (
            <Button variant="secondary" size="action" onClick={resumeAll}>
              Resume all
            </Button>
          )}
          {(phase === 'run' || phase === 'pausing') && (
            <Button variant="secondary" size="action" onClick={askStop}>
              Stop all now
            </Button>
          )}
          {phase === 'run' && (
            <Button variant="primary" size="action" onClick={pauseAll}>
              Pause all
            </Button>
          )}
          {phase === 'paused' && (
            <Button variant="primary" size="action" onClick={resumeAll}>
              Resume all
            </Button>
          )}
        </DialogFoot>
      </Dialog>
      {stop}
    </>
  );
}

export function HeaderActs() {
  const { variant } = useDemo();
  return variant === 1 ? <HeaderMenu key="1" /> : variant === 3 ? <Checklist key="3" /> : null;
}
export function BoardBar() {
  return useDemo().variant === 2 ? <Bar /> : null;
}
