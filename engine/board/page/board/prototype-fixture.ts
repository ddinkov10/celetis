// PROTOTYPE #576: example failed cards for the brief. Throwaway.
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Board, Card } from '../../types.ts';

export const LIVE = '562';
const at = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const since = [at(14), at(52), at(180)] as const;
const retryAt = Date.now() + 9 * 60_000;

const failed = (number: string, title: string, step: string, when: string, failure: Card['failure']): Card => ({
  sessionId: null,
  number: number as IssueKey,
  title,
  url: `https://github.com/ddinkov10/celetis/issues/${number}`,
  domains: [],
  type: 'feature',
  agent: 'claude',
  step,
  gate: 'me',
  state: 'failed',
  since: when,
  createdAt: when,
  comments: 0,
  act: null,
  reason: null,
  urgent: false,
  assist: false,
  epicWait: null,
  run: true,
  resume: false,
  go: false,
  aside: true,
  epic: null,
  pr: null,
  rowHold: null,
  failure,
});

export const withFailedCards = (board: Board): Board => ({
  ...board,
  columns: {
    ...board.columns,
    needs: [
      failed(
        LIVE,
        'Intent: One command argument runs the project unattended once, on demand',
        'implement',
        since[0],
        {
          cause: 'unknown',
          label: 'Unknown',
          detail: 'exit status unknown: ◯ celetis:worker Implement task 3 of 7: the one-shot run of a project  2m 41s · ↓ 48.1k tokens',
          fix: null,
          retry: null,
          actions: ['resume', 'fresh'],
        },
      ),
      failed('545', 'Intent: The board shows one form for each part that two screens share', 'verify', since[1], {
        cause: 'provider-fault',
        label: 'Provider fault',
        detail: 'API Error: 529 Overloaded. This is a server-side issue, usually temporary. Try again in a moment.',
        fix: null,
        retry: { index: 1, at: retryAt },
        actions: [],
      }),
      failed('505', 'Intent: Split engine/setup.ts into focused files', 'plan', since[2], {
        cause: 'broken-session',
        label: 'Broken session',
        detail: 'No conversation found with session ID 4b0f6c1e-93d5-4a43-8a0e-6d1c2f5b7e90',
        fix: 'Start the step again in a new session.',
        retry: null,
        actions: ['fresh'],
      }),
      ...board.columns.needs,
    ],
  },
});
