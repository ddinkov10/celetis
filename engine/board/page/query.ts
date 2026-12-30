import { QueryClient, type QueryFunctionContext, useQuery } from '@tanstack/react-query';
import type { IssueKey } from '../../lib/tracker/key.ts';
import { boardWithoutIntent } from '../heading.ts';
import type { Board, IssueView, Timelines } from '../types.ts';
import { SERVER_DOWN } from './ui.ts';

export const queryClient = new QueryClient({
  defaultOptions: {
    // The board server is local, so a read also runs while the browser reports no network.
    queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false, networkMode: 'always' },
  },
});

export const boardKey = ['board'] as const;

export const readBoard = async ({ signal }: QueryFunctionContext<typeof boardKey>): Promise<Board> => {
  const isLocal = document.hidden && queryClient.getQueryData(boardKey) !== undefined;
  const response = await fetch(`/api/board${isLocal ? '?local=1' : ''}`, { signal });
  if (!response.ok) throw new Error(response.statusText);
  return boardWithoutIntent((await response.json()) as Board);
};

export const issueKey = (n: IssueKey, revision: string | null) => ['issue', n, revision] as const;

const readAnswer = async <T>(url: string, signal: AbortSignal): Promise<T> => {
  const response = await fetch(url, { signal }).catch((cause: unknown) => {
    throw signal.aborted ? cause : new Error(SERVER_DOWN);
  });
  if (!response.ok) {
    const answer = (await response.json().catch(() => null)) as { error?: unknown } | null;
    throw new Error(typeof answer?.error === 'string' ? answer.error : response.statusText, {
      cause: response.status,
    });
  }
  return (await response.json()) as T;
};

export const readIssue = ({
  queryKey: [, n],
  signal,
}: QueryFunctionContext<ReturnType<typeof issueKey>>): Promise<IssueView> =>
  readAnswer(`/api/issue?key=${encodeURIComponent(n)}`, signal);

export const useTimelines = (issue: IssueKey | null, isShown: boolean) =>
  useQuery({
    queryKey: ['timelines', issue],
    queryFn: ({ signal }) =>
      readAnswer<Timelines>(
        issue === null ? '/api/timelines' : `/api/timelines?issue=${encodeURIComponent(issue)}`,
        signal,
      ),
    enabled: isShown,
    refetchInterval: 5000,
  });

export const pollOptions = {
  queryKey: boardKey,
  queryFn: readBoard,
  refetchInterval: () => (document.hidden ? 15_000 : 5000),
  refetchIntervalInBackground: true,
};

export const viewOptions = { queryKey: boardKey, queryFn: readBoard, enabled: false };

export const useBoardView = () => {
  const { data, isError, isFetched } = useQuery(viewOptions);
  return { data, isDown: isError || (isFetched && !data) };
};
