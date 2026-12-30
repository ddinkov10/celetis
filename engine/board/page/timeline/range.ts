import { useSyncExternalStore } from 'react';
import { rangeOf } from '../../timeline.ts';
import { phone } from '../store.ts';

export type Hours = 3 | 6 | 12;
type Range = Readonly<{ end: number | null; hours: Hours }>;

let state: Range = { end: null, hours: phone.matches ? 3 : 6 };
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const emit = (next: Range) => {
  state = next;
  for (const listener of listeners) listener();
};

export const setHours = (hours: Hours) => emit({ ...state, hours });
export const moveTo = (end: number | null, now: number) => {
  const { to, isFollowing } = rangeOf(end, state.hours, now);
  emit({ ...state, end: isFollowing ? null : to });
};
export const useRange = (): Range => useSyncExternalStore(subscribe, () => state);
