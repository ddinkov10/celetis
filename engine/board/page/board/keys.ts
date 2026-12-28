import type { Action } from '../../types.ts';
import { FIND_KEY, type Tab } from '../shell.ts';
import { shellStore } from '../store.ts';
import { copy, openUrl } from '../ui.ts';
import { actionsOf, mainOf, pathOf } from './actions.ts';
import { closeDetails, openDetails, screen, setTab } from './state.ts';

export const STOPS = '.card[data-key], .epic-row';
export const FOLD = '.wait-fold > summary';
export const isStop = (node: Element) => !node.closest('.epic-children[hidden], details:not([open])');
export const reachable = (node: HTMLElement | null | undefined) =>
  node?.closest('.epic-children[hidden]')?.closest('.epic-group')?.querySelector<HTMLElement>('.epic-row') ??
  node?.closest('details:not([open])')?.querySelector<HTMLElement>('summary') ??
  node;
export const columnId = (col: Element) => col.id || col.getAttribute('aria-labelledby') || 'hold';
export const stopKey = (node: HTMLElement) => node.dataset.key ?? node.dataset.group ?? '';
export const columnStop = (column: string | null | undefined) => {
  const col = [...document.querySelectorAll<HTMLElement>('#columns .col')].find((each) => columnId(each) === column);
  return col?.querySelector<HTMLElement>(`:is(${STOPS})[tabindex="0"]`) ?? col?.querySelector<HTMLElement>('.empty');
};

export const move = (across: number, down: number) => {
  const cols = [...document.querySelectorAll<HTMLElement>('#columns .col')];
  const lists = cols.map((col) => [...col.querySelectorAll<HTMLElement>(STOPS)].filter(isStop));
  const active = document.activeElement as HTMLElement | null;
  const current = active?.closest?.<HTMLElement>(STOPS) ?? null;
  const fold = active?.closest?.(FOLD) ?? null;
  const at = fold
    ? cols.findIndex((col) => col.contains(fold))
    : lists.findIndex((list) => current !== null && list.includes(current));
  const list = lists[at];
  if (!list || (!current && !fold)) return lists.flat()[0]?.focus();
  const row = current
    ? list.indexOf(current)
    : list.filter((node) => node.compareDocumentPosition(fold as Node) & Node.DOCUMENT_POSITION_FOLLOWING).length;
  if (down && !current) return list[down > 0 ? row : row - 1]?.focus();
  if (down) return list[Math.min(Math.max(row + down, 0), list.length - 1)]?.focus();
  for (let next = at + across; next >= 0 && next < lists.length; next += across) {
    const other = lists[next] as HTMLElement[];
    if (other.length) return other[Math.min(row, other.length - 1)]?.focus();
  }
};

export const showHints = (key: string | null) => {
  const entry = key === null ? undefined : screen.index().byKey.get(key);
  const pairs = entry
    ? [
        ['Enter', mainOf(entry.card)?.label ?? 'Details'],
        ['Space', 'Details'],
        ['o', entry.card.url ? 'Open' : null],
        ['c', pathOf(entry.card) ? 'Copy' : null],
        ['s', entry.card.aside ? 'Set aside' : entry.card.stop ? 'Stop' : null],
        ['m', 'Menu'],
      ]
    : [
        ['j', 'k', 'Move'],
        [FIND_KEY, 'Search'],
      ];
  shellStore.setInputs({ hints: pairs.flatMap((pair) => (pair.at(-1) ? [pair as string[]] : [])) });
};

const shell = () => shellStore.get().shell;
const showTab = (tab: Tab) => {
  if (shell().details !== null) closeDetails(false);
  setTab(tab);
};
export const isOpen = (tab: Tab) => shell().area === 'board' && shell().tab === tab;
export const toggleHistory = () => showTab(isOpen('history') ? 'agents' : 'history');
export const toggleView = () => showTab(isOpen('pipeline') ? 'agents' : 'pipeline');

const SHORT: Record<string, () => void> = {
  j: () => move(0, 1),
  k: () => move(0, -1),
  h: () => move(-1, 0),
  l: () => move(1, 0),
  d: toggleHistory,
  v: toggleView,
};
const ARROWS: Record<string, () => void> = {
  ArrowDown: () => move(0, 1),
  ArrowUp: () => move(0, -1),
  ArrowLeft: () => move(-1, 0),
  ArrowRight: () => move(1, 0),
};

const cardPress = (node: HTMLElement, key: string): (() => void) | undefined => {
  const cardKey = node.dataset.key as string;
  const entry = screen.index().byKey.get(cardKey);
  if (ARROWS[key]) return ARROWS[key];
  if (!entry) return undefined;
  const { card } = entry;
  const act = (action: Action) => (action.href ? openUrl(action.href) : void screen.press(card, action));
  const presses: Record<string, () => void> = {
    Enter: () => {
      const main = mainOf(card);
      if (main) act(main);
      else openDetails(cardKey);
    },
    ' ': () => openDetails(cardKey),
    o: () => openUrl(card.url),
    c: () => {
      const path = pathOf(card);
      if (path) void copy(path, 'path');
    },
    s: () => {
      const head = actionsOf(card).find((action) => action.id === 'aside' || action.id === 'stop');
      if (head) act(head);
    },
    m: () => screen.openMenu(cardKey),
  };
  return presses[key];
};

const pressOf = (event: KeyboardEvent): (() => void) | undefined => {
  const { key } = event;
  if (key === 'Escape')
    return shell().area === 'board' && shell().details !== null && screen.get().menu === null
      ? () => closeDetails(true)
      : undefined;
  const isBoardShown =
    shell().area === 'board' && shell().details === null && (shell().tab === 'agents' || shell().tab === 'pipeline');
  if (!isBoardShown && key !== 'd' && key !== 'v') return undefined;
  const active = document.activeElement as HTMLElement | null;
  const press =
    (active?.matches('.card[data-key]') && cardPress(active, key)) ||
    (active?.matches('.epic-row') && ARROWS[key]) ||
    undefined;
  return press ?? (shellStore.get().settings.keys ? SHORT[key] : undefined);
};

export const handleKey = (event: KeyboardEvent): boolean => {
  const target = event.target as Element;
  if (
    screen.get().stopFor !== null ||
    target.closest?.(
      '[data-slot="dropdown-menu-content"]:not([data-agent-menu]), [data-slot="dialog-content"][data-open]',
    )
  )
    return false;
  const press = pressOf(event);
  if (!press) return false;
  event.preventDefault();
  press();
  return true;
};
