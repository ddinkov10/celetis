import { printable } from '../config/core.ts';
import type { Label } from '../contract/contract.ts';
import { github, plane } from '../tracker/grammar.ts';
import type { IssueKey } from '../tracker/key.ts';
import type { LeftSteps, Tracker } from '../tracker/tracker.ts';
import type { AlsoLabel } from '../workflow/also.ts';
import type { BaseLabel } from '../workflow/base.ts';
import type { DomainLabel } from '../workflow/domain.ts';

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
const alsoStyle = ['a branch that gets the change after it lands on the trunk', 'C5DEF5'] as const;
const domainStyle = ['a product area that the issue touches', 'BFDADC'] as const;
const branchPart = (label: string) => label.slice(label.indexOf(':') + 1);

// Plane permits bug beside Bug, and GitHub refuses it.
export const sameLabel = (tracker: Pick<Tracker, 'name'>, a: string, b: string): boolean =>
  tracker.name === plane.tracker ? a === b : a.toLowerCase() === b.toLowerCase();

export const ignoresLabelCase = (tracker: Pick<Tracker, 'name'>): boolean => tracker.name === github.tracker;

const sameLabelOf = (tracker: Pick<Tracker, 'name'>, a: string, b: string) =>
  b.startsWith('domain:')
    ? ignoresLabelCase(tracker)
      ? a.toLowerCase() === b.toLowerCase()
      : a === b
    : sameLabel(tracker, a, b);

// No quoting holds in each of POSIX shells, cmd, and PowerShell, so only a plain label goes into the command.
const isPlain = (label: string) => /^(?!-)[\w:./-]+$/.test(label);

const quoted = (label: string) => JSON.stringify(printable(label));

export const ghSteps = (n: IssueKey, { add, remove, close }: LeftSteps): string => {
  const flags = [
    ...add.filter(isPlain).map((label) => `--add-label ${label}`),
    ...remove.filter(isPlain).map((label) => `--remove-label ${label}`),
  ];
  const command = [
    ...(flags.length ? [`gh issue edit ${n} ${flags.join(' ')}`] : []),
    ...(close ? [`gh issue close ${n} --reason 'not planned'`] : []),
  ].join(' && ');
  const prose = [
    ...add.filter((label) => !isPlain(label)).map((label) => `add the label ${quoted(label)}`),
    ...remove.filter((label) => !isPlain(label)).map((label) => `remove the label ${quoted(label)}`),
  ].join('; ');
  // The command is last: a person can copy from its start to the end of the line, and a shell runs each part of that.
  return prose && command ? `${prose}; then run: ${command}` : prose || command;
};

export const clashingLabel = (
  tracker: Pick<Tracker, 'name'>,
  present: readonly string[],
  wanted: BaseLabel | AlsoLabel | DomainLabel,
): string | null =>
  present.find(
    (found) =>
      sameLabelOf(tracker, found, wanted) &&
      (wanted.startsWith('domain:') ? found !== wanted : branchPart(found) !== branchPart(wanted)),
  ) ?? null;

export const clashRefusal = (
  tracker: Pick<Tracker, 'name'>,
  present: readonly string[],
  wanted: BaseLabel | AlsoLabel | DomainLabel,
): string | null => {
  const clash = clashingLabel(tracker, present, wanted);
  if (clash === null) return null;
  return `${tracker.name} reads ${printable(clash)} and ${printable(wanted)} as one label; rename or delete ${printable(clash)} first`;
};

export function withEarlyLabels(tracker: Tracker, early: Pick<Tracker, 'labels' | 'stderr'>): Tracker {
  const answer = early.labels();
  answer.catch(() => {});
  let used = false;
  return {
    ...tracker,
    labels: () => {
      used = true;
      return answer;
    },
    stderr: () => (used ? tracker.stderr() + early.stderr() : tracker.stderr()),
  };
}

export async function ensureLabels(
  tracker: Pick<Tracker, 'name' | 'labels' | 'createLabel'>,
  names: readonly (Label | BaseLabel | AlsoLabel | DomainLabel)[],
): Promise<void> {
  const present = await tracker.labels();
  for (const name of names) {
    if (present.some((found) => sameLabelOf(tracker, found, name))) continue;
    const [description, color] = Object.hasOwn(labelStyles, name)
      ? labelStyles[name as Label]
      : name.startsWith('domain:')
        ? domainStyle
        : name.toLowerCase().startsWith('also:')
          ? alsoStyle
          : baseStyle;
    await tracker.createLabel({ name, description, color });
  }
}
