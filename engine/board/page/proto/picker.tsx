import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { setV, useV, VARIANTS } from './v.ts';

export function Picker() {
  const v = useV();
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const [isReady, setReady] = useState(false);
  useLayoutEffect(() => {
    const move = () => {
      const item = nav.current?.querySelector<HTMLElement>('[data-active]');
      if (!item || !highlight.current) return;
      highlight.current.style.width = `${item.offsetWidth}px`;
      highlight.current.style.transform = `translateX(${item.offsetLeft}px)`;
    };
    move();
    addEventListener('resize', move);
    return () => removeEventListener('resize', move);
  });
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
  }, []);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const n = Number(event.key);
      if (event.key !== ' ' && Number.isInteger(n) && n >= 0 && n < VARIANTS.length) setV(n);
      else if (event.key === 'ArrowRight') setV((v + 1) % VARIANTS.length);
      else if (event.key === 'ArrowLeft') setV((v - 1 + VARIANTS.length) % VARIANTS.length);
    };
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  }, [v]);
  return (
    <nav
      ref={nav}
      className="proto-picker"
      aria-label="Prototype variants"
      data-position="top"
      data-ready={isReady ? '' : undefined}
    >
      <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
      {VARIANTS.map((name, at) => (
        <button
          key={name}
          type="button"
          className="proto-picker-item"
          data-active={at === v ? '' : undefined}
          aria-current={at === v ? 'true' : undefined}
          onClick={() => setV(at)}
        >
          {name}
        </button>
      ))}
    </nav>
  );
}
