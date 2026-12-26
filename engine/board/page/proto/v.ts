import { useSyncExternalStore } from 'react';

export const VARIANTS = ['Today', 'Quiet', 'Rows', 'State first'] as const;

const read = () => {
  const found = new URLSearchParams(location.search).get('v');
  const v = found === null ? Number.NaN : Number(found);
  return Number.isInteger(v) && v >= 0 && v < VARIANTS.length ? v : 1;
};
let v = read();
let round = 0;
const listeners = new Set<() => void>();
const stamp = () => {
  document.documentElement.dataset.protoV = String(v);
};
stamp();

export const setV = (next: number) => {
  v = next;
  round += 1;
  const url = new URL(location.href);
  url.searchParams.set('v', String(v));
  history.replaceState(null, '', url);
  stamp();
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useV = () => useSyncExternalStore(subscribe, () => v);
export const useRound = () => useSyncExternalStore(subscribe, () => round);
