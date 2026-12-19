// PROTOTYPE for #540. The picker of the prototype skill: 0 is Today, 1 is the accepted variant.
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

declare const process: { env: { NODE_ENV?: string } };
const NAMES = ['Today', 'Menu'];
const asked = new URLSearchParams(location.search).get('v');
let current = asked === '0' ? 0 : 1;
const listeners = new Set<() => void>();
const choose = (next: number) => {
  current = next;
  const url = new URL(location.href);
  url.searchParams.set('v', String(next));
  history.replaceState(null, '', url);
  for (const listener of listeners) listener();
};
export const useVariant = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );

export function Picker() {
  const variant = useVariant();
  const nav = useRef<HTMLElement>(null);
  const [mark, setMark] = useState({ width: 0, left: 0 });
  const [isReady, setReady] = useState(false);
  useLayoutEffect(() => {
    const item = nav.current?.querySelectorAll<HTMLElement>('.proto-picker-item')[variant];
    if (item) setMark({ width: item.offsetWidth, left: item.offsetLeft });
  }, [variant]);
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    const press = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      if (event.key === '0' || event.key === '1') choose(Number(event.key));
      else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') choose(1 - current);
    };
    document.addEventListener('keydown', press);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', press);
    };
  }, []);
  if (process.env.NODE_ENV === 'production') return null;
  return (
    <nav
      data-position={matchMedia('(max-width: 719px)').matches ? 'top' : undefined}
      className="proto-picker" aria-label="Prototype variants" data-ready={isReady ? '' : undefined} ref={nav}>
      <span
        className="proto-picker-highlight"
        aria-hidden="true"
        style={{ width: mark.width, transform: `translateX(${mark.left}px)` }}
      />
      {NAMES.map((name, at) => (
        <button
          key={name}
          type="button"
          className="proto-picker-item"
          data-active={at === variant ? '' : undefined}
          aria-current={at === variant ? 'true' : undefined}
          onClick={() => choose(at)}
        >
          {name}
        </button>
      ))}
    </nav>
  );
}
