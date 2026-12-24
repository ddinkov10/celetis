import { useEffect } from 'react';
import { agentStore } from '../agents/state.ts';
import { handleKey } from '../board/keys.ts';
import { screen } from '../board/state.ts';
import { openPalette, paletteStore } from '../palette/state.ts';
import { isShortcutsOpen, openShortcuts } from '../shortcuts/shortcuts.tsx';
import { shellStore } from '../store.ts';

const settings = () => shellStore.get().settings;

const KEYS: Record<string, () => void> = {
  r: () => void shellStore.refresh(),
  '?': () => {
    agentStore.closeMenu();
    openShortcuts();
  },
  '/': () => {
    agentStore.closeMenu();
    openPalette();
  },
};

export function useGlobalKeys(): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        (event.target instanceof Node && document.querySelector('#update-dialog[data-open]')?.contains(event.target))
      )
        return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        agentStore.closeMenu();
        if (!paletteStore.get().isOpen) openPalette();
        return;
      }
      if (document.getElementById('agent-picker')?.contains(event.target as Node)) return;
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isShortcutsOpen() ||
        paletteStore.get().isOpen ||
        screen.get().stopFor !== null ||
        document.querySelector('[data-slot="dialog-content"][data-open]')
      )
        return;
      if ((event.target as Element).closest?.<HTMLElement>('input, textarea, select, [contenteditable]')) return;
      if (handleKey(event)) return;
      const press = settings().keys && KEYS[event.key];
      if (!press) return;
      event.preventDefault();
      press();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
}
