import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

const NAMES = ['Today', 'Clock'];
const listeners = new Set<() => void>();
const asked = new URLSearchParams(location.search).get('v');
let current = asked === '0' ? 0 : 1;

const pick = (next: number) => {
  current = next;
  const url = new URL(location.href);
  url.searchParams.set('v', String(next));
  history.replaceState(history.state, '', url);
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
  const [place, setPlace] = useState<{ left: number; width: number } | null>(null);
  const [isReady, setReady] = useState(false);
  const isPhone = useSyncExternalStore(
    (listener) => {
      const query = matchMedia('(max-width: 719px)');
      query.addEventListener('change', listener);
      return () => query.removeEventListener('change', listener);
    },
    () => matchMedia('(max-width: 719px)').matches,
  );
  useLayoutEffect(() => {
    const item = nav.current?.querySelectorAll<HTMLElement>('.proto-picker-item')[variant];
    if (item) setPlace({ left: item.offsetLeft, width: item.offsetWidth });
  }, [variant]);
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === '0' || event.key === '1') pick(Number(event.key));
      else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !target.closest('[role=tablist],[role=radiogroup],[role=group]'))
        pick(1 - current);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return (
    <nav ref={nav} className="proto-picker" aria-label="Prototype variants" data-ready={isReady ? '' : undefined} data-position={isPhone ? 'top' : undefined}>
      <span
        className="proto-picker-highlight"
        aria-hidden="true"
        style={place ? { width: place.width, transform: `translateX(${place.left}px)` } : undefined}
      />
      {NAMES.map((name, at) => (
        <button
          key={name}
          type="button"
          className="proto-picker-item"
          data-active={at === variant ? '' : undefined}
          aria-current={at === variant ? 'true' : undefined}
          onClick={() => pick(at)}
        >
          {name}
        </button>
      ))}
    </nav>
  );
}
