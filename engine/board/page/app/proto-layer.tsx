// PROTOTYPE #544: the dialogs of the board, shown together to compare one form.
import { Button } from '../ui/button.tsx';

export function ProtoLayer() {
  return (
    <div id="proto-layer" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50">
      <Button variant="primary" size="action">Dialogs</Button>
    </div>
  );
}
