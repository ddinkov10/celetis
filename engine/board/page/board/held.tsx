import { useEffect, useId, useRef, useState } from 'react';
import { commandHost, diffCommand, landCommand } from '../../commands.ts';
import type { Board, Card, HeldView } from '../../types.ts';
import { Button, TAP } from '../ui/button.tsx';
import { Dialog, DialogBody, DialogFoot, DialogText } from '../ui/dialog.tsx';
import { announce, copy } from '../ui.ts';
import { discardHeld, landHeld } from './actions.ts';
import { Command } from './command.tsx';
import { MetaLine } from './meta.tsx';
import { WARNING } from './parts.tsx';
import { screen } from './state.ts';

const short = (sha: string) => sha.slice(0, 7);

function Moved({ card, held, id }: { card: Card; held: HeldView; id: string }) {
  if (held.state !== 'held' || held.tip === held.head) return null;
  if (held.tip === null)
    return (
      <p id={id} className={WARNING}>
        {`The board cannot read the branch tip of #${card.number}, so Land is off. Check the lane branch.`}
      </p>
    );
  const host = commandHost(screen.read() as Board);
  return (
    <div className="flex flex-col gap-2.5">
      <p id={id} className={WARNING}>
        {`The lane branch moved from head ${short(held.head)} to ${short(held.tip)}. Land takes it only while it still carries the held change.`}
      </p>
      <Command command={diffCommand(held.head, held.tip)} />
      {card.number !== null && <Command command={landCommand(host, card.number, 'new state')} />}
    </div>
  );
}

export function HeldPanel({ card }: { card: Card }) {
  const { held } = card;
  const noteId = useId();
  const [isOpen, setOpen] = useState(false);
  const [pressed, setPressed] = useState<'land' | 'discard' | null>(null);
  const [refused, setRefused] = useState<{ head: string; line: string } | null>(null);
  const pressing = useRef(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const isLanding = pressed === 'land' || Boolean(card.landing);
  const isDiscarding = pressed === 'discard';
  const isBusy = isLanding || isDiscarding;
  const isOff = held?.state === 'held' && held.tip === null;
  useEffect(() => {
    if (isLanding) {
      announce('Landing');
      setOpen(false);
    }
  }, [isLanding]);
  useEffect(() => {
    if (isDiscarding) announce('Discarding');
  }, [isDiscarding]);
  const press = async (kind: 'land' | 'discard', act: () => Promise<unknown>) => {
    if (isBusy || pressing.current) return;
    pressing.current = true;
    setPressed(kind);
    try {
      await act();
    } finally {
      pressing.current = false;
      setPressed(null);
    }
  };
  const land = () => {
    if (!held || isOff) return;
    void press('land', async () => {
      setRefused(null);
      const line = await landHeld(card, held);
      if (line !== null) setRefused({ head: held.head, line });
    });
  };
  return (
    <>
      <div data-held="" className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5">
        {held && (
          <MetaLine
            className="leading-none"
            parts={[
              {
                key: 'head',
                content: (
                  <span title="Head commit">
                    {'head '}
                    <button
                      type="button"
                      aria-label={`Copy the full head SHA ${short(held.head)}`}
                      title="Copy the full head SHA"
                      className={`${TAP} inline-flex min-h-6 cursor-pointer items-center rounded-[3px] border-0 bg-transparent p-0 font-[inherit] text-[inherit] underline decoration-dotted transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-ring`}
                      onClick={() => void copy(held.head, 'head SHA')}
                    >
                      {short(held.head)}
                    </button>
                  </span>
                ),
              },
              { key: 'patch', content: <span title="Patch ID">{`patch ${short(held.patch)}`}</span> },
            ]}
          />
        )}
        <div className="ml-auto inline-flex flex-none items-center gap-1">
          {held && (
            <Button
              variant="primary"
              size="action"
              aria-disabled={isOff || isBusy ? 'true' : undefined}
              aria-describedby={held.state === 'held' && held.tip !== held.head ? noteId : undefined}
              aria-busy={isLanding ? 'true' : undefined}
              onClick={land}
            >
              {isLanding ? 'Landing' : 'Land'}
            </Button>
          )}
          <Button
            variant="quiet"
            size="action"
            aria-disabled={isBusy ? 'true' : undefined}
            aria-busy={isDiscarding ? 'true' : undefined}
            onClick={() => {
              if (!isBusy) setOpen(true);
            }}
          >
            {isDiscarding ? 'Discarding' : 'Discard'}
          </Button>
        </div>
      </div>
      {held && <Moved card={card} held={held} id={noteId} />}
      {held && refused?.head === held.head && <p className={WARNING}>{refused.line}</p>}
      <Dialog
        open={isOpen}
        onOpenChange={setOpen}
        isAlert
        isPersistent
        size="question"
        title={`Discard #${card.number}?`}
        initialFocus={cancel}
      >
        <DialogBody>
          <DialogText>
            The issue closes as wontfix and the worktree goes. The commits stay on the origin branch.
          </DialogText>
        </DialogBody>
        <DialogFoot>
          <Button ref={cancel} variant="secondary" size="action" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="action"
            onClick={() => {
              setOpen(false);
              void press('discard', () => discardHeld(card));
            }}
          >
            Discard change
          </Button>
        </DialogFoot>
      </Dialog>
    </>
  );
}
