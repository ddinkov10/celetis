import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readHistory } from '../../engine/lib/board-read/board-read.ts';

let common: string;

beforeEach(() => {
  common = mkdtempSync(join(tmpdir(), 'celetis-history-'));
});

afterEach(() => rmSync(common, { recursive: true, force: true }));

async function walk(landed: readonly number[]) {
  let pages = 0;
  const history = (index: number) => ({
    pageInfo: { hasNextPage: index < 200, endCursor: String(index) },
    nodes: Array.from({ length: 100 }, (_, i) => {
      const position = index * 100 + i + 1;
      return {
        oid: position.toString(16).padStart(40, '0'),
        url: 'https://github.com/o/r/commit/x',
        message: landed.includes(position) ? `feat: change (#${position})` : 'plain commit',
        committedDate: '2026-12-01T00:00:00Z',
      };
    }),
  });
  const graphql = async (query: string, variables?: Readonly<Record<string, string | number>>) => {
    const aliases = [...query.matchAll(/\b([cn])(\d+): (?:object|issueOrPullRequest)/g)];
    if (aliases.length > 0)
      return {
        repository: Object.fromEntries(
          aliases.map(([, kind, id]) => [
            `${kind}${id}`,
            kind === 'c'
              ? { associatedPullRequests: { pageInfo: { hasNextPage: false }, nodes: [] } }
              : {
                  __typename: 'Issue',
                  number: Number(id),
                  title: 'change',
                  url: 'https://github.com/o/r/issues/x',
                  createdAt: '2026-11-01T00:00:00Z',
                  authorAssociation: 'OWNER',
                  labels: { nodes: [] },
                },
          ]),
        ),
      };
    pages += 1;
    if (variables?.cursor !== undefined)
      return { repository: { object: { history: history(Number(variables.cursor) + 1) } } };
    return {
      repository: {
        nameWithOwner: 'o/r',
        url: 'https://github.com/o/r',
        defaultBranchRef: { name: 'main', target: { oid: 'a'.repeat(40), history: history(0) } },
      },
    };
  };
  const { entries } = await readHistory({ graphql }, common, null, []);
  return { pages, numbers: entries.map(({ number }) => String(number)) };
}

test('a trunk with no landing is read for 500 commits', async () => {
  expect(await walk([])).toEqual({ pages: 5, numbers: [] });
});

test('a landing after the 500th commit is not read', async () => {
  expect((await walk([450, 501])).numbers).toEqual(['450']);
});

test('the walk ends at 20 issues', async () => {
  const { pages, numbers } = await walk(Array.from({ length: 30 }, (_, i) => i + 1));
  expect(numbers).toHaveLength(20);
  expect(pages).toBe(1);
});
