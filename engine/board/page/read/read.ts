import { QueryObserver, type QueryObserverResult } from '@tanstack/react-query';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Board, Card, Columns } from '../../types.ts';
import {
  arrival,
  favicon,
  isCard,
  isYourTurn,
  keyOf,
  needsYou,
  notice,
  pageTitle,
  tone,
  turnLine,
} from '../../view.ts';
import { agentStore } from '../agents/state.ts';
import { showHints } from '../board/keys.ts';
import { sourceOf } from '../board/panel.tsx';
import {
  closeDetails,
  focusNeed,
  focusPanel,
  openDetails,
  openFragment,
  screen,
  setArea,
  setTab,
  showCoordinator,
} from '../board/state.ts';
import { coordinator } from '../coordinator/coordinator.ts';
import { type Change, isCounted } from '../inbox/inbox.ts';
import { slotNotice } from '../inbox/slots.ts';
import { inboxStore } from '../inbox/store.ts';
import { drawIntake, openIntake } from '../intake/intake.ts';
import { agentOrder } from '../palette/items.ts';
import { boardKey, pollOptions, queryClient } from '../query.ts';
import { queueStore } from '../queue/state.ts';
import type { Shell } from '../shell.ts';
import { shellStore } from '../store.ts';
import { announce } from '../ui.ts';
import { isReconnecting, updateStore } from '../update/state.ts';

const shell = (): Shell => shellStore.get().shell;
const settings = () => shellStore.get().settings;
let needsKeys: Set<string> | null = null;
let starting: Map<IssueKey, string | null> | null = null;
let startupWarnings = new Map<IssueKey, string>();
let coordinatorLine: string | null = null;
let failureLines: Map<string, string> | null = null;
const { seenTurn } = screen;

const faviconColors = () => {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return { tile: token('--card'), mark: token('--fg'), needs: token('--needs'), works: token('--working') };
};

const drawFavicon = () => {
  const board = screen.board();
  if (board)
    (document.getElementById('favicon') as HTMLLinkElement).href = favicon(
      tone(board, seenTurn, inboxStore.isCounted),
      faviconColors(),
    );
};

const systemNotice = (title: string, body: string, tag: string, open: () => void) => {
  const isAway = document.hidden || !document.hasFocus();
  if (!settings().notify || !isAway || !('Notification' in window) || Notification.permission !== 'granted') return;
  const shown = new Notification(title, { body, tag, icon: favicon('needs', faviconColors()) });
  shown.addEventListener('click', () => {
    window.focus();
    open();
  });
};

const notify = (cards: Card[], raised: ReadonlyMap<IssueKey, Change>) => {
  const keys = new Set(cards.map((card: Card) => keyOf(card)));
  const fresh =
    needsKeys === null
      ? []
      : cards.filter((card: Card) =>
          card.number === null
            ? !(needsKeys as Set<string>).has(keyOf(card))
            : raised.has(card.number) && !(card.sessionId === null && starting?.has(card.number)),
        );
  for (const card of fresh) {
    const { title, body } = notice(card);
    systemNotice(title, body, keyOf(card), () => {
      if (shell().tab === 'pipeline') setTab('agents');
      openDetails(keyOf(card));
    });
  }
  needsKeys = keys;
  return fresh.map((card: Card) => (isYourTurn(card, seenTurn) ? turnLine(card) : arrival(card)));
};

const failureNotices = (cards: Card[]) => {
  const failed = cards.filter((card) => card.state === 'failed');
  const before = failureLines;
  failureLines = new Map(failed.map((card) => [keyOf(card), notice(card).title] as const));
  if (before === null) return [];
  return failed.flatMap((card) => {
    const line = before.get(keyOf(card));
    if (line === notice(card).title) return [];
    return [line === undefined ? arrival(card) : notice(card).title];
  });
};

const startNotices = (columns: Columns) => {
  const cards = [...columns.needs, ...columns.waiting, ...columns.running, ...columns.idle];
  const now = new Map<IssueKey, string | null>();
  for (const card of cards) if (card.state === 'starts' && card.number !== null) now.set(card.number, card.step);
  const lines: string[] = [];
  const before = starting;
  const previousWarnings = startupWarnings;
  starting = now;
  startupWarnings = new Map(
    cards.flatMap((card) => (card.number !== null && card.warning ? [[card.number, card.warning] as const] : [])),
  );
  if (before === null) return lines;
  for (const [number, warning] of startupWarnings)
    if (previousWarnings.get(number) !== warning)
      lines.push(warning.startsWith(`#${number}: `) ? warning : `#${number}: ${warning}`);
  for (const [number, step] of now)
    if (!before.has(number))
      lines.push(step ? `#${number} is starting the ${step} step` : `#${number} is starting a session`);
  for (const [number, step] of before) {
    if (now.has(number)) continue;
    const card = cards.find((other) => other.number === number);
    if (card?.sessionId) lines.push(step ? `#${number} started the ${step} step` : `#${number} opened a session`);
  }
  return lines;
};

const drawStatus = (isDown: boolean) => {
  const data = screen.read();
  if (data?.picker) agentStore.update(data.picker, data.registry);
  document.body.toggleAttribute('data-stale', isDown);
  coordinator.down(isDown);
};

const drawNow = (work: number, home: number): void => {
  shellStore.setInputs({ badges: { home, board: work } });
};

const countedIssues = (next: Board) => {
  const state = inboxStore.get();
  return state === null
    ? 0
    : (Object.keys(state.entries) as IssueKey[]).filter((n) => isCounted(state, next, n)).length;
};

const drawCounts = (next: Board) => {
  const waiting = needsYou(next, seenTurn, inboxStore.isCounted);
  document.title = pageTitle(next.repo, waiting.length);
  drawFavicon();
  drawNow(waiting.filter(isCard).length, countedIssues(next));
  return waiting;
};

const drawRead = (next: Board, raised: ReadonlyMap<IssueKey, Change>) => {
  queueStore.update(next);
  const waiting = drawCounts(next);
  shellStore.setInputs({ board: next });
  const slot = slotNotice(next);
  const lines = [
    ...new Set([...notify(waiting.filter(isCard), raised), ...failureNotices(next.columns.needs)]),
    ...startNotices(next.columns),
    ...(slot ? [slot] : []),
    ...(coordinatorLine ? [coordinatorLine] : []),
  ];
  coordinatorLine = null;
  if (lines.length) announce(lines.join('. '));
  const { details } = shell();
  if (details !== null && sourceOf(details, shell().opener) === null) closeDetails(false);
  showHints(
    (document.activeElement as HTMLElement | null)?.closest?.<HTMLElement>('#columns .card[data-key]')?.dataset.key ??
      null,
  );
};
const tick = () => {
  drawIntake();
};

let last = '';
let raisedNow: ReadonlyMap<IssueKey, Change> = new Map();
const render = () => {
  drawIntake();
  const next = screen.board() as Board;
  const cards = JSON.stringify([
    next.repo,
    next.noRun,
    next.agents,
    next.next,
    next.starts,
    next.flow,
    next.tracker,
    next.grammar,
    next.domains,
    next.columns,
    next.history,
    next.source.error,
    next.queue,
    next.coordinator.state,
    next.daemon.auto,
    next.slots,
    next.terminal.ok,
    next.trends,
    inboxStore.version(),
    next.columns.human.map((card) => [card.sessionId, card.turn, isYourTurn(card, seenTurn)]),
    [...screen.startFailures()],
    [...screen.asides().keys()],
    [...screen.stops().keys()],
    [...screen.refusals()],
    [...screen.launches()]
      .filter(([, entry]) => entry.phase === 'pending')
      .map(([number, entry]) => [number, entry.step]),
  ]);
  if (cards === last) {
    queueStore.update(next);
    return;
  }
  drawRead(next, raisedNow);
  raisedNow = new Map();
  last = cards;
};

const waiters: (() => void)[] = [];
const settle = () => {
  for (const resolve of waiters.splice(0)) resolve();
};
const readAgain = (): Promise<void> => {
  if (isReconnecting()) return Promise.resolve();
  const next = new Promise<void>((resolve) => waiters.push(resolve));
  // invalidateQueries keeps a read in flight when the query has no data yet.
  void queryClient
    .cancelQueries({ queryKey: boardKey })
    .then(() => queryClient.invalidateQueries({ queryKey: boardKey }));
  return next;
};
const accept = (next: Board) => {
  const isFirst = screen.read() === null;
  coordinatorLine = coordinator.update(next.coordinator);
  screen.accept({ ...next, coordinator: coordinator.view() });
  raisedNow = inboxStore.observe(next);
  if (isFirst) openFragment();
  render();
  drawStatus(false);
};
const fail = () => {
  if (isReconnecting()) return;
  screen.fail();
  drawStatus(true);
  const board = screen.board();
  if (board) queueStore.update(board);
};
let dataAt = 0;
let errorAt = 0;
const onRead = ({ data: next, dataUpdatedAt, errorUpdatedAt }: QueryObserverResult<Board>) => {
  const isNew = dataUpdatedAt !== dataAt && next !== undefined;
  const isFailed = errorUpdatedAt !== errorAt;
  if (!isNew && !isFailed) return;
  dataAt = dataUpdatedAt;
  errorAt = errorUpdatedAt;
  try {
    if (isNew) accept(next);
    else fail();
    tick();
  } finally {
    settle();
  }
};

export function startRead(): void {
  const observer = new QueryObserver(queryClient, pollOptions);

  const reconnect = () => {
    drawIntake();
    observer.setOptions({ ...pollOptions, enabled: false });
    void queryClient.cancelQueries({ queryKey: boardKey });
    settle();
    screen.fail();
    const board = screen.board();
    if (board) queueStore.update(board);
  };
  const connected = () => {
    drawIntake();
    observer.setOptions({ ...pollOptions, enabled: true });
  };

  updateStore.handle({ reconnect, connected });
  updateStore.start();

  let drawnSettings = settings();
  shellStore.subscribe(() => {
    if (settings() === drawnSettings) return;
    drawnSettings = settings();
    drawFavicon();
  });

  coordinator.handle({
    reveal: showCoordinator,
    changed: (next) => {
      if (!screen.read()) return;
      screen.setCoordinator(next);
      render();
    },
    notify: (title, open) => systemNotice(title, '', 'coordinator', open),
  });

  let drawnShell = shellStore.get();
  const followShell = () => {
    drawnShell = shellStore.get();
    const { area } = shell();
    if (area !== 'control') {
      updateStore.dismiss();
      agentStore.closeMenu();
    }
  };
  shellStore.subscribe(() => {
    const next = shellStore.get();
    if (next.shell !== drawnShell.shell || next.isPhone !== drawnShell.isPhone) followShell();
  });

  let drawnTurns = screen.get().turns;
  screen.subscribe(() => {
    const was = drawnTurns;
    drawnTurns = screen.get().turns;
    if (drawnTurns !== was && screen.get().read) render();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void readAgain();
  });

  shellStore.handle({
    go: (area) => {
      if (area === 'coordinator' && coordinator.get().mirror.state === 'dialog') return coordinator.open();
      setArea(area);
      if (area !== 'board') return;
      if (shell().details !== null) focusPanel();
      else if (shellStore.get().inputs.badges.board > 0) focusNeed();
    },
    intake: () => void openIntake(),
    agentOrder,
    readAgain,
    isReconnecting,
    open: openDetails,
  });
  screen.handle({ render });
  inboxStore.subscribe(() => {
    const board = screen.board();
    if (board) drawCounts(board);
  });
  drawIntake();
  showHints(null);
  setInterval(tick, 1000);
  followShell();
  drawStatus(false);
  observer.subscribe(onRead);
}
