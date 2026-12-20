// PROTOTYPE #544: the switch between Today (0) and the picked form (1).
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

const NAMES = ['Today', 'One form'];
const listeners = new Set<() => void>();
let key = new URLSearchParams(location.search).get('v') === '0' ? 0 : 1;
const get = () => key;
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const setKey = (next: number) => {
  key = next;
  const url = new URL(location.href);
  url.searchParams.set('v', String(next));
  history.replaceState(history.state, '', url);
  for (const listener of listeners) listener();
};
export const useVariant = () => useSyncExternalStore(subscribe, get);

export function ProtoPicker() {
  const active = useVariant();
  const nav = useRef<HTMLElement>(null);
  const [place, setPlace] = useState({ x: 4, width: 0 });
  const [isReady, setReady] = useState(false);
  useLayoutEffect(() => {
    const item = nav.current?.querySelectorAll<HTMLElement>('.proto-picker-item')[active];
    if (item) setPlace({ x: item.offsetLeft, width: item.offsetWidth });
    requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
  }, [active]);
  useLayoutEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === '0' || event.key === '1') setKey(Number(event.key));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return (
    <nav className="proto-picker" aria-label="Prototype variants" data-position="top" data-ready={isReady ? '' : undefined} ref={nav}>
      <span className="proto-picker-highlight" aria-hidden="true" style={{ width: place.width, transform: `translateX(${place.x}px)` }} />
      {NAMES.map((name, at) => (
        <button key={name} type="button" className="proto-picker-item" data-active={at === active ? '' : undefined} aria-current={at === active ? 'true' : undefined} onClick={() => setKey(at)}>
          {name}
        </button>
      ))}
    </nav>
  );
}
