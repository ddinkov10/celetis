import { useSyncExternalStore } from 'react';
import { FIND_KEY } from '../shell.ts';
import { shellStore, useShellStore } from '../store.ts';
import { ShortcutsToday } from '../today/shortcuts.tsx';
import { Kbd } from '../ui/kbd.tsx';
import { ProtoDialog } from '../ui/proto-dialog.tsx';
import { ProtoSwitch } from '../ui/proto-switch.tsx';
import { useVariant } from '../ui/proto-variant.tsx';
import { ViewBoundary } from '../ui/view-boundary.tsx';

const listeners = new Set<() => void>();
let isOpen = false;

export const setOpen = (next: boolean) => {
  if (next === isOpen) return;
  isOpen = next;
  for (const listener of listeners) listener();
};

export const openShortcuts = () => setOpen(true);
export const isShortcutsOpen = () => isOpen;
// The palette opens over this dialog with no nesting, so an Esc or an outside press reaches both.
const isCovered = () => document.querySelector('[data-slot="palette"]') !== null;

export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const GROUPS: [string, [string[], string][]][] = [
  [
    'On the board',
    [
      [[FIND_KEY, '/'], 'Search the cards, history, and commands'],
      [['j', 'k'], 'Next or previous card or epic group'],
      [['h', 'l'], 'Card in the column to the left or right'],
      [['v'], 'Change between the tabs Agents and Pipeline'],
      [['d'], 'Open or close the tab History'],
      [['r'], 'Read the issues again'],
      [['?'], 'Show this list'],
    ],
  ],
  [
    'On a focused card or epic group',
    [
      [['↑', '↓', '←', '→'], 'Move to the next card in that direction'],
      [['Enter'], 'Main button of the card, or show the issues of the group'],
      [['Space'], 'Show the details of the card, or the issues of the group'],
      [['Esc'], 'Hide the details'],
      [['m'], 'All the actions of the card'],
      [['o'], 'Open the issue'],
      [['c'], 'Copy the command or the path of the card'],
      [['s'], 'Set the card aside, or stop its session'],
    ],
  ],
];

export function Shortcuts() {
  return useVariant() === 0 ? <ShortcutsToday /> : <ShortcutsOne />;
}

function ShortcutsOne() {
  const open = useSyncExternalStore(subscribe, isShortcutsOpen);
  const keys = useShellStore((state) => state.settings.keys);
  return (
    <ProtoDialog open={open} onOpenChange={(next) => (next || !isCovered()) && setOpen(next)} title="Keyboard shortcuts" className="w-[min(480px,calc(100vw-32px))]">
      <ViewBoundary snapshot={keys} fallback={null}>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-2" tabIndex={0} role="region" aria-label="List of shortcuts">
          {GROUPS.map(([name, rows]) => (
            <section key={name}>
              <h3 className="m-0 pt-3.5 pb-1 text-xs font-semibold text-foreground">{name}</h3>
              <dl className="m-0">
                {rows.map(([caps, text]) => (
                  <div key={text} className="flex min-h-[30px] flex-row-reverse items-center gap-4 py-1">
                    <dt className="flex flex-none gap-1">{caps.map((cap) => <Kbd key={cap}>{cap}</Kbd>)}</dt>
                    <dd className="m-0 min-w-0 flex-1 text-[0.8125rem] text-card-foreground">{text}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <div className="flex flex-none items-center gap-4 border-t border-border px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <span id="keys-dialog-label" className="text-[0.8125rem] text-foreground">Single-key shortcuts</span>
            <p id="keys-dialog-help" className="m-0 text-xs text-pretty text-muted-foreground">The keys of a focused card always work.</p>
          </div>
          <ProtoSwitch id="keys-dialog" checked={keys} onChange={(next) => shellStore.setKeys(next)} />
        </div>
      </ViewBoundary>
    </ProtoDialog>
  );
}
