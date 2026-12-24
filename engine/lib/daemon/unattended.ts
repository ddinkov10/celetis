import { type End, holdLine } from '../run/pick.ts';
import type { AutoRequest } from './autostart.ts';
import type { Selection } from './types.ts';

export type Control = { active: boolean; leaving: boolean; ending: End | null; unattended: boolean };
export type CarriedAuto = Readonly<{ selection: Selection; unattended?: true }>;

const endCauses: Readonly<Record<End, string>> = { run: 'because a run failed', error: 'because of an error' };

export function timeOn(controls: Iterable<Control>, due: AutoRequest | null): boolean {
  return due?.unattended === true || [...controls].some(({ unattended }) => unattended);
}

export function endTime(control: Control, why: End): void {
  control.unattended = false;
  control.ending ??= why;
}

export function refusalOf(control: Control | null, holdLanding: boolean): string | null {
  if (control?.ending)
    return `daemon: auto mode ends ${endCauses[control.ending]}; when daemon status says auto mode off, run the command again`;
  return holdLanding ? `daemon: ${holdLine}` : null;
}

export function carriedOf(
  kept: Readonly<{ control: Control; selection: Selection }> | null,
  due: AutoRequest | null,
): CarriedAuto | null {
  const from = kept ? { selection: kept.selection, unattended: kept.control.unattended } : due;
  return from && { selection: from.selection, ...(from.unattended ? { unattended: true } : {}) };
}

export function attendedOf(carried: CarriedAuto | null): CarriedAuto | null {
  return carried && { selection: carried.selection };
}
