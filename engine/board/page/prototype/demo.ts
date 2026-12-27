import { useSyncExternalStore } from 'react';
import { boardKey, queryClient } from '../query.ts';
import api from './api.json';

type At = 'works' | 'waits' | 'stopping' | 'paused';
export type Session = {
  number: string;
  title: string;
  type: string;
  step: string;
  next: string;
  since: number;
  ends: number;
  diff: [number, number, number] | null;
  first: At;
  at: At;
  isCut: boolean;
};
export type Phase = 'run' | 'pausing' | 'stopping' | 'paused';

const session = (
  number: string,
  title: string,
  step: string,
  next: string,
  minutes: number,
  ends: number,
  diff: Session['diff'],
  first: At = 'works',
): Session => ({
  number,
  title,
  type: 'feature',
  step,
  next,
  since: Date.now() - minutes * 60_000,
  ends,
  diff,
  first,
  at: first,
  isCut: false,
});

const start = () => [
  session('576', 'The failed card in Needs you is clear and easy to act on', 'implement', 'verify', 72, 16_000, [14, 412, 96]),
  session('559', 'The config always says which lanes auto mode takes', 'triage', 'specify', 4, 6_000, null),
  session('561', 'A check with no model finds an approved criterion that a plan narrows', 'plan', 'implement', 34, 11_000, [1, 188, 0]),
  session('577', 'The board uses one font and has no unneeded clutter', 'specify', 'plan', 25, 0, null, 'waits'),
];

type State = { phase: Phase; sessions: Session[]; variant: number };
const requested = Number(new URLSearchParams(location.search).get('v') ?? 'x');
let state: State = {
  phase: 'run',
  sessions: start(),
  variant: requested >= 0 && requested <= 3 ? requested : 2,
};
const listeners = new Set<() => void>();
const timers = new Set<ReturnType<typeof setTimeout>>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  for (const each of listeners) each();
  void queryClient.refetchQueries({ queryKey: boardKey });
};
const change = (numbers: string[], patch: Partial<Session>) => {
  const sessions = state.sessions.map((each) => (numbers.includes(each.number) ? { ...each, ...patch } : each));
  set({ sessions, phase: sessions.every((each) => each.at === 'paused') ? 'paused' : state.phase });
};
const later = (run: () => void, ms: number) => timers.add(setTimeout(run, ms));
const clear = () => {
  for (const each of timers) clearTimeout(each);
  timers.clear();
};
const at = (kind: At) => state.sessions.filter((each) => each.at === kind);

export const useDemo = () =>
  useSyncExternalStore(
    (listen) => {
      listeners.add(listen);
      return () => listeners.delete(listen);
    },
    () => state,
  );
export const pauseAll = () => {
  set({ phase: 'pausing' });
  change(at('waits').map((each) => each.number), { at: 'paused' });
  for (const each of at('works')) later(() => change([each.number], { at: 'paused', step: each.next }), each.ends);
};
export const stopAll = () => {
  clear();
  set({ phase: 'stopping' });
  const live = [...at('works'), ...at('waits')].map((each) => each.number);
  change(live, { at: 'stopping' });
  later(() => change(live, { at: 'paused', isCut: true }), 2_500);
};
export const resumeAll = () => {
  clear();
  set({ phase: 'run', sessions: state.sessions.map((each) => ({ ...each, at: each.first, isCut: false })) });
};
export const reset = () => {
  clear();
  set({ phase: 'run', sessions: start() });
};
export const choose = (variant: number) => {
  clear();
  set({ phase: 'run', sessions: start(), variant });
};

const iso = (ms: number) => new Date(ms).toISOString();
const base = {
  sessionId: null, url: null, domains: ['board'], type: 'feature', agent: null, gate: 'auto', state: null,
  createdAt: iso(Date.now() - 9e8), comments: 0, act: null, reason: null, urgent: false, assist: false,
  epicWait: null, run: false, resume: false, go: false, aside: false, epic: null, pr: null, rowHold: null,
};
const cardOf = (each: Session) => ({
  ...base,
  number: each.number,
  title: each.title,
  type: each.type,
  step: each.step,
  since: iso(each.since),
  agent: 'claude',
  sessionId: `s-${each.number}`,
  ...(each.at === 'paused' && { state: 'paused', agent: null, sessionId: null, run: true }),
  ...(each.at === 'waits' && { state: 'waits', waitFor: 'dialog', go: true }),
  ...((each.at === 'works' || each.at === 'stopping') && {
    state: each.at,
    stop: { reason: null },
    go: true,
    diff: each.diff && { files: each.diff[0], added: each.diff[1], removed: each.diff[2] },
    ...(each.at === 'works' && state.phase === 'pausing' && { endsAfter: each.step }),
  }),
});
const ready = (number: string, title: string, step: string, days: number) => ({
  ...base,
  number,
  title,
  step,
  gate: 'manual',
  run: true,
  aside: true,
  since: iso(Date.now() - days * 864e5),
});
const board = () => {
  const by = (...kinds: At[]) => state.sessions.filter((each) => kinds.includes(each.at)).map(cardOf);
  const running = by('works', 'stopping');
  return {
    ...api.board,
    columns: {
      needs: [
        ...by('waits'),
        ready('557', 'A run that waits for a person calls that person, also away from the screen', 'specify', 2),
        ready('565', 'The maintainer takes a bad landing off the trunk with one act', 'specify', 3),
      ],
      waiting: [],
      running,
      idle: [
        ...by('paused'),
        ready('569', 'Each release of a product has release notes from its landed changes', 'triage', 5),
        ready('567', 'A roadmap says what the next release of a product contains', 'triage', 6),
        ready('574', 'The diagnostics of a live product enter the factory as issues', 'triage', 6),
      ],
      human: [],
    },
    daemon: { pid: 1, auto: 'on' },
    slots: { working: running.length, max: 5, error: null, line: [] },
    source: { readAt: iso(Date.now()), error: null },
    repo: 'celetis',
    tracker: 'GitHub',
    grammar: 'github',
    revisions: {},
  };
};
const real = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const path = new URL(String(input), 'http://demo').pathname;
  if (!path.startsWith('/api/')) return real(input, init);
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  if (path === '/api/board') return json(board());
  if (path === '/api/coordinator') return json(api.coordinator);
  if (path === '/api/update')
    return json({ ...api.update, update: { ...api.update.update, phase: 'current', error: null, recovery: null } });
  if (path === '/api/queue') return json(api.queue);
  return json({ error: 'This demo has no data for that.' }, 404);
}) as typeof fetch;
