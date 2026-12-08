const ITEMS = [
  ['0', 'Today'],
  ['1', 'One system'],
] as const;

export const pickedKey = () => {
  const v = new URLSearchParams(location.search).get('v');
  return ITEMS.some(([key]) => key === v) ? (v as string) : '1';
};

const go = (key: string) => {
  if (key === pickedKey()) return;
  const url = new URL(location.href);
  url.searchParams.set('v', key);
  location.replace(url);
};

export function mountPicker() {
  const active = pickedKey();
  const nav = document.createElement('nav');
  nav.className = 'proto-picker';
  nav.setAttribute('aria-label', 'Prototype variants');
  const highlight = document.createElement('span');
  highlight.className = 'proto-picker-highlight';
  highlight.setAttribute('aria-hidden', 'true');
  nav.append(highlight);
  const items = ITEMS.map(([key, name]) => {
    const item = document.createElement('button');
    item.className = 'proto-picker-item';
    item.type = 'button';
    item.textContent = name;
    item.toggleAttribute('data-active', key === active);
    if (key === active) item.setAttribute('aria-current', 'true');
    item.addEventListener('click', () => go(key));
    nav.append(item);
    return item;
  });
  document.body.append(nav);
  const place = () => {
    const item = items[ITEMS.findIndex(([key]) => key === active)];
    highlight.style.width = `${item.offsetWidth}px`;
    highlight.style.transform = `translateX(${item.offsetLeft}px)`;
  };
  place();
  window.addEventListener('resize', place);
  document.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const index = ITEMS.findIndex(([key]) => key === active);
    if (ITEMS.some(([key]) => key === event.key)) go(event.key);
    else if (event.key === 'ArrowRight') go(ITEMS[(index + 1) % ITEMS.length][0]);
    else if (event.key === 'ArrowLeft') go(ITEMS[(index - 1 + ITEMS.length) % ITEMS.length][0]);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => nav.setAttribute('data-ready', '')));
}
