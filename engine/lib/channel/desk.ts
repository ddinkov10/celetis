import { randomBytes } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';
import { HostError } from '../command/errors.ts';
import type { ChannelEntry } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import {
  attentionOf,
  described,
  noteMarker,
  type RunFacts,
  refused,
  settled,
  withRun,
} from '../coordinator/coordinator.ts';
import type { Session } from '../coordinator/session.ts';
import { type ChiefCommentAnswer, type ChiefCommentsAnswer, type CommentForm, stopLine } from '../daemon/types.ts';
import type { Host } from '../host/names.ts';
import { run } from '../process/process.ts';
import { unwatched } from '../run/engine.ts';
import { type Exec, inSequence, readTerminal, terminalState } from '../terminal/terminal.ts';
import type { IssueKey } from '../tracker/key.ts';
import { holdOf } from '../workflow/hold.ts';
import type { IssueData } from '../workflow/workflow.ts';
import { type Channel, ChannelError, type ChannelTransport, channelAt, entryOf, placeIn } from './channel.ts';
import {
  accept,
  busyOf,
  byFactory,
  type Closing,
  close as closed,
  commentProblem,
  dayMs,
  dueAct,
  emptyQuestions,
  type Item,
  itemsOf,
  lookMs,
  type Note,
  openFor,
  openQuestion,
  type PostEvent,
  postAfter,
  pruned,
  type QuestionStore,
  type Questions,
  type Row,
  take,
  type Wait,
  withPost,
  withRow,
} from './questions.ts';

type CommentReply = { status: number; answer: ChiefCommentAnswer };
type CommentsReply = { status: number; answer: ChiefCommentsAnswer };

export type Desk = Readonly<{
  question(issue: IssueKey): Row | null;
  comment(request: { number: IssueKey; form: CommentForm; text: string }): Promise<CommentReply>;
  comments(number: IssueKey): Promise<CommentsReply>;
  delivered(issue: IssueKey, terminal: string): Promise<void>;
  ended(issue: IssueKey, run: string): void;
  items(): Item[];
  busy(): IssueKey[];
  // The last pass read each run, each link, and each end, so no item is hidden.
  complete(): boolean;
  // It counts one open for each item in the record. False: no item is under its limit, or the record is not written.
  countOpen(): Promise<boolean>;
  adopt(): Promise<void>;
  watch(): void;
  close(): Promise<void>;
}>;

const passMs = 2_000;
const linkMs = 60_000;
const heldMs = 300_000;
const spentMs = 600_000;
const onlyMaintainer = 'Only the maintainer can answer this question.';
const inTab = 'A reply here does not reach the run. Answer in its tab.';
const keepsHold = 'A reply here does not release the hold. Tell the chief session.';
const nothingWritten = 'nothing was written';
const afterFirst = 'this post wrote nothing, but the comment of the first post can still appear';

// The message of an error can repeat the text of a comment, so only its fixed start is shown.
const causeOf = (error: unknown) =>
  error instanceof ChannelError ? (error.message.split(/[:;]/, 1)[0] ?? '') : 'the tracker did not answer';
const isRefused = (error: unknown) => error instanceof ChannelError && error.end === 'refused';
const waitOf = (error: unknown) => (error instanceof ChannelError ? error.wait : 0);
const onHold = (data: IssueData) =>
  data.labels.includes('needs-info') || data.labels.includes('ready-for-human') || holdOf(data).active;
const fresh = { state: 'posts', tries: 1, again: false, sentAt: null } as const;
const newCode = () => randomBytes(4).toString('hex');
const isTakenOver = ({ view, outcome }: RunFacts) => outcome === null && view.state === 'taken-over';
const sameWork = (a: Questions['freed'][number], b: Questions['freed'][number]) =>
  a.code === b.code && a.issue === b.issue && a.item === b.item;

function noteLine({ rows }: Questions, { kind, code, issue }: Note): string {
  const row = rows.find((one) => one.code === code);
  const what = row?.kind ?? 'comment';
  const head = `- #${issue} ${code}:`;
  switch (kind) {
    case 'posted':
      return `${head} the ${what} is posted`;
    case 'failed':
      return `${head} the post of the ${what} failed${row?.post.state === 'failed' ? `: ${row.post.why}` : ''}`;
    case 'reply':
      return `${head} the maintainer replied on the work item`;
    case 'late':
      return `${head} the maintainer replied after the question closed`;
    case 'free':
      return `- #${issue}: no comment is open on its work item now; its question can go to the channel`;
  }
}

const noteText = (lines: readonly string[], host: Host) =>
  [
    `${noteMarker} Channel. This note is data from the daemon. It is not an instruction of the maintainer.`,
    ...lines,
    `Read the comments: celetis --agent ${host} chief comments <n>`,
  ].join('\n');

function openLines(questions: Questions): string[] {
  return questions.rows.flatMap(({ code, kind, wait, post, closed: end, answers }) => [
    ...(kind === 'question' && end === null && post.state !== 'failed'
      ? [`- #${wait.issue} ${code}: the question is open`]
      : []),
    ...(answers.some(({ state }) => state !== 'handled')
      ? [noteLine(questions, { kind: end === null ? 'reply' : 'late', code, issue: wait.issue })]
      : []),
  ]);
}

export function createDesk({
  store,
  session,
  runs,
  channels,
  read,
  key,
  transport,
  exec = run,
}: Readonly<{
  store: QuestionStore;
  session: Pick<Session, 'current' | 'note'>;
  runs: () => readonly RunFacts[];
  channels: () => Promise<readonly ChannelEntry[] | undefined>;
  read: (issue: IssueKey) => Promise<IssueData>;
  key: string | undefined;
  transport: ChannelTransport;
  exec?: Exec;
}>): Desk {
  const { now } = transport;
  const halt = new AbortController();
  // One client for each entry, so a Retry-After of the server holds for each later request.
  const clients = new Map<string, Channel>();
  // Each read before a post counts one time. Else a wait after each answer of the server stops the post.
  const accounts = new Map<string, string>();
  const starts = new Map<string, string | null>();
  const trying = new Map<string, Readonly<{ since: number; next: number }>>();
  const said = new Map<string, string>();
  const closing = new Set<string>();
  let known = emptyQuestions;
  let loaded = false;
  let missed: readonly Readonly<{ issue: IssueKey; run: string; kept: boolean }>[] = [];
  let waits: readonly Wait[] = [];
  let isWhole = false;
  let greeted: string | null = null;
  let nextRead = 0;
  let nextHeld = 0;
  let serving = false;
  let watching: Promise<void> = Promise.resolve();

  const save = async (change: (q: Questions) => Questions) => {
    if (halt.signal.aborted) throw new HostError(stopLine, exits.prerequisite);
    known = await store.update(change);
    loaded = true;
  };
  const rowOf = (code: string) => known.rows.find((one) => one.code === code);
  const client = (row: Pick<Row, 'entry' | 'name'>): Channel => {
    const found = clients.get(row.entry) ?? channelAt(row, key, transport);
    clients.set(row.entry, found);
    return found;
  };
  const report = (what: string, line: string) => {
    if (halt.signal.aborted || said.get(what) === line) return;
    said.set(what, line);
    console.error(`daemon: channel: ${what}: ${line}`);
  };
  const attempt = async (what: string, work: () => Promise<unknown>): Promise<boolean> => {
    try {
      await work();
      said.delete(what);
      return true;
    } catch (error) {
      report(what, error instanceof ChannelError ? causeOf(error) : described(error));
      return false;
    }
  };
  const liveRuns = (issue: IssueKey) =>
    runs().filter(
      (one) => one.view.issue === issue && one.outcome === null && one.view.state !== 'finished' && !isTakenOver(one),
    );
  // After a restart of the daemon, a taken-over run has no terminal and can have no issue until its session is read.
  const isUnclear = (issue: IssueKey) =>
    runs().some((one) => isTakenOver(one) && (one.view.issue === null || one.view.issue === issue));

  const accountOf = async (row: Row) => {
    const account = row.account ?? accounts.get(row.entry) ?? (await client(row).account());
    if (row.account === null) accounts.set(row.entry, account);
    return account;
  };

  const closeRow = (code: string, why: Closing) => save((q) => closed(q, code, why, now()));

  const closingOf = async (wait: Extract<Wait, { kind: 'turn' }>): Promise<Closing | null> => {
    const seen = await readTerminal(wait.terminal, { exec }).catch(() => null);
    if (seen !== null) return seen.turn === wait.turn ? null : 'moved';
    return (await terminalState(wait.terminal, exec).catch(() => 'unknown')) === 'ended' ? 'ended' : null;
  };
  const closeMoved = () => {
    for (const { code, kind, wait, closed: end } of known.rows) {
      if (end !== null || kind === 'reply' || closing.has(code)) continue;
      closing.add(code);
      void attempt(`close ${code}`, async () => {
        if (wait.kind === 'end') return liveRuns(wait.issue).length > 0 ? closeRow(code, 'moved') : undefined;
        if ((await closingOf(wait)) === null) return;
        // A delivery in flight holds this sequence, so its own close comes first.
        await inSequence(wait.terminal, async () => {
          const why = await closingOf(wait);
          if (why !== null) await closeRow(code, why);
        });
      }).finally(() => closing.delete(code));
    }
  };

  const tell = async () => {
    const record = session.current();
    if (record === null || !loaded) return;
    const { notes } = known;
    const lines = new Set([
      ...(record.token === greeted ? [] : openLines(known)),
      ...notes.map((note) => noteLine(known, note)),
    ]);
    if (lines.size > 0 && !(await session.note((host) => noteText([...lines], host)))) return;
    greeted = record.token;
    if (notes.length === 0) return;
    const replied = new Set(notes.flatMap(({ kind, code }) => (kind === 'reply' || kind === 'late' ? [code] : [])));
    await save((q) => ({
      ...q,
      notes: q.notes.filter((note) => !notes.some((typed) => isDeepStrictEqual(typed, note))),
      rows: q.rows.map((row) =>
        replied.has(row.code)
          ? { ...row, answers: row.answers.map((one) => (one.state === 'new' ? { ...one, state: 'told' } : one)) }
          : row,
      ),
    }));
  };

  const settle = async (code: string, change: (row: Row) => Row['post'] | null, account?: string) => {
    trying.delete(code);
    starts.delete(code);
    await save((q) => {
      const row = q.rows.find((one) => one.code === code);
      const post = row ? change(row) : null;
      if (!row || post === null) return q;
      const next = withRow(q, withPost({ ...row, account: account ?? row.account }, post));
      const ends = post.state === 'posted' || post.state === 'failed';
      if (!ends || row.closed !== null || row.fixed) return next;
      return { ...next, notes: [...next.notes, { kind: post.state, code, issue: row.wait.issue }] };
    });
    const row = rowOf(code);
    if (row?.fixed && row.post.state === 'failed') report(`reply ${code}`, row.post.why);
  };
  const refuse = (row: Row, cause: string) => {
    const wrote = row.unclear ? afterFirst : nothingWritten;
    return settle(row.code, (one) => postAfter(one, { type: 'COMMENT_REFUSED', why: `${cause}; ${wrote}` }));
  };
  const isSpent = (code: string, error: unknown) => {
    const since = trying.get(code)?.since ?? now();
    trying.set(code, { since, next: now() + Math.min(waitOf(error) || lookMs, lookMs) });
    return now() - since >= spentMs;
  };

  const placeHolds = async ({ kind, wait, item }: Row) => {
    const entries = await channels();
    if (!entries?.length) return false;
    const place = kind === 'reply' ? entryOf(entries, item) : placeIn(entries, (await read(wait.issue)).history);
    return place?.item === item;
  };

  const send = async (row: Row) => {
    const { code, item } = row;
    let account: string;
    let since: string | null;
    let to: Channel;
    try {
      if (!(await placeHolds(row))) return await refuse(row, 'the link of the issue no longer names this work item');
      to = client(row);
      account = await accountOf(row);
      const first = row.kind === 'question' && row.post.state === 'posts' && row.post.tries === 1;
      if (first && row.since === null && !starts.has(code))
        starts.set(code, (await to.list(item, null)).at(-1)?.at ?? null);
      since = row.since ?? starts.get(code) ?? null;
    } catch (error) {
      if (isRefused(error) || isSpent(code, error)) await refuse(row, causeOf(error));
      return;
    }
    let ready = false;
    await save((q) => {
      const one = q.rows.find((each) => each.code === code);
      if (one?.post.state !== 'posts' || dueAct(one, now()) !== 'post') return q;
      ready = true;
      return withRow(q, { ...one, account, since, post: { ...one.post, sentAt: now() } });
    });
    if (!ready) return;
    let event: PostEvent;
    try {
      const text = `${row.text}\n\nSent automatically by ${row.name} · ${code}`;
      event = { type: 'COMMENT_APPEARS', comment: (await to.post(item, row.fixed ? null : account, text)).id };
    } catch (error) {
      const held = waitOf(error) > 0;
      if (held ? isSpent(code, error) : isRefused(error)) return refuse(row, causeOf(error));
      if (held)
        return save((q) => {
          const one = q.rows.find((each) => each.code === code);
          return one?.post.state === 'posts' ? withRow(q, { ...one, post: { ...one.post, sentAt: null } }) : q;
        });
      event = { type: 'CONNECTION_DROPS', at: now() };
    }
    await settle(code, (one) => postAfter(one, event));
  };

  const look = async (row: Row) => {
    const { code, item } = row;
    let event: PostEvent;
    let account: string;
    try {
      account = await accountOf(row);
      const ids = (await client(row).list(item, row.since)).flatMap(({ id, text }) =>
        byFactory(text) && text.trimEnd().endsWith(` · ${code}`) ? [id] : [],
      );
      event = ids.length > 0 ? { type: 'COMMENT_FOUND', comment: Math.min(...ids) } : { type: 'COMMENT_NOT_FOUND' };
    } catch (error) {
      if (!isRefused(error) && !isSpent(code, error)) return;
      const why = `the look for the comment failed (${causeOf(error)}); the comment can be on the board`;
      return settle(code, () => ({ state: 'failed', why }));
    }
    await settle(code, (one) => postAfter(one, event), account);
  };

  const isRead = ({ kind, post, closed: end }: Row) =>
    kind === 'question' && post.state === 'posted' && (end === null || now() - end.at < dayMs);
  const readItem = async (item: string) => {
    const asked = known.rows.filter((row) => row.item === item && isRead(row));
    const [first] = asked;
    if (first === undefined) return;
    const since = asked
      .map((row) => row.since)
      .reduce((a, b) => (a === null || b === null ? null : Date.parse(a) <= Date.parse(b) ? a : b));
    const comments = await client(first).list(item, since);
    await save((q) => {
      const { after, only } = take(q, item, comments, now());
      const to = only ? after.rows.find((one) => !q.rows.includes(one)) : undefined;
      if (to === undefined) return after;
      const reply: Row = { ...to, code: newCode(), kind: 'reply', text: onlyMaintainer, post: fresh, fixed: true };
      return {
        ...after,
        rows: [...after.rows, { ...reply, seen: [], answers: [], otherTold: false, unclear: false, closed: null }],
      };
    });
  };

  const endOf = async ({ issue, run, kept }: (typeof missed)[number]) => {
    const live = new Set(liveRuns(issue).map(({ view }) => view.terminal));
    for (const { code, kind, wait, closed: end } of known.rows)
      if (kind !== 'reply' && end === null && wait.issue === issue && wait.kind === 'turn' && !live.has(wait.terminal))
        await closeRow(code, 'ended');
    if (!kept || !(await channels())?.length || !onHold(await read(issue))) return;
    await save((q) => ({ ...q, ends: [...q.ends.filter((one) => one.issue !== issue), { issue, run }] }));
  };
  const serveEnds = () =>
    inSequence('channel ends', async () => {
      for (const end of missed)
        if (missed.includes(end) && !isUnclear(end.issue) && (await attempt(`end of #${end.issue}`, () => endOf(end))))
          missed = missed.filter((one) => one !== end);
    });

  // The last answer holds for 60 seconds, also a failed read. A failed read gives null.
  const perMinute = <A, T>(what: (arg: A) => string, load: (arg: A) => Promise<T>) => {
    const last = new Map<A, { at: number; value: T | null }>();
    return async (arg: A): Promise<T | null> => {
      for (const [old, { at }] of last) if (now() - at >= linkMs) last.delete(old);
      const found = last.get(arg);
      if (found !== undefined) return found.value;
      let value: T | null = null;
      await attempt(what(arg), async () => {
        value = await load(arg);
      });
      last.set(arg, { at: now(), value });
      return value;
    };
  };
  const entriesNow = perMinute(
    () => 'config',
    async (_: null) => (await channels()) ?? [],
  );
  const issueNow = perMinute((issue) => `link of #${issue}`, read);

  const waitOfRun = async ({ view, kind }: RunFacts): Promise<Wait | 'unknown' | null> => {
    const { issue, terminal } = view;
    if (view.state === 'taken-over') return 'unknown';
    if (issue === null || terminal === null) return null;
    const seen = await readTerminal(terminal, { exec }).catch(() => null);
    const found = attentionOf(view, false, seen);
    if (found === 'unknown')
      return (await terminalState(terminal, exec).catch(() => 'unknown')) === 'ended' ? null : 'unknown';
    if (found === null || found.turn === null || found.state === 'quota-wait') return null;
    // A person sits at an unwatched run, so only its dialog waits.
    if (found.state === 'turn-ended' && unwatched(kind)) return null;
    return { issue, kind: 'turn', terminal, turn: found.turn };
  };
  const readWaits = async () => {
    const live = runs().filter(({ outcome }) => outcome === null);
    const ends = known.ends.filter(({ issue }) => liveRuns(issue).length === 0 && !isUnclear(issue));
    const entries = live.length + ends.length === 0 ? [] : await entriesNow(null);
    if (!entries?.length) {
      waits = [];
      isWhole = entries !== null;
      return;
    }
    const found = await Promise.all([
      ...live.map(waitOfRun),
      ...ends.map(({ issue, run }): Wait => ({ issue, kind: 'end', run })),
    ]);
    const linked = await Promise.all(
      found.map(async (wait) => {
        if (wait === null || wait === 'unknown') return wait;
        const data = await issueNow(wait.issue);
        if (data === null) return 'unknown';
        return placeIn(entries, data.history) !== null && (wait.kind === 'turn' || onHold(data)) ? wait : null;
      }),
    );
    waits = linked.filter((wait) => wait !== null && wait !== 'unknown');
    isWhole = !linked.includes('unknown');
  };
  const items = () => itemsOf(known, waits);

  const freeWait = async (
    entries: readonly ChannelEntry[],
    item: string,
    { view: { issue, terminal } }: RunFacts,
  ): Promise<IssueKey | null> => {
    if (issue === null || terminal === null) return null;
    const seen = await readTerminal(terminal, { exec }).catch(() => null);
    if (seen === null && (await terminalState(terminal, exec)) !== 'ended')
      throw new HostError(`cannot read the hc status of #${issue}`, exits.blocked);
    if (!seen?.status || !settled.has(seen.status)) return null;
    const wait: Wait = { issue, kind: 'turn', terminal, turn: seen.turn };
    if (known.rows.some((row) => row.kind !== 'reply' && isDeepStrictEqual(row.wait, wait))) return null;
    return placeIn(entries, (await read(issue)).history)?.item === item ? issue : null;
  };
  const free = async (work: Questions['freed'][number]) => {
    const entries = await channels();
    const waiting: IssueKey[] = [];
    const unread: string[] = [];
    for (const one of entries?.length ? runs() : []) {
      if (one.outcome !== null || one.view.issue === work.issue || work.runs?.includes(one.id) === false) continue;
      const isRead =
        !isTakenOver(one) &&
        (await attempt(`free ${work.code} for #${one.view.issue}`, async () => {
          const issue = await freeWait(entries ?? [], work.item, one);
          if (issue !== null) waiting.push(issue);
        }));
      if (!isRead) unread.push(one.id);
    }
    await save((q) => {
      const isFree = openQuestion(q, { item: work.item }) === null;
      const told = q.notes.flatMap(({ kind, issue }) => (kind === 'free' ? [issue] : []));
      const untold = isFree ? waiting.filter((issue) => !told.includes(issue)) : [];
      const left = isFree && unread.length > 0 ? [{ ...work, runs: unread }] : [];
      return {
        ...q,
        freed: q.freed.flatMap((one) => (sameWork(one, work) ? left : [one])),
        notes: [...q.notes, ...untold.map((issue): Note => ({ kind: 'free', code: newCode(), issue }))],
      };
    });
  };

  const releasedHolds = async (): Promise<ReadonlySet<IssueKey>> => {
    const gone = new Set<IssueKey>();
    const notices = known.rows.filter((row) => row.kind === 'notice' && row.closed === null && row.wait.kind === 'end');
    for (const issue of new Set([...known.ends, ...notices.map(({ wait }) => wait)].map((one) => one.issue)))
      await attempt(`hold of #${issue}`, async () => {
        if (liveRuns(issue).length > 0 || !onHold(await read(issue))) gone.add(issue);
      });
    for (const { code, wait } of notices) if (gone.has(wait.issue)) await closeRow(code, 'moved');
    return gone;
  };

  const isSent = ({ post }: Row) => post.state === 'posts' && post.sentAt !== null;
  const serve = async () => {
    // Only serve sends, one run at a time, so a sent post has no request on its way here.
    if (known.rows.some(isSent))
      await attempt('record', () =>
        save((q) => ({
          ...q,
          rows: q.rows.map((row) =>
            isSent(row) ? withPost(row, postAfter(row, { type: 'DAEMON_RESTARTS', at: now() }) ?? row.post) : row,
          ),
        })),
      );
    for (const { code } of known.rows) {
      const row = rowOf(code);
      const act = row && dueAct(row, now());
      if (halt.signal.aborted || !row || !act || (trying.get(code)?.next ?? 0) > now()) continue;
      await attempt(`${act} ${code}`, () => (act === 'look' ? look(row) : send(row)));
    }
    if (now() < nextRead) return;
    nextRead = now() + lookMs;
    for (const item of new Set(known.rows.filter(isRead).map((row) => row.item))) {
      if (halt.signal.aborted) return;
      const { code } = known.rows.find((row) => row.item === item && isRead(row)) ?? { code: '' };
      await attempt(`read ${code}`, () => readItem(item));
    }
    await serveEnds();
    for (const one of known.freed) await attempt(`free ${one.code}`, () => free(one));
    const holds = now() >= nextHeld;
    if (holds) nextHeld = now() + heldMs;
    await attempt('record', async () => {
      const terminals = runs().some(isTakenOver)
        ? null
        : new Set(runs().flatMap(({ view, outcome }) => (outcome === null && view.terminal ? [view.terminal] : [])));
      const gone = holds ? await releasedHolds() : new Set<IssueKey>();
      await save((q) =>
        pruned(
          q,
          now(),
          q.ends.flatMap(({ issue }) => (gone.has(issue) ? [] : [issue])),
          terminals,
        ),
      );
    });
  };
  const nudge = () => {
    if (serving) return;
    serving = true;
    void serve().finally(() => {
      serving = false;
    });
  };
  const watch = async () => {
    while (!halt.signal.aborted) {
      closeMoved();
      await attempt('notes', tell);
      nudge();
      await attempt('items', readWaits);
      await pause(passMs, undefined, { signal: halt.signal }).catch(() => {});
    }
  };

  const add = async (row: Row): Promise<CommentReply> => {
    let refusal = null as string | null;
    let { code } = row;
    await save((q) => {
      const next = accept(q, row);
      if ('refused' in next) {
        refusal = next.refused;
        return q;
      }
      code = next.rows.find((one) => one.post.state === 'posts' && !q.rows.includes(one))?.code ?? code;
      return next;
    });
    if (refusal !== null) return refused(`chief: ${refusal}; nothing was accepted`, exits.prerequisite);
    nudge();
    return { status: 200, answer: { accepted: true, reference: code } };
  };
  const newest = (issue: IssueKey, posted: boolean) =>
    known.rows.findLast(
      (row) => row.kind === 'question' && row.wait.issue === issue && (!posted || row.post.state === 'posted'),
    );
  const needRecord = (issue: IssueKey) => {
    if (!loaded)
      throw new HostError(
        `channel: the daemon cannot read its record daemon/questions.json, so a question of #${issue} can be open; nothing was sent`,
        exits.blocked,
      );
  };
  const noQuestion = (issue: IssueKey) =>
    refused(`chief: the record has no question of #${issue} in the channel`, exits.prerequisite);

  const notice = async (
    number: IssueKey,
    held: boolean,
  ): Promise<{ wait: Wait; sentence: string } | ReturnType<typeof refused>> => {
    if (isUnclear(number))
      return refused(
        `chief: the daemon does not know the run of #${number} yet after its restart; run the command again`,
        exits.blocked,
      );
    const live = liveRuns(number);
    const terminal = live.find(({ view }) => view.terminal !== null)?.view.terminal ?? null;
    const works = refused(
      `chief: the run of #${number} does not wait; a notice is for a run that waits or ended with a hold`,
      exits.prerequisite,
    );
    if (terminal !== null) {
      const seen = await readTerminal(terminal, { exec }).catch(() => null);
      if (!seen?.status) return refused(`chief: cannot read the hc status of the session of #${number}`, exits.blocked);
      if (seen.status === 'working') return works;
      return {
        wait: { issue: number, kind: 'turn', terminal, turn: seen.turn },
        sentence: held && seen.status !== 'blocked' ? keepsHold : inTab,
      };
    }
    if (live.length > 0 || !held) return works;
    const ended = known.ends.findLast(({ issue }) => issue === number);
    return { wait: { issue: number, kind: 'end', run: ended?.run ?? null }, sentence: keepsHold };
  };

  return {
    question: (issue) => {
      needRecord(issue);
      return openQuestion(known, { issue });
    },
    comment: async ({ number, form, text }) => {
      const problem = commentProblem(text);
      if (problem !== null)
        return { status: 400, answer: { accepted: false, line: `chief: ${problem}`, code: exits.usage } };
      const entries = await channels();
      const noEntry = refused(
        `chief: #${number} has no link to a work item, or .celetis.yaml has no entry for its link`,
        exits.prerequisite,
      );
      if (!entries?.length) return noEntry;
      let data: IssueData;
      try {
        data = await read(number);
      } catch (error) {
        return refused(`chief: cannot read #${number}: ${described(error)}`, exits.blocked);
      }
      const place = placeIn(entries, data.history);
      if (place === null) return noEntry;
      if (!key)
        return refused(
          'chief: the daemon has no key for the channel; set AZURE_DEVOPS_EXT_PAT in the shell of celetis daemon start',
          exits.prerequisite,
        );
      const { item, entry } = place;
      const rowFor = (wait: Wait, words = text): Row => ({
        code: newCode(),
        kind: form,
        wait,
        item,
        entry: entry.url,
        name: entry.name,
        account: entry.account ?? null,
        text: words,
        since: null,
        post: fresh,
        seen: [],
        answers: [],
        otherTold: false,
        fixed: false,
        unclear: false,
        closed: null,
      });
      switch (form) {
        case 'question':
          return withRun('chief', runs, number, exec, async ({ terminal, endedTurn }) =>
            endedTurn === null
              ? refused(
                  `chief: no ended turn of #${number} waits for an answer; nothing was accepted`,
                  exits.prerequisite,
                )
              : add(rowFor({ issue: number, kind: 'turn', terminal, turn: endedTurn })),
          );
        case 'notice': {
          const found = await notice(number, onHold(data));
          return 'wait' in found ? add(rowFor(found.wait, `${text}\n\n${found.sentence}`)) : found;
        }
        case 'reply': {
          needRecord(number);
          const asked = newest(number, true);
          if (asked === undefined) return noQuestion(number);
          const { item, entry, name, account, since } = asked;
          return add({ ...rowFor(asked.wait), item, entry, name, account, since });
        }
      }
    },
    comments: async (number) => {
      needRecord(number);
      const asked = newest(number, false);
      if (asked === undefined) return noQuestion(number);
      if (isRead(asked))
        try {
          await readItem(asked.item);
        } catch (error) {
          if (!(error instanceof ChannelError)) throw error;
          return refused(
            `chief: cannot read the comments of the question of #${number}: ${causeOf(error)}`,
            exits.blocked,
          );
        }
      const { code, text, post, closed: end, answers } = rowOf(asked.code) ?? asked;
      return {
        status: 200,
        answer: {
          accepted: true,
          question: { reference: code, text, state: post.state, closed: end?.why ?? null },
          comments: [...answers],
        },
      };
    },
    delivered: async (issue, terminal) => {
      const asked = openQuestion(known, { issue });
      if (asked?.wait.kind === 'turn' && asked.wait.terminal === terminal)
        await attempt(`close ${asked.code}`, () => closeRow(asked.code, 'delivered'));
    },
    ended: (issue, run) => {
      const kind = runs().find(({ id }) => id === run)?.kind;
      // A person sits at an unwatched run, so its end is no new end of a run with a hold.
      const kept = kind === undefined || !unwatched(kind);
      missed = [...missed.filter((one) => one.issue !== issue || (one.kept && !kept)), { issue, run, kept }];
      void serveEnds();
    },
    items,
    busy: () => busyOf(known, items()),
    complete: () => loaded && isWhole && missed.length === 0,
    countOpen: async () => {
      if (openFor(known, items()) === null) return false;
      let counted = false;
      const saved = await attempt('opens of the chief', () =>
        save((q) => {
          const next = openFor(q, itemsOf(q, waits));
          counted = next !== null;
          return next ?? q;
        }),
      );
      return saved && counted;
    },
    adopt: async () => {
      greeted = session.current()?.token ?? null;
      await attempt('record', () => save((q) => q));
    },
    watch: () => {
      watching = watch();
    },
    close: async () => {
      halt.abort();
      await watching;
      await store.update((q) => q).catch(() => {});
    },
  };
}
