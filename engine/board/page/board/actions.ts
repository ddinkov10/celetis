import type { Action as FailureAction } from '../../../lib/failure/failure.ts';
import type { QueueRecord } from '../../../lib/queue/types.ts';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Level } from '../../../lib/workflow/effort.ts';
import type { Action, Board, Card, HeldView, MenuEntry } from '../../types.ts';
import { agentOf, cleanCause, isDeferred, keyOf, knownAgent, levelSource, runTitle, startTitle } from '../../view.ts';
import { shellStore } from '../store.ts';
import { toast } from '../toast/toast.ts';
import { announce, copy, openUrl, post, send } from '../ui.ts';
import type { Launch } from './cards.ts';
import { openDetails, screen } from './state.ts';

const isReconnecting = () => shellStore.handlers().isReconnecting();
const readAgain = () => shellStore.handlers().readAgain();
const render = () => screen.handlers().render();
const { seeTurn } = screen;

const STOPPING = 'The daemon ends the session. The card moves to Idle when the session has ended.';
const ON_ISSUE = new Set(['blocked']);
const QUEUE_LEVEL = 'The queue starts this step at the start pair, with no override';

export const who = (card: Card) =>
  card.number === null ? (card.title ? `human session "${card.title}"` : 'a human session') : `#${card.number}`;
const canRunLater = (card: Card) =>
  card.sessionId === null &&
  card.step &&
  (card.state === null || card.state === 'no-progress' || card.state === 'failed' || card.state === 'set-aside');
export const pathOf = (card: Card) => (card.actKind === 'path' ? card.act : null);
export const onTracker = () => ((screen.read() as Board).tracker ? ` on ${(screen.read() as Board).tracker}` : '');

export const act = async (path: string, value: unknown, failure: string, onDone?: () => void) => {
  if (isReconnecting()) return false;
  const isOk = await post(path, value, failure);
  if (isOk) onDone?.();
  await readAgain();
  return isOk;
};

export const registry = () => (screen.read() as Board).registry;
const isGated = (record: QueueRecord | null | undefined, number: IssueKey) =>
  Boolean(record?.entries.some((entry) => entry.number === number && entry.state === 'me-gate'));

export const agentDisplay = (id: string) => agentOf({ agent: id }, registry())?.name ?? id;

export const defaultReason = (work: 'run' | 'session' = 'session') => {
  const next = screen.read()?.next;
  if (next?.kind === 'wait') return work === 'session' ? 'Every included agent is limited. See the agent order.' : null;
  const entry = next ? screen.read()?.agents?.[next.host] : undefined;
  return entry?.available === false ? cleanCause(entry.cause) : null;
};

export const runReason = (agent: string | null, number?: IssueKey | null) => {
  const data = screen.read();
  if (data?.noRun) return data.noRun;
  const record = data?.queue?.record;
  if (number != null && isGated(record, number) && record?.choice) {
    if (record.choice.kind === 'default') {
      if (agent !== null) return 'queue: recorded agent choice is the default order';
    } else {
      if (agent !== null && agent !== record.choice.host)
        return `queue: recorded agent choice is ${record.choice.host}`;
      agent = record.choice.host;
    }
  }
  const agents = data?.agents;
  if (agent) {
    const entry = data && knownAgent(data.registry, agent) ? agents?.[agent] : undefined;
    if (entry && entry.available === false) return cleanCause(entry.cause);
    return null;
  }
  return defaultReason('run');
};

const runName = ({ step, effort, number }: Card) =>
  `Run ${step}${effort ? ` on ${effort.model} at ${effort.level}` : ''}, #${number}`;

export const runAction = (card: Card, agent: string | null = null): Action => {
  const display = agent ? agentDisplay(agent) : null;
  const reason = runReason(agent, card.number);
  const name = agent ? `Run with ${display}, ${card.step} of #${card.number}` : runName(card);
  return {
    id: agent ? `run:${agent}` : 'run',
    label: agent ? `Run with ${display}` : 'Run',
    icon: 'run',
    busy: 'Starting',
    name,
    title: reason ?? runTitle(card.step, (screen.read() as Board).flow, card.effort),
    isDisabled: Boolean(reason),
    run: reason
      ? async () => toast(reason, { isError: true })
      : async () => {
          const started = await launch(card, '/api/run', agent ?? undefined);
          if (started) toast(started.waits ?? `Started the ${card.step} step of #${card.number} in a new Herdr tab`);
        },
  };
};

const againTitle = (card: Card): string =>
  card.state === 'no-progress'
    ? `Start the ${card.step} step again. It made no progress last time.`
    : `Start the ${card.step} step again`;

export const overrideActionsOf = (card: Card, isAgain: boolean): Action[] => {
  const agents = screen.read()?.agents;
  if (!card.run || !agents || screen.read()?.noRun) return [];
  return Object.keys(agents).map((id) => {
    const display = agentDisplay(id);
    const base = runAction(card, id);
    return isAgain
      ? {
          ...base,
          label: `Run again with ${display}`,
          name: `Run again with ${display}, ${card.step} of #${card.number}`,
          isGhost: true,
          title: base.isDisabled ? base.title : againTitle(card),
        }
      : base;
  });
};

const levelEntries = (card: Card): (MenuEntry | 'rule')[] => {
  const { effort } = card;
  if (!effort || !(card.run || screen.read()?.noRun)) return [];
  const record = screen.read()?.queue?.record;
  const reason =
    screen.read()?.noRun ||
    (card.number !== null && isGated(record, card.number) ? QUEUE_LEVEL : runReason(null, card.number));
  return [
    'rule',
    ...(screen.read()?.flow?.levels ?? []).map((level) => ({
      icon: level === effort.level ? 'check' : 'run',
      label: `Run at ${level}${level === effort.level ? ` (${levelSource(effort)})` : ''}`,
      title: reason ?? startTitle(card.step, effort, level),
      isDisabled: Boolean(reason),
      run: reason
        ? async () => toast(reason, { isError: true })
        : async () => {
            const started = await launch(card, '/api/run', undefined, level);
            if (started)
              toast(started.waits ?? `Started the ${card.step} step of #${card.number} at ${level} in a new Herdr tab`);
          },
    })),
  ];
};

export const namedHost = (card: Card): string | null => {
  const record = screen.read()?.queue?.record;
  if (card.number !== null && isGated(record, card.number) && record?.choice?.kind === 'explicit')
    return record.choice.host;
  const start = card.step ? screen.read()?.starts?.[card.step] : undefined;
  return start?.kind === 'start' ? start.host : null;
};

export const toMenuEntry = (action: Action, card: Card): MenuEntry => {
  const data = screen.read();
  const run = card.failure && action.busy ? () => screen.press(card, action) : (action.run as () => unknown);
  const host = action.id.startsWith('run:') ? action.id.slice(4) : null;
  if (host && data && knownAgent(data.registry, host))
    return {
      icon: action.icon,
      host,
      label: action.label,
      tag: host === namedHost(card) ? 'Default' : undefined,
      isDisabled: action.isDisabled,
      title: action.title,
      run,
    };
  return {
    icon: action.icon,
    label: action.name,
    key: action.isMain ? 'Enter' : (action.key ?? ''),
    isDisabled: action.isDisabled,
    title: action.title,
    run: action.href ? () => openUrl(action.href) : run,
  };
};

const FAILURE_ACTS = {
  resume: {
    id: 'continue',
    path: '/api/continue',
    label: 'Resume',
    icon: 'refresh',
    busy: 'Resuming',
    title: 'Continue the session of this step (Enter)',
  },
  fresh: {
    id: 'fresh',
    path: '/api/fresh',
    label: 'Start fresh',
    icon: 'run',
    busy: 'Starting',
    title: 'Close the failed session and start this step again in a new one (Enter)',
  },
} as const;

const failureAction = (card: Card, kind: FailureAction): Action => {
  const { id, path, label, icon, busy, title } = FAILURE_ACTS[kind];
  return {
    id,
    label,
    icon,
    busy,
    name: `${label} the ${card.step} session of #${card.number}`,
    title,
    isGhost: kind === 'fresh' && card.failure?.actions[0] !== 'fresh',
    run: async () => {
      if (isReconnecting()) return;
      const { number } = card;
      screen.setRefusals((refusals) => refusals.delete(number));
      const { error } = await send(path, { number, sessionId: card.sessionId }, `${label} failed`);
      if (error === null) {
        const done = `${label}: #${number}`;
        toast(done, { detail: kind === 'resume' ? 'The session goes on.' : 'A new session of the step starts.' });
        announce(done);
      } else {
        screen.setRefusals((refusals) =>
          refusals.set(number, { sessionId: card.sessionId, state: card.state, line: error }),
        );
        announce(`${label} failed. ${error}`);
      }
      await readAgain();
    },
  };
};

const refusedRun = (isError: boolean, reason: string) => async () => {
  toast(reason, { isError });
  announce(reason);
};

export const actionsOf = (card: Card): Action[] => {
  const data = screen.read();
  const list: Action[] = (card.failure?.actions ?? []).map((action) => failureAction(card, action));
  if (isDeferred(card)) {
    list.push({
      id: 'undefer',
      label: 'Bring back',
      icon: 'refresh',
      busy: 'Bringing back',
      name: `Bring back #${card.number}`,
      title:
        'Remove the deferral. The issue gets its former state, and in auto mode its next step can start by itself.',
      run: () =>
        act('/api/undefer', { number: card.number }, 'Bring back failed', () =>
          toast(`Brought back #${card.number}`, { detail: 'The issue has its former state again.' }),
        ),
    });
  }
  if (card.go) {
    list.push({
      id: 'go',
      label: 'Go',
      icon: 'go',
      isGhost: list.length > 0 || Boolean(card.failure?.retry),
      busy: 'Focusing',
      name: `Go to the pane of ${who(card)}`,
      title: 'Focus its pane in Herdr (Enter)',
      run: () => {
        if (card.number === null) seeTurn(card);
        return act('/api/go', { sessionId: card.sessionId }, 'Go failed', () =>
          toast(`Focused the pane of ${who(card)} in Herdr`, { detail: 'Switch to your terminal to see it.' }),
        );
      },
    });
  }
  if (card.state === 'quota-wait')
    list.push({
      id: 'agent-order',
      label: 'Agent order',
      icon: 'person',
      name: `Show the agent order and Try again of #${card.number}`,
      title: 'Show the usage limits and Try again in the agent order (Enter)',
      run: () => shellStore.handlers().agentOrder(),
    });
  if (card.state === 'blocked' && card.epicWait) {
    const reason = data?.noRun || defaultReason();
    list.push({
      id: 'accept-epic',
      label: 'Accept',
      icon: 'run',
      busy: 'Starting',
      name: `Accept, #${card.number}`,
      title: reason ?? 'Open the acceptance session in a new Herdr tab (Enter)',
      isDisabled: Boolean(reason) || !card.assist,
      run: async () => {
        if (await launch(card, '/api/accept-epic'))
          toast(`Opened the acceptance session of #${card.number} in a new Herdr tab`, {
            detail: 'Switch to your terminal to see it.',
          });
      },
    });
  } else if (card.state === 'blocked') {
    const reason = data?.noRun || defaultReason();
    list.push({
      id: 'assist',
      label: 'Open agent',
      icon: 'terminal',
      busy: 'Starting',
      name: `Open agent, #${card.number}`,
      title: reason ?? 'Open an assistance session in a new Herdr tab (Enter)',
      isDisabled: Boolean(reason) || !card.assist,
      run: async () => {
        if (await launch(card, '/api/assist'))
          toast(`Opened an assistance session for #${card.number} in a new Herdr tab`, {
            detail: 'Switch to your terminal to see it.',
          });
      },
    });
  }
  if (card.state === 'no-progress' || card.state === 'failed' || card.state === 'set-aside') {
    if (card.resume) {
      list.push({
        id: 'resume',
        label: 'Resume',
        icon: 'terminal',
        busy: 'Opening',
        name: `Resume the ${card.step} session of #${card.number}`,
        title: 'Open the session of this step again in a new Herdr tab (Enter)',
        run: async () => {
          const started = await launch(card, '/api/resume');
          if (started?.waits) toast(started.waits);
          else if (started)
            toast(`Opened the ${card.step} session of #${card.number} in a new Herdr tab`, {
              detail: 'Switch to your terminal to see it.',
            });
        },
      });
    }
    if (card.run) {
      const base = runAction(card);
      list.push({
        ...base,
        label: 'Run again',
        name: `Run again, #${card.number}`,
        isGhost: true,
        title: base.isDisabled ? base.title : againTitle(card),
      });
      list.push(...overrideActionsOf(card, true));
    }
  } else if (card.run) {
    list.push(runAction(card));
    list.push(...overrideActionsOf(card, false));
  }
  if (card.state === 'dirty-tree' || (card.state === 'set-aside' && card.path)) {
    list.push({
      id: 'shell',
      label: 'Open shell',
      icon: 'terminal',
      busy: 'Opening',
      name: `Open shell, #${card.number}`,
      title: `Open a shell in the worktree in a new Herdr tab${card.state === 'dirty-tree' ? ' (Enter)' : ''}`,
      run: () =>
        act('/api/shell', { number: card.number }, 'Open shell failed', () =>
          toast(`Opened a shell in the worktree of #${card.number}`, {
            detail:
              card.state === 'dirty-tree'
                ? 'Commit or stash the changes there; then the card moves on.'
                : 'Commit or stash the changes there.',
          }),
        ),
    });
  }
  if (ON_ISSUE.has(card.state as string) && card.url) {
    list.push({
      id: 'open',
      label: 'Open issue',
      icon: 'open',
      name: `Open issue #${card.number}${onTracker()}`,
      title: `Open the issue${onTracker()}${list.length === 0 ? ' (Enter)' : ''}`,
      href: card.url,
    });
  }
  const { noRun } = data as Board;
  if (noRun && canRunLater(card)) {
    list.push({
      id: 'blocked',
      label: 'Run',
      icon: 'run',
      name: runName(card),
      title: noRun,
      isDisabled: true,
      run: async () => toast(noRun, { isError: true }),
    });
    if (data?.agents)
      for (const id of Object.keys(data.agents)) {
        const display = agentDisplay(id);
        list.push({
          id: `run:${id}`,
          label: `Run with ${display}`,
          icon: 'run',
          name: `Run ${card.step}, #${card.number} with ${display}`,
          title: noRun,
          isDisabled: true,
          run: async () => toast(noRun, { isError: true }),
        });
      }
  }
  if (card.aside) {
    const isBusy = screen.asides().has(card.number);
    list.push({
      id: 'aside',
      label: isBusy ? 'Setting aside' : 'Set aside',
      icon: 'aside',
      name: `Set aside #${card.number}`,
      key: 's',
      isGhost: true,
      isBusy,
      isDisabled: isBusy,
      title: isBusy
        ? 'The daemon sets this issue aside.'
        : 'Move this issue to Idle. Auto mode skips it until you press Run or Resume (s)',
      run: () => pressAct('asides', card, '/api/aside', { number: card.number }, asideText(card)),
    });
  }
  if (card.stop) {
    const isBusy = card.state === 'stopping' || screen.stops().has(card.number);
    const reason = isBusy ? STOPPING : card.stop.reason;
    list.push({
      id: 'stop',
      label: isBusy ? 'Stopping' : 'Stop',
      icon: 'stop',
      name: `Stop the ${card.step} session of #${card.number}`,
      key: 's',
      isGhost: true,
      isBusy,
      isDisabled: Boolean(reason),
      title: reason ?? 'End this session and set the issue aside (s)',
      run: card.stop.reason ? refusedRun(card.state !== 'stopping', card.stop.reason) : () => screen.openStop(card),
    });
  }
  const hasMain = card.state !== 'held' && !card.rowHold?.group?.startsWith('blockers:');
  list.forEach((action, index) => {
    action.isMain = hasMain && index === 0;
    if (!action.isMain) action.title = action.title?.replace(/ \(Enter\)$/, '');
  });
  return list;
};

export const mainOf = (card: Card) => actionsOf(card).find((action) => action.isMain) ?? null;

export const landHeld = async (card: Card, held: HeldView) => {
  if (isReconnecting()) return null;
  const { error } = await send(
    '/api/held/land',
    { number: card.number, head: held.head, patch: held.patch },
    'Land failed',
  );
  await readAgain();
  return error;
};

export const discardHeld = (card: Card) =>
  act('/api/held/discard', { number: card.number }, 'Discard failed', () =>
    toast(`Discarded #${card.number}`, { detail: 'The commits stay on the origin branch.' }),
  );

const holdLanding = (card: Card) =>
  act('/api/hold', { number: card.number }, 'Hold landing failed', () =>
    toast(`Holding the landing of #${card.number}`, {
      detail: 'The change stays on its branch until you land or discard it.',
    }),
  );

export const menuOf = (card: Card, key: string): (MenuEntry | 'rule')[] => [
  ...actionsOf(card).map((action) => toMenuEntry(action, card)),
  ...(card.hold
    ? [
        {
          icon: 'aside',
          label: 'Hold landing',
          title: 'Keep this change on its branch until you land or discard it',
          run: () => holdLanding(card),
        },
      ]
    : []),
  ...levelEntries(card),
  'rule',
  { icon: 'panel', label: 'Show the details', key: 'Space', run: () => openDetails(key) },
  ...(card.url && !ON_ISSUE.has(card.state as string)
    ? [
        {
          icon: 'open',
          label: `Open the issue${onTracker()}`,
          key: 'o',
          run: () => openUrl(card.url),
        },
      ]
    : []),
  ...(pathOf(card)
    ? [{ icon: 'copy', label: 'Copy the path', key: 'c', run: () => copy(pathOf(card) as string, 'path') }]
    : []),
];

export const menuName = (card: Card, prefix: string) =>
  `${prefix} ${card.number === null ? card.title : `#${card.number}`}`;

export const detailActions = (card: Card): Action[] => {
  const all = actionsOf(card);
  const list = all.filter((action) => !action.id.startsWith('run:'));
  const host = namedHost(card);
  const matching = host ? all.find((action) => action.id === `run:${host}`) : undefined;
  if (!matching) return list;
  const isAgain = card.state === 'no-progress' || card.state === 'failed' || card.state === 'set-aside';
  return list.map((action) => {
    if (action.id !== 'run' && action.id !== 'blocked') return action;
    const title =
      isAgain && !action.isDisabled
        ? `${action.title.replace(/\.$/, '')}. Starts a new session of the step.`
        : action.title;
    return { ...action, label: matching.label, name: matching.name, title };
  });
};

export const runEntries = (card: Card): (MenuEntry | 'rule')[] => {
  const list = actionsOf(card);
  if (!list.some((action) => action.id === 'run' || action.id === 'blocked')) return [];
  const host = namedHost(card);
  const agents = list
    .filter((action) => action.id.startsWith('run:') && action.id !== `run:${host}`)
    .map((action) => toMenuEntry(action, card));
  const levels = levelEntries(card);
  return agents.length ? [...agents, ...levels] : levels.slice(1);
};

const LAUNCH_FAILURES = {
  '/api/run': 'Run failed',
  '/api/resume': 'Resume failed',
  '/api/assist': 'Open agent failed',
  '/api/accept-epic': 'Accept failed',
} as const;

export const launch = async (card: Card, path: keyof typeof LAUNCH_FAILURES, agent?: string, effort?: Level) => {
  const { number } = card;
  if (isReconnecting() || number === null) return null;
  const board = screen.board();
  const current =
    board &&
    Object.values(board.columns)
      .flat()
      .find((other) => other.sessionId === null && other.number === number);
  if (!current?.[path === '/api/run' ? 'run' : path === '/api/resume' ? 'resume' : 'assist']) return null;
  if (screen.startFailures().has(number)) {
    screen.setStartFailures((failures) => failures.delete(number));
    render();
  }
  const reason =
    path === '/api/resume'
      ? screen.read()?.noRun
      : path === '/api/run'
        ? runReason(agent ?? null, number)
        : screen.read()?.noRun || defaultReason();
  if (reason) {
    toast(reason, { isError: true });
    return null;
  }
  const entry: Launch = { step: current.step, phase: 'pending', at: Date.now() };
  screen.setLaunches((launches) => launches.set(number, entry));
  render();
  if (document.activeElement === document.body)
    document
      .querySelector<HTMLElement>(`#tp-board [data-key="${CSS.escape(keyOf(card))}"]`)
      ?.focus({ preventScroll: true });
  const answer = await send(
    path,
    {
      number,
      ...(path === '/api/run' && agent ? { agent } : {}),
      ...(path === '/api/run' && effort ? { effort } : {}),
    },
    LAUNCH_FAILURES[path],
  );
  const failure = answer.error;
  const phase = failure === null ? 'done' : 'failed';
  screen.setLaunches((launches) => {
    const latest = launches.get(number);
    if (latest) launches.set(number, { ...latest, phase });
  });
  if (failure !== null) screen.setStartFailures((failures) => failures.set(number, failure));
  render();
  void readAgain();
  if (answer.error !== null) return null;
  const { body } = answer;
  const waits =
    typeof body === 'object' && body !== null && 'waits' in body && typeof body.waits === 'string' ? body.waits : null;
  return { waits: waits === null ? null : `#${number}: ${waits}` };
};

export type ActText = { busy: string; failure: string; done: string; detail: string };
export const asideText = (card: Card): ActText => ({
  busy: `Setting aside #${card.number}`,
  failure: 'Set aside failed',
  done: `Set #${card.number} aside`,
  detail: 'It shows in Idle. Run or Resume starts it again.',
});
export const stopText = (card: Card): ActText => ({
  busy: `Stopping the ${card.step} session of #${card.number}`,
  failure: 'Stop failed',
  done: `Stopping the ${card.step} session of #${card.number}`,
  detail: 'The card moves to Idle when the session has ended.',
});

export const pressAct = async (
  kind: 'asides' | 'stops',
  card: Card,
  path: '/api/aside' | '/api/stop',
  value: unknown,
  text: ActText,
) => {
  const { number } = card;
  const press = kind === 'asides' ? screen.setAsides : screen.setStops;
  if (isReconnecting() || screen[kind]().has(number)) return;
  press((pressed) => pressed.set(number, 'pending'));
  screen.setRefusals((refusals) => refusals.delete(number));
  announce(text.busy);
  render();
  const { error } = await send(path, value, text.failure);
  if (error === null) {
    press((pressed) => pressed.set(number, 'done'));
    toast(text.done, { detail: text.detail });
    announce(text.done);
    render();
    void readAgain();
    return;
  }
  press((pressed) => pressed.delete(number));
  screen.setRefusals((refusals) => refusals.set(number, { sessionId: card.sessionId, state: card.state, line: error }));
  announce(`${text.failure}. ${error}`);
  render();
};
