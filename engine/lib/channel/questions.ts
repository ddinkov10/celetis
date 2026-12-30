import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { textProblem } from '../coordinator/coordinator.ts';
import { count, filled, issueKey, code as nonnegative } from '../state/schemas.ts';
import { writeAtomic } from '../state/state.ts';
import { isSafeId } from '../terminal/terminal.ts';
import type { IssueKey } from '../tracker/key.ts';
import type { ChannelComment } from './channel.ts';

const wait = z.discriminatedUnion('kind', [
  z.strictObject({
    issue: issueKey,
    kind: z.literal('turn'),
    terminal: z.custom<string>(isSafeId),
    turn: nonnegative,
  }),
  // A null run is a hold with no end that the daemon saw.
  z.strictObject({ issue: issueKey, kind: z.literal('end'), run: filled.nullable() }),
]);
const tries = z.literal([1, 2]);
const post = z.discriminatedUnion('state', [
  // `again` marks a new try of a failed question: a look comes before its post.
  z.strictObject({ state: z.literal('posts'), tries, again: z.boolean(), sentAt: nonnegative.nullable() }),
  z.strictObject({ state: z.literal('checks'), tries, sentAt: nonnegative }),
  z.strictObject({ state: z.literal('posted'), comment: count }),
  z.strictObject({ state: z.literal('failed'), why: z.string() }),
]);
const answer = z.strictObject({
  id: count,
  at: filled,
  text: z.string(),
  state: z.enum(['new', 'told', 'handled']),
});
const reference = z.string().regex(/^[0-9a-f]{8}$/);
const row = z.strictObject({
  code: reference,
  kind: z.enum(['question', 'notice', 'reply']),
  wait: wait.readonly(),
  item: filled,
  entry: filled,
  name: filled,
  // Null until the daemon reads the account of the key before the first post.
  account: filled.nullable(),
  text: z.string(),
  since: filled.nullable(),
  post: post.readonly(),
  seen: z.array(count).readonly(),
  answers: z.array(answer.readonly()).readonly(),
  otherTold: z.boolean(),
  // The fixed reply of the daemon has no mention and gives no note.
  fixed: z.boolean(),
  // An earlier post had an unclear end, so its comment can still appear.
  unclear: z.boolean(),
  closed: z
    .strictObject({ at: nonnegative, why: z.enum(['delivered', 'moved', 'ended']), lateTold: z.boolean() })
    .readonly()
    .nullable(),
});
const note = z.strictObject({
  kind: z.enum(['posted', 'failed', 'reply', 'late', 'free']),
  code: reference,
  issue: issueKey,
});
export const questionsShape = z.strictObject({
  schema: z.literal(1),
  rows: z.array(row.readonly()).readonly(),
  ends: z.array(z.strictObject({ issue: issueKey, run: filled }).readonly()).readonly(),
  notes: z.array(note.readonly()).readonly(),
  // `runs` names the runs that a pass could not read, so only these can still get the note.
  freed: z
    .array(
      z
        .strictObject({
          code: reference,
          issue: issueKey,
          item: filled,
          runs: z.array(filled).readonly().optional(),
        })
        .readonly(),
    )
    .readonly(),
  opens: z.record(z.string(), nonnegative).readonly(),
});

export type Wait = z.output<typeof wait>;
export type Post = Readonly<z.output<typeof post>>;
export type PostEvent =
  | Readonly<{ type: 'COMMENT_APPEARS' | 'COMMENT_FOUND'; comment: number }>
  | Readonly<{ type: 'COMMENT_REFUSED'; why: string }>
  | Readonly<{ type: 'CONNECTION_DROPS' | 'DAEMON_RESTARTS'; at: number }>
  | Readonly<{ type: 'COMMENT_NOT_FOUND' }>;
export type Answer = Readonly<z.output<typeof answer>>;
export type Row = Readonly<z.output<typeof row>>;
export type Note = Readonly<z.output<typeof note>>;
export type Questions = Readonly<z.output<typeof questionsShape>>;
export type Closing = NonNullable<Row['closed']>['why'];
export type Item = Readonly<{ key: string; issue: IssueKey }>;

export const lookMs = 30_000;
export const dayMs = 86_400_000;
const opensLimit = 3;
export const emptyQuestions: Questions = { schema: 1, rows: [], ends: [], notes: [], freed: [], opens: {} };
const factoryLine = /^Sent automatically by .+ · [0-9a-f]{8}$/;

export const byFactory = (text: string): boolean => factoryLine.test(text.trimEnd().split(/\r?\n/).at(-1) ?? '');

export function commentProblem(text: string): string | null {
  const problem = textProblem(text);
  if (problem !== null) return problem;
  if (text.includes('@<')) return 'the text holds a mention (`@<`); the daemon adds the mention of the maintainer';
  return byFactory(text) ? 'the last line has the form of the footer; the daemon adds the footer' : null;
}

export function postAfter({ post }: Row, event: PostEvent): Post | null {
  const looks = post.state === 'checks' || (post.state === 'posts' && post.again);
  switch (event.type) {
    case 'COMMENT_APPEARS':
      return post.state === 'posts' ? { state: 'posted', comment: event.comment } : null;
    case 'COMMENT_REFUSED':
      return post.state === 'posts' ? { state: 'failed', why: event.why } : null;
    case 'CONNECTION_DROPS':
    case 'DAEMON_RESTARTS':
      return post.state === 'posts' ? { state: 'checks', tries: post.tries, sentAt: post.sentAt ?? event.at } : null;
    case 'COMMENT_FOUND':
      return looks ? { state: 'posted', comment: event.comment } : null;
    case 'COMMENT_NOT_FOUND':
      if (!looks) return null;
      if (post.state === 'posts') return { ...post, again: false };
      return post.tries === 1
        ? { state: 'posts', tries: 2, again: false, sentAt: null }
        : { state: 'failed', why: 'two posts got no clear answer; the comment can still appear' };
  }
}

export function dueAct({ post, closed }: Row, now: number): 'post' | 'look' | null {
  if (closed !== null) return null;
  if (post.state === 'checks') return now - post.sentAt >= lookMs ? 'look' : null;
  if (post.state !== 'posts' || post.sentAt !== null) return null;
  return post.again ? 'look' : 'post';
}

export function openQuestion(q: Questions, at: { issue: IssueKey } | { item: string }): Row | null {
  const open = (one: Row) =>
    one.kind === 'question' &&
    one.closed === null &&
    one.post.state !== 'failed' &&
    ('issue' in at ? one.wait.issue === at.issue : one.item === at.item);
  return q.rows.findLast(open) ?? null;
}

const handled = (answers: Row['answers']): Row['answers'] =>
  answers.map((one): Answer => ({ ...one, state: 'handled' }));
export const withRow = (q: Questions, changed: Row): Questions => ({
  ...q,
  rows: q.rows.map((one) => (one.code === changed.code ? changed : one)),
});

export const withPost = (row: Row, post: Post): Row => ({
  ...row,
  post,
  unclear: row.unclear || post.state === 'checks',
});

function acceptReply(q: Questions, added: Row): Questions | { refused: string } {
  const { issue } = added.wait;
  const asked = q.rows.findLast(
    (one) => one.kind === 'question' && one.wait.issue === issue && one.post.state === 'posted',
  );
  if (asked === undefined) return { refused: `issue #${issue} has no question in the channel` };
  const after = withRow(q, { ...asked, answers: handled(asked.answers) });
  return { ...after, rows: [...after.rows, added] };
}

export function accept(q: Questions, added: Row): Questions | { refused: string } {
  if (added.kind === 'reply') return acceptReply(q, added);
  // Two holds of one issue with no known end have equal waits, so only an open notice stands for the hold of now.
  const anyHold = added.wait.kind === 'end' && added.wait.run === null;
  const earlier = q.rows.findLast(
    (one) => one.kind === added.kind && isDeepStrictEqual(one.wait, added.wait) && !(anyHold && one.closed !== null),
  );
  if (earlier !== undefined && earlier.post.state !== 'failed')
    return { refused: `this wait of issue #${earlier.wait.issue} already has the ${earlier.kind} ${earlier.code}` };
  const other = added.kind === 'question' ? openQuestion(q, { item: added.item }) : null;
  if (other !== null)
    return { refused: `the work item already has the open question ${other.code} of issue #${other.wait.issue}` };
  if (earlier === undefined) return { ...q, rows: [...q.rows, added] };
  return withRow(q, {
    ...added,
    code: earlier.code,
    since: earlier.item === added.item ? (earlier.since ?? added.since) : added.since,
    unclear: earlier.unclear,
    post: { state: 'posts', tries: 1, again: true, sentAt: null },
  });
}

export function take(
  q: Questions,
  item: string,
  comments: readonly ChannelComment[],
  now: number,
): { after: Questions; only: boolean } {
  const closedAt = (one: Row) => one.closed?.at ?? 0;
  const target =
    openQuestion(q, { item }) ??
    q.rows
      .filter(
        (one) => one.kind === 'question' && one.item === item && one.closed !== null && one.post.state === 'posted',
      )
      .sort((a, b) => closedAt(b) - closedAt(a))[0];
  if (
    target?.post.state !== 'posted' ||
    target.account === null ||
    (target.closed !== null && now - target.closed.at >= dayMs)
  )
    return { after: q, only: false };
  const account = target.account.toLowerCase();
  const asked = target.post.comment;
  const first = target.since === null ? Number.NEGATIVE_INFINITY : Date.parse(target.since);
  const seen = new Set(q.rows.flatMap((one) => (one.item === item ? one.seen : [])));
  let { answers, otherTold, closed } = target;
  let only = false;
  let kind: Note['kind'] | null = null;
  const counted: number[] = [];
  for (const { id, at, author, editor, text } of comments) {
    if (seen.has(id) || id <= asked || Date.parse(at) <= first) continue;
    seen.add(id);
    counted.push(id);
    if (byFactory(text)) continue;
    if (![author, editor].every((id) => id.toLowerCase() === account)) {
      only ||= !otherTold;
      otherTold = true;
      continue;
    }
    const quiet = closed?.lateTold === true;
    answers = [...answers, { id, at, text, state: quiet ? 'handled' : 'new' }];
    if (quiet) continue;
    kind = closed === null ? 'reply' : 'late';
    if (closed !== null) closed = { ...closed, lateTold: true };
  }
  if (counted.length === 0) return { after: q, only: false };
  const after = withRow(q, { ...target, seen: [...target.seen, ...counted], answers, otherTold, closed });
  if (kind === null) return { after, only };
  const added: Note = { kind, code: target.code, issue: target.wait.issue };
  const waits = q.notes.some((one) => isDeepStrictEqual(one, added));
  return { after: waits ? after : { ...after, notes: [...q.notes, added] }, only };
}

export function close(q: Questions, code: string, why: Closing, now: number): Questions {
  const found = q.rows.find((one) => one.code === code);
  if (found === undefined || found.closed !== null) return q;
  const after = withRow(q, { ...found, answers: handled(found.answers), closed: { at: now, why, lateTold: false } });
  if (found.kind !== 'question') return after;
  return { ...after, freed: [...q.freed, { code, issue: found.wait.issue, item: found.item }] };
}

const isSending = ({ post }: Row) => post.state === 'posts' || post.state === 'checks';

const keyOf = (wait: Wait) =>
  wait.kind === 'turn' ? `turn ${wait.terminal} ${wait.turn}` : `end ${wait.issue} ${wait.run}`;

// `waits` are the waits of the linked issues.
export function itemsOf(q: Questions, waits: readonly Wait[]): Item[] {
  const isTold = (wait: Wait) =>
    q.rows.some(
      (one) =>
        one.kind !== 'reply' &&
        (isDeepStrictEqual(one.wait, wait) ||
          (wait.kind === 'end' &&
            one.closed === null &&
            one.wait.kind === 'end' &&
            one.wait.issue === wait.issue &&
            one.wait.run === null)),
    );
  return [
    ...waits.filter((wait) => !isTold(wait)).map((wait) => ({ key: keyOf(wait), issue: wait.issue })),
    ...q.rows.flatMap(({ code, kind, wait, answers, closed }) =>
      kind === 'question' && closed === null
        ? answers.flatMap(({ id, state }) => (state === 'handled' ? [] : [{ key: `${code} ${id}`, issue: wait.issue }]))
        : [],
    ),
    ...q.notes.flatMap(({ kind, code, issue }) => (kind === 'failed' ? [{ key: code, issue }] : [])),
  ];
}

// It counts one open for each item under the limit. Null: each item had its opens.
export function openFor(q: Questions, items: readonly Item[]): Questions | null {
  const under = items.filter(({ key }) => (q.opens[key] ?? 0) < opensLimit);
  if (under.length === 0) return null;
  return { ...q, opens: { ...q.opens, ...Object.fromEntries(under.map(({ key }) => [key, (q.opens[key] ?? 0) + 1])) } };
}

// The issues that still need a chief that the daemon opened for one item.
export function busyOf(q: Questions, items: readonly Item[]): IssueKey[] {
  const rows = q.rows.filter(
    (one) =>
      one.closed === null && !one.fixed && (isSending(one) || (one.kind === 'question' && one.post.state === 'failed')),
  );
  return [...new Set([...items, ...q.notes, ...rows.map(({ wait }) => wait)].map(({ issue }) => issue))];
}

// `held` names the issues that have a hold and no new run. With no `held`, only a newer end of an issue drops an end.
// `live` names the terminals of the live runs. With no `live`, each count of opens stays.
export function pruned(
  q: Questions,
  now: number,
  held: readonly IssueKey[] | null = null,
  live: ReadonlySet<string> | null = null,
): Questions {
  const recent = q.rows.filter((one) => one.closed === null || now - one.closed.at < dayMs);
  const asked = new Set(recent.flatMap((one) => (one.kind === 'question' ? [one.wait.issue] : [])));
  const rows = recent.filter((one) => one.kind !== 'reply' || isSending(one) || asked.has(one.wait.issue));
  const ends = q.ends.filter(
    ({ issue }, i) =>
      (held === null || held.includes(issue)) && !q.ends.slice(i + 1).some((later) => later.issue === issue),
  );
  const endKeys = new Set(ends.map((end) => keyOf({ kind: 'end', ...end })));
  const codes = new Set(rows.map(({ code }) => code));
  const isKept = (key: string) => {
    const [head = '', terminal = ''] = key.split(' ');
    if (head === 'turn') return live?.has(terminal);
    return head === 'end' ? endKeys.has(key) : codes.has(head);
  };
  return {
    ...q,
    rows,
    ends,
    opens: live === null ? q.opens : Object.fromEntries(Object.entries(q.opens).filter(([key]) => isKept(key))),
  };
}

export type QuestionStore = Readonly<{
  read(): Promise<Questions>;
  update(change: (q: Questions) => Questions): Promise<Questions>;
}>;

export function createQuestions(path: string): QuestionStore {
  let writing: Promise<unknown> = Promise.resolve();

  const read = async (): Promise<Questions> => {
    try {
      return questionsShape.parse(JSON.parse(await readFile(path, 'utf8')));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return emptyQuestions;
      throw new HostError(`channel: cannot read the questions record ${path}`, exits.blocked, { cause: error });
    }
  };

  return {
    read,
    update: (change) => {
      const next = writing.then(async () => {
        const before = await read();
        const after = change(before);
        if (isDeepStrictEqual(after, before)) return before;
        const changed = questionsShape.parse(after);
        await writeAtomic(path, `${JSON.stringify(changed)}\n`, { mode: 0o600 });
        return changed;
      });
      writing = next.catch(() => {});
      return next;
    },
  };
}
