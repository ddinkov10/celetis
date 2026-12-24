import type { DaemonRequest } from './types.ts';

export type AutoRequest = Extract<DaemonRequest, { kind: 'auto' }>;
export type Carried = AutoRequest | Readonly<{ refused: string }>;

export function turnOf<Request>(waiting: readonly Request[], request: Request): 'act' | 'wait' | 'replaced' {
  if (!waiting.includes(request)) return 'replaced';
  return waiting.at(-1) === request ? 'act' : 'wait';
}

export function autoAtStart(carried: Carried | null, unattended: boolean): AutoRequest | null {
  if (carried !== null && !('refused' in carried)) {
    const { unattended: time, ...request } = carried;
    return time && !unattended ? carried : request;
  }
  return unattended ? { kind: 'auto', on: true, selection: {} } : null;
}
