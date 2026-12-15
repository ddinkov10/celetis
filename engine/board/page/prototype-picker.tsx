import { useLayoutEffect, useRef, useState } from 'react';
import { boardKey, queryClient } from './query.ts';

// PROTOTYPE #515: the variant picker of PICKER.md. Throwaway.
const ITEMS = [
  { key: 0, name: 'Today' },
  { key: 1, name: 'Progress' },
];

const initial = () => {
  const v = new URLSearchParams(location.search).get('v');
  return ITEMS.some((item) => String(item.key) === v) ? Number(v) : 1;
};

export function PrototypePicker() {
  const [current, setCurrent] = useState(initial);
  const [isPhone, setPhone] = useState(() => matchMedia('(max-width: 719px)').matches);
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const select = (key: number) => {
    if (!ITEMS.some((item) => item.key === key)) return;
    setCurrent(key);
    const url = new URL(location.href);
    url.searchParams.set('v', String(key));
    history.replaceState(history.state, '', url);
    void queryClient.invalidateQueries({ queryKey: boardKey });
  };
  useLayoutEffect(() => {
    const move = () => {
      const el = buttons.current[ITEMS.findIndex((item) => item.key === current)];
      if (!el || !highlight.current) return;
      highlight.current.style.width = `${el.offsetWidth}px`;
      highlight.current.style.transform = `translateX(${el.offsetLeft}px)`;
    };
    move();
    window.addEventListener('resize', move);
    return () => window.removeEventListener('resize', move);
  }, [current]);
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => nav.current?.setAttribute('data-ready', '')),
    );
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const at = ITEMS.findIndex((item) => item.key === currentRef.current);
      if (/^[0-9]$/.test(event.key) && ITEMS.some((item) => item.key === Number(event.key))) select(Number(event.key));
      else if (event.key === 'ArrowRight') select((ITEMS[(at + 1) % ITEMS.length] as { key: number }).key);
      else if (event.key === 'ArrowLeft') select((ITEMS[(at - 1 + ITEMS.length) % ITEMS.length] as { key: number }).key);
    };
    document.addEventListener('keydown', onKey);
    const phone = matchMedia('(max-width: 719px)');
    const onPhone = () => setPhone(phone.matches);
    phone.addEventListener('change', onPhone);
    return () => {
      phone.removeEventListener('change', onPhone);
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey);
    };
  }, []);
  const currentRef = useRef(current);
  currentRef.current = current;
  return (
    <nav
      ref={nav}
      className="proto-picker"
      aria-label="Prototype variants"
      data-position={isPhone ? 'top' : undefined}
    >
      <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
      {ITEMS.map((item, index) => (
        <button
          key={item.key}
          ref={(el) => {
            buttons.current[index] = el;
          }}
          type="button"
          className="proto-picker-item"
          data-active={item.key === current ? '' : undefined}
          aria-current={item.key === current ? 'true' : undefined}
          onClick={() => select(item.key)}
        >
          {item.name}
        </button>
      ))}
    </nav>
  );
}
