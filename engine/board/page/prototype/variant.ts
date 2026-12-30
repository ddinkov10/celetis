// PROTOTYPE of #573, throwaway. Not for the trunk.
import { useSyncExternalStore } from 'react';

export const VARIANTS = ['Today', 'In Needs you', 'Own section', 'With work'] as const;

const fromUrl = () => {
  const v = new URLSearchParams(location.search).get('v') ?? '';
  return /^[0-3]$/.test(v) ? Number(v) : 1;
};

let state = { v: process.env.NODE_ENV === 'production' ? 0 : fromUrl(), mount: 0 };
const listeners = new Set<() => void>();

export const pickVariant = (v: number) => {
  state = { v, mount: state.mount + 1 };
  const url = new URL(location.href);
  url.searchParams.set('v', String(v));
  history.replaceState(history.state, '', url);
  for (const listener of listeners) listener();
};

export const useVariant = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
