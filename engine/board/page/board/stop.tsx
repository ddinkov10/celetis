import { useRef } from 'react';
import { StopDialogToday } from '../today/stop.tsx';
import { Button } from '../ui/button.tsx';
import { DialogFoot, DialogText, ProtoDialog } from '../ui/proto-dialog.tsx';
import { useVariant } from '../ui/proto-variant.tsx';
import { pressAct, stopText } from './actions.ts';
import { columnStop } from './keys.ts';
import { screen, useScreen } from './state.ts';

export function StopDialog() {
  return useVariant() === 0 ? <StopDialogToday /> : <StopOne />;
}

function StopOne() {
  const stopFor = useScreen((state) => state.stopFor);
  const cancel = useRef<HTMLButtonElement>(null);
  const shown = useRef(stopFor);
  const column = useRef<string | null>(null);
  if (stopFor !== null && stopFor !== shown.current) {
    shown.current = stopFor;
    column.current = screen.index().byKey.get(stopFor.key)?.column ?? null;
  }
  const current = shown.current;

  const focusAfter = () => {
    if (current === null) return true;
    const card = document.querySelector<HTMLElement>(`#tp-board .card[data-key="${CSS.escape(current.key)}"]`);
    if (card?.isConnected) return card;
    const name = screen.index().byKey.get(current.key)?.column ?? column.current;
    return columnStop(`col-${name}`) ?? true;
  };

  const stop = () => {
    if (current === null) return;
    const { card } = current;
    screen.closeStop();
    void pressAct('stops', card, '/api/stop', { number: card.number, sessionId: card.sessionId }, stopText(card));
  };

  return (
    <ProtoDialog
      open={stopFor !== null}
      onOpenChange={(isOpen) => !isOpen && screen.closeStop()}
      isAlert
      title={current ? `Stop the ${current.card.step} session of #${current.card.number}?` : ''}
      popup={{ initialFocus: cancel, finalFocus: focusAfter }}
    >
      <DialogText className="overflow-auto p-4">
        The agent ends and its tab closes. The issue moves to Idle as set aside, and auto mode skips it. Resume opens the
        saved session again.
      </DialogText>
      <DialogFoot>
        <Button ref={cancel} variant="secondary" size="action" onClick={screen.closeStop}>Cancel</Button>
        <Button variant="primary" size="action" onClick={stop}>Stop session</Button>
      </DialogFoot>
    </ProtoDialog>
  );
}