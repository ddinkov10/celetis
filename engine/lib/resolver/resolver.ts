import { createHash } from 'node:crypto';
import { readdir, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { readFailedAttempt } from '../attempt/attempt.ts';
import { placeIn } from '../channel/channel.ts';
import { type Bucket, bucket, type Pull as CodeHostPull, type PullDetails } from '../code-host/code-host.ts';
import type { Operation } from '../command/operation.ts';
import type { Config } from '../config/core.ts';
import { runGit } from '../process/git.ts';
import { readSetAside } from '../queue/set-aside.ts';
import type { RecoveryAuthority } from '../run/quota-recovery.ts';
import { services } from '../services/services.ts';
import { ignoresLabelCase } from '../setup/labels.ts';
import { isRecorded, issueLock, landLock, lockHolder } from '../state/locks.ts';
import { laneFolder } from '../state/state.ts';
import { compareIssues, compareKeys, type IssueKey } from '../tracker/key.ts';
import { type Issue, issueData, type KeptTimelines, type Tracker, TrackerError } from '../tracker/tracker.ts';
import { domainNames, domainsOf } from '../workflow/domain.ts';
import { decisionOf, type EffortDecision, startPair } from '../workflow/effort.ts';
import { holdOf } from '../workflow/hold.ts';
import {
  branchGlobs,
  type Decision,
  decide,
  factsOf,
  folderKey,
  folderPrefix,
  holdsAnyKey,
  holdsKey,
  type IssueData,
  laneOf,
  specified,
  stageOf,
  waitingEpic,
} from '../workflow/workflow.ts';
import { type BlockerRead, readsBlockers, rowHoldOf } from './hold.ts';
import { describe, type Next, type Observed, type TreeStop } from './lines.ts';
import { inPool } from './pool.ts';
import type { HeldView, IssueRow, ParentEpic, Pull } from './types.ts';

type Fetched = Readonly<{ issue: Issue; data: IssueData }>;
type BranchPull = Readonly<{ branch: string; pull: Pull }>;

function checkResult(buckets: readonly Bucket[]): Pull['checks'] {
  if (buckets.length === 0) return null;
  if (buckets.some((b) => b === 'fail' || b === 'cancel')) return 'fail';
  return buckets.includes('pending') ? 'pending' : 'pass';
}

function branchPull(pr: CodeHostPull, details: PullDetails | undefined): BranchPull {
  if (details === undefined) throw new Error(`no details of PR #${pr.number}`);
  const latest = new Map<string | null, string>();
  for (const review of details.reviews)
    if (['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(review.state)) latest.set(review.user, review.state);
  const states = [...latest.values()];
  const review = states.includes('CHANGES_REQUESTED')
    ? 'changes'
    : states.includes('APPROVED')
      ? 'approved'
      : pr.requestedReviewers > 0
        ? 'required'
        : null;
  return {
    branch: pr.head.ref,
    pull: { number: pr.number, url: pr.url, draft: pr.draft, checks: checkResult(details.checks.map(bucket)), review },
  };
}

type Unreadable = Extract<Observed, { reason: 'unreadable' }>;
const unreadable: Unreadable = { kind: 'observed', reason: 'unreadable' };

export function treeStopOf(
  path: string,
  status: Readonly<{ code: number; stdout: string; stderr: string }>,
): TreeStop | null {
  if (status.code !== 0) {
    const cause = status.stderr.split(/\r?\n/)[0] || `git status failed (exit ${status.code})`;
    return { kind: 'observed', reason: 'unread-tree', path, cause };
  }
  return status.stdout.length > 0 ? { kind: 'observed', reason: 'dirty', path } : null;
}

const isAbsent = (error: unknown) => ['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? '');

function unreadTree(path: string, error: unknown, signal?: AbortSignal): TreeStop {
  signal?.throwIfAborted();
  return { kind: 'observed', reason: 'unread-tree', path, cause: causeOf(error) };
}

async function readTree(path: string, cwd: string, signal?: AbortSignal): Promise<TreeStop | null> {
  try {
    if (!(await stat(path)).isDirectory()) return null;
  } catch (error) {
    return isAbsent(error) ? null : unreadTree(path, error, signal);
  }
  signal?.throwIfAborted();
  const result = await runGit(['-C', path, 'status', '--porcelain'], { cwd, signal });
  signal?.throwIfAborted();
  return treeStopOf(path, result);
}

export async function mainNoRun(checkout: string, signal?: AbortSignal): Promise<string | null> {
  const stop = await readTree(checkout, checkout, signal);
  if (stop === null) return null;
  return stop.reason === 'dirty'
    ? `The main checkout is dirty: ${checkout}. Commit or stash first.`
    : `The main checkout cannot be read: ${stop.path}: ${stop.cause}. Repair it first.`;
}

// GitHub permits 900 read points each minute: 8 calls of 0.5 s at the same time pass that limit.
const readWidth = 4;

function reader(operation: Operation, signal?: AbortSignal) {
  const checkout = operation.checkout.main as string;
  const { tracker, codeHost } = services(operation.mainConfig as Config, checkout, signal);

  const listedIssues = async () => (await tracker.issues('open')).filter((issue) => !issue.pull);

  async function openIssues(options: { listed?: () => void; kept?: KeptTimelines } = {}): Promise<Fetched[]> {
    const issues = await listedIssues();
    options.listed?.();
    const histories = await tracker.timelines(issues, options.kept);
    return issues.map((issue) => ({ issue, data: issueData(issue, histories.get(issue.key) ?? []) }));
  }

  async function eachOpenIssue(): Promise<Fetched[]> {
    return inPool(await listedIssues(), readWidth, ({ key }) => tracker.read(key));
  }

  const tree = (path: string) => readTree(path, checkout, signal);
  const laneParent = () => laneFolder(operation.checkout.mainTop as string);

  async function landing(n: IssueKey): Promise<boolean> {
    return (await lockHolder(checkout, landLock(n))) !== '';
  }

  async function lanes(n?: IssueKey): Promise<string[]> {
    const parent = laneParent();
    const names = await readdir(parent).catch((error) => {
      if (isAbsent(error)) return [];
      throw error;
    });
    return names
      .filter((name) => (n === undefined ? folderKey(name) !== null : name.startsWith(folderPrefix(n))))
      .sort()
      .map((name) => join(parent, name));
  }

  async function laneStop(n: IssueKey, keeps?: Keeps): Promise<TreeStop | null> {
    let paths: string[];
    try {
      paths = await lanes(n);
    } catch (error) {
      return unreadTree(laneParent(), error, signal);
    }
    for (const path of paths) {
      const stop = await tree(path);
      if (stop && !(stop.reason === 'dirty' && (await keeps?.(path)))) return stop;
    }
    return null;
  }

  async function observe(n: IssueKey, main: TreeStop | null, keeps?: Keeps): Promise<Observed | null> {
    const stop = main ?? (await laneStop(n, keeps));
    if (stop) return stop;
    return (await landing(n)) ? { kind: 'observed', reason: 'landing' } : null;
  }

  async function settle<T>(missing: T, work: () => Promise<T>): Promise<{ value: T; stderr: string }> {
    try {
      const value = await work();
      signal?.throwIfAborted();
      return { value, stderr: tracker.stderr() };
    } catch (error) {
      if (signal?.aborted) return { value: missing, stderr: tracker.stderr() };
      throw error;
    }
  }

  return { checkout, tracker, codeHost, openIssues, eachOpenIssue, tree, lanes, observe, settle };
}

type Keeps = (lane: string) => Promise<boolean>;

export async function settleEpic(
  tracker: Pick<Tracker, 'epicChildren' | 'epic'>,
  n: IssueKey,
  decision: Decision,
  openChild: boolean,
): Promise<Decision> {
  if (decision.kind !== 'stop' || decision.reason !== 'epic' || openChild) return decision;
  const children = await tracker.epicChildren(n);
  if (children.length === 0 || children.some((child) => child.state !== 'closed')) return decision;
  return waitingEpic(await tracker.epic(n, children)) ?? decision;
}

async function listedDecision(
  tracker: Tracker,
  { issue, data }: Fetched,
  open: readonly Fetched[],
  failed: string[],
  signal?: AbortSignal,
): Promise<Decision> {
  const decision = decide(data);
  try {
    return await settleEpic(
      tracker,
      issue.key,
      decision,
      open.some((f) => f.issue.parent === issue.key),
    );
  } catch (error) {
    signal?.throwIfAborted();
    failed.push(`cannot read epic #${issue.key}: ${causeOf(error)}`);
    return decision;
  }
}

const causeOf = (error: unknown) =>
  (error instanceof Error ? error.message : String(error)).split(/\r?\n/)[0] as string;
const lines = (failed: readonly string[]) => failed.map((line) => `${line}\n`).join('');
type Resolved = { next: Next; decided: EffortDecision | null; authority: RecoveryAuthority | null; linked: boolean };

function authorityOf(data: IssueData, next: Decision): RecoveryAuthority | null {
  if (next.kind !== 'run') return null;
  return {
    step: next.step,
    spec: specified(data)
      ? createHash('sha256')
          .update(data.body ?? '')
          .digest('hex')
      : null,
    plan: factsOf(data, next.lane).plan,
  };
}

export async function nextIssue(
  n: IssueKey,
  operation: Operation,
  signal?: AbortSignal,
  keeps?: Keeps,
  read = reader(operation, signal),
): Promise<Resolved & { stderr: string }> {
  const missing: Resolved = { next: unreadable, decided: null, authority: null, linked: false };
  const { value, stderr } = await read.settle<Resolved>(missing, async () => {
    const observed = await read.observe(n, await read.tree(read.checkout), keeps);
    if (observed) return { next: observed, decided: null, authority: null, linked: false };
    try {
      const { data } = await read.tracker.read(n);
      const next = await settleEpic(read.tracker, n, decide(data), false);
      const linked = placeIn(operation.mainConfig?.channels, data.history) !== null;
      return { next, decided: decisionOf(data, next), authority: authorityOf(data, next), linked };
    } catch {
      return missing;
    }
  });
  return { ...value, stderr };
}

export async function nextIssues(
  numbers: readonly IssueKey[],
  operation: Operation,
  signal?: AbortSignal,
): Promise<Map<IssueKey, Next>> {
  if (!numbers.length) return new Map();
  const read = reader(operation, signal);
  const found = await inPool(numbers, readWidth, async (number): Promise<[IssueKey, Next]> => {
    signal?.throwIfAborted();
    return [number, (await nextIssue(number, operation, signal, undefined, read)).next];
  });
  return new Map(found);
}

export async function readDecision(
  n: IssueKey,
  operation: Operation,
): Promise<{ next: Decision | Unreadable; stderr: string }> {
  const read = reader(operation);
  const { value, stderr } = await read.settle<Decision | Unreadable>(unreadable, async () => {
    try {
      return await settleEpic(read.tracker, n, decide((await read.tracker.read(n)).data), false);
    } catch {
      return unreadable;
    }
  });
  return { next: value, stderr };
}

export type OpenRead = 'batch' | 'each';
type OpenRow = Readonly<{ number: IssueKey; next: Next; issue: Issue }>;

export async function nextOpen(
  operation: Operation,
  source: OpenRead,
  signal?: AbortSignal,
  kept?: KeptTimelines,
): Promise<{ rows: readonly OpenRow[] | null; stderr: string }> {
  const read = reader(operation, signal);
  const failed: string[] = [];
  const { value, stderr } = await read.settle<OpenRow[] | null>(null, async () => {
    let issues: Fetched[];
    try {
      issues = await (source === 'batch' ? read.openIssues({ kept }) : read.eachOpenIssue());
    } catch {
      return null;
    }
    const main = await read.tree(read.checkout);
    const rows: OpenRow[] = [];
    for (const fetched of issues.sort((a, b) => compareKeys(a.issue.key, b.issue.key)))
      rows.push({
        number: fetched.issue.key,
        next:
          (await read.observe(fetched.issue.key, main)) ??
          (await listedDecision(read.tracker, fetched, issues, failed, signal)),
        issue: fetched.issue,
      });
    return rows;
  });
  return { rows: value, stderr: stderr + lines(failed) };
}

const asEpic = ({ key, title }: Issue): ParentEpic => ({ number: key, title });

const isOpenEpic = (issue: Issue, n: IssueKey) =>
  !issue.pull && issue.state === 'open' && issue.labels.includes('epic') && issue.key === n;

async function parentEpics(
  tracker: Pick<Tracker, 'read'>,
  parents: ReadonlySet<IssueKey>,
  replaced: Set<IssueKey>,
  failed: string[],
  signal: AbortSignal,
): Promise<Fetched[]> {
  const epics: Fetched[] = [];
  for (const n of parents) {
    let parent: Fetched;
    try {
      parent = await tracker.read(n);
    } catch (error) {
      signal.throwIfAborted();
      replaced.add(n);
      if (!(error instanceof TrackerError && error.notFound)) failed.push(`cannot read epic #${n}: ${causeOf(error)}`);
      continue;
    }
    if (isOpenEpic(parent.issue, n)) epics.push(parent);
    if (isOpenEpic(parent.issue, n) || parent.issue.state === 'closed') replaced.add(n);
  }
  return epics;
}

type Shown = Readonly<{
  row: IssueRow;
  line: string;
  decision: Next;
  history: IssueData['history'];
  blockerCount: number | null;
}>;

export function shownRow(
  { issue, data }: Fetched,
  next: Decision,
  prs: readonly BranchPull[],
  stops: readonly TreeStop[],
  epic: ParentEpic | null,
  config: Config | null,
  domains: readonly string[],
): Shown | null {
  const listed = describe(issue.key, next).row;
  if (listed === null || listed.state === 'done') return null;
  const own = stops.filter((stop) => basename(stop.path).startsWith(folderPrefix(issue.key)));
  const unread = own.find((stop) => stop.reason === 'unread-tree');
  const decision: Next = unread ?? next;
  const { line, row: shown } = describe(issue.key, decision);
  if (shown === null || shown.state === 'done') return null;
  const found = laneOf(issue.labels);
  const type = found.kind === 'lane' ? found.lane : null;
  const step = decision.kind === 'run' ? decision.step : null;
  const path = unread ? undefined : own[0]?.path;
  const hold = holdOf(data);
  const { latest } = hold;
  const held: HeldView | null =
    decision.kind === 'stop' &&
    (decision.reason === 'held' || decision.reason === 'released') &&
    (latest?.kind === 'held' || latest?.kind === 'released') &&
    hold.held !== null
      ? { state: latest.kind, head: latest.head, patch: latest.patch, subject: hold.held.subject, tip: null }
      : null;
  return {
    line,
    decision,
    history: data.history,
    blockerCount: issue.blockerCount,
    row: {
      number: issue.key,
      title: issue.title,
      url: issue.url,
      domains,
      type,
      createdAt: issue.createdAt,
      comments: issue.comments,
      updatedAt: issue.updatedAt,
      reason: shown.reason,
      act: shown.act,
      actKind: shown.actKind,
      effort: decision.kind === 'run' ? startPair(decisionOf(data, decision), config?.sessions?.[decision.step]) : null,
      epic,
      epicWait:
        decision.kind === 'stop' && decision.reason === 'epic-waits'
          ? { why: decision.why, closed: decision.closed, total: decision.total }
          : null,
      pr: prs.find(({ branch }) => holdsKey(branch, issue.key))?.pull ?? null,
      held,
      holdable: (type === 'feature' || type === 'bug') && config?.landing === 'merge' && !hold.active,
      ...(path === undefined ? {} : { path }),
      state: path === undefined ? shown.state : 'dirty',
      step,
      started: step !== null && stageOf(step) > 1,
      urgent: type === 'hotfix',
      rowHold: null,
      failure: null,
    },
  };
}

async function laneTip(checkout: string, n: IssueKey): Promise<string | null> {
  const refs = branchGlobs(n).map((glob) => `refs/heads/${glob}`);
  const result = await runGit(['-C', checkout, 'for-each-ref', '--format=%(objectname)', ...refs], { cwd: checkout });
  const tips = result.stdout.split('\n').filter(Boolean);
  return result.code === 0 && tips.length === 1 ? (tips[0] as string) : null;
}

async function boardRow(operation: Operation, { row, line }: Shown, aside: ReadonlySet<IssueKey>): Promise<IssueRow> {
  const checkout = operation.checkout.main as string;
  if (await lockHolder(checkout, issueLock(row.number))) return { ...row, state: 'starting' };
  if (row.state === 'held')
    return { ...row, held: row.held && { ...row.held, tip: await laneTip(checkout, row.number) } };
  const resume = { act: `celetis --agent <host> run resume ${row.number}`, actKind: 'resume' as const };
  if (aside.has(row.number)) return { ...row, state: 'aside', ...resume };
  if (row.state === 'dirty') return row;
  const common = operation.checkout.common as string;
  const failed = row.step === null ? null : await readFailedAttempt(common, row.number).catch(() => null);
  if (failed?.attempt.work === row.step) {
    const { cause, detail, error, attempt } = failed;
    const failure = { cause, detail, host: attempt.host, work: attempt.work, error };
    return { ...row, state: 'stuck', ...resume, failure };
  }
  if (!(await isRecorded(common, row.number, line))) return row;
  return { ...row, state: 'stuck', ...resume };
}

async function blockerRead(tracker: Tracker, { row, decision, blockerCount }: Shown): Promise<BlockerRead> {
  if (!readsBlockers(decision) || blockerCount === 0) return { kind: 'none' };
  try {
    return { kind: 'read', blockers: await tracker.blockers(row.number) };
  } catch {
    return { kind: 'failed' };
  }
}

async function heldRow(tracker: Tracker, shown: Shown, row: IssueRow): Promise<IssueRow> {
  if (row.state !== 'blocked') return row;
  const found = rowHoldOf(row.number, shown.decision, shown.history, await blockerRead(tracker, shown));
  return found === null
    ? row
    : { ...row, rowHold: found.rowHold, reason: found.rowHold.text, act: found.act, actKind: found.actKind };
}

export async function selectedIssues(
  tracker: Pick<Tracker, 'read'>,
  selected: ReadonlySet<IssueKey>,
  replaced: Set<IssueKey>,
  failed: string[],
  signal: AbortSignal,
): Promise<{ open: Fetched[]; closed: boolean }> {
  const open: Fetched[] = [];
  const parents = new Set<IssueKey>();
  let closed = false;
  for (const key of selected) {
    let fetched: Fetched;
    try {
      fetched = await tracker.read(key);
    } catch (error) {
      if (error instanceof TrackerError && error.missing === key) continue;
      throw error;
    }
    if (fetched.issue.pull) continue;
    if (fetched.issue.state === 'open') open.push(fetched);
    else closed = true;
    const { parent } = fetched.issue;
    if (parent !== null && !selected.has(parent)) parents.add(parent);
  }
  open.push(...(await parentEpics(tracker, parents, replaced, failed, signal)));
  return { open, closed };
}

export async function nextBoard(
  operation: Operation,
  signal: AbortSignal,
  targets?: readonly IssueKey[],
  listed?: () => void,
): Promise<{
  data: { rows: readonly IssueRow[]; closed: boolean; replaced: readonly IssueKey[] } | null;
  stderr: string;
}> {
  const read = reader(operation, signal);
  const failed: string[] = [];
  type Read = { rows: readonly Shown[]; closed: boolean; replaced: readonly IssueKey[] };
  const { value, stderr } = await read.settle<Read | null>(null, async () => {
    try {
      const selected = targets === undefined ? null : new Set(targets);
      const replaced = new Set<IssueKey>(selected ?? []);
      const { open, closed } =
        selected === null
          ? { open: await read.openIssues({ listed }), closed: false }
          : await selectedIssues(read.tracker, selected, replaced, failed, signal);
      const pulls = (await read.codeHost.pulls({ state: 'open' })).filter((pr) =>
        selected === null ? holdsAnyKey(pr.head.ref) : [...selected].some((key) => holdsKey(pr.head.ref, key)),
      );
      const details = await read.codeHost.pullDetails(pulls);
      const prs = pulls.map((pr) => branchPull(pr, details.get(pr.number)));
      const stops: TreeStop[] = [];
      const paths =
        selected === null
          ? await read.lanes()
          : (await Promise.all([...selected].map((key) => read.lanes(key)))).flat();
      for (const path of paths) {
        const stop = await read.tree(path);
        if (stop) stops.push(stop);
      }
      const epics = new Map(
        open.filter((f) => f.issue.labels.includes('epic')).map((f) => [f.issue.key, asEpic(f.issue)]),
      );
      const rows: Shown[] = [];
      for (const fetched of open) {
        const { parent } = fetched.issue;
        const epic = parent === null ? null : (epics.get(parent) ?? null);
        const decision = await listedDecision(read.tracker, fetched, open, failed, signal);
        const row = shownRow(
          fetched,
          decision,
          prs,
          stops,
          epic,
          operation.mainConfig,
          domainsOf(fetched.issue.labels, domainNames(operation.mainConfig), ignoresLabelCase(read.tracker)),
        );
        if (row !== null) rows.push(row);
      }
      rows.sort((a, b) => compareIssues(a.row, b.row));
      return { rows, closed, replaced: [...replaced] };
    } catch {
      return null;
    }
  });
  for (const line of failed) console.error(`board: ${line}`);
  if (value === null) return { data: null, stderr };
  const aside = await readSetAside(operation.checkout.common as string);
  const rows: IssueRow[] = [];
  for (const shown of value.rows)
    rows.push(await heldRow(read.tracker, shown, await boardRow(operation, shown, aside)));
  if (signal.aborted) return { data: null, stderr };
  return { data: { ...value, rows }, stderr: stderr + lines(failed) };
}
