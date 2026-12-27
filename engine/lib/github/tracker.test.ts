import { afterEach, describe, expect, setSystemTime, test } from 'bun:test';
import { parseKey } from '../tracker/key.ts';
import type { KeptTimelines } from '../tracker/tracker.ts';
import { type Client, GitHubError } from './github.ts';
import { githubTracker, parseIssue } from './tracker.ts';

const raw = (fields: Record<string, unknown> = {}) => ({
  number: 7,
  title: 'T',
  html_url: 'https://github.com/o/r/issues/7',
  url: 'https://api.github.com/repos/o/r/issues/7',
  state: 'open',
  labels: [],
  body: null,
  comments: 0,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  closed_at: null,
  ...fields,
});

const value = (name: string, fields: Record<string, unknown> = {}) => ({
  data_type: 'single_select',
  issue_field_id: 51650676,
  issue_field_name: 'Priority',
  node_id: 'IFSSV_kgDOAYPafg',
  single_select_option: { color: 'red', id: 90455194, name },
  value: 90455194,
  ...fields,
});

const priority = (list: unknown) => parseIssue(raw({ issue_field_values: list })).priority;

describe('the priority of a GitHub issue', () => {
  test('reads the option name of the field Priority', () => {
    expect(priority([value('Urgent')])).toBe('urgent');
    expect(priority([value('HIGH')])).toBe('high');
  });

  test.each([
    ['an empty list', []],
    ['a string', 'Urgent'],
    ['null', null],
    ['another field', [value('Urgent', { issue_field_name: 'Size' })]],
    ['no field name', [value('Urgent', { issue_field_name: undefined })]],
    ['a text field', [value('Urgent', { data_type: 'text' })]],
    ['no option', [value('Urgent', { single_select_option: null })]],
    ['an unknown option', [value('P0')]],
    ['a non-object item', [3, null]],
  ])('%s gives no priority', (_, list) => {
    expect(priority(list)).toBeNull();
  });

  test('no key gives no priority', () => {
    expect(parseIssue(raw()).priority).toBeNull();
  });

  test('a malformed item does not hide a valid item after it', () => {
    expect(priority([value('Urgent', { data_type: 'text' }), value('Low')])).toBe('low');
  });
});

describe('the read of a GitHub issue', () => {
  const key = parseKey('7') ?? (undefined as never);

  function fake(association: string) {
    const started: string[] = [];
    let release = () => {};
    const both = new Promise<void>((resolve) => {
      release = resolve;
    });
    const start = async (name: string) => {
      started.push(name);
      if (started.length === 2) release();
      await both;
    };
    const client = {
      parsed: (_endpoint: string, parse: () => unknown) => parse(),
      get: async (_endpoint: string, parse: (value: unknown) => unknown) =>
        parse(raw({ author_association: association, user: { login: 'someone' } })),
      login: async () => {
        await start('login');
        return 'me';
      },
      pages: async () => {
        await start('timeline');
        return [
          {
            event: 'commented',
            id: 1,
            created_at: '2026-12-01T00:00:00Z',
            user: { login: 'me' },
            body: 'B',
            author_association: 'OWNER',
          },
        ];
      },
      appendStderr: () => {},
      stderr: () => '',
    } as unknown as Client;
    return { tracker: githubTracker(client), started };
  }

  test('the login and the timeline run at the same time', async () => {
    const { tracker } = fake('OWNER');
    expect((await tracker.read(key)).data.history).toEqual([
      { kind: 'comment', id: '1', at: '2026-12-01T00:00:00Z', body: 'B', own: true },
    ]);
  });

  test('an issue of an untrusted author starts neither read', async () => {
    const { tracker, started } = fake('NONE');
    await expect(tracker.read(key)).rejects.toMatchObject({ untrusted: true });
    expect(started).toEqual([]);
  });
});

describe('the blocker counts of a GitHub issue', () => {
  const counts = (summary: unknown) => {
    const { openBlockerCount, blockerCount } = parseIssue(raw({ issue_dependencies_summary: summary }));
    return { openBlockerCount, blockerCount };
  };

  test('reads the open count and the total', () => {
    expect(counts({ blocked_by: 1, total_blocked_by: 2 })).toEqual({ openBlockerCount: 1, blockerCount: 2 });
  });

  test('no summary gives no counts', () => {
    const issue = parseIssue(raw());
    expect([issue.openBlockerCount, issue.blockerCount]).toEqual([null, null]);
  });

  test('a malformed open count keeps the total', () => {
    expect(counts({ blocked_by: 'x', total_blocked_by: 2 })).toEqual({ openBlockerCount: null, blockerCount: 2 });
  });
});

describe('the creation of the issue field Priority', () => {
  function fake(owner: unknown) {
    const mutations: unknown[][] = [];
    const client = {
      parsed: (_endpoint: string, parse: () => unknown) => parse(),
      graphql: async (query: string, variables?: object) => {
        if (!query.startsWith('mutation')) return { repository: { owner } };
        mutations.push([query, variables]);
        return { createIssueField: { issueField: { __typename: 'IssueFieldSingleSelect' } } };
      },
      stderr: () => '',
    } as unknown as Client;
    return { tracker: githubTracker(client), mutations };
  }

  test('it sends one mutation with the ID of the owner and the four options', async () => {
    const { tracker, mutations } = fake({ id: 'U_1' });
    await tracker.createPriorityField?.();
    expect(mutations).toEqual([
      [
        'mutation($ownerId: ID!) { createIssueField(input: {ownerId: $ownerId, name: "Priority", dataType: SINGLE_SELECT, options: [{name: "Urgent", color: RED, priority: 1}, {name: "High", color: ORANGE, priority: 2}, {name: "Medium", color: YELLOW, priority: 3}, {name: "Low", color: GRAY, priority: 4}]}) { issueField { __typename } } }',
        { ownerId: 'U_1' },
      ],
    ]);
  });

  test('an owner with no ID sends no mutation', async () => {
    const { tracker, mutations } = fake({});
    await expect(Promise.resolve(tracker.createPriorityField?.())).rejects.toThrow('malformed GitHub data');
    expect(mutations).toEqual([]);
  });
});

describe('the write of the priority of a GitHub issue', () => {
  const key = parseKey('7') ?? (undefined as never);
  const field = (names: readonly string[], fields: Record<string, unknown> = {}) => ({
    __typename: 'IssueFieldSingleSelect',
    fullDatabaseId: '51650676',
    name: 'Priority',
    options: names.map((name) => ({ name })),
    ...fields,
  });
  const all = field(['URGENT', 'High', 'medium', 'Low']);

  function fake(nodes: unknown, failure?: string) {
    const writes: unknown[][] = [];
    const client = {
      parsed: (_endpoint: string, parse: () => unknown) => parse(),
      graphql: async () => ({ repository: { issueFields: nodes === null ? null : { nodes } } }),
      send: async (method: string, endpoint: string, options?: { fields?: object }) => {
        writes.push([method, endpoint, ...(options?.fields === undefined ? [] : [options.fields])]);
        if (failure !== undefined) throw new GitHubError(endpoint, failure, failure, failure);
        return '';
      },
      stderr: () => '',
    } as unknown as Client;
    return { tracker: githubTracker(client), writes };
  }

  test.each([
    ['high', 'High'],
    ['urgent', 'URGENT'],
  ] as const)('%s sends the field ID as a number and the option name of the field', async (level, value) => {
    const { tracker, writes } = fake([field(['High'], { name: 'Size' }), all]);
    expect(await tracker.setPriority(key, level)).toBeNull();
    expect(writes).toEqual([
      ['POST', 'issues/7/issue-field-values', { issue_field_values: [{ field_id: 51650676, value }] }],
    ]);
  });

  test.each([
    ['no field', []],
    ['no connection', null],
    ['a text field', [{ __typename: 'IssueFieldText', fullDatabaseId: '1', name: 'Priority' }]],
    ['another name', [field(['High'], { name: 'Size' })]],
  ])('%s gives the missing field and sends no write', async (_, nodes) => {
    const { tracker, writes } = fake(nodes);
    expect(await tracker.setPriority(key, 'high')).toBe('field');
    expect(await tracker.setPriority(key, null)).toBe('field');
    expect(await tracker.priorityOptions?.()).toBeNull();
    expect(writes).toEqual([]);
  });

  test('a missing option sends no write', async () => {
    const { tracker, writes } = fake([field(['Urgent', 'Low'])]);
    expect(await tracker.setPriority(key, 'high')).toBe('option');
    expect(await tracker.priorityOptions?.()).toEqual(['Urgent', 'Low']);
    expect(writes).toEqual([]);
  });

  test('a field with no valid ID is malformed GitHub data', async () => {
    const { tracker, writes } = fake([field(['High'], { fullDatabaseId: 'x' })]);
    await expect(tracker.setPriority(key, 'high')).rejects.toThrow('malformed GitHub data');
    expect(writes).toEqual([]);
  });

  test('a refused write rejects', async () => {
    const { tracker } = fake([all], 'gh: Validation Failed (HTTP 422)');
    await expect(tracker.setPriority(key, 'high')).rejects.toMatchObject({ refused: true });
  });

  test('null deletes the value of this field only', async () => {
    const { tracker, writes } = fake([all]);
    expect(await tracker.setPriority(key, null)).toBeNull();
    expect(writes).toEqual([['DELETE', 'issues/7/issue-field-values/51650676']]);
  });

  test('a delete with no value set is a success, and each other failure rejects', async () => {
    expect(await fake([all], 'gh: Not Found (HTTP 404)').tracker.setPriority(key, null)).toBeNull();
    await expect(fake([all], 'gh: Forbidden (HTTP 403)').tracker.setPriority(key, null)).rejects.toMatchObject({
      refused: true,
    });
    await expect(fake([all], 'gh: Bad Gateway (HTTP 502)').tracker.setPriority(key, null)).rejects.toMatchObject({
      refused: false,
    });
  });
});

describe('the kept timelines of GitHub issues', () => {
  const start = Date.parse('2026-12-02T00:00:00Z');
  afterEach(() => {
    setSystemTime();
  });

  function fake() {
    const seen = { login: 'o', body: 'first', failure: false, queries: 0 };
    const client = {
      parsed: (_endpoint: string, parse: () => unknown) => parse(),
      login: async () => seen.login,
      graphql: async () => {
        seen.queries += 1;
        if (seen.failure) throw new GitHubError('graphql', '', '', 'GitHub read failed');
        return {};
      },
      connectionAt: () => ({
        nodes: [
          {
            __typename: 'IssueComment',
            databaseId: 1,
            createdAt: '2026-12-01T00:00:00Z',
            author: { login: 'o' },
            body: seen.body,
            authorAssociation: 'OWNER',
          },
        ],
        next: null,
      }),
      stderr: () => '',
    } as unknown as Client;
    const kept: KeptTimelines = new Map();
    const tracker = githubTracker(client);
    const read = async (at: number, fields: Record<string, unknown> = {}) => {
      setSystemTime(start + at);
      const issue = parseIssue(raw({ comments: 1, ...fields }));
      return (await tracker.timelines([issue], kept)).get(issue.key);
    };
    return { seen, kept, read, tracker };
  }

  test('an unchanged issue is read again only after 10 minutes', async () => {
    const { seen, read } = fake();
    const first = await read(0);
    seen.body = 'second';
    expect(await read(599_999)).toEqual(first);
    expect(seen.queries).toBe(1);
    expect(await read(600_000)).toMatchObject([{ body: 'second' }]);
  });

  test.each([
    ['update time', { updated_at: '2026-12-01T00:00:01Z' }],
    ['comment count', { comments: 2 }],
    ['repository', { html_url: 'https://github.com/o/other/issues/7' }],
  ])('a changed %s causes a read', async (_, fields) => {
    const { seen, read } = fake();
    await read(0);
    await read(1, fields);
    expect(seen.queries).toBe(2);
  });

  test('a changed login causes a read', async () => {
    const { seen, read } = fake();
    expect(await read(0)).toMatchObject([{ own: true }]);
    seen.login = 'p';
    expect(await read(1)).toMatchObject([{ own: false }]);
  });

  test('an issue that changed in the last minute is not kept', async () => {
    const { seen, kept, read } = fake();
    const recent = { updated_at: '2026-12-02T00:00:00Z' };
    await read(59_999, recent);
    expect(kept.size).toBe(0);
    await read(60_000, recent);
    await read(60_001, recent);
    expect(seen.queries).toBe(2);
  });

  test('the history of an issue with no comment is read and kept', async () => {
    const { seen, read } = fake();
    expect(await read(0, { comments: 0 })).toMatchObject([{ body: 'first' }]);
    expect(await read(1, { comments: 0 })).toMatchObject([{ body: 'first' }]);
    expect(seen.queries).toBe(1);
  });

  test('issues with no comment share a query', async () => {
    const { seen, tracker } = fake();
    const issues = Array.from({ length: 51 }, (_, i) =>
      parseIssue(
        raw({
          number: i + 1,
          comments: 0,
          html_url: `https://github.com/o/r/issues/${i + 1}`,
          url: `https://api.github.com/repos/o/r/issues/${i + 1}`,
        }),
      ),
    );
    await tracker.timelines(issues, new Map());
    expect(seen.queries).toBe(2);
  });

  test('a failed read keeps nothing, and an issue that leaves the list is dropped', async () => {
    const { seen, kept, read, tracker } = fake();
    seen.failure = true;
    await expect(read(0)).rejects.toThrow('GitHub read failed');
    expect(kept.size).toBe(0);
    seen.failure = false;
    expect(await read(1)).toMatchObject([{ body: 'first' }]);
    await tracker.timelines([], kept);
    expect(kept.size).toBe(0);
  });
});

describe('the removal of a label and of a blocker of a GitHub issue', () => {
  const key = parseKey('7') ?? (undefined as never);
  const blocker = parseKey('8') ?? (undefined as never);
  const url = 'https://github.com/owner/name';

  function fake(line: string) {
    const client = {
      parsed: (_endpoint: string, parse: () => unknown) => parse(),
      get: async (_endpoint: string, parse: (raw: unknown) => unknown) =>
        parse({ html_url: url, id: 1, full_name: 'owner/name' }),
      pages: async () => [
        { id: 5, html_url: `${url}/issues/8`, number: 8, state: 'open', title: 't', author_association: 'OWNER' },
      ],
      send: async (_method: string, endpoint: string) => {
        throw new GitHubError(endpoint, line, line, line);
      },
      stderr: () => '',
    } as unknown as Client;
    return githubTracker(client);
  }

  test.each([
    ['removeLabel', (line: string) => fake(line).removeLabel(key, 'defer')],
    ['removeBlocker', (line: string) => fake(line).removeBlocker(key, blocker)],
  ] as const)('%s takes a 404 as done, and rejects each other failure', async (_name, remove) => {
    expect(await remove('gh: Not Found (HTTP 404)')).toBeUndefined();
    await expect(remove('gh: Forbidden (HTTP 403)')).rejects.toMatchObject({ refused: true });
  });
});
