import { expect, test } from 'bun:test';
import type { IssueKey } from '../tracker/key.ts';
import type { ChannelComment } from './channel.ts';
import {
  accept,
  busyOf,
  byFactory,
  close,
  commentProblem,
  dueAct,
  itemsOf,
  openFor,
  openQuestion,
  type Post,
  type PostEvent,
  postAfter,
  pruned,
  type Questions,
  questionsShape,
  type Row,
  take,
  type Wait,
  withPost,
} from './questions.ts';

const issue = '412' as IssueKey;
const other = '413' as IssueKey;
const item = 'https://dev.azure.com/Org/Project/_workitems/edit/12';
const day = 86_400_000;
const code = '3f9a1c2e';
const footer = 'Sent automatically by Mobile Factory · 3f9a1c2e';
const empty: Questions = { schema: 1, rows: [], ends: [], notes: [], freed: [], opens: {} };
const fresh: Post = { state: 'posts', tries: 1, again: false, sentAt: null };
const sent: Post = { ...fresh, sentAt: 1000 };
const checks: Post = { state: 'checks', tries: 1, sentAt: 1000 };
const posted: Post = { state: 'posted', comment: 5 };
const failed: Post = { state: 'failed', why: 'HTTP 403' };
const otherWait = { kind: 'turn', issue: other, terminal: 't2', turn: 1 } as const;

const question = (changed: Partial<Row> = {}): Row => ({
  code,
  kind: 'question',
  wait: { kind: 'turn', issue, terminal: 't1', turn: 3 },
  item,
  entry: 'https://dev.azure.com/Org/Project',
  name: 'Mobile Factory',
  account: 'maintainer',
  text: 'Must it follow the system setting?',
  since: '2026-01-01T10:00:00Z',
  post: posted,
  seen: [],
  answers: [],
  otherTold: false,
  fixed: false,
  unclear: false,
  closed: null,
  ...changed,
});
const holding = (...rows: Row[]): Questions => ({ ...empty, rows });
const comment = (id: number, changed: Partial<ChannelComment> = {}): ChannelComment => ({
  id,
  at: '2026-01-01T11:00:00Z',
  author: 'maintainer',
  editor: 'maintainer',
  text: 'Yes',
  ...changed,
});
const stranger = { author: 'colleague', editor: 'colleague', text: 'secret words' };
const accepted = (q: Questions, row: Row): Questions => {
  const after = accept(q, row);
  if ('refused' in after) throw new Error(after.refused);
  return after;
};
const step = (row: Row, event: PostEvent): Row => {
  const post = postAfter(row, event);
  if (post === null) throw new Error(`${row.post.state} refused ${event.type}`);
  return { ...row, post };
};

test('two unclear posts and two empty looks fail', () => {
  let row = step(question({ post: sent }), { type: 'CONNECTION_DROPS', at: 1000 });
  expect(row.post).toEqual({ state: 'checks', tries: 1, sentAt: 1000 });
  expect(dueAct(row, 30_999)).toBeNull();
  expect(dueAct(row, 31_000)).toBe('look');
  row = step(row, { type: 'COMMENT_NOT_FOUND' });
  expect(row.post).toEqual({ state: 'posts', tries: 2, again: false, sentAt: null });
  expect(dueAct(row, 31_000)).toBe('post');
  row = step(row, { type: 'DAEMON_RESTARTS', at: 40_000 });
  expect(dueAct(row, 69_999)).toBeNull();
  expect(dueAct(row, 70_000)).toBe('look');
  row = step(row, { type: 'COMMENT_NOT_FOUND' });
  expect(row.post).toEqual({ state: 'failed', why: expect.stringContaining('can still appear') });
  expect(dueAct(row, 999_999)).toBeNull();
});

test('the look counts from the start of the request, not from its end', () => {
  const row = step(question({ post: sent }), { type: 'CONNECTION_DROPS', at: 31_000 });
  expect(dueAct(row, 31_000)).toBe('look');
});

test.each<[string, Post, PostEvent, Post | null]>([
  ['a post appears', sent, { type: 'COMMENT_APPEARS', comment: 5 }, posted],
  ['a post is refused', sent, { type: 'COMMENT_REFUSED', why: 'HTTP 403' }, failed],
  ['a look finds the comment', checks, { type: 'COMMENT_FOUND', comment: 5 }, posted],
  ['a first post has no look', fresh, { type: 'COMMENT_NOT_FOUND' }, null],
  ['a check is not refused', checks, { type: 'COMMENT_REFUSED', why: 'x' }, null],
  ['a restart keeps the time of a check', checks, { type: 'DAEMON_RESTARTS', at: 9000 }, null],
  ['a posted question gets no second comment', posted, { type: 'COMMENT_APPEARS', comment: 6 }, null],
  ['a restart keeps a posted question', posted, { type: 'DAEMON_RESTARTS', at: 9000 }, null],
  ['a failed post stays failed', failed, { type: 'COMMENT_FOUND', comment: 6 }, null],
])('%s', (_, post, event, after) => {
  expect(postAfter(question({ post }), event)).toEqual(after);
});

test('a request on its way starts no second one', () => {
  expect(dueAct(question({ post: sent }), 999_999)).toBeNull();
});

test('a closed row on its way gets no second post', () => {
  const closed = close(holding(question({ post: sent })), code, 'moved', 2000).rows[0] as Row;
  expect(closed.closed).not.toBeNull();
  const unclear = step(closed, { type: 'CONNECTION_DROPS', at: 3000 });
  expect(dueAct(unclear, 999_999)).toBeNull();
  expect(dueAct(step(unclear, { type: 'COMMENT_NOT_FOUND' }), 999_999)).toBeNull();
  expect(step(closed, { type: 'COMMENT_APPEARS', comment: 5 }).post).toEqual(posted);
});

test.each<[string, string | null]>([
  ['Dark mode?\n\nMy recommendation: yes.', null],
  ['', 'empty'],
  ['a\x07', 'control character'],
  ['Ask @<1f2e> too', 'mention'],
  [`Dark mode?\n${footer}`, 'footer'],
  [`Dark mode?\n${footer}\n \n`, 'footer'],
  [`${footer}\nDark mode?`, null],
])('the text of a comment: %j', (text, part) => {
  const problem = commentProblem(text);
  if (part === null) expect(problem).toBeNull();
  else expect(problem).toContain(part);
});

test.each<[string, boolean]>([
  [`Dark mode?\n\n${footer}`, true],
  ['Done.\r\n\r\nSent automatically by Factory & Sons · 00000000\r\n\r\n', true],
  [`> ${footer}\n\nYes`, false],
  [`${footer}\nYes`, false],
  [`Yes\n> ${footer}`, false],
  ['Sent automatically by Mobile Factory · 3f9a1c2', false],
  ['Sent automatically by Mobile Factory · 3f9a1c2e yes', false],
  ['', false],
])('a comment of a factory: %j', (text, factory) => {
  expect(byFactory(text)).toBe(factory);
});

test('an open question is on its way or posted', () => {
  for (const post of [fresh, checks, posted]) {
    const row = question({ post });
    expect(openQuestion(holding(row), { issue })).toBe(row);
    expect(openQuestion(holding(row), { item })).toBe(row);
  }
  expect(openQuestion(holding(question({ post: failed })), { issue })).toBeNull();
  expect(openQuestion(holding(question({ kind: 'notice' })), { item })).toBeNull();
  expect(openQuestion(close(holding(question()), code, 'moved', 1), { issue })).toBeNull();
  expect(openQuestion(holding(question()), { issue: other })).toBeNull();
});

test.each<Row['kind']>(['question', 'notice'])('a wait has at most one %s', (kind) => {
  const second = question({ kind, code: '00000001', item: `${item}3`, post: fresh });
  for (const post of [fresh, checks, posted]) {
    const after = accept(holding(question({ kind, post })), second);
    expect(after).toEqual({ refused: expect.stringContaining(code) });
    expect(after).toEqual({ refused: expect.stringContaining('#412') });
  }
});

test('a wait with a delivered answer gets no second question, and the next turn does', () => {
  const q = close(holding(question()), code, 'delivered', 1);
  expect(accept(q, question({ code: '00000001', post: fresh }))).toHaveProperty('refused');
  const next = question({ code: '00000001', post: fresh, wait: { kind: 'turn', issue, terminal: 't1', turn: 4 } });
  expect(accepted(q, next).rows).toHaveLength(2);
});

test('a later hold with no known end gets its own notice', () => {
  const notice = question({ kind: 'notice', wait: { kind: 'end', issue, run: null } });
  const second = { ...notice, code: '00000001', post: fresh };
  expect(accept(holding(notice), second)).toHaveProperty('refused');
  expect(accepted(close(holding(notice), code, 'ended', 1), second).rows).toHaveLength(2);
});

test('two issues with one work item have one open question, and the refusal names the other issue', () => {
  const second = question({ code: '00000001', post: fresh, wait: otherWait });
  const after = accept(holding(question()), second);
  expect(after).toEqual({ refused: expect.stringContaining(code) });
  expect(after).toEqual({ refused: expect.stringContaining('#412') });
  expect(accepted(holding(question()), { ...second, kind: 'notice' }).rows).toHaveLength(2);
  expect(accepted(close(holding(question()), code, 'moved', 1), second).rows).toHaveLength(2);
});

test('a new try after a failed post keeps the code and starts with a look', () => {
  const q = holding(question({ post: failed }));
  const row = question({ code: '00000001', post: fresh, since: null, text: 'New words' });
  const { rows } = accepted(q, row);
  expect(rows).toEqual([{ ...row, code, since: question().since, post: { ...fresh, again: true } }]);
  const tried = rows[0] as Row;
  expect(dueAct(tried, 0)).toBe('look');
  expect(step(tried, { type: 'COMMENT_FOUND', comment: 5 }).post).toEqual(posted);
  const missed = step(tried, { type: 'COMMENT_NOT_FOUND' });
  expect(missed.post).toEqual(fresh);
  expect(dueAct(missed, 0)).toBe('post');
});

test('a new try knows of an unclear end of an earlier post', () => {
  const unclear = withPost(question({ post: sent }), checks);
  const after = accepted(holding(withPost(unclear, failed)), question({ code: '00000001', post: fresh }));
  expect(after.rows[0]?.unclear).toBe(true);
  expect(withPost(question({ post: sent }), failed).unclear).toBe(false);
});

test('a new try waits while another issue has the open question of the work item', () => {
  const q = holding(question({ post: failed }), question({ code: '00000002', wait: otherWait }));
  expect(accept(q, question({ code: '00000001', post: fresh }))).toEqual({
    refused: expect.stringContaining('#413'),
  });
});

test('a reply handles the comments of the newest question', () => {
  const answered = take(holding(question()), item, [comment(6)], 0).after;
  const reply = question({ kind: 'reply', code: '00000001', post: fresh });
  const { rows } = accepted(answered, reply);
  expect(rows[0]?.answers.map(({ state }) => state)).toEqual(['handled']);
  expect(rows[1]).toEqual(reply);
  expect(accept(empty, reply)).toEqual({ refused: expect.stringContaining('#412') });
});

test('a comment of the maintainer counts one time', () => {
  const first = take(holding(question()), item, [comment(6), comment(6)], 0);
  expect(first.only).toBe(false);
  expect(first.after.rows[0]?.answers).toEqual([{ id: 6, at: '2026-01-01T11:00:00Z', text: 'Yes', state: 'new' }]);
  expect(first.after.notes).toEqual([{ kind: 'reply', code, issue }]);
  expect(take(first.after, item, [comment(6)], 0)).toEqual({ after: first.after, only: false });
});

test('the letter case of an account has no effect', () => {
  const q = holding(question({ account: 'AB12-cd' }));
  const same = comment(6, { author: 'ab12-cd', editor: 'Ab12-CD' });
  const { after, only } = take(q, item, [same], 0);
  expect([after.rows[0]?.answers.length, only]).toEqual([1, false]);
});

test('an edited text of a counted comment has no effect', () => {
  const { after } = take(holding(question()), item, [comment(6)], 0);
  expect(take(after, item, [comment(6, { text: 'No' })], 0)).toEqual({ after, only: false });
});

test('a comment that quotes the footer in its middle counts', () => {
  const { after } = take(holding(question()), item, [comment(6, { text: `> ${footer}\n\nYes` })], 0);
  expect(after.rows[0]?.answers).toHaveLength(1);
});

test.each([footer, 'Hello\n\nSent automatically by Second Factory · 0a1b2c3d'])(
  'a comment of a factory never counts, also after an edit: %j',
  (text) => {
    const { after, only } = take(holding(question()), item, [comment(6, { text })], 0);
    expect(only).toBe(false);
    expect(after.notes).toEqual([]);
    expect(take(after, item, [comment(6)], 0).after.rows[0]?.answers).toEqual([]);
  },
);

test.each<[string, Partial<ChannelComment>]>([
  ['another person', stranger],
  ['another editor', { editor: 'colleague', text: 'secret words' }],
])('%s gets one reply, and no record holds the text', (_, changed) => {
  const first = take(holding(question()), item, [comment(6, changed), comment(7, changed)], 0);
  expect(first.only).toBe(true);
  expect(first.after.notes).toEqual([]);
  expect(JSON.stringify(first.after)).not.toContain('secret words');
  const second = take(first.after, item, [comment(8, changed), comment(9)], 0);
  expect(second.only).toBe(false);
  expect(second.after.rows[0]?.answers.map(({ id }) => id)).toEqual([9]);
});

test('a comment from before the first post gives no act', () => {
  const q = holding(question());
  const early = [comment(6, { at: '2026-01-01T09:00:00Z' }), comment(7, { at: '2026-01-01T10:00:00Z', ...stranger })];
  expect(take(q, item, early, 0)).toEqual({ after: q, only: false });
});

test('a comment from before the question gives no act, and a reply counts after the question comment is deleted', () => {
  const failedFirst = holding(question({ post: failed }));
  const tried = accepted(failedFirst, question({ code: '00000001', post: fresh, since: '2026-01-01T12:00:00Z' }));
  const row = step(tried.rows[0] as Row, { type: 'COMMENT_APPEARS', comment: 20 });
  const q = holding(row);
  expect(take(q, item, [comment(11), comment(12, stranger)], 0)).toEqual({ after: q, only: false });
  const { after } = take(q, item, [comment(11), comment(21)], 0);
  expect(after.rows[0]?.answers.map(({ id }) => id)).toEqual([21]);
  expect(after.notes).toEqual([{ kind: 'reply', code, issue }]);
});

test('a comment waits until the daemon knows the account of the maintainer', () => {
  const q = holding(question({ account: null }));
  expect(take(q, item, [comment(6), comment(7, stranger)], 0)).toEqual({ after: q, only: false });
});

test('a comment waits until the question is posted', () => {
  const row = question({ post: checks });
  expect(take(holding(row), item, [comment(6)], 0)).toEqual({ after: holding(row), only: false });
  const found = step(row, { type: 'COMMENT_FOUND', comment: 5 });
  expect(take(holding(found), item, [comment(6)], 0).after.rows[0]?.answers).toHaveLength(1);
});

test('only the first late comment gives a note, also after a reply to it', () => {
  const closed = close(holding(question()), code, 'moved', 1000);
  const first = take(closed, item, [comment(7)], 2000).after;
  expect(first.notes).toEqual([{ kind: 'late', code, issue }]);
  expect(first.rows[0]?.answers.map(({ state }) => state)).toEqual(['new']);
  const replied = accepted({ ...first, notes: [] }, question({ kind: 'reply', code: '00000001' }));
  const second = take(replied, item, [comment(8)], 3000).after;
  expect(second.notes).toEqual([]);
  expect(second.rows[0]?.answers.map(({ id, state }) => [id, state])).toEqual([
    [7, 'handled'],
    [8, 'handled'],
  ]);
});

test('a late comment gives no act 24 hours after the close', () => {
  const closed = close(holding(question()), code, 'moved', 1000);
  expect(take(closed, item, [comment(7)], 1000 + day)).toEqual({ after: closed, only: false });
});

test('a closed question that was never posted hides no late comment', () => {
  const next = question({ code: '00000001', post: failed, wait: { kind: 'turn', issue, terminal: 't1', turn: 4 } });
  const q = accepted(close(holding(question()), code, 'moved', 1000), next);
  for (const one of [q, close(q, '00000001', 'moved', 2500)])
    expect(take(one, item, [comment(7)], 3000).after.notes).toEqual([{ kind: 'late', code, issue }]);
});

test('a late comment belongs to the question that closed last, not to the last one in the record', () => {
  const retried = question({ closed: { at: 50_000, why: 'moved', lateTold: false } });
  const earlier = question({ code: '00000001', wait: otherWait, closed: { at: 1000, why: 'moved', lateTold: false } });
  const { after } = take(holding(retried, earlier), item, [comment(7)], 60_000);
  expect(after.notes).toEqual([{ kind: 'late', code, issue }]);
});

test('an open question takes the comment before a closed one', () => {
  const next = question({ code: '00000001', wait: otherWait });
  const q = accepted(close(holding(question()), code, 'moved', 1000), next);
  const { after } = take(q, item, [comment(6)], 2000);
  expect(after.notes).toEqual([{ kind: 'reply', code: '00000001', issue: other }]);
  const later = close(after, '00000001', 'moved', 2500);
  expect(take(later, item, [comment(6)], 3000)).toEqual({ after: later, only: false });
});

test.each(['delivered', 'moved', 'ended'] as const)('a close by %s handles the comments, and stays', (why) => {
  const closed = close(take(holding(question()), item, [comment(6)], 0).after, code, why, 1000);
  expect(closed.rows[0]?.closed).toEqual({ at: 1000, why, lateTold: false });
  expect(closed.rows[0]?.answers.map(({ state }) => state)).toEqual(['handled']);
  expect(close(closed, code, 'ended', 2000)).toEqual(closed);
  expect(close(closed, 'ffffffff', 'ended', 2000)).toEqual(closed);
  expect(closed.freed).toEqual([{ code, issue, item }]);
  expect(close(holding(question({ kind: 'notice' })), code, why, 1000).freed).toEqual([]);
});

test('pruned drops a closed row after 24 hours, with its replies', () => {
  const reply = question({ kind: 'reply', code: '00000001' });
  const sending = { ...reply, code: '00000002', post: fresh };
  const q = close(holding(question(), reply, sending), code, 'moved', 1000);
  expect(pruned(q, 999 + day)).toEqual(q);
  expect(pruned(q, 1000 + day).rows).toEqual([sending]);
  expect(pruned(holding(question()), 9 * day).rows).toHaveLength(1);
});

test('pruned drops an end after a new run or with no hold', () => {
  const ends = [
    { issue, run: 'a' },
    { issue: other, run: 'b' },
    { issue, run: 'c' },
  ];
  expect(pruned({ ...empty, ends }, 0).ends).toEqual(ends.slice(1));
  expect(pruned({ ...empty, ends }, 0, [issue]).ends).toEqual(ends.slice(2));
});

test('the record refuses a state that the machine lacks', () => {
  const q = holding(question(), question({ post: { ...sent, tries: 2 }, wait: { kind: 'end', issue, run: null } }));
  expect(questionsShape.parse(JSON.parse(JSON.stringify(q)))).toEqual(q);
  for (const post of [{ state: 'waits' }, { ...fresh, tries: 3 }, { ...checks, sentAt: null }])
    expect(questionsShape.safeParse(holding(question({ post: post as Post }))).success).toBe(false);
});

const turn: Wait = { kind: 'turn', issue, terminal: 't1', turn: 3 };
const end: Wait = { kind: 'end', issue, run: 'r1' };
const answered = (state: 'new' | 'told' | 'handled') =>
  question({ answers: [{ id: 6, at: '2026-01-01T11:00:00Z', text: 'Yes', state }] });
const failedNote = { kind: 'failed', code, issue } as const;

test.each<[string, Questions, Wait[], string[]]>([
  ['a wait with no comment', empty, [turn], ['turn t1 3']],
  ['an ended run with a hold', { ...empty, ends: [{ issue, run: 'r1' }] }, [end], ['end 412 r1']],
  ['a wait of an earlier turn', holding(question()), [{ ...turn, turn: 4 }], ['turn t1 4']],
  ['a wait with a posted question', holding(question()), [turn], []],
  ['a wait with a notice', holding(question({ kind: 'notice' })), [turn], []],
  ['an end with a notice', holding(question({ kind: 'notice', wait: end })), [end], []],
  [
    'an end with a notice of no known end',
    holding(question({ kind: 'notice', wait: { ...end, run: null } })),
    [end],
    [],
  ],
  ['a wait with only a reply', holding(question({ kind: 'reply' })), [turn], ['turn t1 3']],
  ['a new comment of the maintainer', holding(answered('new')), [turn], [`${code} 6`]],
  ['a comment that only a note told', holding(answered('told')), [turn], [`${code} 6`]],
  ['a handled comment', holding(answered('handled')), [turn], []],
  [
    'a failed post that no session knows',
    { ...holding(question({ post: failed })), notes: [failedNote] },
    [turn],
    [code],
  ],
  ['a failed post that a session knows', holding(question({ post: failed })), [turn], []],
])('%s gives its items', (_, q, waits, keys) => {
  expect(itemsOf(q, waits)).toEqual(keys.map((key) => ({ key, issue })));
});

test('a late comment of a closed question is no item', () => {
  const closed = close(holding(answered('new')), code, 'moved', 1000);
  expect(itemsOf(closed, [])).toEqual([]);
});

test('an item gets 3 opens, and a new item gets its own', () => {
  const items = itemsOf(empty, [turn]);
  let q = empty;
  for (const count of [1, 2, 3]) {
    q = openFor(q, items) as Questions;
    expect(q).toEqual({ ...empty, opens: { 'turn t1 3': count } });
  }
  expect(openFor(q, items)).toBeNull();
  expect(openFor(q, [])).toBeNull();
  expect(openFor(q, [...items, ...itemsOf(empty, [end])])?.opens).toEqual({ 'turn t1 3': 3, 'end 412 r1': 1 });
});

test.each<[string, Questions, boolean]>([
  ['a waiting note', { ...empty, notes: [{ kind: 'posted', code, issue }] }, true],
  ['a failed question with an open wait', holding(question({ post: failed })), true],
  ['a failed question with a closed wait', close(holding(question({ post: failed })), code, 'moved', 1000), false],
  ['a post on its way', holding(question({ post: sent })), true],
  ['a fixed reply on its way', holding(question({ kind: 'reply', fixed: true, post: sent })), false],
  ['a posted question', holding(question()), false],
])('%s keeps the chief: %#', (_, q, busy) => {
  expect(busyOf(q, [])).toEqual(busy ? [issue] : []);
});

test('the issues that keep the chief are named one time', () => {
  const q: Questions = { ...holding(answered('new')), notes: [{ kind: 'reply', code, issue }] };
  expect(busyOf(q, itemsOf(q, [{ ...turn, issue: other }]))).toEqual([other, issue]);
});

test('pruned drops the count of an item that is gone', () => {
  const opens = { 'turn t1 3': 1, 'turn t9 3': 1, 'end 412 r1': 1, 'end 413 r2': 1, [`${code} 6`]: 1, '0a1b2c3d': 2 };
  const q: Questions = { ...holding(question()), ends: [{ issue, run: 'r1' }], opens };
  expect(pruned(q, 0, null, new Set(['t1'])).opens).toEqual({ 'turn t1 3': 1, 'end 412 r1': 1, [`${code} 6`]: 1 });
  expect(pruned(q, 0).opens).toMatchObject({ 'turn t9 3': 1 });
});
