import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { choose, useDemo } from './demo.ts';

const NAMES = ['Today', 'Header menu', 'Session bar', 'Checklist'];

export function Picker() {
  const { variant } = useDemo();
  const nav = useRef<HTMLElement>(null);
  const [box, setBox] = useState({ left: 0, width: 0 });
  useLayoutEffect(() => {
    const move = () => {
      const item = nav.current?.querySelectorAll<HTMLElement>('.proto-picker-item')[variant];
      if (item) setBox({ left: item.offsetLeft, width: item.offsetWidth });
    };
    move();
    addEventListener('resize', move);
    return () => removeEventListener('resize', move);
  }, [variant]);
  useEffect(() => {
    setTimeout(() => {
    [...document.querySelectorAll<HTMLElement>('#pb-board, #dests button')]
      .find((each) => each.checkVisibility() && each.textContent?.includes('Board'))
      ?.click();
    }, 150);
    requestAnimationFrame(() => requestAnimationFrame(() => nav.current?.setAttribute('data-ready', '')));
  }, []);
  return (
    <nav ref={nav} className="proto-picker" aria-label="Prototype variants">
      <span
        className="proto-picker-highlight"
        aria-hidden="true"
        style={{ width: box.width, transform: `translateX(${box.left}px)` }}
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
