import type { Host, Registry } from '../lib/host/names.ts';
import { grammar } from '../lib/tracker/grammar.ts';
import { compareKeys, type IssueKey, isKey, parseHandle } from '../lib/tracker/key.ts';
import type { Level, RowSource, StartPair } from '../lib/workflow/effort.ts';
import type { Gate } from '../lib/workflow/workflow.ts';
import type { Board, Card, Column, CoordinatorView, Diff, Flow, HoldBlocker, ParentEpic, Pull } from './types.ts';
export const COLUMNS: { key: Column; name: string; note: string; empty: [string, string?] }[] = [
  {
    key: 'needs',
    name: 'Needs you',
    note: 'Answer, unblock, or run the next step',
    empty: ['No issue needs you'],
  },
  {
    key: 'running',
    name: 'Running',
    note: 'Agents at work',
    empty: ['No agent runs', 'Run starts the next step of an issue.'],
  },
  {
    key: 'idle',
    name: 'Idle',
    note: 'Next steps not started yet',
    empty: ['No issue waits', 'Open issues show here until their first step runs.'],
  },
];

export const GROUPS = [
  { key: 'answer', label: 'Waits for your answer', short: 'waiting', states: ['waits'] },
  { key: 'stuck', label: 'Stuck', short: 'stuck', states: ['failed', 'no-progress', 'dirty-tree'] },
  {
    key: 'input',
    label: 'Your input on the issue',
    short: 'need your input on the issue',
    states: ['blocked'],
  },
  { key: 'paused', label: 'Paused by usage limits', short: 'paused', states: ['quota-wait'] },
  { key: 'held', label: 'Held for landing', short: 'held', states: ['held'] },
  { key: 'ready', label: 'Ready to run', short: 'ready to run', states: null },
];

export const STATES: Record<string, string> = {
  works: 'works',
  held: 'held',
  waits: 'waits for you',
  starts: 'Starting',
  'checks-step': 'checks step',
  'dirty-tree': 'dirty tree',
  'no-progress': 'no progress',
  failed: 'failed',
  'quota-wait': 'waits for a usage limit',
  'slot-wait': 'waits for a free slot',
  'set-aside': 'set aside',
  stopping: 'stopping',
};

const WAITS: Record<string, string> = { dialog: 'waits for your answer', turn: 'turn ended' };

export const gateOf = (
  flow: Partial<Flow> | null | undefined,
  lane: string | null,
  step: string | null,
): Gate | null =>
  step === null ? null : (flow?.gates?.[lane === null || step === 'triage' ? 'triage' : lane]?.[step] ?? null);

export const sourceText = (source: RowSource, by: string | null): string =>
  source === 'decided' ? `decided by ${by}` : source === 'pinned' ? 'pinned by the config' : 'default';

export const modelSource = (pair: StartPair<RowSource>) => sourceText(pair.source.model, pair.decision?.by ?? null);

export const levelSource = (pair: StartPair<RowSource>) => sourceText(pair.source.level, pair.decision?.by ?? null);

export const startTitle = (step: string | null, pair: StartPair<RowSource>, level: Level = pair.level) =>
  `Start the ${step} step on ${pair.model} at ${level}, ${level === pair.level ? levelSource(pair) : 'this start only'}`;

export const runTitle = (
  step: string | null,
  flow: Partial<Flow> | null | undefined,
  effort?: StartPair<RowSource> | null,
) => {
  const hint = flow?.steps?.[step as string]?.hint;
  const start = effort
    ? `Start the ${step} step on ${effort.model} (${modelSource(effort)}) at ${effort.level} (${levelSource(effort)})`
    : `Start the ${step} step`;
  return `${start}${hint ? `. ${hint}` : ''} (Enter)`;
};

export const cleanCause = (cause: unknown) => {
  const line =
    String(cause ?? '')
      .split('\n')
      .map((part) => part.trim())
      .find(Boolean) ?? '';
  return line.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 200);
};

export const groupNeeds = (cards: Card[]) => {
  const left = new Set(cards);
  return GROUPS.map((group) => {
    const members = cards.filter(
      (card) => left.has(card) && (group.states === null || group.states.includes(card.state as string)),
    );
    for (const card of members) left.delete(card);
    return { ...group, cards: members };
  }).filter((group) => group.cards.length > 0);
};

export type EpicItem = { kind: 'card'; card: Card } | { kind: 'group'; epic: ParentEpic; cards: Card[] };

export const groupEpics = (cards: Card[], canGroup: (card: Card) => boolean): EpicItem[] => {
  const groups = new Map<IssueKey, Extract<EpicItem, { kind: 'group' }>>();
  const items: EpicItem[] = [];
  for (const card of cards) {
    if (!card.epic || !canGroup(card)) {
      items.push({ kind: 'card', card });
      continue;
    }
    const known = groups.get(card.epic.number);
    if (known) {
      known.cards.push(card);
      continue;
    }
    const group = { kind: 'group' as const, epic: card.epic, cards: [card] };
    groups.set(card.epic.number, group);
    items.push(group);
  }
  return items;
};

export type WaitGroup = Readonly<{ key: string; blockers: readonly HoldBlocker[]; cards: Card[] }>;

const firstRef = (group: WaitGroup) => group.blockers[0]?.ref ?? null;

const compareRefs = (a: string | null, b: string | null) => {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  const x = parseHandle(a);
  const y = parseHandle(b);
  if (x !== null && y !== null) return compareKeys(x, y);
  if (x !== null) return -1;
  if (y !== null) return 1;
  return a < b ? -1 : 1;
};

export const waitGroups = (cards: readonly Card[]): WaitGroup[] => {
  const groups = new Map<string, WaitGroup>();
  for (const card of cards) {
    if (card.rowHold?.place !== 'waiting') continue;
    const known = groups.get(card.rowHold.group);
    if (known) known.cards.push(card);
    else groups.set(card.rowHold.group, { key: card.rowHold.group, blockers: card.rowHold.open, cards: [card] });
  }
  return [...groups.values()].sort((a, b) => compareRefs(firstRef(a), firstRef(b)));
};

export const parseOpenEpics = (value: string): Set<IssueKey> => {
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed) && parsed.every(isKey)) return new Set(parsed);
  } catch {}
  return new Set();
};

export const laneTrack = (card: Pick<Card, 'type' | 'step'>, flow: Partial<Flow> | null | undefined) => {
  const steps = card.type && flow?.lanes?.[card.type];
  const at = steps ? steps.indexOf(card.step as string) : -1;
  if (at < 0) return null;
  return (steps as string[]).map((name, index) => ({
    name,
    state: index < at ? 'done' : index === at ? 'now' : 'next',
  }));
};

export const knownAgent = (registry: Registry, agent: string | null): agent is Host =>
  agent !== null && Object.hasOwn(registry, agent);

export const agentOf = (card: Pick<Card, 'agent'>, registry: Registry) => {
  if (!card.agent) return null;
  const name = knownAgent(registry, card.agent) ? registry[card.agent].name : card.agent;
  return { name, letter: (card.agent[0] as string).toUpperCase() };
};

export const isDeferred = (card: Pick<Card, 'state' | 'rowHold'>): boolean =>
  card.state === 'blocked' && card.rowHold?.group === 'deferred';

export const stateLabel = (card: Card) => {
  if (card.state === 'waits' && WAITS[card.waitFor as string]) return WAITS[card.waitFor as string];
  if (card.state === 'blocked') return card.reason;
  return STATES[card.state as string] ?? card.state;
};

export const LIVE: ReadonlySet<string> = new Set(['works', 'waits']);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (value: number) => String(value).padStart(2, '0');

export const clock = (iso: string, withDate = false) => {
  const date = new Date(iso);
  const time = `${two(date.getHours())}:${two(date.getMinutes())}`;
  return withDate ? `${MONTHS[date.getMonth()]} ${date.getDate()} ${time}` : time;
};

export const age = (iso: string, now: number, isFine = false) => {
  const seconds = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (Number.isNaN(seconds)) return '';
  if (minutes < 1) return `${seconds}s`;
  if (hours < 1) return isFine ? `${minutes}m ${String(seconds % 60).padStart(2, '0')}s` : `${minutes}m`;
  if (hours < 24) return isFine ? `${hours}h ${String(minutes % 60).padStart(2, '0')}m` : `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
};

export const keyOf = (card: Pick<Card, 'number' | 'sessionId'>) =>
  `k-${String(card.number ?? card.sessionId).replace(/[^\w-]/g, '-')}`;

export const pageTitle = (repo: string, needs: number) => `${needs > 0 ? `(${needs}) ` : ''}${repo} · Agent board`;

export const parseSeenTurn = (value: string | null): number | null =>
  value !== null && /^(0|[1-9][0-9]*)$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : null;

export type SeenTurn = (terminal: string) => number | null;

export const isYourTurn = (card: Card, seen: SeenTurn) =>
  card.number === null &&
  card.state === 'waits' &&
  card.waitFor === 'turn' &&
  card.sessionId !== null &&
  typeof card.turn === 'number' &&
  seen(card.sessionId) !== card.turn;

export const turnLine = (card: Card) =>
  card.title ? `Human session "${card.title}": your turn` : 'A human session: your turn';

// The chip, title, tab icon, and notifications count this list: a human session in a dialog or at an unseen ended turn too,
// and an issue that the Inbox counts. The Needs you column counts only columns.needs (#142).
export const needsYou = (
  { columns, coordinator }: Pick<Board, 'columns' | 'coordinator'>,
  seen: SeenTurn,
  isCounted: (number: IssueKey) => boolean,
): (Card | CoordinatorView)[] => [
  ...(coordinator.state === 'dialog' ? [coordinator] : []),
  ...columns.human.filter((card) => card.waitFor === 'dialog' || isYourTurn(card, seen)),
  ...columns.needs.filter((card) => card.number === null || isCounted(card.number)),
];

export const isCard = (entry: Card | CoordinatorView): entry is Card => !('actions' in entry);

export const tone = (
  board: Pick<Board, 'columns' | 'coordinator'>,
  seen: SeenTurn,
  isCounted: (number: IssueKey) => boolean,
) => {
  if (needsYou(board, seen, isCounted).length > 0) return 'needs';
  return board.columns.running.some((card) => card.state === 'works') ? 'works' : 'calm';
};

export const LOGO_PATH = 'M.5 8.25V3.5L6.5 0H13L16 4H8Z M.5 10.5 5.5 7.6V10.5L8.25 12H16L13 16H6.5L.5 12.5Z';

export const favicon = (
  badge: string,
  colors: Readonly<{ tile: string; mark: string; needs: string; works: string }>,
) => {
  const fill = badge === 'needs' || badge === 'works' ? colors[badge] : null;
  const dot = fill ? `<circle cx="24" cy="16" r="4" fill="${fill}"/>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${colors.tile}"/><path d="${LOGO_PATH}" transform="translate(6 6) scale(1.25)" fill="${colors.mark}"/>${dot}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const who = (card: Card) =>
  card.number === null ? (card.title ? `Human session "${card.title}"` : 'A human session') : `#${card.number}`;

export const clockAt = (at: number) => clock(new Date(at).toISOString());
export const retryLead = ({ index }: { index: 1 | 2 }) => `Automatic retry ${index} of 2 at `;

const failureText = ({ failure }: Card) => (failure ? `failed: ${failure.label}` : 'failed');

const NOTICES: Record<string, (card: Card) => string | null> = {
  waits: (card) => (card.waitFor === 'turn' ? 'ended its turn' : 'waits for your answer'),
  'no-progress': () => 'made no progress',
  failed: failureText,
  'dirty-tree': () => 'has a dirty worktree',
  blocked: (card) => card.reason,
  held: () => 'is held for landing',
  'quota-wait': () => 'waits for a usage limit',
};

export const notice = (card: Card) => ({
  title: `${who(card)} ${(NOTICES[card.state as string] ?? (() => `is ready to run ${card.step}`))(card)}`,
  body: card.title || '',
});

export const arrival = (card: Card) => {
  const { title } = notice(card);
  const retry = card.failure?.retry;
  return retry ? `${title}. ${retryLead(retry)}${clockAt(retry.at)}` : title;
};

export const tail = (groups: { count: number; short: string }[]) => {
  const parts = groups.filter((group) => group.count > 0).map((group) => `${group.count} ${group.short}`);
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  return total > 0 ? `${total} more below: ${parts.join(', ')}` : '';
};

export const diffText = (diff: Diff | null | undefined) => (diff ? `+${diff.added} −${diff.removed}` : '');

export const failedRead = (thing: string, cause: string, last?: true | string) =>
  `Cannot read the ${thing}: ${cause.replace(/\.$/, '')}${last ? `. This is the last good read${last === true ? '' : `, from ${last}`}.` : ''}`;

export const readingOf = (thing: string) => `Reading the ${thing}`;

export const shortPath = (path: string) =>
  path.includes('/.claude/worktrees/') ? path.slice(path.indexOf('.claude/worktrees/')) : path;

const CHECKS: Record<string, string> = { pass: 'CI passed', fail: 'CI failed', pending: 'CI running' };
const REVIEWS: Record<string, string> = {
  approved: 'Approved',
  changes: 'Changes requested',
  required: 'Review required',
};

export const prFacts = (pr: Pull | null | undefined): { kind: string; text: string; url?: string | null }[] =>
  pr
    ? [
        { kind: 'pr', text: `${pr.draft ? 'Draft ' : ''}PR #${pr.number}`, url: pr.url },
        ...(CHECKS[pr.checks as string]
          ? [{ kind: `checks-${pr.checks}`, text: CHECKS[pr.checks as string] as string }]
          : []),
        ...(REVIEWS[pr.review as string]
          ? [{ kind: `review-${pr.review}`, text: REVIEWS[pr.review as string] as string }]
          : []),
      ]
    : [];

export const pipeline = (cards: Card[], flow: Partial<Flow> | null | undefined) => {
  const stages = (flow?.stages ?? []).map((stage, index) => ({
    ...stage,
    key: index,
    cards: cards.filter((card) => stage.steps.includes(card.step as string)),
  }));
  const placed = new Set(stages.flatMap((stage) => stage.cards));
  return { stages, hold: cards.filter((card) => !placed.has(card)) };
};

export type SearchItem = {
  group: string;
  number: IssueKey | null;
  label: string;
  context?: string;
  isGoTo?: boolean;
  isAlternate?: boolean;
};

export const exactNumber = (query: string) =>
  new RegExp(`^#?(${grammar().query})$`).exec(query.trim().toLowerCase())?.[1] as IssueKey | undefined;

const wordRows = <T extends SearchItem>(items: T[], text: string): T[] => {
  const isMain = (item: T) => !item.isGoTo && !item.isAlternate;
  const words = text.split(/\s+/);
  const rowOf = (item: T) => `${item.group}\0${item.number}`;
  const mains = new Map<string, T>();
  for (const item of items) if (isMain(item) && !mains.has(rowOf(item))) mains.set(rowOf(item), item);
  return items.filter((item) => {
    if (item.isGoTo || !words.every((word) => `${item.label} ${item.context ?? ''}`.toLowerCase().includes(word)))
      return false;
    if (!item.isAlternate) return true;
    const label = item.label.toLowerCase();
    const main = mains.get(rowOf(item))?.label.toLowerCase() ?? '';
    return words.some((word) => label.includes(word) && !main.includes(word));
  });
};

export const filterItems = <T extends SearchItem>(items: T[], query: string): T[] => {
  const text = query.trim().toLowerCase();
  const isMain = (item: T) => !item.isGoTo && !item.isAlternate;
  if (text === '') return items.filter(isMain);
  const number = exactNumber(text);
  if (number) {
    const exact = items.filter((item) => item.number === number);
    const others = items.filter((item) => item.number?.startsWith(number) && item.number !== number);
    const onlyRow = ({ number: key }: T) =>
      others.find((item) => item.number === key && item.isGoTo) ??
      others.find((item) => item.number === key && isMain(item));
    const keyRows = [
      ...exact.filter((item) => item.isGoTo),
      ...exact.filter((item) => !item.isGoTo),
      ...items.filter((item) => item.number === null && item.context === text),
      ...others.filter((item) => item === onlyRow(item)),
    ];
    if (text.includes('#') || !/[a-z]/.test(text)) return keyRows;
    const shown = new Set(keyRows);
    return [...keyRows, ...wordRows(items, text).filter((item) => !shown.has(item))];
  }
  return wordRows(items, text);
};
