import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export function ProtoPicker() {
  const item = useRef<HTMLButtonElement>(null);
  const [box, setBox] = useState({ width: 0, left: 0 });
  const [isReady, setReady] = useState(false);
  useLayoutEffect(() => {
    if (item.current) setBox({ width: item.current.offsetWidth, left: item.current.offsetLeft });
  }, []);
  useEffect(() => {
    requestAnimationFrame(() => setReady(true));
  }, []);
  return (
    <nav
      className="proto-picker"
      aria-label="Prototype variants"
      data-position="top"
      data-ready={isReady ? '' : undefined}
    >
      <span
        className="proto-picker-highlight"
        aria-hidden="true"
        style={{ width: box.width, transform: `translateX(${box.left}px)` }}
      />
      <button type="button" ref={item} className="proto-picker-item" data-active="" aria-current="true">
        Site bar
      </button>
    </nav>
  );
}
