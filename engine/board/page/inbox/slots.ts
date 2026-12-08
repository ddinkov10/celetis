import type { Board, Card } from '../../types.ts';

export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const agentSessions = (board: Board): Card[] =>
  board.columns.running.filter((card) => card.sessionId !== null && card.number !== null);

export const waitingSteps = (board: Board): number =>
  board.columns.needs.filter((card) => card.number !== null && card.step !== null && card.state === 'waits').length;

const countText = ({ working, max }: Board['slots']) =>
  max === null ? `${working} work` : `${working} of ${max} work`;

const keyOf = (board: Board) => {
  const { working, max, error, line } = board.slots;
  return `${working}|${max}|${error}|${waitingSteps(board)}|${line.length}`;
};

let drawn: string | null = null;

export const slotNotice = (board: Board): string | null => {
  const key = keyOf(board);
  const was = drawn;
  drawn = key;
  if (was === null || was === key) return null;
  const waiting = waitingSteps(board);
  const { error, line } = board.slots;
  return [
    error ? `${error}.` : '',
    `${countText(board.slots)}.`,
    waiting > 0 ? `${waiting} ${plural(waiting, 'session waits', 'sessions wait')} for you.` : '',
    line.length > 0 ? `${line.length} ${plural(line.length, 'start waits', 'starts wait')} for a free slot.` : '',
  ]
    .filter(Boolean)
    .join(' ');
};
