import type { End } from '../run/pick.ts';
import type { DaemonRequest, Selection } from './types.ts';

export type AutoRequest = Extract<DaemonRequest, { kind: 'auto' }>;
export type Carried = AutoRequest | Readonly<{ refused: string }>;
export type CarriedAuto = Readonly<{ selection: Selection }>;
export type Control = { active: boolean; leaving: boolean; ending: End | null };

const endCauses: Readonly<Record<End, string>> = { run: 'because a run failed', error: 'because of an error' };

export function turnOf<Request>(waiting: readonly Request[], request: Request): 'act' | 'wait' | 'replaced' {
  if (!waiting.includes(request)) return 'replaced';
  return waiting.at(-1) === request ? 'act' : 'wait';
}

export function autoAtStart(carried: Carried | null): AutoRequest | null {
  return carried === null || 'refused' in carried ? null : carried;
}

export const endingAfter = (before: End | null, why: End): End => (why === 'error' ? why : (before ?? why));

export function endLine(control: Control | null): string | null {
  return control?.ending
    ? `daemon: auto mode ends ${endCauses[control.ending]}; when daemon status says auto mode off, run the command again`
    : null;
}

export function carriedOf(kept: CarriedAuto | null, due: AutoRequest | null): CarriedAuto | null {
  const from = kept ?? due;
  return from && { selection: from.selection };
}
