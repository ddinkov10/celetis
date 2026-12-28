import { readdir, readFile, realpath } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { z } from 'zod';
import { effectiveOrder, readAgentOrder, readWiredHosts } from '../agent/order.ts';
import { activeBlock, readUsage, selectAgent } from '../agent/usage.ts';
import { createOperation, locateCheckouts } from '../command/operation.ts';
import type { AgentDecision, AgentOrder, Config, Host, UsageBlock } from '../config/core.ts';
import { type Client, type Connection, chunks, client, connection, drain, graphqlQuery } from '../github/github.ts';
import { trusted } from '../github/tracker.ts';
import { projectAvailability } from '../host/host.ts';
import { capableOrder, startChoice } from '../host/hosts.ts';
import { hosts } from '../host/names.ts';
import { commonDir, runGit } from '../process/git.ts';
import { daemonState } from '../process/identity.ts';
import { entryOf, queueItem, queueOwner, readQueue, readQueueView } from '../queue/queue.ts';
import type { QueueItem, QueueRecord, QueueView } from '../queue/types.ts';
import { nextBoard } from '../resolver/resolver.ts';
import type { IssueRow } from '../resolver/types.ts';
import { listRecoveries } from '../run/quota-recovery.ts';
import { readStepEnd, type StepEndRecord } from '../run/step-end.ts';
import { services } from '../services/services.ts';
import { ignoresLabelCase } from '../setup/labels.ts';
import { commit, isCommit } from '../state/fields.ts';
import { laneFolder } from '../state/state.ts';
import type { Exec } from '../terminal/terminal.ts';
import { grammar } from '../tracker/grammar.ts';
import { compareIssues, type IssueKey, parseKey } from '../tracker/key.ts';
import { type Issue, type Tracker, TrackerError } from '../tracker/tracker.ts';
import { readBase } from '../workflow/base.ts';
import { domainNames, domainsOf } from '../workflow/domain.ts';
import { levels } from '../workflow/effort.ts';
import { hasPage, visualPage } from '../workflow/visual.ts';
import {
  asUnattended,
  folderPrefix,
  gateOf,
  type Lane,
  lands,
  laneKey,
  lanes,
  linkedKeys,
  stages,
  steps,
  subjectKey,
} from '../workflow/workflow.ts';
import { appendCache, deliveryWindows, readCache } from './trends.ts';
import type {
  CacheLine,
  DeliveryWindow,
  Diff,
  Document,
  Flow,
  History,
  IssueItem,
  IssueView,
  LandedIssue,
  QuotaState,
} from './types.ts';

export { limitedWait as readDelay } from '../plane/client.ts';
export { commonDir } from '../process/git.ts';
export { mainNoRun } from '../resolver/resolver.ts';
export { readRefreshHints } from '../tracker/refresh-hints.ts';
export { labelOf, tabLabel } from '../workflow/workflow.ts';
export { appendSample, hourlySeries, pruneTrends, readSamples } from './trends.ts';

export type Reconcile = () => Promise<QueueView>;

// Half of the 60-second read limit of the server, which leaves time for the read-view fallback.
const RECONCILE_MS = 30_000;

const reconciled = (reconcile: Reconcile, signal: AbortSignal) =>
  new Promise<QueueView>((resolve, reject) => {
    signal.throwIfAborted();
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    reconcile().then(resolve, reject);
  });

export async function readBoard(
  main: string,
  reconcile: Reconcile,
  signal: AbortSignal,
  unattended: () => boolean,
): Promise<Document> {
  return readDocument(main, reconcile, signal, unattended);
}

export async function readBoardTargets(
  main: string,
  reconcile: Reconcile,
  numbers: readonly IssueKey[],
  previous: Document,
  signal: AbortSignal,
  unattended: () => boolean,
): Promise<Document> {
  return readDocument(main, reconcile, signal, unattended, { numbers, previous });
}

export function mergeRows(
  rows: readonly IssueRow[],
  replaced: readonly IssueKey[],
  previous: readonly IssueRow[],
): IssueRow[] {
  const gone = new Set(replaced);
  return [...rows, ...previous.filter((issue) => !gone.has(issue.number))].sort(compareIssues);
}

export async function overlapped<A, B>(
  first: (begin: () => void) => Promise<A>,
  second: (signal: AbortSignal) => Promise<B>,
  signal: AbortSignal,
): Promise<[A, B]> {
  const stop = new AbortController();
  let started: Promise<B> | undefined;
  const begin = () => {
    started ??= second(AbortSignal.any([signal, stop.signal]));
    started.catch(() => {});
    return started;
  };
  try {
    return [await first(begin), await begin()];
  } finally {
    stop.abort();
  }
}

async function readDocument(
  main: string,
  reconcile: Reconcile,
  signal: AbortSignal,
  unattended: () => boolean,
  target?: { numbers: readonly IssueKey[]; previous: Document },
): Promise<Document> {
  const operation = await createOperation(await locateCheckouts(main), {}, 'main');
  const config = operation.mainConfig as Config;
  const { tracker } = services(config, main, signal);
  const common = operation.checkout.common as string;
  const domains = domainNames(config);
  const readIssueRows = async (listed?: () => void) => {
    const { data, stderr } = await nextBoard(operation, signal, target?.numbers, listed);
    if (data) return data;
    signal.throwIfAborted();
    throw new Error(stderr.trim() || `cannot read the issues from ${tracker.name}`);
  };
  const landed = (stop: AbortSignal) =>
    config.tracker !== 'github'
      ? localHistory(main, config.tracker, tracker, stop, config.trunk ?? null, domains)
      : readHistory(client(main, stop), common, config.trunk ?? null, domains);
  const overlaps = !target && config.tracker === 'github';
  const [data, early] = overlaps ? await overlapped(readIssueRows, landed, signal) : [await readIssueRows(), null];
  const history = early ?? (target && !data.closed ? target.previous.history : await landed(signal));
  const mode = asUnattended(config, unattended());
  const flow: Flow = {
    lanes: Object.fromEntries(Object.entries(lanes).map(([lane, definition]) => [lane, [...definition.steps]])),
    stages: stages.map((stage) => ({ name: stage.name, steps: [...stage.steps] })),
    gates: {
      triage: { triage: gateOf(mode, { lane: null, step: 'triage' }) },
      ...Object.fromEntries(
        (Object.keys(lanes) as Lane[]).map((lane) => [
          lane,
          Object.fromEntries(lanes[lane].steps.map((step) => [step, gateOf(mode, { lane, step })])),
        ]),
      ),
    },
    steps: Object.fromEntries(
      [...steps].sort().map((step) => [
        step,
        {
          agent: operation.mainConfig?.agents.steps?.[step] ?? null,
          ...(lands(step) ? { hint: 'It lands the change when the build is done.' } : {}),
        },
      ]),
    ),
    levels: [...levels],
  };
  const issues = target ? mergeRows(data.rows, data.replaced, target.previous.issues) : [...data.rows];
  signal.throwIfAborted();
  const wired = await readWiredHosts(main);
  const agents = Object.fromEntries(
    hosts.map((agent) => {
      const availability = projectAvailability(agent, wired);
      return [agent, { available: availability.available, cause: availability.available ? null : availability.cause }];
    }),
  ) as Document['agents'];
  const queue = target ? await readQueue(main, common) : null;
  signal.throwIfAborted();
  const view =
    !target || queue?.numbers.some((number) => target.numbers.includes(number))
      ? await reconciled(reconcile, AbortSignal.any([signal, AbortSignal.timeout(RECONCILE_MS)])).catch(() =>
          readQueueView(operation, signal),
        )
      : target.previous.queue;
  signal.throwIfAborted();
  return {
    history,
    domains,
    tracker: tracker.name,
    grammar: config.tracker,
    agents,
    flow,
    issues,
    queue: view,
  };
}

function malformed(): never {
  throw new Error('malformed GitHub history');
}

function parse<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);
  if (!result.success) malformed();
  return result.data;
}

const identity = z.string().regex(commit);

const date = z
  .string()
  .refine(
    (at) =>
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(at) &&
      Number.isFinite(Date.parse(at)),
  );

const link = z
  .string()
  .refine((href) => !/[\x00-\x20\x7f-\x9f]/.test(href))
  .transform((href) => new URL(href))
  .refine((url) => ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password)
  .transform((url) => url.href);

const trunkOf = z.object({
  repository: z.object({
    nameWithOwner: z.string().regex(/^[^/\s]+\/[^/\s]+$/),
    url: z.unknown().optional(),
    defaultBranchRef: z.object({
      name: z.string().min(1),
      target: z.object({ oid: identity, history: connection }),
    }),
  }),
});

const commitNode = z.object({ oid: identity, url: link, message: z.string(), committedDate: date });

const repoName = z.object({ nameWithOwner: z.string() });

const pullNode = z.object({
  baseRepository: repoName.nullable(),
  headRepository: repoName.nullable(),
  baseRefName: z.string(),
  headRefName: z.string(),
  body: z.string().nullable(),
  mergedAt: date.nullable(),
  mergeCommit: z.object({ oid: identity }).nullable(),
});

const issueNode = z.discriminatedUnion('__typename', [
  z.object({ __typename: z.literal('PullRequest') }),
  z.object({
    __typename: z.literal('Issue'),
    number: z.unknown().optional(),
    title: z.string(),
    url: z.string().refine((href) => link.safeParse(href).success),
    createdAt: z.unknown().optional(),
    authorAssociation: z.unknown().optional(),
    labels: z
      .object({ nodes: z.array(z.object({ name: z.string() })) })
      .transform(({ nodes }) => nodes.map(({ name }) => name))
      .catch([]),
  }),
]);

const keyed = z.record(z.string(), z.unknown());

const pullsOf = (after: string) =>
  `associatedPullRequests(first: 100${after}) { pageInfo { hasNextPage endCursor } nodes { number body mergedAt mergeCommit { oid } baseRefName headRefName baseRepository { nameWithOwner } headRepository { nameWithOwner } } }`;

const historyOf = (after: string, since = '') =>
  `history(first: 100${after}${since}) { pageInfo { hasNextPage endCursor } nodes { oid url message committedDate } }`;

type Landing = Readonly<{ n: IssueKey | null; sha: string; commitUrl: string; committedAt: string }>;
type Landed = Readonly<{ title: string; url: string; domains: string[] }>;
type Repo = Readonly<{ trunk: string; name: string }>;
type Commit = Readonly<{ sha: string; commitUrl: string; subject: string; committedAt: string }>;
type CommitLine = Extract<CacheLine, { sha: string }>;
type Cache = {
  commits: Map<string, IssueKey | null>;
  issues: Map<IssueKey, string | null>;
  fresh: CacheLine[];
  waiting: Map<IssueKey, CommitLine[]>;
};

const walkDays = 56;
const maxCommits = 500;

async function loadCache(common: string): Promise<Cache> {
  const cache: Cache = { commits: new Map(), issues: new Map(), fresh: [], waiting: new Map() };
  for (const line of await readCache(common))
    if ('sha' in line) cache.commits.set(line.sha, line.issue);
    else cache.issues.set(line.issue, line.createdAt);
  return cache;
}

export async function readTrunk(gh: Pick<Client, 'graphql'>, history: string, field: string | null) {
  const ref = `{ name target { ... on Commit { oid ${history} } } }`;
  const { repository } = parse(
    trunkOf,
    field === null
      ? await gh.graphql(graphqlQuery(`nameWithOwner url defaultBranchRef ${ref}`))
      : await gh.graphql(
          graphqlQuery(`nameWithOwner url defaultBranchRef: ref(qualifiedName: $trunk) ${ref}`, '$trunk: String!'),
          { trunk: `refs/heads/${field}` },
        ),
  );
  const { name: trunk, target } = repository.defaultBranchRef;
  return {
    trunk,
    name: repository.nameWithOwner,
    repoUrl: repository.url,
    head: target.oid,
    page: target.history,
  };
}

function commits(page: Connection): Commit[] {
  return parse(z.array(commitNode), page.nodes).map((row) => ({
    sha: row.oid,
    commitUrl: row.url,
    subject: row.message.split('\n')[0] as string,
    committedAt: row.committedDate,
  }));
}

async function commitConnection(
  gh: Pick<Client, 'graphql'>,
  fields: string,
  oid: string,
  cursor: string,
  key: 'history' | 'associatedPullRequests',
): Promise<Connection> {
  const data = await gh.graphql(
    graphqlQuery(`object(oid: $oid) { ... on Commit { ${fields} } }`, '$oid: GitObjectID!', '$cursor: String!'),
    { oid, cursor },
  );
  const { repository } = parse(z.object({ repository: z.object({ object: z.object({ [key]: connection }) }) }), data);
  return repository.object[key] as Connection;
}

export async function readIssues(
  gh: Pick<Client, 'graphql'>,
  numbers: readonly IssueKey[],
  issues: Map<IssueKey, Landed | null>,
  cache: Cache,
  names: readonly string[],
): Promise<void> {
  const data = await gh.graphql(
    graphqlQuery(
      numbers
        .map(
          (n) =>
            `n${n}: issueOrPullRequest(number: ${n}) { __typename ... on Issue { number title url createdAt authorAssociation labels(first: 100) { nodes { name } } } }`,
        )
        .join(' '),
    ),
    {},
    { missingAsNull: true },
  );
  const repository = parse(z.object({ repository: keyed }), data).repository;
  for (const n of numbers) {
    if (repository[`n${n}`] === null) {
      issues.set(n, null);
      continue;
    }
    const issue = parse(issueNode, repository[`n${n}`]);
    if (issue.__typename === 'PullRequest') issues.set(n, null);
    else
      issues.set(
        n,
        typeof issue.number === 'number' && String(issue.number) === n && trusted(issue.authorAssociation)
          ? { title: issue.title, url: issue.url, domains: domainsOf(issue.labels, names, true) }
          : null,
      );
    if (!cache.issues.has(n)) {
      const createdAt = issues.get(n) && issue.__typename === 'Issue' ? parse(date, issue.createdAt) : null;
      cache.issues.set(n, createdAt);
      cache.fresh.push({ issue: n, createdAt });
    }
  }
}

export function association(
  trunk: string,
  name: string,
  sha: string,
  pulls: readonly unknown[],
  subject: string,
): IssueKey | null {
  if (pulls.length === 0) return subjectKey(subject);
  const candidates = new Set<IssueKey>();
  for (const raw of pulls) {
    const pull = parse(pullNode, raw);
    const lane = laneKey(pull.headRefName);
    const linked = linkedKeys(pull.body ?? '');
    if (
      pull.mergedAt &&
      pull.mergeCommit?.oid === sha &&
      pull.baseRefName === trunk &&
      pull.baseRepository?.nameWithOwner === name &&
      pull.headRepository?.nameWithOwner === name &&
      lane &&
      linked.length > 0 &&
      linked.every((key) => key === lane)
    )
      candidates.add(lane);
  }
  return candidates.size === 1 ? ([...candidates][0] as IssueKey) : null;
}

async function issuesOf(
  gh: Pick<Client, 'graphql'>,
  repo: Repo,
  commits: readonly { sha: string; subject: string; committedAt: string }[],
  cache: Cache,
  save: () => Promise<void>,
  answer?: (numbers: IssueKey[]) => Promise<void>,
): Promise<(IssueKey | null)[]> {
  const unread = [...new Map(commits.filter(({ sha }) => !cache.commits.has(sha)).map((c) => [c.sha, c])).values()];
  const waiting = new Map<string, IssueKey>();
  // About 300 bytes per alias: 50 keep one `gh` argument far below the Windows limit of 32,767 characters.
  for (const chunk of chunks(unread, 50)) {
    const { repository } = parse(
      z.object({ repository: keyed }),
      await gh.graphql(
        graphqlQuery(
          chunk.map(({ sha }, i) => `c${i}: object(oid: "${sha}") { ... on Commit { ${pullsOf('')} } }`).join(' '),
        ),
      ),
    );
    for (const [i, { sha, subject, committedAt }] of chunk.entries()) {
      const first = parse(z.object({ associatedPullRequests: connection }), repository[`c${i}`]);
      const pulls = await drain(first.associatedPullRequests, (cursor) =>
        commitConnection(gh, pullsOf(', after: $cursor'), sha, cursor, 'associatedPullRequests'),
      );
      const issue = association(repo.trunk, repo.name, sha, pulls, subject);
      const line = { sha, issue, at: committedAt };
      if (pulls.length === 0 && issue !== null && !cache.issues.get(issue)) {
        // GitHub can list no PR for a new merge commit for a short time, so the line waits for an Issue answer.
        cache.waiting.set(issue, [...(cache.waiting.get(issue) ?? []), line]);
        waiting.set(sha, issue);
        continue;
      }
      cache.commits.set(sha, issue);
      cache.fresh.push(line);
    }
    await answer?.([...new Set(chunk.flatMap(({ sha }) => cache.commits.get(sha) ?? waiting.get(sha) ?? []))]);
    await save();
  }
  return commits.map(({ sha }) => cache.commits.get(sha) ?? waiting.get(sha) ?? null);
}

async function answerIssues(
  gh: Pick<Client, 'graphql'>,
  numbers: readonly IssueKey[],
  issues: Map<IssueKey, Landed | null>,
  cache: Cache,
  names: readonly string[],
): Promise<void> {
  if (numbers.length === 0) return;
  const known = new Set(numbers.filter((n) => cache.issues.has(n)));
  await readIssues(gh, numbers, issues, cache, names);
  for (const n of numbers) {
    const lines = cache.waiting.get(n);
    if (!lines) continue;
    cache.waiting.delete(n);
    if (cache.issues.get(n))
      for (const line of lines) {
        cache.commits.set(line.sha, n);
        cache.fresh.push(line);
      }
    else if (!known.has(n)) cache.fresh = cache.fresh.filter((line) => 'sha' in line || line.issue !== n);
  }
}

export async function readHistory(
  gh: Pick<Client, 'graphql'>,
  common: string,
  field: string | null,
  names: readonly string[],
): Promise<History> {
  const { trunk, name, repoUrl, head, page: first } = await readTrunk(gh, historyOf(''), field);
  const url = `${parse(link, repoUrl).replace(/\/$/, '')}/commits/${encodeURIComponent(trunk)}`;
  const cache = await loadCache(common);
  const entries: LandedIssue[] = [];
  const seen = new Set<IssueKey>();
  const issues = new Map<IssueKey, Landed | null>();
  const save = () => appendCache(common, cache.fresh.splice(0));
  const done = async (): Promise<History> => {
    await save();
    return { trunk, url, head, entries };
  };

  let page = first;
  let read = 0;
  for (;;) {
    const walked = commits(page);
    read += walked.length;
    const numbers = await issuesOf(gh, { trunk, name }, walked, cache, save);
    const landings: Landing[] = walked.map(({ sha, commitUrl, committedAt }, i) => ({
      n: numbers[i] ?? null,
      sha,
      commitUrl,
      committedAt,
    }));
    for (const [index, { n, sha, commitUrl, committedAt }] of landings.entries()) {
      if (n === null || seen.has(n)) continue;
      if (!issues.has(n)) {
        const unread = landings
          .slice(index)
          .flatMap(({ n }) => (n === null || seen.has(n) || issues.has(n) ? [] : [n]));
        await answerIssues(gh, [...new Set(unread)].slice(0, 20 - entries.length), issues, cache, names);
      }
      const issue = issues.get(n);
      if (!issue) continue;
      entries.push({
        number: n,
        title: issue.title,
        url: issue.url,
        domains: issue.domains,
        sha,
        commitUrl,
        committedAt,
      });
      seen.add(n);
      if (entries.length === 20) return done();
    }
    await save();
    if (page.next === null || read >= maxCommits) return done();
    page = await commitConnection(gh, historyOf(', after: $cursor'), head, page.next, 'history');
  }
}

// The merge landing keeps the main checkout on the trunk, so its branch names the trunk with no network read.
async function localHistory(
  main: string,
  kind: Config['tracker'],
  tracker: Tracker,
  signal: AbortSignal,
  field: string | null,
  names: readonly string[],
): Promise<History> {
  const { trunk, tip } = await trunkTip(main, signal, field);
  const issues = await issueMap(tracker);
  const entries: LandedIssue[] = [];
  const seen = new Set<IssueKey>();
  for (let skip = 0, size = 500, more = Boolean(tip); more && entries.length < 20; skip += size, size *= 2) {
    const page = await git(main, signal, ['log', ...keyedLog(), `--skip=${skip}`, '-n', `${size}`, tip]);
    more = page.trim().split('\n').length === size;
    for (const { key, sha, committedAt } of landings(page, issues)) {
      const issue = issues.get(key);
      if (!issue || seen.has(key)) continue;
      seen.add(key);
      entries.push({
        number: key,
        title: issue.title,
        url: kind === 'plane' ? issue.url : null,
        domains: domainsOf(issue.labels, names, ignoresLabelCase(tracker)),
        sha,
        commitUrl: null,
        committedAt,
      });
      if (entries.length === 20) break;
    }
  }
  return { trunk, url: '', head: tip, entries };
}

const keyedLog = () => ['--format=%H%x1f%cI%x1f%s', '-E', `--grep=\\(#(${grammar().pattern})\\)$`];

async function git(main: string, signal: AbortSignal, args: string[]): Promise<string> {
  const read = await runGit(args, { cwd: main, signal });
  return read.code === 0 ? read.stdout : '';
}

const bugRef = /^refs\/bugs\/([0-9a-f]{64}) ([0-9a-f]{40}|[0-9a-f]{64})$/;

export async function readRevisions(main: string, signal: AbortSignal): Promise<ReadonlyMap<IssueKey, string>> {
  const read = await runGit(['for-each-ref', '--format=%(refname) %(objectname)', 'refs/bugs/'], { cwd: main, signal });
  if (read.code !== 0) throw new Error(read.stderr.trim().split(/\r?\n/)[0] || 'git for-each-ref failed');
  const names = new Map<IssueKey, string[]>();
  for (const line of read.stdout.split(/\r?\n/)) {
    const [, id = '', name = ''] = bugRef.exec(line) ?? [];
    const key = parseKey(id.slice(0, 7));
    if (key) names.set(key, [...(names.get(key) ?? []), name]);
  }
  return new Map([...names].map(([key, list]) => [key, list.sort().join(',')]));
}

async function trunkTip(
  main: string,
  signal: AbortSignal,
  field: string | null,
): Promise<{ trunk: string; tip: string }> {
  const branch = async (ref: string) => (await git(main, signal, ['symbolic-ref', '--quiet', '--short', ref])).trim();
  const trunk =
    field ?? ((await branch('refs/remotes/origin/HEAD')).replace(/^origin\//, '') || (await branch('HEAD')) || 'trunk');
  const commitOf = async (ref: string) =>
    (await git(main, signal, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`])).trim();
  return { trunk, tip: (await commitOf(`refs/remotes/origin/${trunk}`)) || (await commitOf('HEAD')) };
}

async function issueMap(tracker: Tracker): Promise<ReadonlyMap<IssueKey, Issue>> {
  return new Map((await tracker.issues('all')).map((issue) => [issue.key, issue]));
}

function landings(page: string, issues: ReadonlyMap<IssueKey, Issue>) {
  return page.split(/\r?\n/).flatMap((line) => {
    const [sha = '', committedAt = '', ...subject] = line.split('\x1f');
    const key = subjectKey(subject.join('\x1f'));
    return sha && committedAt && key && issues.has(key) ? [{ key, sha, committedAt }] : [];
  });
}

async function localDelivery(main: string, tracker: Tracker, now: number, signal: AbortSignal, field: string | null) {
  const { tip } = await trunkTip(main, signal, field);
  const issues = await issueMap(tracker);
  const since = `--since=${new Date(now - walkDays * 86_400_000).toISOString()}`;
  const page = tip ? await git(main, signal, ['log', ...keyedLog(), since, tip]) : '';
  const landed = new Map<IssueKey, number>();
  for (const { key, committedAt } of landings(page, issues)) {
    if (!landed.has(key)) landed.set(key, Date.parse(committedAt));
  }
  return deliveryWindows(
    [...landed].map(([key, at]) => ({ at, createdAt: Date.parse(issues.get(key)?.createdAt ?? '') })),
    now,
  );
}

export async function readDelivery(
  main: string,
  common: string,
  now: number,
  signal: AbortSignal,
): Promise<DeliveryWindow[]> {
  const { mainConfig } = await createOperation(await locateCheckouts(main), {}, 'main');
  if (mainConfig && mainConfig.tracker !== 'github') {
    return localDelivery(main, services(mainConfig, main, signal).tracker, now, signal, mainConfig.trunk ?? null);
  }
  const gh = client(main, signal);
  const from = now - walkDays * 86_400_000;
  const since = `, since: "${new Date(from).toISOString()}"`;
  const { trunk, name, head, page: first } = await readTrunk(gh, historyOf('', since), mainConfig?.trunk ?? null);
  const walked: Commit[] = [];
  let page = first;
  for (;;) {
    walked.push(...commits(page));
    if (page.next === null) break;
    page = await commitConnection(gh, historyOf(', after: $cursor', since), head, page.next, 'history');
  }
  const kept = walked.filter(({ committedAt }) => Date.parse(committedAt) >= from);
  const cache = await loadCache(common);
  const save = () => appendCache(common, cache.fresh.splice(0));
  const answer = (numbers: IssueKey[]) =>
    answerIssues(
      gh,
      numbers.filter((n) => !cache.issues.has(n)),
      new Map(),
      cache,
      [],
    );
  const numbers = await issuesOf(gh, { trunk, name }, kept, cache, save, answer);
  const landed = new Map<IssueKey, number>();
  for (const [i, { committedAt }] of kept.entries()) {
    const n = numbers[i];
    if (n != null && !landed.has(n)) landed.set(n, Date.parse(committedAt));
  }
  const unread = [...landed.keys()].filter((n) => !cache.issues.has(n));
  for (const chunk of chunks(unread, 50)) {
    await answer(chunk);
    await save();
  }
  return deliveryWindows(
    [...landed].flatMap(([n, at]) => {
      const createdAt = cache.issues.get(n);
      return createdAt ? [{ at, createdAt: Date.parse(createdAt) }] : [];
    }),
    now,
  );
}

const fileLimit = 10 * 1024 * 1024;
const imagesLimit = 32 * 1024 * 1024;

const signed = (bytes: Uint8Array, offset: number, text: string) =>
  [...text].every((char, i) => bytes[offset + i] === char.charCodeAt(0));

function imageType(bytes: Uint8Array): string | null {
  if (signed(bytes, 0, '\x89PNG\r\n\x1a\n')) return 'png';
  if (signed(bytes, 0, '\xff\xd8\xff')) return 'jpeg';
  if (signed(bytes, 0, 'GIF87a') || signed(bytes, 0, 'GIF89a')) return 'gif';
  if (signed(bytes, 0, 'RIFF') && signed(bytes, 8, 'WEBP')) return 'webp';
  return null;
}

export async function readIssueView(main: string, key: IssueKey, signal: AbortSignal): Promise<IssueView | null> {
  const { mainConfig } = await createOperation(await locateCheckouts(main), {}, 'main');
  const { tracker } = services(mainConfig as Config, main, signal);
  try {
    const issue = await tracker.issue(key);
    if (issue.pull) return null;
    const history = await tracker.history(key);
    const files = await tracker.files(key, fileLimit, imagesLimit);
    const seen = new Map<string, number>();
    const items = history.map((entry): IssueItem => {
      if (entry.kind === 'comment')
        return { kind: 'comment', id: `comment:${entry.id}`, at: entry.at, author: entry.author, body: entry.body };
      const id = `label:${entry.at}:${entry.change}:${entry.name}`;
      const count = seen.get(id) ?? 0;
      seen.set(id, count + 1);
      return { kind: 'label', id: `${id}:${count}`, at: entry.at, change: entry.change, name: entry.name };
    });
    const images: Record<string, string> = {};
    let total = 0;
    for (const { hash, bytes } of files) {
      const type = bytes && imageType(bytes);
      if (!bytes || !type || total + bytes.length > imagesLimit) continue;
      total += bytes.length;
      images[hash] = `data:image/${type};base64,${Buffer.from(bytes).toString('base64')}`;
    }
    return {
      number: issue.key,
      title: issue.title,
      url: issue.url,
      state: issue.state,
      labels: [...issue.labels],
      body: issue.body ?? '',
      updatedAt: issue.updatedAt,
      closedAt: issue.closedAt,
      items,
      images,
    };
  } catch (error) {
    if (error instanceof TrackerError && error.notFound) return null;
    throw error;
  }
}

export type AgentState = Readonly<{
  order: AgentOrder;
  usage: Record<Host, UsageBlock | null>;
  next: AgentDecision;
  starts: Readonly<Record<string, AgentDecision>>;
  quota: ReadonlyMap<IssueKey, QuotaState>;
}>;

export async function readAgentState(
  main: string,
  now: number,
  flow: Readonly<Record<string, { agent: Host | null }>>,
): Promise<AgentState> {
  const common = await realpath(await commonDir(main));
  const order = await readAgentOrder(main);
  const records = await readUsage(common);
  const wired = await readWiredHosts(main);
  const included = order.order.filter((host) => wired.includes(host));
  const first = order.order[0];
  const quota = new Map<IssueKey, QuotaState>();
  for (const record of await listRecoveries(main)) {
    if ((await daemonState(record.daemon)) === 'gone') quota.set(record.issue, { kind: 'orphaned' });
    else if (record.state === 'waiting' && record.waitId)
      quota.set(record.issue, {
        kind: 'waiting',
        wait: { number: record.issue, waitId: record.waitId, nextResetAt: record.nextResetAt },
      });
  }
  return {
    order,
    usage: Object.fromEntries(hosts.map((host) => [host, activeBlock(records, host, now)])) as AgentState['usage'],
    next:
      included.length || first === undefined
        ? selectAgent({ kind: 'default' }, included, records, now, new Set(), false)
        : { kind: 'start', host: first },
    starts: Object.fromEntries(
      steps.flatMap((step) => {
        const entry = flow[step];
        if (!entry) return [];
        const preferred = entry.agent ?? undefined;
        const effective = effectiveOrder(order.order, preferred);
        const need = { kind: 'step', step } as const;
        const choice = startChoice({ kind: 'default' }, effective, need, wired, preferred);
        const capable = capableOrder(effective, need, wired, preferred);
        return [[step, selectAgent(choice, capable, records, now, new Set(), false)]];
      }),
    ),
    quota,
  };
}

export async function readQueueState(
  main: string,
  projected: QueueView | null | undefined,
): Promise<{ record: QueueRecord | null; matches: boolean; moved: boolean; items: QueueItem[] }> {
  const common = await realpath(await commonDir(main));
  const record = await readQueue(main, common);
  const matches = record?.id === projected?.record?.id && record?.revision === projected?.record?.revision;
  let moved = false;
  const items: QueueItem[] = [];
  for (const number of record?.numbers ?? []) {
    const entry = entryOf(record, number);
    if (!entry) continue;
    const shown = matches ? projected?.items.find((item) => item.number === number) : undefined;
    const owner = await queueOwner(main, number);
    if (shown && shown.owner !== owner) moved = true;
    items.push(queueItem(entry, number, owner, shown?.next ?? null, shown?.owner === owner ? shown.error : null));
  }
  return { record, matches, moved, items };
}

export async function queueReadView(main: string): Promise<QueueView> {
  return readQueueView(await createOperation(await locateCheckouts(main), {}, 'main'));
}

export async function readStepEnds(
  main: string,
  issues: readonly IssueKey[],
): Promise<ReadonlyMap<IssueKey, StepEndRecord | null>> {
  return new Map(
    await Promise.all([...new Set(issues)].map(async (issue) => [issue, await readStepEnd(main, issue)] as const)),
  );
}

export async function laneOf(top: string, number: IssueKey): Promise<string | null> {
  const dir = laneFolder(top);
  const name = (await readdir(dir).catch(() => [])).find((entry) => entry.startsWith(folderPrefix(number)));
  return name ? join(dir, name) : null;
}

export function isInside(main: string, top: string, path: unknown): path is string {
  return typeof path === 'string' && (resolve(path) === main || resolve(path).startsWith(`${laneFolder(top)}${sep}`));
}

const count = (text: string, word: string) => Number(new RegExp(`(\\d+) ${word}`).exec(text)?.[1] ?? 0);

export async function readDiff(
  main: string,
  top: string,
  folder: string,
  exec: Exec,
  field: string | null,
): Promise<Diff | null> {
  if (!isInside(main, top, folder)) throw new Error('board: the folder is outside the repository');
  const cwd = resolve(folder);
  const options = { timeout: 10_000, execute: exec };
  const current = await runGit(['-C', cwd, 'branch', '--show-current'], options);
  if (current.code !== 0) return null;
  const branch = current.stdout.trim();
  const named = branch ? await readBase(branch, cwd, options).catch(() => undefined) : null;
  if (named === undefined) return null;
  const base = named || field;
  const { code, stdout } = await runGit(
    ['-C', cwd, 'diff', '--shortstat', '--merge-base', base ? `refs/remotes/origin/${base}` : 'origin/HEAD'],
    options,
  );
  const files = count(stdout, 'files? changed');
  return code === 0 && files > 0
    ? { files, added: count(stdout, 'insertions?'), removed: count(stdout, 'deletions?') }
    : null;
}

export async function hasVisualPage(main: string, sha: string): Promise<boolean> {
  return hasPage(main, sha);
}

export async function readVisualPage(main: string, sha: string): Promise<Buffer | null> {
  return isCommit(sha) && (await hasPage(main, sha)) ? readFile(visualPage(main, sha)) : null;
}
