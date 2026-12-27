// PROTOTYPE of #513: which icon marks a card of the lane quick? Throwaway. Never lands.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Board, Card } from '../types.ts';
import { boardKey, queryClient } from './query.ts';

type Drawing = [string, Record<string, string | number>][];
export const VARIANTS: { key: number; name: string; icon: Drawing | null }[] = [
  { key: 0, name: 'Today', icon: null },
  { key: 1, name: 'Bolt', icon: [['path', { d: 'M8.75 2 3 9.1h4.6L7.25 14 13 6.9H8.4Z' }]] },
  { key: 2, name: 'Skip', icon: [['path', { d: 'm3.5 4 4 4-4 4M8.5 4l4 4-4 4' }]] },
  { key: 3, name: 'Trunk', icon: [['path', { d: 'M2.25 8h8M6.75 4.5l3.5 3.5-3.5 3.5M13.5 3.25v9.5' }]] },
];

const asked = new URLSearchParams(location.search).get('v');
let current = VARIANTS.some(({ key }) => String(key) === asked) ? Number(asked) : 1;
let raw: Board | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useVariant = () => useSyncExternalStore(subscribe, () => current);

const EXAMPLES: [string, string, string, string][] = [
  ['502', 'quick', 'quick', 'Intent: The corners of the board columns are visible'],
  ['635', 'bug', 'plan', 'Intent: The dispatch hook accepts the result of a resumed task-loop child in a cloud project thread'],
  ['630', 'feature', 'implement', 'Intent: The lanes of Celetis finish in Claude Code cloud sessions, also when each step runs in its own container'],
  ['558', 'chore', 'chore', 'Intent: The minimum Claude Code version supports Opus 5.6 and Sonnet 5.6'],
  ['626', 'hotfix', 'hotfix', 'Intent: The Queue tab shows a running issue as running, not as stopped'],
];

export function shaped(board: Board): Board {
  raw = board;
  if (current === 0) return board;
  const next = structuredClone(board) as Board;
  const model = [...next.columns.needs, ...next.columns.idle].find((card) => card.number && !card.agent && !card.state);
  if (!model) return next;
  const examples = EXAMPLES.map(
    ([number, type, step, title]) =>
      ({
        ...model,
        number,
        type,
        step,
        title,
        url: 'https://github.com/ddinkov10/celetis/issues/' + number,
        comments: 0,
        effort: null,
        gate: type === 'quick' ? 'manual' : model.gate,
      }) as unknown as Card,
  );
  next.columns.needs = [...examples, ...next.columns.needs];
  const flow = next.flow as unknown as {
    lanes: Record<string, string[]>;
    stages: { name: string; steps: string[] }[];
    gates: Record<string, Record<string, string>>;
    steps: Record<string, unknown>;
  };
  flow.lanes.quick = ['quick'];
  flow.stages.find(({ name }) => name === 'Define')?.steps.push('quick');
  flow.gates.quick = { quick: 'manual' };
  flow.steps.quick = flow.steps.chore;
  return next;
}

function choose(key: number) {
  current = key;
  const url = new URL(location.href);
  url.searchParams.set('v', String(key));
  history.replaceState(history.state, '', url);
  if (raw) queryClient.setQueryData(boardKey, shaped(raw));
  for (const listener of listeners) listener();
}

export function Picker() {
  const active = useVariant();
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const [isReady, setReady] = useState(false);
  const [isPhone, setPhone] = useState(() => matchMedia('(max-width: 719px)').matches);
  useLayoutEffect(() => {
    const move = () => {
      setPhone(matchMedia('(max-width: 719px)').matches);
      const item = nav.current?.querySelector<HTMLElement>('[data-active]');
      if (!item || !highlight.current) return;
      highlight.current.style.width = item.offsetWidth + 'px';
      highlight.current.style.transform = 'translateX(' + item.offsetLeft + 'px)';
    };
    move();
    addEventListener('resize', move);
    return () => removeEventListener('resize', move);
  }, [active]);
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    const press = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const at = VARIANTS.findIndex(({ key }) => key === current);
      const next = /^[0-9]$/.test(event.key)
        ? VARIANTS.find(({ key }) => key === Number(event.key))
        : event.key === 'ArrowRight'
          ? VARIANTS[(at + 1) % VARIANTS.length]
          : event.key === 'ArrowLeft'
            ? VARIANTS[(at - 1 + VARIANTS.length) % VARIANTS.length]
            : undefined;
      if (next) choose(next.key);
    };
    document.addEventListener('keydown', press);
    return () => document.removeEventListener('keydown', press);
  }, []);
  return (
    <nav
      ref={nav}
      className="proto-picker"
      aria-label="Prototype variants"
      data-ready={isReady ? '' : undefined}
      data-position={isPhone ? 'top' : undefined}
    >
      <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
      {VARIANTS.map(({ key, name }) => (
        <button
          type="button"
          key={key}
          className="proto-picker-item"
          data-active={key === active ? '' : undefined}
          aria-current={key === active ? 'true' : undefined}
          onClick={() => choose(key)}
        >
          {name}
        </button>
      ))}
    </nav>
  );
}
