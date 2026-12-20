import type { DaemonRequest } from './types.ts';

export type AutoRequest = Extract<DaemonRequest, { kind: 'auto' }>;
export type Carried = AutoRequest | Readonly<{ refused: string }>;

export function autoAtStart(carried: Carried | null, unattended: boolean): AutoRequest | null {
  if (carried !== null && !('refused' in carried)) return carried;
  return unattended ? { kind: 'auto', on: true, selection: {} } : null;
}
