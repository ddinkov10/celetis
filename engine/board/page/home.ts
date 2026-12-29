import type { QueueView } from '../../lib/queue/types.ts';
import type { Board } from '../types.ts';
import { capital } from './ui.ts';

export const terminalWord = (ok: boolean | null | undefined): 'Up' | 'Down' | 'Not read yet' =>
  ok === true ? 'Up' : ok === false ? 'Down' : 'Not read yet';

export const queueSize = (view: QueueView | null | undefined) =>
  view?.record?.numbers.length ?? (view && !view.error ? 0 : null);

export const queueText = (count: number | null) => {
  if (count === null) return 'Not read yet';
  return count === 0 ? 'Empty' : `${count} issue${count === 1 ? '' : 's'}`;
};

export const facts = (board: Board): [string, string][] => {
  const names = Object.entries(board.agents ?? {})
    .filter(([, state]) => state.available)
    .map(([host]) => board.registry[host as keyof Board['registry']].name);
  return [
    ['Auto mode', capital(board.daemon.auto)],
    ['Queue', queueText(queueSize(board.queue))],
    ['Agents', names.join(', ') || 'None'],
    ['Herdr', terminalWord(board.terminal.ok)],
  ];
};
