import { QueryClient, type QueryFunctionContext } from '@tanstack/react-query';
import type { IssueKey } from '../../lib/tracker/key.ts';
import type { Board, Card, IssueView } from '../types.ts';

export const queryClient = new QueryClient({
  defaultOptions: {
    // The board server is local, so a read also runs while the browser reports no network.
    queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false, networkMode: 'always' },
  },
});

export const boardKey = ['board'] as const;


const prototypeVariant = () => {
  const v = new URLSearchParams(location.search).get('v');
  return v === '0' ? 0 : 1;
};

// PROTOTYPE #515: an open epic whose children are all closed, which the trunk shows nowhere.
const prototypeEpic = (board: Board): Board => {
  if (prototypeVariant() === 0) return board;
  const card: Card = {
    sessionId: null,
    number: '11' as IssueKey,
    title: 'The lane flow runs with no issue tracker',
    url: 'https://github.com/ddinkov10/celetis/issues/11',
    type: null,
    agent: null,
    step: null,
    gate: null,
    state: 'blocked',
    since: '2026-11-27T18:23:22.920Z',
    createdAt: '2026-10-18T09:12:00Z',
    comments: 6,
    act: null,
    reason: 'waits for its acceptance',
    urgent: false,
    assist: false,
    run: false,
    resume: false,
    go: false,
    aside: false,
    epic: null,
    pr: null,
    rowHold: null,
  };
  return { ...board, columns: { ...board.columns, needs: [card, ...board.columns.needs] } };
};

export const readBoard = async ({ signal }: QueryFunctionContext<typeof boardKey>): Promise<Board> => {
  const isLocal = document.hidden && queryClient.getQueryData(boardKey) !== undefined;
  const response = await fetch(`/api/board${isLocal ? '?local=1' : ''}`, { signal });
  if (!response.ok) throw new Error(response.statusText);
  return prototypeEpic((await response.json()) as Board);
};

export const issueKey = (n: IssueKey, revision: string | null) => ['issue', n, revision] as const;

export const readIssue = async ({
  queryKey: [, n],
  signal,
}: QueryFunctionContext<ReturnType<typeof issueKey>>): Promise<IssueView> => {
  const response = await fetch(`/api/issue?key=${encodeURIComponent(n)}`, { signal });
  if (!response.ok) {
    const answer = (await response.json().catch(() => null)) as { error?: unknown } | null;
    throw new Error(typeof answer?.error === 'string' ? answer.error : response.statusText, {
      cause: response.status,
    });
  }
  return (await response.json()) as IssueView;
};

export const pollOptions = {
  queryKey: boardKey,
  queryFn: readBoard,
  refetchInterval: () => (document.hidden ? 15_000 : 5000),
  refetchIntervalInBackground: true,
};

export const viewOptions = { queryKey: boardKey, queryFn: readBoard, enabled: false };
