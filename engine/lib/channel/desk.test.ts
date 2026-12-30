import { expect, test } from 'bun:test';
import type { ChannelEntry } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import type { RunFacts } from '../coordinator/coordinator.ts';
import type { SessionRecord } from '../coordinator/session.ts';
import type { Exec } from '../terminal/terminal.ts';
import type { IssueKey } from '../tracker/key.ts';
import type { IssueData } from '../workflow/workflow.ts';
import { createDesk } from './desk.ts';
import { emptyQuestions, type Questions, questionsShape } from './questions.ts';

const issue = '412' as IssueKey;
const other = '413' as IssueKey;
const entry: ChannelEntry = { kind: 'azure-boards', url: 'https://dev.azure.com/lab/ABC', name: 'Test' };
const link = `${entry.url}/_workitems/edit/1`;
const fixed = 'Only the maintainer can answer this question.';
const lookMs = 30_000;

type Written = { id: number; by: string; text: string; at: number };

const third = '414' as IssueKey;
const runOf = (number: IssueKey, terminal: string) =>
  ({
    id: `run-${number}`,
    kind: 'number',
    refused: false,
    outcome: null,
    view: { issue: number, step: 'plan', state: 'waiting', terminal, tab: 'T', turn: 1 },
  }) as unknown as RunFacts;

function scene() {
  const server = {
    comments: [] as Written[],
    posts: 0,
    wait: (_read: 'account' | 'comments'): number => 0,
    post: null as ((create: () => Response) => Response) | null,
  };
  const turns: Record<string, number | null> = { t1: 1, t2: 1, t3: 1 };
  const statuses: Record<string, string> = {};
  const world = {
    runs: [runOf(issue, 't1'), runOf(other, 't2')],
    labels: [] as string[],
    linked: true,
    read: true,
    chief: true,
    stored: true,
  };
  const clock = { at: Date.UTC(2026, 0, 1) };
  const typed: string[] = [];
  const record = { questions: emptyQuestions };
  const json = (body: unknown, wait = 0) =>
    new Response(JSON.stringify(body), { headers: wait > 0 ? { 'Retry-After': String(wait) } : {} });
  const shape = ({ id, by, text, at }: Written) => ({
    id,
    text,
    format: 'markdown',
    createdDate: new Date(at).toISOString(),
    createdBy: { id: by },
    modifiedBy: { id: by },
  });
  const write = (by: string, text: string) => {
    const comment = { id: server.comments.length + 1, by, text, at: clock.at };
    server.comments.push(comment);
    return comment;
  };
  const fetch = async (url: string, init: RequestInit) => {
    if (url.includes('connectionData'))
      return json({ authenticatedUser: { id: 'maintainer' } }, server.wait('account'));
    if (init.method !== 'POST') {
      const page = { comments: server.comments.map(shape).reverse() };
      return json(page, server.wait('comments'));
    }
    server.posts += 1;
    const create = () => json(shape(write('maintainer', (JSON.parse(String(init.body)) as { text: string }).text)));
    return server.post === null ? create() : server.post(create);
  };
  const exec: Exec = async (_file, args) => {
    const turn = turns[args[1] ?? ''] ?? null;
    if (turn === null) return { code: 1, stdout: '', stderr: 'no answer' };
    const state = {
      address: args[1],
      state: 'live',
      status: { app: 'claude-code', state: statuses[args[1] ?? ''] ?? 'idle', kind: null },
      status_ms: 1,
      turn,
      cwd: '/main',
      foreground: { argv: ['claude'], cwd: '/main' },
      labels: {},
    };
    return { code: 0, stdout: JSON.stringify(state), stderr: '' };
  };
  const open = () =>
    createDesk({
      store: {
        read: async () => record.questions,
        update: async (change) => {
          if (!world.stored) throw new Error('cannot read the questions record');
          record.questions = questionsShape.parse(change(record.questions)) as Questions;
          return record.questions;
        },
      },
      session: {
        current: () => (world.chief ? ({ token: 'chief' } as SessionRecord) : null),
        note: async (text) => {
          typed.push(text('claude'));
          return true;
        },
      },
      runs: () => world.runs,
      channels: async () => [entry],
      read: async () => {
        if (!world.read) throw new Error('no answer');
        const history = world.linked ? [{ kind: 'comment', body: `Channel: ${link}` }] : [];
        return { labels: world.labels, history } as unknown as IssueData;
      },
      key: 'key',
      transport: { fetch, now: () => clock.at },
      exec,
    });
  let desk = open();
  return {
    server,
    world,
    desk: () => desk,
    turns,
    statuses,
    typed,
    write,
    record,
    passes: async (count: number, ms = lookMs) => {
      for (let i = 0; i < count; i += 1) {
        clock.at += ms;
        // Each watch starts with one pass, so the test waits for no real 2 seconds.
        desk.watch();
        await Bun.sleep(10);
      }
    },
    restart: async () => {
      await desk.close();
      desk = open();
      await desk.adopt();
    },
    comment: async (form: 'question' | 'reply', text: string) => {
      const { answer } = await desk.comment({ number: issue, form, text });
      expect(answer).toMatchObject({ accepted: true });
    },
    close: () => desk.close(),
  };
}

const scenario = (name: string, work: (s: ReturnType<typeof scene>) => Promise<void>) =>
  test(name, async () => {
    const s = scene();
    try {
      await work(s);
    } finally {
      await s.close();
    }
  });

test.each<[string, number]>([
  ['the newest comment', 0],
  ['the account and the newest comment', 3],
])('a question goes out after the wait of the read of %s', async (_name, account) => {
  const s = scene();
  s.server.wait = (read) => (read === 'comments' ? 3 : account);
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  expect(s.server.posts).toBe(0);
  expect(s.record.questions.rows[0]?.post).toMatchObject({ state: 'posts', sentAt: null });
  await s.passes(4);
  await s.close();
  expect(s.server.posts).toBe(1);
  expect(s.record.questions.rows[0]?.post).toEqual({ state: 'posted', comment: 1 });
  expect(s.typed.join('\n')).not.toContain('failed');
});

scenario('the fixed reply goes out after the wait that the server asks for', async (s) => {
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  s.write('colleague', 'A word of another person.');
  s.server.wait = (read) => (read === 'comments' ? 3 : 0);
  await s.passes(1);
  await s.passes(20, 2_000);
  expect(s.server.comments.filter(({ text }) => text.startsWith(fixed))).toHaveLength(1);
  expect(s.server.posts).toBe(2);
});

scenario('a post fails after 10 minutes of waits', async (s) => {
  s.server.wait = (read) => (read === 'comments' ? 3600 : 0);
  await s.comment('question', 'Dark mode?');
  await s.passes(20);
  expect(s.record.questions.rows[0]?.post).toMatchObject({ state: 'posts', sentAt: null });
  await s.passes(2);
  expect(s.record.questions.rows[0]?.post).toEqual({
    state: 'failed',
    why: expect.stringMatching(/^Azure asked to wait \d+ seconds; nothing was written$/),
  });
  expect(s.server.posts).toBe(0);
});

scenario('a refused new try says that an earlier comment can still appear', async (s) => {
  s.server.post = () => {
    throw new Error('socket closed');
  };
  await s.comment('question', 'Dark mode?');
  await s.passes(5);
  expect([s.server.posts, s.record.questions.rows[0]?.post.state]).toEqual([2, 'failed']);
  s.server.post = () => new Response('{}', { status: 403 });
  await s.comment('question', 'Dark mode now?');
  await s.passes(2);
  expect(s.server.posts).toBe(3);
  expect(s.record.questions.rows[0]?.post).toEqual({
    state: 'failed',
    why: expect.stringContaining('can still appear'),
  });
});

scenario('a restart and a failed hc read keep the note of a free work item', async (s) => {
  const free = `#${other}: no comment is open on its work item now`;
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  s.turns.t1 = 2;
  s.turns.t2 = null;
  await s.passes(3);
  expect(s.record.questions.rows[0]?.closed?.why).toBe('moved');
  await s.restart();
  s.turns.t2 = 1;
  await s.passes(4);
  expect(s.typed.filter((text) => text.includes(free))).toHaveLength(1);
});

scenario('a new chief session reads a late reply as late, also after an earlier session got its note', async (s) => {
  const late = 'the maintainer replied after the question closed';
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  s.turns.t1 = 2;
  await s.passes(1);
  s.write('maintainer', 'Yes.');
  await s.passes(2);
  expect(s.typed.filter((text) => text.includes(late))).toHaveLength(1);
  s.world.chief = false;
  await s.restart();
  s.world.chief = true;
  s.typed.length = 0;
  await s.passes(1);
  expect(s.typed).toEqual([expect.stringContaining(late)]);
  expect(s.typed.join('\n')).not.toContain('replied on the work item');
});

scenario('a reply of the chief with the words of the fixed reply gets its note', async (s) => {
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  await s.comment('reply', fixed);
  await s.passes(2);
  expect(s.typed.join('\n')).toContain('the reply is posted');
});

const takenOver = (one: RunFacts, number: IssueKey | null = one.view.issue) =>
  ({ ...one, view: { ...one.view, issue: number, state: 'taken-over', terminal: null, turn: null } }) as RunFacts;
const itemIssues = (s: ReturnType<typeof scene>) =>
  s
    .desk()
    .items()
    .map((item) => item.issue);

scenario('a wait is an item until a session tells it, and an answer is one again', async (s) => {
  expect(s.desk().complete()).toBe(false);
  await s.passes(1);
  expect([itemIssues(s), s.desk().complete()]).toEqual([[issue, other], true]);
  await s.comment('question', 'Dark mode?');
  await s.passes(2);
  expect(itemIssues(s)).toEqual([other]);
  s.write('maintainer', 'Yes.');
  await s.passes(1);
  expect(itemIssues(s)).toEqual([other, issue]);
  s.turns.t1 = 2;
  s.turns.t2 = 2;
  await s.passes(2);
  expect([itemIssues(s), s.desk().busy(), s.desk().complete()]).toEqual([[], [], true]);
});

test.each(['resume', 'assist', 'accept'] as const)(
  'a dialog of the run kind %s is an item, and its ended turn is none',
  async (kind) => {
    const s = scene();
    const run = runOf(issue, 't1');
    const inState = (state: string) => [{ ...run, kind, view: { ...run.view, state } } as RunFacts];
    const seen: unknown[] = [];
    for (const [state, status] of [
      ['running', 'blocked'],
      ['running', 'idle'],
      ['waiting', 'idle'],
    ] as const) {
      s.world.runs = inState(state);
      s.statuses.t1 = status;
      await s.passes(1);
      seen.push([itemIssues(s), s.desk().complete()]);
    }
    await s.close();
    expect(seen).toEqual([
      [[issue], true],
      [[], true],
      [[], true],
    ]);
  },
);

scenario('a link that comes after the wait counts within 60 seconds', async (s) => {
  s.world.linked = false;
  await s.passes(1);
  expect([itemIssues(s), s.desk().complete()]).toEqual([[], true]);
  s.world.linked = true;
  await s.passes(1, 59_000);
  expect(itemIssues(s)).toEqual([]);
  await s.passes(1, 1_000);
  expect(itemIssues(s)).toEqual([issue, other]);
});

scenario('a failed read gives no item and no complete pass', async (s) => {
  s.turns.t1 = null;
  await s.passes(1);
  expect([itemIssues(s), s.desk().complete()]).toEqual([[other], false]);
  s.turns.t1 = 1;
  s.world.read = false;
  await s.passes(1, 60_000);
  expect([itemIssues(s), s.desk().complete()]).toEqual([[], false]);
  s.world.read = true;
  await s.passes(1, 60_000);
  expect([itemIssues(s), s.desk().complete()]).toEqual([[issue, other], true]);
});

scenario('a run that a restart took over is not known yet', async (s) => {
  const [first, second] = s.world.runs as [RunFacts, RunFacts];
  s.world.runs = [takenOver(first, null), second];
  await s.passes(1);
  expect([itemIssues(s), s.desk().complete()]).toEqual([[other], false]);
  expect((await s.desk().comment({ number: issue, form: 'notice', text: 'It waits.' })).answer).toMatchObject({
    accepted: false,
    code: exits.blocked,
  });
  s.world.runs = [first, second];
  await s.passes(1);
  expect([itemIssues(s), s.desk().complete()]).toEqual([[issue, other], true]);
});

scenario('an end closes nothing while the daemon does not know a run after a restart', async (s) => {
  const [first, second] = s.world.runs as [RunFacts, RunFacts];
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  s.world.runs = [takenOver(first, null), second];
  s.desk().ended(issue, 'an-earlier-run');
  await s.passes(2);
  expect(s.record.questions.rows[0]?.closed).toBeNull();
  s.world.runs = [first, second];
  await s.passes(2);
  expect(s.record.questions.rows[0]?.closed).toBeNull();
  s.world.runs = [second];
  s.desk().ended(issue, String(first.id));
  await s.passes(1);
  expect(s.record.questions.rows[0]?.closed?.why).toBe('ended');
});

scenario('an ended run with a hold is an item, also with a later link', async (s) => {
  s.world.runs = [];
  s.world.labels = ['needs-info'];
  s.world.linked = false;
  s.desk().ended(issue, 'r1');
  await s.passes(1);
  expect(itemIssues(s)).toEqual([]);
  s.world.linked = true;
  await s.passes(1, 60_000);
  expect(s.desk().items()).toEqual([{ key: `end ${issue} r1`, issue }]);
  s.world.labels = [];
  await s.passes(1, 60_000);
  expect(itemIssues(s)).toEqual([]);
});

scenario('the end of an assist run keeps an earlier end with a hold that no pass read', async (s) => {
  s.world.runs = [];
  s.world.labels = ['needs-info'];
  s.world.read = false;
  s.desk().ended(issue, 'run-a');
  await s.passes(1);
  s.world.runs = [{ ...runOf(issue, 't1'), id: 'run-b', kind: 'assist', outcome: 'finished' } as unknown as RunFacts];
  s.desk().ended(issue, 'run-b');
  s.world.read = true;
  await s.passes(2, 60_000);
  expect([s.record.questions.ends, itemIssues(s), s.desk().complete()]).toEqual([
    [{ issue, run: 'run-a' }],
    [issue],
    true,
  ]);
});

scenario('the count of the opens stays in the record over a restart', async (s) => {
  s.world.runs = s.world.runs.slice(0, 1);
  await s.passes(1);
  expect([await s.desk().countOpen(), await s.desk().countOpen()]).toEqual([true, true]);
  await s.restart();
  expect(await s.desk().countOpen()).toBe(false);
  await s.passes(1);
  expect([await s.desk().countOpen(), await s.desk().countOpen()]).toEqual([true, false]);
  expect(s.record.questions.opens).toEqual({ 'turn t1 1': 3 });
});

scenario('a record that the daemon could not read hides no open question', async (s) => {
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  s.world.stored = false;
  await s.restart();
  expect(() => s.desk().question(issue)).toThrow('cannot read its record daemon/questions.json');
  s.world.stored = true;
  await s.passes(2);
  expect(s.desk().question(issue)?.text).toBe('Dark mode?');
});

scenario('a command for a reply names a record that the daemon could not read', async (s) => {
  const refusal = { code: exits.blocked, message: expect.stringContaining('cannot read its record') };
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  s.world.stored = false;
  await s.restart();
  await expect(s.desk().comments(issue)).rejects.toMatchObject(refusal);
  await expect(s.desk().comment({ number: issue, form: 'reply', text: 'Both.' })).rejects.toMatchObject(refusal);
});

scenario('a new chief session gets its note after the daemon read the record', async (s) => {
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  s.write('maintainer', 'Yes.');
  await s.passes(1);
  s.world.chief = false;
  s.world.stored = false;
  await s.restart();
  s.typed.length = 0;
  s.world.chief = true;
  await s.passes(2);
  expect(s.typed).toEqual([]);
  s.world.stored = true;
  await s.passes(2);
  expect(s.typed.join('\n')).toContain('the question is open');
  expect(s.typed.join('\n')).toContain('the maintainer replied on the work item');
});

const failedWriteAfterPost = async (s: ReturnType<typeof scene>) => {
  s.server.post = (create) => {
    s.world.stored = false;
    return create();
  };
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  s.server.post = null;
  expect([s.server.comments.length, s.record.questions.rows[0]?.post.state]).toEqual([1, 'posts']);
};

scenario('a sent comment is found after a failed write of the record', async (s) => {
  await failedWriteAfterPost(s);
  s.world.stored = true;
  await s.passes(2);
  expect(s.record.questions.rows[0]?.post).toEqual({ state: 'posted', comment: 1 });
  expect(s.server.posts).toBe(1);
});

scenario('a sent comment is found after a start that could not read the record', async (s) => {
  await failedWriteAfterPost(s);
  await s.restart();
  await s.passes(1);
  s.world.stored = true;
  await s.passes(3);
  expect(s.record.questions.rows[0]?.post).toEqual({ state: 'posted', comment: 1 });
  expect(s.server.posts).toBe(1);
});

test.each([[[]], [['needs-info']]])('a notice of a dialog names the tab, with the labels %j', async (labels) => {
  const s = scene();
  s.world.labels = labels;
  s.statuses.t1 = 'blocked';
  const { answer } = await s.desk().comment({ number: issue, form: 'notice', text: 'It waits.' });
  await s.close();
  expect(answer).toMatchObject({ accepted: true });
  expect(s.record.questions.rows[0]?.text).toBe('It waits.\n\nA reply here does not reach the run. Answer in its tab.');
});

const freeNotes = (s: ReturnType<typeof scene>, number: IssueKey) =>
  s.typed.join('\n').split(`#${number}: no comment is open on its work item now`).length - 1;

scenario('a run that a restart took over keeps the note of a free work item', async (s) => {
  const [first, second] = s.world.runs as [RunFacts, RunFacts];
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  s.turns.t1 = 2;
  s.turns.t2 = null;
  await s.passes(2);
  await s.restart();
  s.turns.t2 = 1;
  s.world.runs = [first, takenOver(second, null)];
  await s.passes(2);
  expect(freeNotes(s, other)).toBe(0);
  s.world.runs = [first, second];
  await s.passes(3);
  expect(freeNotes(s, other)).toBe(1);
});

scenario('a run with a lasting hc failure blocks the free note of no other run', async (s) => {
  s.world.runs = [...s.world.runs, runOf(third, 't3')];
  await s.comment('question', 'Dark mode?');
  await s.passes(1);
  s.turns.t1 = 2;
  s.turns.t2 = null;
  await s.passes(4);
  expect([freeNotes(s, other), freeNotes(s, third)]).toEqual([0, 1]);
  s.turns.t2 = 1;
  await s.passes(3);
  expect([freeNotes(s, other), freeNotes(s, third)]).toEqual([1, 1]);
  expect(s.record.questions.freed).toEqual([]);
});
