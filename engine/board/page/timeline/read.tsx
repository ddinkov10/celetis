import { type ReactNode, useRef } from 'react';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Timelines } from '../../types.ts';
import { failedRead, readingOf } from '../../view.ts';
import { WARNING } from '../board/parts.tsx';
import { useTimelines } from '../query.ts';
import { ViewBoundary } from '../ui/view-boundary.tsx';

export function TimelineRead({
  issue,
  isShown,
  children,
}: {
  issue: IssueKey | null;
  isShown: boolean;
  children(data: Timelines): ReactNode;
}) {
  const { data, error } = useTimelines(issue, isShown);
  const thing = issue === null ? 'timelines' : 'timeline';
  // A new read after a failed first read clears the error, and the warning must not flash away each poll.
  const cause = useRef<string | null>(null);
  if (error) cause.current = error.message;
  else if (data) cause.current = null;
  const failure = (text: string, hasData: boolean) => (
    <p className={WARNING} role="status">
      {failedRead(thing, text, hasData ? true : undefined)}
    </p>
  );
  if (!data)
    return cause.current === null ? (
      <p className="m-0 text-sm text-muted-foreground">{readingOf(thing)}</p>
    ) : (
      failure(cause.current, false)
    );
  return (
    <>
      {cause.current !== null && failure(cause.current, true)}
      <ViewBoundary snapshot={data} fallback={failure('the answer is not valid', false)}>
        {children(data)}
      </ViewBoundary>
    </>
  );
}
