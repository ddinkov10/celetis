import type { Board } from '../types.ts';
import { capital } from './ui.ts';

export const terminalWord = (ok: boolean | null | undefined): 'Up' | 'Down' | 'Checking' =>
  ok === true ? 'Up' : ok === false ? 'Down' : 'Checking';

export const queueText = (board: Board) => {
  const count = board.queue?.record?.numbers.length ?? 0;
  return count === 0 ? 'Empty' : `${count} issue${count === 1 ? '' : 's'}`;
};

export const facts = (board: Board): [string, string][] => {
  const names = Object.entries(board.agents ?? {})
    .filter(([, state]) => state.available)
    .map(([host]) => board.registry[host as keyof Board['registry']].name);
  return [
    ['Auto mode', capital(board.daemon.auto)],
    ['Queue', queueText(board)],
    ['Agents', names.join(', ') || 'None'],
    ['Herdr', terminalWord(board.terminal.ok)],
  ];
};
