import { useSyncExternalStore } from 'react';
import { SectionLabel } from '../board/parts.tsx';
import { FIND_KEY } from '../shell.ts';
import { shellStore, useShellStore } from '../store.ts';
import { Dialog, DialogBody } from '../ui/dialog.tsx';
import { Kbd } from '../ui/kbd.tsx';
import { SettingsRow } from '../ui/settings.tsx';
import { Switch } from '../ui/switch.tsx';
import { ViewBoundary } from '../ui/view-boundary.tsx';

const listeners = new Set<() => void>();
let isOpen = false;

const setOpen = (next: boolean) => {
  if (next === isOpen) return;
  isOpen = next;
  for (const listener of listeners) listener();
};

export const openShortcuts = () => setOpen(true);
export const isShortcutsOpen = () => isOpen;
// The palette opens over this dialog with no nesting, so an Esc or an outside press reaches both.
const isCovered = () => document.querySelector('[data-slot="palette"][data-open]') !== null;

const subscribe = (listener: () => void) => {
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
      [['Enter'], 'Main button of the card, or its details, or the issues of the group'],
      [['Space'], 'Show the details of the card, or the issues of the group'],
      [['Esc'], 'Hide the details'],
      [['m'], 'All the actions of the card'],
      [['o'], 'Open the issue'],
      [['c'], 'Copy the path of the card'],
      [['s'], 'Set the card aside, or stop its session'],
    ],
  ],
];

export function Shortcuts() {
  const open = useSyncExternalStore(subscribe, isShortcutsOpen);
  const keys = useShellStore((state) => state.settings.keys);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next || !isCovered()) && setOpen(next)}
      size="list"
      title="Keyboard shortcuts"
    >
      <ViewBoundary snapshot={keys} fallback={null}>
        <DialogBody
          className="p-0 focus-visible:-outline-offset-2"
          tabIndex={0}
          role="region"
          aria-label="List of shortcuts"
        >
          {GROUPS.map(([name, rows]) => (
            <section key={name} className="px-4">
              <SectionLabel level="h3" className="pt-3.5 pb-1">
                {name}
              </SectionLabel>
              <dl className="m-0">
                {rows.map(([caps, text]) => (
                  <div key={text} className="flex min-h-[30px] flex-row-reverse items-center gap-4 py-1">
                    <dt className="flex flex-none gap-1">
                      {caps.map((cap) => (
                        <Kbd key={cap}>{cap}</Kbd>
                      ))}
                    </dt>
                    <dd className="m-0 min-w-0 flex-1 text-[0.8125rem] text-card-foreground">{text}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </DialogBody>
        <div className="flex flex-none border-t border-border px-4 py-2.5">
          <SettingsRow
            id="keys-dialog"
            label="Single-key shortcuts"
            help="The keys of a focused card always work."
            className="w-full border-0 p-0"
          >
            <Switch id="keys-dialog" checked={keys} onCheckedChange={(next) => shellStore.setKeys(next)} />
          </SettingsRow>
        </div>
      </ViewBoundary>
    </Dialog>
  );
}
