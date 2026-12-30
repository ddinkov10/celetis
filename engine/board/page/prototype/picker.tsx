// PROTOTYPE of #573, throwaway. Not for the trunk.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { shellStore } from '../store.ts';
import { pickVariant, useVariant, VARIANTS } from './variant.ts';

const show = (v: number) =>
  shellStore.setShell({ ...shellStore.get().shell, area: v === 3 ? 'home' : 'board', tab: 'agents', details: null });

const pick = (v: number) => {
  pickVariant(v);
  show(v);
};

export function Picker() {
  const { v } = useVariant();
  const picker = useRef<HTMLElement>(null);
  const [place, setPlace] = useState({ width: 0, left: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const item = picker.current?.querySelectorAll<HTMLElement>('.proto-picker-item')[v];
      if (item) setPlace({ width: item.offsetWidth, left: item.offsetLeft });
    };
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, [v]);
  useEffect(() => {
    queueMicrotask(() => show(v));
    requestAnimationFrame(() => requestAnimationFrame(() => picker.current?.setAttribute('data-ready', '')));
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.defaultPrevented || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const now = Number(new URLSearchParams(location.search).get('v') ?? 1);
      if (/^[0-3]$/.test(event.key)) pick(Number(event.key));
      else if (event.key === 'ArrowRight') pick((now + 1) % VARIANTS.length);
      else if (event.key === 'ArrowLeft') pick((now + VARIANTS.length - 1) % VARIANTS.length);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  return (
    <nav ref={picker} className="proto-picker" aria-label="Prototype variants">
      <span
        className="proto-picker-highlight"
        aria-hidden="true"
        style={{ width: place.width, transform: `translateX(${place.left}px)` }}
      />
      {VARIANTS.map((name, at) => (
        <button
          key={name}
          type="button"
          className="proto-picker-item"
          data-active={at === v ? '' : undefined}
          aria-current={at === v ? 'true' : undefined}
          onClick={() => pick(at)}
        >
          {name}
        </button>
      ))}
    </nav>
  );
}
