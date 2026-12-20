import { describe, expect, spyOn, test } from 'bun:test';
import type { z } from 'zod';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import type { IssueKey } from '../tracker/key.ts';
import { type Tracker, TrackerError } from '../tracker/tracker.ts';
import { type PlaneClient, PlaneError } from './client.ts';
import { firstState, historyOf, planeForms, planeTracker, stateOf } from './plane.ts';
import * as text from './text.ts';

const { toHtml } = text;
const key = (value: string) => value as IssueKey;
const all = new Set(['admin', 'member']);
const comment = (id: string, at: string, author = 'member') => ({
  id,
  comment_html: toHtml(id),
  created_by: author,
  created_at: at,
});
const label = (change: 'added' | 'removed', name: string, epoch: number) => ({
  field: 'labels',
  old_value: change === 'added' ? '' : name,
  new_value: change === 'added' ? name : '',
  epoch,
});
const moved = (epoch: number) => ({ field: 'state', old_value: 'Todo', new_value: 'Cancelled', epoch });
const kindAndTime = (entry: ReturnType<typeof historyOf>[number]) => [
  entry.kind === 'comment' ? entry.id : `${entry.change} ${entry.name}`,
  entry.at,
];

const item = (n: number, fields: Readonly<Record<string, unknown>> = {}) => ({
  id: `i${n}`,
  sequence_id: n,
  name: `Item ${n}`,
  description_html: toHtml(`body ${n}`),
  state: 'todo',
  labels: [] as string[],
  parent: null,
  created_by: 'member',
  created_at: '2026-01-01T02:00:05.900000+02:00',
  updated_at: '2026-01-02T02:00:05.900000+02:00',
  completed_at: null,
  ...fields,
});
type Item = ReturnType<typeof item>;

const member = (id: string, role: number, display_name: string, is_active = true) => ({
  id,
  role,
  is_active,
  display_name,
});
const states = [
  { id: 'todo', name: 'Todo', group: 'unstarted', sequence: 25000 },
  { id: 'shipped', name: 'Shipped', group: 'completed', sequence: 46000 },
  { id: 'done', name: 'Done', group: 'completed', sequence: 45000 },
  { id: 'cancelled', name: 'Cancelled', group: 'cancelled', sequence: 55000 },
];
const done = { state: 'done', completed_at: '2026-01-03T02:00:00.000000+02:00' };

type Records = Readonly<Record<string, unknown>>;
type Sent = readonly [act: string, path: string, body: unknown];

const refusedBy = (status: number, text = `HTTP ${status}`) =>
  new PlaneError(
    text,
    { text, stderr: null, notFound: false, refused: status < 500, uncertain: status >= 500, missing: null },
    status,
  );

function fake(items: readonly Item[], more: Records = {}, written: (...sent: Sent) => unknown = () => ({})) {
  const home = 'workspaces/lab/projects/p1/';
  const answers: Records = {
    'users/me/': { id: 'admin' },
    'workspaces/lab/projects-lite/': [
      { id: 'p1', identifier: 'ABC' },
      { id: 'p2', identifier: 'XYZ' },
    ],
    [`${home}states/`]: states,
    [`${home}labels/`]: [
      { id: 'l1', name: 'feature' },
      { id: 'l2', name: 'epic' },
    ],
    [`${home}project-members-lite/`]: [
      member('admin', 20, 'ada'),
      member('member', 15, 'max'),
      member('twin', 15, 'ada'),
      member('guest', 5, 'gus'),
      member('gone', 15, 'gil', false),
    ],
    [`${home}work-items/`]: items,
    ...Object.fromEntries(
      items.flatMap((one) => [
        [`workspaces/lab/work-items/ABC-${one.sequence_id}/`, one],
        [`${home}work-items/${one.id}/`, one],
        [`${home}work-items/${one.id}/comments/`, []],
        [`${home}work-items/${one.id}/activities/`, []],
      ]),
    ),
    ...Object.fromEntries(Object.entries(more).map(([path, value]) => [path.replace('~/', home), value])),
  };
  const reads: string[] = [];
  const queries: Record<string, unknown> = {};
  let stderr = '';
  async function answer<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    reads.push(path);
    if (Object.hasOwn(answers, path)) return schema.parse(answers[path]);
    const line = `Plane: GET ${path}: HTTP 404`;
    stderr += `${line}\n`;
    throw new TrackerError(line, {
      text: line,
      stderr: `${line}\n`,
      notFound: true,
      refused: true,
      uncertain: false,
      missing: null,
    });
  }
  const writes: Sent[] = [];
  const hints: string[] = [];
  const send = async (...sent: Sent): Promise<unknown> => {
    writes.push(sent);
    const given = written(...sent);
    if (given instanceof Error) throw given;
    return given;
  };
  const client: PlaneClient = {
    get: answer,
    getPublic: answer,
    list: (path, schema, query) => {
      queries[path] = query;
      return answer(path, schema.array());
    },
    create: async (path, body, schema) => schema.parse(await send('create', path.replace(home, '~/'), body)),
    patch: async (path, body) => {
      await send('patch', path.replace(home, '~/'), body);
    },
    upload: async (url, fields, file) => {
      await send('upload', url, { ...fields, file: [file.name, await file.text()] });
    },
    stderr: () => stderr,
  };
  const disk: Readonly<Record<string, Blob>> = {
    'c.md': new Blob(['See the files.\n']),
    'bad.md': new Blob(['a\x01b']),
    'a.png': new Blob(['png'], { type: 'image/png' }),
    'b.txt': new Blob(['text'], { type: 'text/plain;charset=utf-8' }),
  };
  const tracker = planeTracker({ url: 'http://h/', workspace: 'lab', project: 'ABC' }, client, {
    async open(path) {
      const found = disk[path];
      if (found === undefined) throw new Error(`ENOENT: ${path}`);
      return found;
    },
    async hint(n) {
      hints.push(n);
    },
  });
  return { tracker, reads, queries, writes, hints };
}

const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => (error instanceof TrackerError ? error : null),
  );

describe('historyOf', () => {
  test('the order: whole seconds, a comment before a label event', () =>
    expect(
      historyOf(
        [comment('c1', '2026-01-01T02:00:05.900000+02:00')],
        [label('added', 'x', 1767225605.1), label('removed', 'y', 1767225604.9)],
        all,
      ).map(kindAndTime),
    ).toEqual([
      ['removed y', '2026-01-01T00:00:04.000Z'],
      ['c1', '2026-01-01T00:00:05.000Z'],
      ['added x', '2026-01-01T00:00:05.000Z'],
    ]));

  test('two comments of one second keep the order of their full times', () =>
    expect(
      historyOf(
        [
          comment('late', '2026-01-01T02:00:05.900000+02:00'),
          comment('early', '2025-12-31T19:00:05.100000-05:00'),
          comment('first', '2026-01-01T02:00:04.990000+02:00'),
        ],
        [],
        all,
      ).map(kindAndTime),
    ).toEqual([
      ['first', '2026-01-01T00:00:04.000Z'],
      ['early', '2026-01-01T00:00:05.000Z'],
      ['late', '2026-01-01T00:00:05.000Z'],
    ]));

  test('a comment of a guest is not in the history, and its label events stay', () =>
    expect(
      historyOf(
        [comment('c1', '2026-01-01T02:00:05.900000+02:00', 'guest')],
        [label('added', 'x', 1767225605), moved(1767225606)],
        all,
      ),
    ).toEqual([{ kind: 'label', change: 'added', name: 'x', at: '2026-01-01T00:00:05.000Z' }]));
});

describe('the states', () => {
  test.each([
    ['backlog', 'open', null],
    ['unstarted', 'open', null],
    ['started', 'open', null],
    ['completed', 'closed', 'completed'],
    ['cancelled', 'closed', 'not_planned'],
  ] as const)('the group %s', (group, state, reason) => expect(stateOf(group)).toEqual({ state, reason }));

  test('the state with the lowest sequence', () => {
    const rows = [
      { id: 'a', name: 'A', group: 'started', sequence: 35000 },
      { id: 'b', name: 'B', group: 'started', sequence: 30000 },
      { id: 'c', name: 'C', group: 'completed', sequence: 10 },
    ] as const;
    expect(firstState(rows, 'started')?.id).toBe('b');
    expect(firstState(rows, 'cancelled')).toBeUndefined();
  });
});

describe('the trust', () => {
  test.each([
    ['a guest', 'guest', 'gus'],
    ['a removed member', 'gone', 'gil'],
    ['an unknown account', 'nobody', 'an unknown account'],
  ])('an item of %s is a missing issue', async (_who, author, name) => {
    const line = `#7 was opened by ${name}, who is not an active member or admin of the Plane project; Celetis does not read it`;
    for (const read of ['issue', 'read', 'history', 'children', 'blockers', 'epic', 'parent'] as const) {
      const { tracker } = fake([item(7, { created_by: author })]);
      const error = await failure(tracker[read](key('7')));
      expect(error).toMatchObject({
        text: line,
        notFound: true,
        refused: true,
        uncertain: false,
        missing: '7',
        untrusted: true,
      });
      expect(tracker.stderr()).toBe(`${line}\n`);
    }
  });

  test('an item that Plane does not have is a missing issue', async () => {
    const { tracker } = fake([]);
    expect(await failure(tracker.issue(key('7')))).toMatchObject({
      notFound: true,
      missing: '7',
      untrusted: false,
    });
  });

  test('own compares the account ID, not the name', async () => {
    const { tracker } = fake([item(1)], {
      '~/work-items/i1/comments/': [
        comment('c2', '2026-01-01T02:00:07.000000+02:00', 'twin'),
        comment('c1', '2026-01-01T02:00:06.000000+02:00', 'admin'),
      ],
    });
    const { data } = await tracker.read(key('1'));
    expect(data.history).toEqual([
      { kind: 'comment', id: 'c1', at: '2026-01-01T00:00:06.000Z', body: 'c1', own: true },
      { kind: 'comment', id: 'c2', at: '2026-01-01T00:00:07.000Z', body: 'c2', own: false },
    ]);
    expect(await tracker.history(key('1'))).toMatchObject([{ author: 'ada' }, { author: 'ada' }]);
  });
});

describe('the reads', () => {
  test('the list leaves out guests, filters by state and label, and sorts by number', async () => {
    const { tracker, queries } = fake([
      item(10, { labels: ['l1'], parent: 'i9' }),
      item(9, { created_by: 'guest', labels: ['l1'] }),
      item(3, { ...done, labels: ['l1'] }),
      item(2, { state: 'cancelled' }),
      item(1, { parent: 'elsewhere' }),
    ]);
    const keys = async (...query: Parameters<typeof tracker.issues>) =>
      (await tracker.issues(...query)).map((issue) => issue.key) as string[];
    expect(await keys('open')).toEqual(['1', '10']);
    expect(await keys('closed')).toEqual(['2', '3']);
    expect(await keys('all')).toEqual(['1', '2', '3', '10']);
    expect(await keys('all', 'feature')).toEqual(['3', '10']);
    expect(await keys('open', 'epic')).toEqual([]);
    expect(await tracker.issues('all')).toMatchObject([
      { key: '1', parent: null, comments: null, blockerCount: null, closedAt: null, pull: false },
      { key: '2', closedAt: null },
      { key: '3', closedAt: '2026-01-03T00:00:00.000Z', labels: ['feature'] },
      { key: '10', parent: '9' },
    ]);
    expect(queries['workspaces/lab/projects/p1/work-items/']).toEqual({ order_by: 'sequence_id' });
  });

  test('the list converts only the items that it returns', async () => {
    const { tracker } = fake([
      item(1),
      item(2, { labels: ['l1'] }),
      item(3, { ...done, labels: ['l1'] }),
      item(4, { created_by: 'guest', labels: ['l1'] }),
    ]);
    const convert = spyOn(text, 'fromHtml');
    try {
      expect(await tracker.issues('open', 'feature')).toMatchObject([{ key: '2', body: 'body 2' }]);
      expect(convert.mock.calls).toEqual([[toHtml('body 2')]]);
      convert.mockClear();
      expect(await tracker.issues('closed')).toMatchObject([{ key: '3', body: 'body 3' }]);
      expect(convert.mock.calls).toEqual([[toHtml('body 3')]]);
    } finally {
      convert.mockRestore();
    }
  });

  test('an item with no known state refuses each list', async () => {
    const { tracker } = fake([item(1), item(2, { state: 'elsewhere' })]);
    const line = 'Plane: the item i2 (number 2) has no known state';
    expect(await failure(tracker.issues('open'))).toMatchObject({ text: line });
    expect(await failure(tracker.issues('closed', 'epic'))).toMatchObject({ text: line });
  });

  test('an issue', async () => {
    const body = '## Intent\n\n- `a < b`\n';
    const { tracker } = fake([
      item(3),
      item(12, { labels: ['l2'], parent: 'i3', description_html: toHtml(body) }),
      item(13, { parent: 'archived' }),
    ]);
    expect(await tracker.issue(key('12'))).toEqual({
      key: key('12'),
      title: 'Item 12',
      url: 'http://h/lab/browse/ABC-12',
      parent: key('3'),
      state: 'open',
      labels: ['epic'],
      body,
      comments: null,
      createdAt: '2026-01-01T00:00:05.900Z',
      updatedAt: '2026-01-02T00:00:05.900Z',
      closedAt: null,
      pull: false,
      blockerCount: null,
      openBlockerCount: null,
      priority: null,
    });
    expect((await tracker.issue(key('13'))).parent).toBeNull();
    expect(await tracker.parent(key('12'))).toEqual({ key: key('3'), url: 'http://h/lab/browse/ABC-3' });
    expect(await failure(tracker.parent(key('3')))).toMatchObject({ text: '#3 has no parent', notFound: true });
  });

  test('the priority of an item is one of the four names, else none', async () => {
    const { tracker } = fake([
      item(1, { priority: 'high' }),
      item(2, { priority: 'none' }),
      item(3, { priority: null }),
      item(4, { priority: 'p1' }),
      item(5),
    ]);
    expect((await tracker.issues('open')).map((issue) => issue.priority)).toEqual(['high', null, null, null, null]);
  });

  test('timelines reads the comments and the activities of each issue', async () => {
    const { tracker, reads } = fake([item(1), item(2), item(3)], {
      '~/work-items/i2/activities/': [label('added', 'epic', 1767225605)],
    });
    const issues = await tracker.issues('open');
    const before = reads.length;
    const histories = await tracker.timelines(issues);
    expect([...histories.keys()] as string[]).toEqual(['1', '2', '3']);
    expect(histories.get(key('2'))).toMatchObject([{ kind: 'label', name: 'epic' }]);
    expect(reads.slice(before).filter((path) => /\/(comments|activities)\/$/.test(path))).toHaveLength(6);
    expect(reads.slice(before).filter((path) => path.includes('/work-items/'))).toHaveLength(6);
  });

  test('a cancelled item closes at its last state activity', async () => {
    const { tracker } = fake(
      [
        item(1, { labels: ['l2'] }),
        item(2, { state: 'cancelled', parent: 'i1' }),
        item(3, { state: 'cancelled', parent: 'i1' }),
        item(4, { ...done, parent: 'i1', created_by: 'guest' }),
      ],
      {
        '~/work-items/i2/activities/': [moved(1767225700), moved(1767225800), label('added', 'x', 1767225900)],
      },
    );
    expect((await tracker.issue(key('2'))).closedAt).toBe('2026-01-01T00:03:20.000Z');
    const epic = await tracker.epic(key('1'));
    expect(epic).toMatchObject({ repository: 'http://h/lab/browse/ABC', parent: '1', data: { labels: ['epic'] } });
    expect(epic.children).toMatchObject([
      { id: 'i2', number: '2', state: 'closed', stateReason: 'not_planned', closedAt: '2026-01-01T00:03:20.000Z' },
      { id: 'i3', closedAt: '2026-01-01T00:00:05.900Z' },
      { id: 'i4', stateReason: 'completed', closedAt: '2026-01-03T00:00:00.000Z' },
    ]);
  });

  test('the children have the order of their numbers', async () => {
    const { tracker } = fake([
      item(10, { parent: 'i1' }),
      item(9, { parent: 'i1' }),
      item(8, { parent: 'i1', created_by: 'guest' }),
      item(2),
      item(1),
    ]);
    expect(await tracker.children(key('1'))).toEqual([
      { key: key('9'), title: 'Item 9', url: 'http://h/lab/browse/ABC-9', state: 'open' },
      { key: key('10'), title: 'Item 10', url: 'http://h/lab/browse/ABC-10', state: 'open' },
    ]);
  });

  test('a blocker of another project has no key and the reference XYZ-7', async () => {
    const other = 'workspaces/lab/projects/p2/';
    const { tracker } = fake([item(1), item(2, done), item(3, { created_by: 'guest' })], {
      '~/work-items/i1/relations/': {
        blocking: [{ project_id: 'p1', issue_id: 'i9' }],
        blocked_by: [
          { project_id: 'p1', issue_id: 'i2' },
          { project_id: 'p1', issue_id: 'i3' },
          { project_id: 'p2', issue_id: 'x7' },
        ],
      },
      [`${other}states/`]: [{ id: 'other', name: 'Other', group: 'started', sequence: 1 }],
      [`${other}work-items/x7/`]: { ...item(7, { state: 'other' }), id: 'x7' },
    });
    expect(await tracker.blockers(key('1'))).toEqual([
      { key: key('2'), ref: '#2', title: 'Item 2', url: 'http://h/lab/browse/ABC-2', state: 'closed' },
      { key: key('3'), ref: '#3', title: '', url: 'http://h/lab/browse/ABC-3', state: 'open' },
      { key: null, ref: 'XYZ-7', title: '', url: 'http://h/lab/browse/XYZ-7', state: 'open' },
    ]);
  });

  test.each(['p1', 'p2'])('a hidden blocker of %s refuses the read and names the item', async (project_id) => {
    const { tracker } = fake([item(1), item(2, done)], {
      '~/work-items/i1/relations/': {
        blocking: [],
        blocked_by: [
          { project_id: 'p1', issue_id: 'i2' },
          { project_id, issue_id: 'hidden' },
        ],
      },
    });
    const line = `Plane: GET workspaces/lab/projects/${project_id}/work-items/hidden/: HTTP 404`;
    expect(await failure(tracker.blockers(key('1')))).toMatchObject({ text: line, missing: null });
    expect(tracker.stderr()).toBe(`${line}\n`);
  });

  test('a project that the account cannot see is one clear line', async () => {
    const { tracker } = fake([item(1)], { 'workspaces/lab/projects-lite/': [] });
    expect(await failure(tracker.issues('open'))).toMatchObject({ notFound: false, refused: true, missing: null });
    expect(tracker.stderr()).toBe(
      'Plane: the workspace lab has no project ABC that the account of PLANE_API_KEY can see\n',
    );
  });
});

describe('the writes', () => {
  const twelve = (fields: Records = {}) => item(12, fields);
  const bugs = {
    '~/labels/': [
      { id: 'bug', name: 'bug' },
      { id: 'ready', name: 'ready-for-agent' },
    ],
  };

  test('a label write keeps an unknown label', async () => {
    const { tracker, reads, writes, hints } = fake([twelve({ labels: ['bug', 'theirs'] })], bugs);
    await tracker.read(key('12'));
    const before = reads.length;
    await tracker.addLabels(key('12'), ['ready-for-agent', 'ready-for-agent']);
    await tracker.removeLabel(key('12'), 'bug');
    expect(reads.slice(before)).toEqual(['workspaces/lab/work-items/ABC-12/', 'workspaces/lab/work-items/ABC-12/']);
    expect(writes).toEqual([
      ['patch', '~/work-items/i12/', { labels: ['bug', 'theirs', 'ready'] }],
      ['patch', '~/work-items/i12/', { labels: ['theirs'] }],
    ]);
    expect(hints).toEqual(['12', '12']);
  });

  test('a label write with no change sends nothing', async () => {
    const { tracker, writes, hints } = fake([twelve({ labels: ['bug'] })], bugs);
    await tracker.addLabels(key('12'), ['bug']);
    await tracker.removeLabel(key('12'), 'ready-for-agent');
    await tracker.removeLabel(key('12'), 'no such label');
    expect([writes, hints]).toEqual([[], []]);
  });

  test('a label that Plane does not have', async () => {
    const { tracker, writes } = fake([twelve()], bugs);
    const text = 'Plane: the project ABC has no label hotfix; nothing was written';
    expect(await failure(tracker.addLabels(key('12'), ['bug', 'hotfix']))).toMatchObject({ text, refused: true });
    expect(writes).toEqual([]);
  });

  const created = (_act: string, _path: string, body: unknown) => item(13, body as Records);
  const intent = { title: 'Intent: x', body: '# Intent: x\n', labels: ['bug'] } as const;

  test('a title over 255 characters is refused before the write', async () => {
    const { tracker, reads, writes } = fake([], bugs, created);
    const text = 'Plane: the title has 256 characters, and the limit is 255; nothing was written';
    expect(await failure(tracker.createIssue({ ...intent, title: 'x'.repeat(256) }))).toMatchObject({
      text,
      refused: true,
      uncertain: false,
    });
    expect([reads, writes]).toEqual([[], []]);
    await tracker.createIssue({ ...intent, title: '😀'.repeat(255) });
    expect(writes).toHaveLength(1);
  });

  test('a text with a control character is refused before the write', async () => {
    const { tracker, reads, writes } = fake([twelve()], bugs);
    for (const work of [
      () => tracker.createIssue({ ...intent, body: 'a\x01b' }),
      () => tracker.createIssue({ ...intent, title: 'a\x01b' }),
      () => tracker.comment(key('12'), 'a\x01b'),
      () => tracker.commentIssue(key('12'), 'bad.md', []),
      () => tracker.commentIssue(key('12'), 'c.md', ['a.png#a\x01b']),
      () => tracker.edit(key('12'), { body: 'a\x01b' }),
    ]) {
      const error = await failure(work());
      expect(error).toMatchObject({ refused: true, uncertain: false });
      expect(error?.text).toContain('U+0001; nothing was written');
    }
    expect([reads, writes]).toEqual([[], []]);
  });

  test('a create sends the code block and the label IDs', async () => {
    const { tracker, writes } = fake([], bugs, created);
    const issue = await tracker.createIssue(intent);
    expect(writes).toEqual([
      ['create', '~/work-items/', { name: intent.title, description_html: toHtml(intent.body), labels: ['bug'] }],
    ]);
    expect(issue).toMatchObject({
      key: '13',
      title: intent.title,
      url: 'http://h/lab/browse/ABC-13',
      body: intent.body,
      labels: ['bug'],
      state: 'open',
    });
  });

  test('a created item with no known state is not a refused create', async () => {
    const { tracker } = fake([], bugs, () => item(13, { state: null }));
    expect(await tracker.createIssue(intent)).toMatchObject({ key: '13', state: 'open', labels: [] });
  });

  test('a comment URL', async () => {
    const { tracker, writes, hints } = fake([twelve()], {}, () => ({ id: 'c9' }));
    expect(await tracker.commentIssue(key('12'), 'c.md', [])).toBe('http://h/lab/browse/ABC-12#comment-c9\n');
    await tracker.comment(key('12'), '## Plan');
    expect(writes).toEqual([
      ['create', '~/work-items/i12/comments/', { comment_html: toHtml('See the files.\n') }],
      ['create', '~/work-items/i12/comments/', { comment_html: toHtml('## Plan') }],
    ]);
    expect(hints).toEqual(['12', '12']);
  });

  test.each<[string, string, Parameters<typeof fake>, (tracker: Tracker) => Promise<unknown>]>([
    [
      'an item',
      'Plane: the item i\\u001b1 (number 1) has no known state',
      [[item(1, { id: 'i\x1b1', state: null })]],
      (tracker) => tracker.issue(key('1')),
    ],
    [
      'a project',
      'Plane: the project p\\u001b9 of a blocker is not visible',
      [
        [item(1)],
        {
          '~/work-items/i1/relations/': { blocked_by: [{ project_id: 'p\x1b9', issue_id: 'x1' }] },
          'workspaces/lab/projects/p\x1b9/work-items/x1/': item(4, { id: 'x1' }),
        },
      ],
      (tracker) => tracker.blockers(key('1')),
    ],
    [
      'a comment',
      'http://h/lab/browse/ABC-12#comment-c\\u001b9\n',
      [[twelve()], {}, () => ({ id: 'c\x1b9' })],
      (tracker) => tracker.commentIssue(key('12'), 'c.md', []),
    ],
  ])('a control character in the ID of %s is shown as text', async (_name, line, given, act) =>
    expect(await act(fake(...given).tracker).catch((error: TrackerError) => error.text)).toBe(line),
  );

  test('an unclear create of a comment is uncertain and is sent one time', async () => {
    const { tracker, writes, hints } = fake([twelve()], {}, () => refusedBy(502));
    expect(await failure(tracker.comment(key('12'), 'x'))).toMatchObject({ refused: false, uncertain: true });
    expect([writes.length, hints]).toEqual([1, []]);
  });

  test('an edit of the body', async () => {
    const { tracker, writes } = fake([twelve()]);
    await tracker.edit(key('12'), { body: 'Spec: x' });
    expect(writes).toEqual([['patch', '~/work-items/i12/', { description_html: toHtml('Spec: x') }]]);
  });

  test('a close as completed, and as not planned', async () => {
    const { tracker, writes } = fake([twelve()]);
    await tracker.edit(key('12'), { state: 'closed', state_reason: 'completed' });
    await tracker.edit(key('12'), { state: 'closed', state_reason: 'not_planned' });
    expect(writes).toEqual([
      ['patch', '~/work-items/i12/', { state: 'done' }],
      ['patch', '~/work-items/i12/', { state: 'cancelled' }],
    ]);
  });

  test('a close of an item that is in the group keeps its state', async () => {
    const { tracker, writes } = fake([twelve({ ...done, state: 'shipped' })]);
    await tracker.edit(key('12'), { state: 'closed', state_reason: 'completed' });
    expect(writes).toEqual([]);
  });

  test('a close with no state of the group names the group', async () => {
    const { tracker, writes } = fake([twelve()], { '~/states/': states.slice(0, 1) });
    const text = 'Plane: the project ABC has no state of the group cancelled; nothing was written';
    expect(await failure(tracker.edit(key('12'), { state: 'closed', state_reason: 'not_planned' }))).toMatchObject({
      text,
      refused: true,
    });
    expect(writes).toEqual([]);
  });

  test('link sends the parent ID', async () => {
    const { tracker, writes, hints } = fake([item(1), twelve()]);
    await tracker.link(key('1'), key('12'));
    expect(writes).toEqual([['patch', '~/work-items/i12/', { parent: 'i1' }]]);
    expect(hints).toEqual(['12']);
  });

  test.each([
    ['high', 'high'],
    [null, 'none'],
  ] as const)('setPriority %p patches the priority %s', async (level, priority) => {
    const { tracker, writes, hints } = fake([twelve()]);
    expect(await tracker.setPriority(key('12'), level)).toBeNull();
    expect(writes).toEqual([['patch', '~/work-items/i12/', { priority }]]);
    expect(hints).toEqual(['12']);
  });

  const blockedBy = (...ids: string[]) => ({
    '~/work-items/i12/relations/': { blocked_by: ids.map((issue_id) => ({ project_id: 'p1', issue_id })) },
  });

  test('addBlocker checks the answer', async () => {
    const good = fake([item(1), twelve()], blockedBy('hidden'), () => [{ id: 'i1' }]);
    await good.tracker.addBlocker(key('12'), key('1'));
    expect(good.writes).toEqual([
      ['create', '~/work-items/i12/relations/', { relation_type: 'blocked_by', issues: ['i1'] }],
    ]);
    expect(good.hints).toEqual(['12']);
    const dropped = fake([item(1), twelve()], blockedBy(), () => []);
    expect(await failure(dropped.tracker.addBlocker(key('12'), key('1')))).toMatchObject({
      text: 'Plane: the answer of the create does not have the blocker #1 of #12; the relation is not there',
      uncertain: false,
    });
    const present = fake([item(1), twelve()], blockedBy('i1'));
    await present.tracker.addBlocker(key('12'), key('1'));
    expect(present.writes).toEqual([]);
  });

  test('removeBlocker of a present relation is a prerequisite stop', async () => {
    const present = fake([item(1, { created_by: 'guest' }), twelve()], blockedBy('i1'));
    const error = await present.tracker.removeBlocker(key('12'), key('1')).catch((thrown: unknown) => thrown);
    expect(error).toBeInstanceOf(HostError);
    expect(error).toMatchObject({
      message: '#12 is blocked by #1; remove the relation in Plane, because its API cannot remove it',
      code: exits.prerequisite,
    });
    const absent = fake([item(1), twelve()], blockedBy('i2'));
    await absent.tracker.removeBlocker(key('12'), key('1'));
    const hidden = fake([twelve()], blockedBy('i1'));
    expect(await failure(hidden.tracker.removeBlocker(key('12'), key('1')))).toMatchObject({ notFound: true });
    expect([present.writes, absent.writes]).toEqual([[], []]);
  });

  test('a made label is usable, and a label that exists is not an error', async () => {
    const rows = [...bugs['~/labels/']];
    const { tracker, writes } = fake([twelve()], { '~/labels/': rows }, (act) => {
      if (act !== 'create') return {};
      if (rows.some(({ name }) => name === 'epic')) return refusedBy(409);
      rows.push({ id: 'new', name: 'epic' });
      return { id: 'new', name: 'epic' };
    });
    const fields = { name: 'epic', description: 'd', color: '0052CC' };
    expect(await tracker.labels()).not.toContain('epic');
    expect(await tracker.createLabel(fields)).toBe(true);
    await tracker.addLabels(key('12'), ['epic']);
    expect(await tracker.createLabel(fields)).toBe(false);
    expect(writes).toEqual([
      ['create', '~/labels/', { name: 'epic', description: 'd', color: '#0052CC' }],
      ['patch', '~/work-items/i12/', { labels: ['new'] }],
      ['create', '~/labels/', { name: 'epic', description: 'd', color: '#0052CC' }],
    ]);
  });

  test('a refused create of a label names the role', async () => {
    const fields = { name: 'epic', description: 'd', color: '0052CC' };
    expect(await failure(fake([], {}, () => refusedBy(403)).tracker.createLabel(fields))).toMatchObject({
      text: 'Plane: the label epic was not made, because the account of PLANE_API_KEY needs the project role admin',
      refused: true,
    });
    expect(await failure(fake([], {}, () => refusedBy(502)).tracker.createLabel(fields))).toMatchObject({
      text: 'HTTP 502',
      uncertain: true,
    });
  });

  const server = (_act: string, path: string, body: unknown) => {
    if (!path.endsWith('/attachments/')) return { id: 'c9' };
    const { name } = body as { name: string };
    return {
      upload_data: { url: `http://s3/${name}`, fields: { key: name } },
      asset_id: name,
      asset_url: `/api/assets/${name}/`,
    };
  };

  test('attachments: each upload, then one comment with one link for each file', async () => {
    const { tracker, writes, hints } = fake([twelve()], {}, server);
    expect(await tracker.commentIssue(key('12'), 'c.md', ['a.png', 'b.txt#log'])).toEndWith('#comment-c9\n');
    const path = '~/work-items/i12/attachments/';
    const text = 'See the files.\n\n![a.png](http://h/api/assets/a.png/)\n[log](http://h/api/assets/b.txt/)\n';
    expect(writes).toEqual([
      ['create', path, { name: 'a.png', type: 'image/png', size: 3 }],
      ['upload', 'http://s3/a.png', { key: 'a.png', file: ['a.png', 'png'] }],
      ['patch', `${path}a.png/`, { is_uploaded: true }],
      ['create', path, { name: 'b.txt', type: 'text/plain', size: 4 }],
      ['upload', 'http://s3/b.txt', { key: 'b.txt', file: ['b.txt', 'text'] }],
      ['patch', `${path}b.txt/`, { is_uploaded: true }],
      ['create', '~/work-items/i12/comments/', { comment_html: toHtml(text) }],
    ]);
    expect(hints).toEqual(['12']);
  });

  test('a refused second file stops before the comment', async () => {
    const { tracker, writes } = fake([twelve()], {}, (act, path, body) =>
      (body as { name?: string }).name === 'b.txt' ? refusedBy(400) : server(act, path, body),
    );
    expect(await failure(tracker.commentIssue(key('12'), 'c.md', ['a.png', 'b.txt']))).toMatchObject({
      text: 'HTTP 400; no comment was written; already uploaded to #12: a.png',
      refused: false,
      uncertain: false,
    });
    expect(writes.filter(([, path]) => path.endsWith('/comments/'))).toEqual([]);
  });

  test('an unclear comment after the uploads is uncertain and names the files', async () => {
    const { tracker } = fake([twelve()], {}, (act, path, body) =>
      path.endsWith('/comments/') ? refusedBy(502) : server(act, path, body),
    );
    expect(await failure(tracker.commentIssue(key('12'), 'c.md', ['a.png']))).toMatchObject({
      text: 'HTTP 502; already uploaded to #12: a.png',
      refused: false,
      uncertain: true,
    });
  });

  test('a file that cannot be read stops before the first upload', async () => {
    const { tracker, writes } = fake([twelve()], {}, server);
    await expect(tracker.commentIssue(key('12'), 'c.md', ['a.png', 'none'])).rejects.toThrow('ENOENT: none');
    expect(writes).toEqual([]);
  });

  test('the steps by hand name only the parts that are left', async () => {
    const { tracker } = fake([]);
    expect(await tracker.byHand?.({ add: ['epic'], remove: ['bug', 'chore'], close: true })).toBe(
      'in Plane, add the label epic; remove the label bug; remove the label chore; move the item to the state Cancelled',
    );
    expect(await tracker.byHand?.({ add: [], remove: ['bug'], close: false })).toBe('in Plane, remove the label bug');
    expect(await tracker.byHand?.({ add: [], remove: ['domain:\x1b[2Jx'], close: false })).toBe(
      'in Plane, remove the label domain:\\u001b[2Jx',
    );
    for (const rows of [states.slice(0, 1), 'unreadable'])
      expect(await fake([], { '~/states/': rows }).tracker.byHand?.({ add: [], remove: [], close: true })).toBe(
        'in Plane, move the item to a state of the group cancelled',
      );
  });
});

describe('the start of work', () => {
  const rows = [
    { id: 'back-id', name: 'Backlog', group: 'backlog', sequence: 1 },
    ...states,
    { id: 'late-id', name: 'Review', group: 'started', sequence: 40000 },
    { id: 'in-progress-id', name: 'In Progress', group: 'started', sequence: 30000 },
  ];
  const at = (id: string, more: Records = { '~/states/': rows }) => fake([item(12, { state: id })], more);
  const patches = (writes: readonly Sent[]) => writes.filter(([act]) => act === 'patch');

  test.each([
    ['back-id', 1],
    ['todo', 1],
    ['in-progress-id', 0],
    ['done', 0],
    ['cancelled', 0],
  ])('start from the state %s', async (id, count) => {
    const { tracker, writes, hints } = at(id);
    await tracker.start(key('12'));
    expect(patches(writes)).toHaveLength(count);
    if (count === 1) {
      expect(patches(writes)[0]).toEqual(['patch', '~/work-items/i12/', { state: 'in-progress-id' }]);
      expect(hints).toEqual(['12']);
    }
  });

  test('a project with no state of the group started is an error that names the group', async () => {
    const { tracker, writes } = at('todo', { '~/states/': states });
    expect(await failure(tracker.start(key('12')))).toMatchObject({
      text: 'Plane: the project ABC has no state of the group started; nothing was written',
      refused: true,
    });
    expect(writes).toEqual([]);
  });
});

test('the forms', () => {
  const repository = 'http://h/lab/browse/ABC';
  expect(planeForms.repository(repository)).toBe(repository);
  expect(() => planeForms.repository(`${repository}-12`)).toThrow('repository: need a Plane project URL');
  expect(planeForms.issueUrl(repository, key('12'))).toBe(`${repository}-12`);
  expect(planeForms.issueKey(`${repository}-12`)).toEqual({ repository, key: key('12') });
  expect(planeForms.issueKey('http://h/lab/browse/XYZ-12')?.repository).toBe('http://h/lab/browse/XYZ');
  for (const end of ['-0', '-012', '', '-12/', '-12#comment-1', '-12?a=1'])
    expect(planeForms.issueKey(`${repository}${end}`)).toBeNull();
});
