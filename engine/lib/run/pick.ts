import type { Next } from '../resolver/lines.ts';
import { compareIssues, type IssueKey } from '../tracker/key.ts';
import type { Priority } from '../tracker/priority.ts';
import type { Blocker, Issue } from '../tracker/tracker.ts';

export type Candidate = Readonly<{
  number: IssueKey;
  next: Next;
  issue: Pick<Issue, 'createdAt' | 'priority' | 'blockerCount' | 'openBlockerCount'>;
}>;
export type Skip = Readonly<{ number: IssueKey; cause: 'open' | 'unread' }>;
type PickTests = Readonly<{
  passes(row: Candidate): Promise<boolean>;
  blockers(n: IssueKey): Promise<readonly Pick<Blocker, 'state'>[]>;
  fresh(n: IssueKey): Promise<Next>;
  running(): boolean;
}>;

export type End = 'run' | 'error';

export const holdLine =
  '.celetis.yaml sets holdLanding: true, which asks for a person at each landing; auto mode does not run unattended';

export type Quiet = Readonly<{ all: number; epics: ReadonlyMap<IssueKey, number> }>;

export const noQuiet: Quiet = { all: 0, epics: new Map() };

export function quietAfter(
  quiet: Quiet,
  refused: Readonly<{ kind: 'auto' | 'accept'; number: IssueKey }>,
  now: number,
): Quiet {
  const until = now + 60_000;
  return refused.kind === 'accept'
    ? { ...quiet, epics: new Map(quiet.epics).set(refused.number, until) }
    : { ...quiet, all: until };
}

export const isQuiet = (quiet: Quiet, key: IssueKey, now: number): boolean =>
  now < Math.max(quiet.all, quiet.epics.get(key) ?? 0);

const ranks: Readonly<Record<Priority, number>> = { urgent: 0, high: 1, medium: 2, low: 3 };

const laneRank = ({ next }: Candidate) => (next.kind === 'run' && next.lane === 'hotfix' ? 0 : 1);

const priorityRank = ({ issue }: Candidate) => ranks[issue.priority ?? 'medium'];

const created = ({ number, issue }: Candidate) => ({ number, createdAt: issue.createdAt });

export function pickOrder<T extends Candidate>(rows: readonly T[]): T[] {
  return rows.toSorted(
    (a, b) => laneRank(a) - laneRank(b) || priorityRank(a) - priorityRank(b) || compareIssues(created(a), created(b)),
  );
}

async function skipCause({ number, issue }: Candidate, blockers: PickTests['blockers']): Promise<Skip['cause'] | null> {
  if (issue.blockerCount === 0) return null;
  let found: Awaited<ReturnType<typeof blockers>>;
  try {
    found = await blockers(number);
  } catch {
    return 'unread';
  }
  if (found.some(({ state }) => state === 'open')) return 'open';
  // GitHub leaves a blocker that the token cannot see out of the list, but not out of the counts.
  return found.length < (issue.blockerCount ?? 0) && issue.openBlockerCount !== 0 ? 'unread' : null;
}

export async function pickIssue(
  rows: readonly Candidate[],
  tests: PickTests,
): Promise<{ pick: IssueKey | null; skipped: readonly Skip[] }> {
  const skipped: Skip[] = [];
  for (const row of rows) {
    if (!(await tests.passes(row))) continue;
    const cause = await skipCause(row, tests.blockers);
    if (!tests.running()) break;
    if (cause !== null) {
      skipped.push({ number: row.number, cause });
      continue;
    }
    const next = await tests.fresh(row.number);
    if (!tests.running()) break;
    if (await tests.passes({ ...row, next })) return { pick: row.number, skipped };
  }
  return { pick: null, skipped };
}

const causes: Readonly<Record<Skip['cause'], string>> = { open: 'open blocker', unread: 'blockers not readable' };

export function skipText(skipped: readonly Skip[]): string {
  return `auto mode skips ${skipped.map(({ number, cause }) => `#${number} (${causes[cause]})`).join(', ')}`;
}
