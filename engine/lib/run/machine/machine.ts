import { effectiveOrder } from '../../agent/order.ts';
import { selectAgent } from '../../agent/usage.ts';
import { HostError } from '../../command/errors.ts';
import { exits } from '../../contract/contract.ts';
import { capableOrder, startChoice } from '../../host/hosts.ts';
import { isNextStep } from '../../slot/slot.ts';
import { issueLock } from '../../state/locks.ts';
import { noOverride } from '../../workflow/effort.ts';
import type { RunInput } from '../engine.ts';
import type { RunRecord } from '../record.ts';
import { observe } from './observe.ts';
import { resolve } from './resolve.ts';
import { freshen, halt, sessionDone, settle, unwatchedDone } from './session.ts';
import {
  astray,
  endIssue,
  ending,
  errorLine,
  errorLines,
  fail,
  failure,
  inside,
  left,
  logged,
  messageOf,
  newIssue,
  nextAnywhere,
  noteLoop,
  outcomeOf,
  outside,
  proceed,
  say,
  scoped,
  sessionFailed,
  stopped,
} from './steps.ts';
import { type Effect, type Line, type Loop, type State, type Table, unwatched } from './types.ts';

export const on: Table = {
  starting: {
    started: (_state, event, run) => {
      const { input } = run;
      const first = input.kind === 'number' || (input.kind === 'queue' && event.request) ? 'any' : 'gated';
      const override = input.kind === 'number' ? { model: input.model, level: input.effort } : noOverride;
      return {
        state: {
          kind: 'admitting',
          scope: 'issue',
          issue: newIssue(event.issue, first, event.basis, event.request, override),
        },
        effects: [],
      };
    },
    failed: outside,
  },
  admitting: {
    admitted: (state, event, run) => {
      const issue = state.scope === 'unwatched' ? state.number : state.issue.number;
      const { kind } = run.input;
      const clears = kind === 'number' || kind === 'queue' || kind === 'resume';
      const clear: Effect[] = clears ? [{ kind: 'clear-aside', issue }] : [];
      const noted: Effect = { kind: 'note', change: { issue: issue, lock: issueLock(issue) } };
      if (state.scope === 'unwatched' && event.step !== null) {
        const line: Line = { at: event.now, next: nextAnywhere(event.step) };
        return {
          state: { kind: 'slot-wait', scope: 'unwatched', number: state.number, step: event.step, line },
          effects: [noted, ...clear],
        };
      }
      return state.scope === 'unwatched'
        ? {
            state: { kind: 'preparing', scope: 'unwatched', number: state.number, ready: true },
            effects: [noted, ...clear],
          }
        : {
            state: { kind: 'binding', issue: state.issue, adopt: false, keepRow: false, session: null, wait: null },
            effects: [
              noteLoop(state.issue.loop, {
                issue: issue,
                lock: issueLock(issue),
                request: state.issue.request,
              }),
              ...clear,
              { kind: 'daemon' },
            ],
          };
    },
    'lock-held': (state, event, run) => {
      if (state.scope === 'unwatched')
        return failure(
          {
            ...event.flags,
            error: new HostError(
              `daemon: another run or its session (PID ${event.holder}) works on #${state.number}`,
              exits.prerequisite,
            ),
          },
          run,
        );
      const reason = `another run or its session (PID ${event.holder}) works on #${state.issue.number}`;
      return endIssue(
        outcomeOf(state.issue, 'stopped', reason, 'Wait for that session to exit, then use Try again.'),
        state.issue.number,
        run,
        [say(reason), { kind: 'admit', admission: { ok: false, line: `daemon: ${reason}`, code: exits.prerequisite } }],
      );
    },
    aside: (state, event, run) =>
      state.scope === 'unwatched'
        ? stopped(exits.done, event.reason, [say(event.reason)])
        : endIssue(outcomeOf(state.issue, 'stopped', event.reason, null), state.issue.number, run, [say(event.reason)]),
    failed: outside,
  },
  binding: {
    bound: (state) => {
      const { issue, session, wait } = state;
      if (session) {
        const terminal = session.facts.terminal ?? '';
        const { tab } = session.facts;
        return session.live
          ? {
              state: { kind: 'live', scope: 'issue', issue, terminal, tab, wait, fresh: false, session: session.facts },
              effects: [],
            }
          : {
              state: { kind: 'ended', scope: 'issue', issue, terminal, tab, wait, session: session.facts },
              effects: [],
            };
      }
      return proceed(issue, wait, []);
    },
    failed: inside,
  },
  resolving: {
    resolved: resolve,
    failed: inside,
  },
  selecting: {
    selected: (state, event) => {
      const { issue, resolution } = state;
      const { choice } = resolution.operation;
      const preferred = resolution.config.agents.steps?.[resolution.next.step];
      const order = effectiveOrder(event.order, preferred);
      const need = { kind: 'step', step: resolution.next.step } as const;
      const decision = selectAgent(
        startChoice(choice, order, need, event.wired, preferred),
        capableOrder(order, need, event.wired, preferred),
        event.usage,
        event.now,
        new Set(issue.loop.attempted),
        issue.loop.retryBlocked,
      );
      if (decision.kind === 'wait')
        return {
          state: {
            kind: 'quota-wait',
            issue,
            wait: {
              kind: 'new',
              authority: resolution.authority,
              choice,
              blocked: decision.blocked,
              nextResetAt: decision.nextResetAt,
            },
          },
          effects: [],
        };
      const line = issue.line ?? { at: event.now, next: isNextStep(resolution.next.lane, resolution.next.step) };
      return {
        state: { kind: 'slot-wait', scope: 'issue', issue: { ...issue, line }, resolution, host: decision.host, line },
        effects: [{ kind: 'note', change: { line } }],
      };
    },
    failed: inside,
  },
  'quota-wait': {
    woke: (state, event) => {
      const loop: Loop = { ...state.issue.loop, attempted: [], retryBlocked: event.woke === 'retry' };
      return {
        state: { kind: 'resolving', issue: { ...state.issue, loop } },
        effects: [noteLoop(loop, { wait: null })],
      };
    },
    failed: inside,
  },
  'slot-wait': {
    'slot-taken': (state) => {
      const effects: Effect[] = [{ kind: 'note', change: { line: undefined } }];
      if (state.scope === 'unwatched')
        return { state: { kind: 'preparing', scope: 'unwatched', number: state.number, ready: true }, effects };
      const { issue, resolution, host } = state;
      return {
        state: { kind: 'preparing', scope: 'issue', issue: { ...issue, line: null }, resolution, host },
        effects,
      };
    },
    failed: (state, event, run) => (state.scope === 'issue' ? inside(state, event) : failure(event.failure, run)),
  },
  preparing: {
    prepared: (state, event) => {
      const { start } = event;
      if (state.scope === 'issue' && start.scope === 'issue')
        return {
          state: {
            kind: 'opening',
            scope: 'issue',
            issue: { ...state.issue, loop: { ...state.issue.loop, first: 'gated' } },
            start,
          },
          effects: [],
        };
      if (state.scope === 'unwatched' && start.scope === 'unwatched')
        return { state: { kind: 'opening', scope: 'unwatched', number: state.number, start }, effects: [] };
      return astray(state, event.kind);
    },
    failed: scoped,
  },
  opening: {
    'barrier-reported': (state, event) => {
      const { terminal, tab, barrier, exit, ticket } = event;
      if (state.scope === 'unwatched') {
        const { usage, press, sessionId, entry } = state.start;
        if (usage !== null && ticket === null)
          return ending({ ok: false, error: new Error('usage: a resumed session started with no usage attempt') });
        return {
          state: {
            kind: 'live',
            scope: 'unwatched',
            number: state.number,
            terminal,
            fresh: true,
            barrier,
            exit,
            work: state.start.work,
            host: state.start.host,
            usage: usage === null || ticket === null ? null : { ticket, capture: usage.capture },
            press:
              press === null || sessionId === null
                ? null
                : { tab, prompt: press, sessionId, startedAt: entry.startedAt },
          },
          effects: [],
        };
      }
      if (ticket === null) return fail(state.issue.number, new Error('usage: a session started with no usage attempt'));
      return {
        state: {
          kind: 'live',
          scope: 'issue',
          issue: state.issue,
          terminal,
          tab,
          wait: null,
          fresh: true,
          session: { ...state.start.facts, ticket },
          barrier,
          exit,
        },
        effects: [],
      };
    },
    failed: scoped,
  },
  live: {
    'session-ended': (state, event, run) => {
      const { end } = event;
      if (state.scope === 'unwatched')
        return end.scope === 'unwatched' ? unwatchedDone(state, event.code, end, run) : astray(state, event.kind);
      if (end.scope === 'unwatched') return astray(state, event.kind);
      return sessionDone(state, state.fresh, event.code, end);
    },
    'usage-blocked': (state, event) =>
      state.scope === 'unwatched' ? astray(state, event.kind) : settle(state, state.fresh, event),
    halted: halt,
    freshened: freshen,
    failed: sessionFailed,
  },
  closing: {
    closed: (state, event, run) => {
      const { cause } = state;
      if (cause.kind === 'failure') return failure({ ...event.flags, error: cause.error }, run, state.number);
      const { outcome } = cause;
      if (run.input.kind === 'queue' && outcome.kind === 'closed')
        return { state: { kind: 'advancing', number: state.number }, effects: [] };
      return endIssue(outcome, state.number, run, []);
    },
    failed: outside,
  },
  advancing: {
    advanced: (state) => left(state.number),
    failed: outside,
  },
  reporting: {
    reported: (state, event) => {
      const reason = messageOf(state.error);
      return stopped(exits.done, reason, [
        ...errorLines(state.error, reason),
        logged('queue-error', reason, event.issue, state.error instanceof HostError ? undefined : state.error),
      ]);
    },
    unsaved: (_state, event) => stopped(exits.blocked, event.line, [errorLine(event.line)]),
    failed: (_state, event) => ending({ ok: false, error: event.failure.error }),
  },
  adopting: {
    adopted: (state, event) => ({
      state: { kind: 'observing', record: state.record, claimed: event.claimed, lock: event.lock },
      effects: [{ kind: 'admit', admission: { ok: true } }],
    }),
    'lock-held': (state, event) => {
      const number = state.record.issue ?? 0;
      const reason = `#${number}: another run or its session (PID ${event.holder}) took #${number} while no daemon ran; this run ends`;
      return stopped(exits.done, reason, [
        say(reason),
        { kind: 'admit', admission: { ok: false, line: `daemon: ${reason}`, code: exits.done } },
      ]);
    },
    failed: outside,
  },
  observing: {
    observed: (state, event, run) => observe(state.record, event, run),
    failed: outside,
  },
  ended: {
    'session-ended': (state, event, run) => {
      const { end } = event;
      if (state.scope === 'unwatched')
        return end.scope === 'unwatched' ? unwatchedDone(state, event.code, end, run) : astray(state, event.kind);
      if (end.scope === 'unwatched') return astray(state, event.kind);
      return sessionDone(state, false, event.code, end);
    },
    'usage-blocked': (state, event) =>
      state.scope === 'unwatched' ? astray(state, event.kind) : settle(state, false, event),
    halted: halt,
    freshened: freshen,
    failed: sessionFailed,
  },
  ending: {
    cleaned: (state) => ({ state: { kind: 'finished', result: state.result }, effects: [] }),
    failed: (_state, event) => ({
      state: { kind: 'finished', result: { ok: false, error: event.failure.error } },
      effects: [],
    }),
  },
};

export function initial(input: RunInput, record: RunRecord | undefined): State {
  if (record) return { kind: 'adopting', record };
  if (input.kind === 'queue' || !unwatched(input.kind)) return { kind: 'starting' };
  return { kind: 'admitting', scope: 'unwatched', number: input.number };
}
