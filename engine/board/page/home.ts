import type { Board } from '../types.ts';

export const queueText = (board: Board) => {
  const count = board.queue?.record?.numbers.length ?? 0;
  return count === 0 ? 'empty' : `${count} issue${count === 1 ? '' : 's'}`;
};

export const facts = (board: Board): [string, string][] => {
  const names = Object.entries(board.agents ?? {})
    .filter(([, state]) => state.available)
    .map(([host]) => board.registry[host as keyof Board['registry']].name);
  return [
    ['Auto mode', board.daemon.auto],
    ['Queue', queueText(board)],
    ['Agents', names.join(', ') || 'none'],
    ['Herdr', board.terminal.ok === null ? 'checking' : board.terminal.ok ? 'up' : 'down'],
  ];
};
