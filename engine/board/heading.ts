import type { Board, Card } from './types.ts';

const HEADING = /^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t\r]*$/;
const SPEC = /^Spec: \d{4}-\d{2}-\d{2}[ \t\r]*$/;

const isBlank = (line: string) => line.trim() === '';

export const withoutIntent = (title: string): string => title.replace(/^Intent: +(?=\S)/, '');

const titled = <Item extends Readonly<{ title: string }>>(item: Item): Item => ({
  ...item,
  title: withoutIntent(item.title),
});

const cardWithoutIntent = (card: Card): Card => ({
  ...titled(card),
  epic: card.epic && titled(card.epic),
  rowHold: card.rowHold && {
    ...card.rowHold,
    open: card.rowHold.open.map(titled),
    closed: card.rowHold.closed.map(titled),
  },
});

export const boardWithoutIntent = (board: Board): Board => ({
  ...board,
  columns: Object.fromEntries(
    Object.entries(board.columns).map(([column, cards]) => [column, cards.map(cardWithoutIntent)]),
  ) as Board['columns'],
  history: board.history && { ...board.history, entries: board.history.entries.map(titled) },
});

export function bodyWithoutTitle(body: string, title: string): string {
  const names = [title, withoutIntent(title)];
  const lines = body.split('\n');
  let at = lines.findIndex((line) => !isBlank(line));
  if (at >= 0 && SPEC.test(lines[at] ?? '')) {
    at = lines.findIndex((line, index) => index > at && !isBlank(line));
  }
  if (at < 0) return body;
  const heading = HEADING.exec(lines[at] ?? '');
  if (!heading || !names.includes(heading[1] ?? '')) return body;
  let end = at + 1;
  while (end < lines.length && isBlank(lines[end] ?? '')) end++;
  return [...lines.slice(0, at), ...lines.slice(end)].join('\n');
}
