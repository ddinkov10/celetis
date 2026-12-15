import { printable } from '../config/core.ts';
import type { Label } from '../contract/contract.ts';
import { plane } from '../tracker/grammar.ts';
import type { Tracker } from '../tracker/tracker.ts';
import type { AlsoLabel } from '../workflow/also.ts';
import type { BaseLabel } from '../workflow/base.ts';

export const labelStyles = {
  'needs-triage': ['not yet classified', 'FBCA04'],
  bug: ["Something isn't working", 'd73a4a'],
  enhancement: ['New feature or request', 'a2eeef'],
  hotfix: ['production broken, the fix ships now', 'FEF2C0'],
  chore: ['zero-behavior-change edit', '006B75'],
  epic: ['parent of several feature sub-issues', '0052CC'],
  'needs-info': ['the report lacks what its lane needs; the questions are in a comment', 'FEF2C0'],
  'ready-for-agent': ['plan posted; no human hold; build completion is recorded in comments', 'D93F0B'],
  'ready-for-human': ['a step needs assistance before continuation', 'C2E0C6'],
  deferred: ['the maintainer put this issue off', 'D4C5F9'],
  wontfix: ['This will not be worked on', 'ffffff'],
  'hold-landing': ['the landing waits until the maintainer lands or discards the change', 'BFD4F2'],
} as const satisfies Record<Label, readonly [string, string]>;

const baseStyle = ['the branch that the lane starts from and lands on', '5319E7'] as const;
const alsoStyle = ['a branch that gets the change after it lands on the default branch', 'C5DEF5'] as const;
const branchPart = (label: string) => label.slice(label.indexOf(':') + 1);

// Plane permits bug beside Bug, and GitHub refuses it.
export const sameLabel = (tracker: Pick<Tracker, 'name'>, a: string, b: string): boolean =>
  tracker.name === plane.tracker ? a === b : a.toLowerCase() === b.toLowerCase();

export const clashingLabel = (
  tracker: Pick<Tracker, 'name'>,
  present: readonly string[],
  wanted: BaseLabel | AlsoLabel,
): string | null =>
  present.find((found) => sameLabel(tracker, found, wanted) && branchPart(found) !== branchPart(wanted)) ?? null;

export const clashRefusal = (
  tracker: Pick<Tracker, 'name'>,
  present: readonly string[],
  wanted: BaseLabel | AlsoLabel,
): string | null => {
  const clash = clashingLabel(tracker, present, wanted);
  if (clash === null) return null;
  return `${tracker.name} reads ${printable(clash)} and ${printable(wanted)} as one label; rename or delete ${printable(clash)} first`;
};

export async function ensureLabels(
  tracker: Pick<Tracker, 'name' | 'labels' | 'createLabel'>,
  names: readonly (Label | BaseLabel | AlsoLabel)[],
): Promise<void> {
  const present = await tracker.labels();
  for (const name of names) {
    if (present.some((found) => sameLabel(tracker, found, name))) continue;
    const [description, color] = Object.hasOwn(labelStyles, name)
      ? labelStyles[name as Label]
      : name.toLowerCase().startsWith('also:')
        ? alsoStyle
        : baseStyle;
    await tracker.createLabel({ name, description, color });
  }
}
