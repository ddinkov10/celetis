import { printable } from '../../config/core.ts';
import { type ExitCode, exits } from '../../contract/contract.ts';

export type Mark = Readonly<{ branch: string; valid: boolean; onOrigin: boolean; hasChange: boolean }>;

export type MarkedIssue = Readonly<{
  state: 'open' | 'closed';
  landed: string | null;
  laneBase: string;
  trunk: string;
  defaultBranch: string;
  mergeCommits: boolean | null;
  marks: readonly Mark[];
}>;

export type Left =
  | Readonly<{ kind: 'refused'; lines: readonly string[] }>
  | Readonly<{ kind: 'land'; waiting: readonly string[] }>
  | Readonly<{ kind: 'backMerge'; waiting: readonly string[] }>
  | Readonly<{ kind: 'close' }>
  | Readonly<{ kind: 'closed'; update: readonly string[] }>;

export type Outcome = Readonly<
  | { branch: string; kind: 'done'; commit: string | null }
  | { branch: string; kind: 'dropped' }
  | { branch: string; kind: 'stopped'; code: ExitCode; repair: string | null; line: string }
>;

type Stopped = Extract<Outcome, { kind: 'stopped' }>;

const names = (marks: readonly Mark[]) => marks.map((mark) => mark.branch);

function beforeLanding(issue: MarkedIssue): Left {
  const { marks, trunk } = issue;
  if (marks.length === 0) return { kind: 'land', waiting: [] };
  const role = trunk === issue.defaultBranch ? 'the default branch' : 'the trunk';
  const lines: string[] = [];
  if (issue.laneBase !== trunk)
    lines.push(
      `the lane base ${printable(issue.laneBase)} is not ${role} ${printable(trunk)}; a marked issue lands on ${role}`,
    );
  for (const { branch, valid, onOrigin } of marks) {
    const shown = printable(branch);
    if (branch === trunk) lines.push(`the mark also:${shown} names ${role}; remove the mark`);
    else if (!valid) lines.push(`the mark also:${shown} is not a valid branch name; remove the mark`);
    else if (!onOrigin) lines.push(`the branch ${shown} is not on origin; push it or remove the mark`);
  }
  if (issue.mergeCommits === false)
    lines.push('the repository refuses merge commits, and a marked issue needs them with the pr landing');
  return lines.length > 0 ? { kind: 'refused', lines } : { kind: 'land', waiting: names(marks) };
}

export function leftOf(issue: MarkedIssue): Left {
  if (issue.landed === null) return beforeLanding(issue);
  const lacking = issue.marks.filter((mark) => !mark.hasChange);
  if (issue.state === 'closed') return { kind: 'closed', update: names(lacking) };
  const gone = issue.marks.filter((mark) => !mark.onOrigin);
  if (gone.length > 0)
    return {
      kind: 'refused',
      lines: gone.map(({ branch, valid }) =>
        valid
          ? `the branch ${printable(branch)} is not on origin; remove the mark or push the branch, then land again`
          : `the mark also:${printable(branch)} is not a valid branch name; remove the mark, then land again`,
      ),
    };
  return lacking.length === 0 ? { kind: 'close' } : { kind: 'backMerge', waiting: names(lacking) };
}

const rank = ({ code, repair }: Stopped) => (repair !== null ? 0 : code === exits.repair ? 1 : 2);

export function finalStop(outcomes: readonly Outcome[]): Stopped | null {
  const stops = outcomes.filter((outcome): outcome is Stopped => outcome.kind === 'stopped');
  const sorted = stops.toSorted(
    (a, b) => rank(a) - rank(b) || (a.branch < b.branch ? -1 : a.branch > b.branch ? 1 : 0),
  );
  return sorted[0] ?? null;
}
