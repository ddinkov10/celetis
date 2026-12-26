import { describe, expect, test } from 'bun:test';
import type { IssueRow } from '../resolver/types.ts';
import type { IssueKey } from '../tracker/key.ts';
import { association, mergeRows, overlapped, readIssues, readTrunk } from './board-read.ts';

const key = (value: string) => value as IssueKey;
const sha = 'a'.repeat(40);
const pull = (body: string) => ({
  baseRepository: { nameWithOwner: 'o/r' },
  headRepository: { nameWithOwner: 'o/r' },
  baseRefName: 'main',
  headRefName: 'feat/8-change',
  body,
  mergedAt: '2026-12-15T00:00:00Z',
  mergeCommit: { oid: sha },
});

test.each([
  ['Closes #8', '8'],
  ['Refs #8', '8'],
  ['Refs #9', null],
  ['Fixes #8', null],
] as const)('a merged lane PR with the body %j gives %j', (body, issue) =>
  expect(association('main', 'o/r', sha, [pull(body)], 'feat: change')).toBe(issue === null ? null : key(issue)),
);

const row = (n: string, title = `issue ${n}`) =>
  ({ number: key(n), title, createdAt: '2026-12-01T00:00:00Z' }) as IssueRow;

test('a selected read drops a replaced previous row and keeps an unrelated one', () => {
  const merged = mergeRows([row('4', 'new 4')], [key('4'), key('3')], [row('3'), row('4'), row('7')]);
  expect(merged.map(({ number, title }) => [number, title])).toEqual([
    ['4', 'new 4'],
    ['7', 'issue 7'],
  ]);
});

const answer = (ref: unknown) => ({
  repository: {
    nameWithOwner: 'o/r',
    url: 'https://github.com/o/r',
    defaultBranchRef: ref,
  },
});
const tip = {
  name: 'celetis-trial',
  target: { oid: sha, history: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] } },
};
const fake = (ref: unknown) => {
  const sent: { query: string; variables: unknown }[] = [];
  return {
    sent,
    graphql: async (query: string, variables?: Readonly<Record<string, string | number>>) => {
      sent.push({ query, variables });
      return answer(ref);
    },
  };
};

test('with no trunk field the trunk read asks for the default branch', async () => {
  const gh = fake({ ...tip, name: 'main' });
  expect((await readTrunk(gh, 'history', null)).trunk).toBe('main');
  expect(gh.sent).toHaveLength(1);
  expect(gh.sent[0]?.query).toContain('defaultBranchRef { name');
  expect(gh.sent[0]?.query).not.toContain('qualifiedName');
  expect(gh.sent[0]?.variables).toBeUndefined();
});

test('a trunk field reads that branch through a variable', async () => {
  const gh = fake(tip);
  const read = await readTrunk(gh, 'history', 'celetis-trial');
  expect(read.trunk).toBe('celetis-trial');
  expect(read.head).toBe(sha);
  expect(gh.sent[0]?.query).toContain('ref(qualifiedName: $trunk)');
  expect(gh.sent[0]?.query).toContain('$trunk: String!');
  expect(gh.sent[0]?.query).not.toContain('celetis-trial');
  expect(gh.sent[0]?.variables).toEqual({ trunk: 'refs/heads/celetis-trial' });
});

test('a trunk field that GitHub does not have fails as a missing default branch does', async () => {
  await expect(readTrunk(fake(null), 'history', null)).rejects.toThrow('malformed GitHub history');
  await expect(readTrunk(fake(null), 'history', 'celetis-trial')).rejects.toThrow('malformed GitHub history');
});

const landedIssue = (labels: readonly string[]) => ({
  repository: {
    n8: {
      __typename: 'Issue',
      number: 8,
      title: 'change',
      url: 'https://github.com/o/r/issues/8',
      createdAt: '2026-12-01T00:00:00Z',
      authorAssociation: 'OWNER',
      labels: { nodes: labels.map((name) => ({ name })) },
    },
  },
});
const readLanded = async (labels: readonly string[]) => {
  const sent: string[] = [];
  const issues = new Map();
  const cache = { commits: new Map(), issues: new Map(), fresh: [], waiting: new Map() };
  await readIssues(
    {
      graphql: async (query: string) => {
        sent.push(query);
        return landedIssue(labels);
      },
    },
    [key('8')],
    issues,
    cache,
    ['authorization', 'profile'],
  );
  return { sent, landed: issues.get(key('8')), fresh: cache.fresh };
};

test('a landed issue keeps the domains of the list, whatever the case of the label', async () => {
  const { landed } = await readLanded(['Domain:Profile', 'domain:legacy', 'bug']);
  expect(landed.domains).toEqual(['profile']);
});

test('a landed issue with no domain label has no domains', async () => {
  expect((await readLanded(['bug'])).landed.domains).toEqual([]);
});

test('the domains cost no extra call and enter no cache line', async () => {
  const { sent, fresh } = await readLanded(['domain:profile']);
  expect(sent).toHaveLength(1);
  expect(JSON.stringify(fresh)).not.toContain('profile');
  expect(JSON.stringify(fresh)).not.toContain('domain');
});

test('a number with a null answer is no issue and gets no cache line', async () => {
  const issues = new Map();
  const cache = { commits: new Map(), issues: new Map(), fresh: [], waiting: new Map() };
  const repository = { ...landedIssue([]).repository, n9: null };
  const graphql: Parameters<typeof readIssues>[0]['graphql'] = async (_query, _variables, options) => {
    if (!options?.missingAsNull) throw new Error('GitHub read failed');
    return { repository };
  };
  await readIssues({ graphql }, [key('8'), key('9')], issues, cache, []);
  expect(issues.get(key('9'))).toBeNull();
  expect(issues.get(key('8'))?.title).toBe('change');
  expect(cache.issues.has(key('9'))).toBe(false);
  expect(cache.fresh).not.toContainEqual(expect.objectContaining({ issue: '9' }));
});

describe('two overlapped reads', () => {
  const quiet = new AbortController().signal;

  test('the second read starts at the mark of the first one, and before its end', async () => {
    const order: string[] = [];
    let start = () => {};
    const started = new Promise<void>((resolve) => {
      start = resolve;
    });
    const read = overlapped(
      async (begin) => {
        await Promise.resolve();
        order.push('list');
        begin();
        await started;
        order.push('timelines');
        return 'rows';
      },
      async () => {
        order.push('history');
        start();
        return 'history';
      },
      quiet,
    );
    expect(await read).toEqual(['rows', 'history']);
    expect(order).toEqual(['list', 'history', 'timelines']);
  });

  test('a failure before the mark starts no second read', async () => {
    let calls = 0;
    const read = overlapped(
      () => Promise.reject(new Error('no list')),
      async () => {
        calls += 1;
      },
      quiet,
    );
    await expect(read).rejects.toThrow('no list');
    expect(calls).toBe(0);
  });

  test('a failure of the first read is the error and stops the second one', async () => {
    let stopped = false;
    const read = overlapped(
      async (begin) => {
        begin();
        throw new Error('no rows');
      },
      (signal) =>
        new Promise((_, reject) => {
          signal.addEventListener('abort', () => {
            stopped = true;
            reject(new Error('aborted'));
          });
        }),
      quiet,
    );
    await expect(read).rejects.toThrow('no rows');
    expect(stopped).toBe(true);
  });

  test('an early failure of the second read waits for the first one', async () => {
    let ended = false;
    const read = overlapped(
      async (begin) => {
        begin();
        await Bun.sleep(1);
        ended = true;
      },
      () => Promise.reject(new Error('no history')),
      quiet,
    );
    await expect(read).rejects.toThrow('no history');
    expect(ended).toBe(true);
  });
});
