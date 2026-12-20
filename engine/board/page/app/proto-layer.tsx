// PROTOTYPE #544: the dialogs of the board, shown together to compare one form.
import { cn } from 'cn';
import { FIND_KEY } from '../shell.ts';
import { shellStore, useShellStore } from '../store.ts';
import { Button } from '../ui/button.tsx';
import { Kbd } from '../ui/kbd.tsx';
import { ProtoSwitch } from '../ui/proto-switch.tsx';
import { Icon } from './icon.tsx';

const STOP = {
  title: 'Stop the implement session of #493?',
  text: 'The agent ends and its tab closes. The issue moves to Idle as set aside, and auto mode skips it. Resume opens the saved session again.',
};
const KEYS: [string[], string][] = [
  [[FIND_KEY, '/'], 'Search the cards, history, and commands'],
  [['j', 'k'], 'Next or previous card'],
  [['h', 'l'], 'Card in the column to the left or right'],
  [['Enter'], 'Main button of the card'],
  [['Space'], 'Show the details of the card'],
  [['m'], 'All the actions of the card'],
  [['?'], 'Show this list'],
];
const PRESS = 'min-h-8 px-3.5 phone:min-h-11';

function ProtoKeys({ className }: { className?: string }) {
  return (
    <dl className={cn('m-0', className)}>
      {KEYS.map(([caps, text]) => (
        <div key={text} className="flex min-h-9 items-center gap-4 border-t border-border py-1.5 first:border-t-0">
          <dd className="m-0 min-w-0 flex-1 text-[0.8125rem] text-card-foreground">{text}</dd>
          <dt className="flex flex-none gap-1">{caps.map((cap) => <Kbd key={cap}>{cap}</Kbd>)}</dt>
        </div>
      ))}
    </dl>
  );
}

function ProtoSingle({ id, className }: { id: string; className?: string }) {
  const keys = useShellStore((state) => state.settings.keys);
  return (
    <div className={cn('flex min-h-11 items-center gap-4', className)}>
      <span id={`${id}-label`} className="min-w-0 flex-1 text-[0.8125rem] text-foreground">Single-key shortcuts</span>
      <ProtoSwitch id={id} checked={keys} onChange={(next) => shellStore.setKeys(next)} />
    </div>
  );
}

const Close = () => (
  <Button variant="icon" size="icon" className="-me-1.5 phone:size-11" aria-label="Close"><Icon name="close" /></Button>
);


export function ProtoLayer() {
  return (
        <div id="proto-layer" className="fixed inset-0 z-[100] flex flex-wrap content-center items-center justify-center gap-5 overflow-auto p-6 bg-black/50 phone:content-end phone:p-0 phone:pt-6">
          <section className="w-[min(400px,calc(100vw-32px))] overflow-hidden rounded-xl border border-border bg-card shadow-float phone:w-full phone:rounded-b-none">
            <div className="flex min-h-12 items-center gap-3 border-b border-border ps-4 pe-4"><h3 className="m-0 text-sm leading-[1.4] font-semibold text-balance text-foreground flex-1">{STOP.title}</h3><Close /></div>
            <p className="m-0 text-[0.78125rem] leading-normal text-pretty text-card-foreground px-4 py-4">{STOP.text}</p>
            <div className="flex justify-end gap-2 border-t border-border px-4 py-3 phone:grid phone:grid-cols-2"><Button variant="secondary" size="action" className={PRESS}>Cancel</Button><Button variant="primary" size="action" className={PRESS}>Stop session</Button></div>
          </section>
          <section className="w-[min(400px,calc(100vw-32px))] overflow-hidden rounded-xl border border-border bg-card shadow-float phone:w-full phone:rounded-b-none">
            <div className="flex min-h-12 items-center gap-3 border-b border-border ps-4 pe-4"><h3 className="m-0 text-sm leading-[1.4] font-semibold text-balance text-foreground flex-1">Update Celetis</h3><Close /></div>
            <p className="m-0 text-[0.78125rem] leading-normal text-pretty text-card-foreground px-4 py-4">Sessions keep running. The daemon restarts when the update is done.</p>
            <div className="flex justify-end gap-2 border-t border-border px-4 py-3 phone:grid phone:grid-cols-2"><Button variant="secondary" size="action" className={PRESS}>Later</Button><Button variant="primary" size="action" className={PRESS}>Update and restart</Button></div>
          </section>
          <section className="w-[min(400px,calc(100vw-32px))] overflow-hidden rounded-xl border border-border bg-card shadow-float phone:w-full phone:rounded-b-none">
            <div className="flex min-h-12 items-center gap-3 border-b border-border ps-4 pe-4"><h3 className="m-0 text-sm leading-[1.4] font-semibold text-balance text-foreground flex-1">Keyboard shortcuts</h3><Close /></div>
            <ProtoKeys className="px-4 py-1" />
            <ProtoSingle id="l1-keys" className="border-t border-border px-4" />
          </section>
        </div>
  );
}
