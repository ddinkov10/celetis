import type { QueueEntry } from '../lib/queue/types.ts';
import type { Next } from '../lib/resolver/lines.ts';
import type { IssueKey } from '../lib/tracker/key.ts';
import type { Board } from './types.ts';

export type Explained = Readonly<{ does: string; line: string; after: string | null }>;

const explained = (does: string, line: string, after: string | null = null): Explained => ({
  does: `${does} Run it in a terminal, in the main checkout:`,
  line,
  after,
});

export function commandHost(board: Pick<Board, 'next' | 'picker' | 'registry'>): string {
  if (board.next?.kind === 'start') return board.next.host;
  return board.picker?.order.order[0] ?? (Object.keys(board.registry)[0] as string);
}

export function landCommand(host: string, number: IssueKey, purpose: 'trunk' | 'new state'): Explained {
  return explained(
    purpose === 'trunk'
      ? 'This command puts the change on the trunk.'
      : 'This command holds the current content of the branch instead, and its card then has Land.',
    `celetis --agent ${host} land ${number} 'your subject'`,
    'Replace your subject with the subject line of the commit.',
  );
}

export function diffCommand(head: string, tip: string): Explained {
  return explained('This command shows what changed on the branch.', `git diff ${head}..${tip}`);
}

export function daemonCommand(kind: 'start' | 'auto on' | 'auto off'): Explained {
  if (kind === 'start') return explained('This command starts the daemon.', 'celetis daemon start');
  return explained(`This command turns auto mode ${kind === 'auto on' ? 'on' : 'off'}.`, `celetis daemon ${kind}`);
}

export function queueNote(entry: Pick<QueueEntry, 'current' | 'act'>, next: Next | null | undefined): string | null {
  if (next?.kind === 'stop' && next.reason === 'deferred')
    return 'You deferred this issue. Press Bring back on its card.';
  if (next?.kind === 'stop' && next.reason === 'land-by-hand')
    return 'Its change waits for a landing by hand. Open its details on the board for the command.';
  if (entry.current !== null) return entry.act;
  if (next?.kind === 'run') return 'The stop of this issue is over. Use Try again.';
  if (next?.kind === 'stop' && (next.reason === 'finished' || next.reason === 'wontfix'))
    return 'Fix the cause, then use Try again.';
  return null;
}
