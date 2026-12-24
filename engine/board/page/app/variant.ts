import { useSyncExternalStore } from 'react';

// PROTOTYPE (#546): 0 = Today, 1 = the accepted variant.
export const VARIANTS = ['Today', 'Needs you first'];
let at = new URLSearchParams(location.search).get('v') === '0' ? 0 : 1;
const listeners = new Set<() => void>();
export const showVariant = (next: number) => {
  at = next;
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
    () => at,
  );
