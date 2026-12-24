import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { showVariant, useVariant, VARIANTS } from './variant.ts';

export function ProtoPicker() {
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const at = useVariant();
  const [box, setBox] = useState({ width: 0, left: 0 });
  const [isReady, setReady] = useState(false);
  useLayoutEffect(() => {
    document.documentElement.dataset.v = String(at);
    const item = items.current[at];
    if (item) setBox({ width: item.offsetWidth, left: item.offsetLeft });
  }, [at]);
  useEffect(() => {
    requestAnimationFrame(() => setReady(true));
    const press = (event: KeyboardEvent) => {
      const { target } = event;
      if (target instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable))
        return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === '0' || event.key === '1') showVariant(Number(event.key));
    };
    document.addEventListener('keydown', press);
    return () => document.removeEventListener('keydown', press);
  }, []);
  return (
    <nav className="proto-picker" aria-label="Prototype variants" data-ready={isReady ? '' : undefined}>
      <span
        className="proto-picker-highlight"
        aria-hidden="true"
        style={{ width: box.width, transform: `translateX(${box.left}px)` }}
      />
      {VARIANTS.map((name, index) => (
        <button
          key={name}
          type="button"
          ref={(node) => {
            items.current[index] = node;
          }}
          className="proto-picker-item"
          data-active={index === at ? '' : undefined}
          aria-current={index === at ? 'true' : undefined}
          onClick={() => showVariant(index)}
        >
          {name}
        </button>
      ))}
    </nav>
  );
}