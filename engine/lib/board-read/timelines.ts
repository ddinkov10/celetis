import { lstat, readdir } from 'node:fs/promises';
import { type AttemptEntry, byStart, entryName, readAttempt } from '../attempt/attempt.ts';
import { causeLabels } from '../failure/failure.ts';
import { readRunRecords } from '../run/record.ts';
import { checkFolder, repositoryLayout } from '../state/state.ts';
import { compareKeys, type IssueKey, parseKey } from '../tracker/key.ts';
import type { TimelineAttempt, TimelineIssue, Timelines } from './types.ts';

const WEEK_MS = 7 * 86_400_000;

type Folder = Parameters<typeof checkFolder>[0];
const present = (...folders: Folder[]) => folders.every((folder) => checkFolder(folder) !== null);

function timeline(entry: AttemptEntry, live: ReadonlySet<string>, withChildren: boolean): TimelineAttempt {
  const { id, work, start, host, model, effort, startedAt, end, use } = entry;
  const tokens = use?.tokens;
  return {
    id,
    work,
    start,
    host,
    model,
    effort,
    startedAt,
    endedAt: end?.at ?? null,
    state: end ? 'ended' : live.has(id) ? 'running' : 'unknown',
    failure: end?.outcome === 'failed' ? causeLabels[end.cause] : null,
    costUsd: use?.costUsd ?? null,
    tokens: tokens ? tokens.input + tokens.output + tokens.cacheRead + tokens.cacheWrite : null,
    waits: use?.waits ?? null,
    children: withChildren ? (use?.children ?? null) : null,
  };
}

export function createTimelineReads(
  common: string,
  open = readAttempt,
): (now: number, issue: IssueKey | null) => Promise<Timelines> {
  const layout = repositoryLayout(common);
  type Read = Readonly<{ stamp: string; entry: AttemptEntry }>;
  const cache = new Map<IssueKey, ReadonlyMap<string, Read>>();

  const entriesOf = async (issue: IssueKey): Promise<AttemptEntry[]> => {
    const folder = layout.attemptFolder(issue);
    if (!present(layout.root, layout.attempts, folder)) return [];
    const known = cache.get(issue);
    const next = new Map<string, Read>();
    for (const name of await readdir(folder.path)) {
      const id = entryName.exec(name)?.[1];
      if (id === undefined) continue;
      const path = layout.attemptEntry(issue, id);
      try {
        const { mtimeMs, ctimeMs, size, ino } = await lstat(path);
        const stamp = `${mtimeMs}:${ctimeMs}:${size}:${ino}`;
        const read = known?.get(path);
        next.set(path, read?.stamp === stamp ? read : { stamp, entry: await open(common, issue, id) });
      } catch {
        // An invalid or vanished record is left out and read again on the next call.
      }
    }
    cache.set(issue, next);
    return [...next.values()].map(({ entry }) => entry);
  };

  const liveAttempts = async (): Promise<ReadonlySet<string>> => {
    if (!present(layout.root, layout.daemon, layout.runs)) return new Set();
    const reads = await readRunRecords(layout.runs.path, { migrate: false });
    return new Set(reads.flatMap((read) => (read.kind === 'taken' ? (read.record.session?.owned.id ?? []) : [])));
  };

  const issueKeys = async (): Promise<IssueKey[]> => {
    if (!present(layout.root, layout.attempts)) return [];
    return (await readdir(layout.attempts.path)).flatMap((name) => parseKey(name) ?? []).sort(compareKeys);
  };

  return async (now, issue) => {
    const live = await liveAttempts();
    const issues: TimelineIssue[] = [];
    for (const number of issue === null ? await issueKeys() : [issue]) {
      const attempts = (await entriesOf(number))
        .filter((entry) => entry.end?.outcome !== 'not-started')
        .filter(
          (entry) =>
            issue !== null ||
            (!entry.end && live.has(entry.id)) ||
            Date.parse(entry.end?.at ?? entry.startedAt) >= now - WEEK_MS,
        )
        .sort(byStart)
        .map((entry) => timeline(entry, live, issue !== null));
      if (attempts.length > 0) issues.push({ number, title: null, attempts });
    }
    return { now: new Date(now).toISOString(), issues };
  };
}
