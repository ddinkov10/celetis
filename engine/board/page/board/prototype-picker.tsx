// PROTOTYPE #576: the variant picker. Throwaway.
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import './prototype-picker.css';

const NAMES = ['Today', 'One act'] as const;
const read = () => {
  const value = new URLSearchParams(location.search).get('v');
  return value === '0' ? 0 : 1;
};
let current = read();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const select = (next: number) => {
  current = next;
  const url = new URL(location.href);
  url.searchParams.set('v', String(next));
  history.replaceState(history.state, '', url);
  for (const listener of listeners) listener();
};

export const useVariant = () => useSyncExternalStore(subscribe, () => current);

export function PrototypePicker() {
  const variant = useVariant();
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const move = () => {
      const item = nav.current?.querySelectorAll<HTMLElement>('.proto-picker-item')[variant];
      if (!item || !highlight.current) return;
      highlight.current.style.width = `${item.offsetWidth}px`;
      highlight.current.style.transform = `translateX(${item.offsetLeft}px)`;
    };
    move();
    window.addEventListener('resize', move);
    return () => window.removeEventListener('resize', move);
  }, [variant]);
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => nav.current?.setAttribute('data-ready', '')));
    const key = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === '0' || event.key === '1') select(Number(event.key));
      else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') select(1 - current);
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  if (process.env.NODE_ENV === 'production') return null;
  return (
    <nav ref={nav} className="proto-picker" aria-label="Prototype variants">
      <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
      {NAMES.map((name, at) => (
        <button
          key={name}
          type="button"
          className="proto-picker-item"
          data-active={at === variant ? '' : undefined}
          aria-current={at === variant ? 'true' : undefined}
          onClick={() => select(at)}
        >
          {name}
        </button>
      ))}
    </nav>
  );
}
