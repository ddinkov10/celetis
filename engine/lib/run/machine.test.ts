import { describe, expect, test } from 'bun:test';
import { HostError } from '../command/errors.ts';
import { exits, passThrough } from '../contract/contract.ts';
import type { IssueKey } from '../tracker/key.ts';
import { acceptanceLine } from '../workflow/workflow.ts';
import type { Signalled } from './attempt-end.ts';
import { detaches, type Event, initial, on, type RunFacts, type StateOf, signalledLine, unwatched } from './machine.ts';
import type { RunRecord } from './record.ts';

type IssueAdmission = Extract<StateOf<'admitting'>, { scope: 'issue' }>;

const issue = '490' as IssueKey;
const selection = {};
const numberInput = { kind: 'number', number: issue, selection, effort: null, model: null } as const;
const numberFacts: RunFacts = { input: numberInput, shared: false };
const queueFacts: RunFacts = {
  input: { kind: 'queue', id: 'q', token: 't', selection },
  shared: false,
};
const resumeInput = { kind: 'resume', number: issue, selection } as const;
const wait = { why: 'combined acceptance requires a current submission', closed: 2, total: 2 };
const acceptInput = { kind: 'accept', number: issue, selection, wait } as const;
const acceptFacts: RunFacts = { input: acceptInput, shared: false };
const basis = { lastHost: 'claude', last: null } as const;

const started = { kind: 'started', issue, request: null, basis } as const;

const failed = (detached: boolean) =>
  ({
    kind: 'failed',
    failure: { detached, queueWritable: false, storageFailed: false, error: new HostError('x', passThrough(3)) },
    dropped: null,
  }) as const;

describe('run machine', () => {
  test('starts a queue run at starting', () => {
    expect(initial({ kind: 'queue', id: 'q', token: 't', selection }, undefined).kind).toBe('starting');
  });

  test('starts a number run at starting', () => {
    expect(initial(numberInput, undefined).kind).toBe('starting');
    expect(initial({ kind: 'auto', number: issue, selection }, undefined).kind).toBe('starting');
  });

  test('admits a resume and an assist without a watch', () => {
    expect(unwatched('resume')).toBe(true);
    expect(unwatched('assist')).toBe(true);
    expect(unwatched('accept')).toBe(true);
    expect(unwatched('number')).toBe(false);
    expect(unwatched('auto')).toBe(false);
    expect(unwatched('queue')).toBe(false);
    expect(initial(resumeInput, undefined)).toEqual({ kind: 'admitting', scope: 'unwatched', number: issue });
  });

  test('adopts a record', () => {
    expect(initial(numberInput, {} as RunRecord).kind).toBe('adopting');
  });

  test('takes the first loop of a number run', () => {
    const state = on.starting.started({ kind: 'starting' }, started, numberFacts).state as IssueAdmission;
    expect(state.kind).toBe('admitting');
    expect(state.scope).toBe('issue');
    expect(state.issue.loop.first).toBe('any');
    expect(state.issue.override).toEqual({ model: null, level: null });
  });

  test('gates a queue run with no request', () => {
    const state = on.starting.started({ kind: 'starting' }, started, queueFacts).state as IssueAdmission;
    expect(state.issue.loop.first).toBe('gated');
  });

  test('binds after an admission', () => {
    const admittedState = on.starting.started({ kind: 'starting' }, started, numberFacts).state as IssueAdmission;
    const step = on.admitting.admitted(admittedState, { kind: 'admitted', step: null, now: 0 }, numberFacts);
    const state = step.state as StateOf<'binding'>;
    expect(state.kind).toBe('binding');
    expect(state.adopt).toBe(false);
    expect(state.session).toBe(null);
    expect(step.effects.map((effect) => effect.kind)).toContain('daemon');
  });

  test('prepares an unwatched run after an admission', () => {
    const admitting = initial(resumeInput, undefined) as StateOf<'admitting'>;
    const resumeFacts: RunFacts = { input: resumeInput, shared: false };
    const prepared = on.admitting.admitted(admitting, { kind: 'admitted', step: null, now: 0 }, resumeFacts);
    expect(prepared.state).toEqual({ kind: 'preparing', scope: 'unwatched', number: issue, ready: true });
    const waiting = on.admitting.admitted(admitting, { kind: 'admitted', step: 'plan', now: 0 }, resumeFacts);
    expect(waiting.state.kind).toBe('slot-wait');
    expect(waiting.state).toMatchObject({ scope: 'unwatched' });
  });

  test('refuses the admission of an issue with a tree that Git cannot read', () => {
    const { issue: facts } = on.starting.started({ kind: 'starting' }, started, numberFacts).state as IssueAdmission;
    const next = { kind: 'observed', reason: 'unread-tree', path: '/w', cause: 'fatal: x' } as const;
    const event = { kind: 'resolved', next, authority: null, line: 'stop x', config: {}, recovery: null };
    const { effects } = on.resolving.resolved(
      { kind: 'resolving', issue: facts },
      event as unknown as Extract<Event, { kind: 'resolved' }>,
      numberFacts,
    );
    expect(effects).toContainEqual({
      kind: 'admit',
      admission: { ok: false, line: 'daemon: stop x', code: exits.blocked },
    });
  });

  test.each([{}, { autoLanes: ['chore'] }])('starts no quick session in an auto run, with %p', (config) => {
    const autoFacts: RunFacts = { input: { kind: 'auto', number: issue, selection }, shared: false };
    const { issue: facts } = on.starting.started({ kind: 'starting' }, started, autoFacts).state as IssueAdmission;
    const next = { kind: 'run', step: 'quick', lane: 'quick', state: 'routed' } as const;
    const event = { kind: 'resolved', next, authority: {}, line: 'run quick', config, recovery: null };
    const { state } = on.resolving.resolved(
      { kind: 'resolving', issue: facts },
      event as unknown as Extract<Event, { kind: 'resolved' }>,
      autoFacts,
    );
    const reason = `#${issue}: only a person starts quick: celetis --agent <host> run ${issue} starts /celetis:quick #${issue}`;
    expect(state).toMatchObject({ kind: 'closing', cause: { kind: 'outcome', outcome: { kind: 'gate', reason } } });
  });

  test('an emptied list ends an auto run before its next step', () => {
    const autoFacts: RunFacts = { input: { kind: 'auto', number: issue, selection }, shared: false };
    const { issue: facts } = on.starting.started({ kind: 'starting' }, started, autoFacts).state as IssueAdmission;
    const next = { kind: 'run', step: 'plan', lane: 'bug', state: 'defined' } as const;
    const event = {
      kind: 'resolved',
      next,
      authority: {},
      line: 'run plan',
      config: { autoLanes: [] },
      recovery: null,
    };
    const { state } = on.resolving.resolved(
      { kind: 'resolving', issue: facts },
      event as unknown as Extract<Event, { kind: 'resolved' }>,
      autoFacts,
    );
    const reason = `#${issue}: autoLanes does not name bug: celetis --agent <host> run ${issue} starts /celetis:plan #${issue}`;
    expect(state).toMatchObject({ kind: 'closing', cause: { kind: 'outcome', outcome: { kind: 'gate', reason } } });
  });

  const slotTaken = (run: RunFacts, unattended: boolean, retrying = false) => {
    const { issue: facts } = on.starting.started({ kind: 'starting' }, started, run).state as IssueAdmission;
    const next = { kind: 'run', step: 'plan', lane: 'feature', state: 'defined' } as const;
    const state = {
      kind: 'slot-wait',
      scope: 'issue',
      issue: { ...facts, loop: { ...facts.loop, retrying }, resolved: next },
      resolution: { operation: { mainConfig: { gates: { feature: 'manual' } } }, next },
      host: 'claude',
      line: { at: 0, next: false },
    } as unknown as StateOf<'slot-wait'>;
    return on['slot-wait']['slot-taken'](state, { kind: 'slot-taken', unattended }, run);
  };

  test('closes at a manual gate when the unattended time ended in the wait for a slot', () => {
    const { state, effects } = slotTaken(queueFacts, false);
    const reason = `the gate of plan in the lane feature is manual: celetis --agent <host> run ${issue} starts /celetis:plan #${issue}`;
    expect(state).toMatchObject({ kind: 'closing', cause: { kind: 'outcome', outcome: { kind: 'gate', reason } } });
    expect(effects).toEqual([{ kind: 'say', line: reason, record: null }]);
  });

  test('prepares a step past a manual gate in the unattended time, or when a person started it', () => {
    expect(slotTaken(queueFacts, true).state.kind).toBe('preparing');
    expect(slotTaken(numberFacts, false).state.kind).toBe('preparing');
  });

  test('prepares the next agent of a started step past a manual gate', () => {
    expect(slotTaken(queueFacts, false, true).state.kind).toBe('preparing');
  });

  const liveAcceptance = () => {
    const admitting = initial(acceptInput, undefined) as StateOf<'admitting'>;
    const admitted = { kind: 'admitted', step: 'accept-epic', now: 0 } as const;
    const waiting = on.admitting.admitted(admitting, admitted, acceptFacts);
    const slotWait = waiting.state as StateOf<'slot-wait'>;
    const preparing = on['slot-wait']['slot-taken'](slotWait, { kind: 'slot-taken', unattended: false }, acceptFacts)
      .state as StateOf<'preparing'>;
    const start = {
      scope: 'unwatched',
      work: 'accept-epic',
      host: 'claude',
      args: [],
      record: null,
      sessionId: null,
      attempt: 'a',
      entry: {
        id: 'a',
        issue,
        work: 'accept-epic',
        start: 'new',
        host: 'claude',
        model: null,
        effort: null,
        startedAt: 1,
      },
      session: { plugin: async () => '/plugin', stepText: null },
      usage: null,
      press: null,
    } as const;
    const opening = on.preparing.prepared(preparing, { kind: 'prepared', start: { ...start, args: [] } }, acceptFacts)
      .state as StateOf<'opening'>;
    const reported = {
      kind: 'barrier-reported',
      terminal: 't',
      tab: 'tab',
      barrier: { pid: 7, start: 's' },
      exit: Promise.resolve(1),
      ticket: null,
    } as const;
    const live = on.opening['barrier-reported'](opening, reported, acceptFacts).state as StateOf<'live'>;
    return { waiting, slotWait, preparing, opening, live };
  };
  const acceptanceEnd = (code: number, unmoved: boolean) =>
    ({
      kind: 'session-ended',
      code,
      end: { scope: 'unwatched', passed: passThrough(code), attempt: 'a', failed: null, unmoved },
    }) as const;

  test('takes an acceptance through a slot to a live session', () => {
    const { waiting, slotWait, preparing, opening, live } = liveAcceptance();
    expect([slotWait, preparing, opening, live].map(({ kind }) => kind)).toEqual([
      'slot-wait',
      'preparing',
      'opening',
      'live',
    ]);
    expect(slotWait).toMatchObject({ scope: 'unwatched', step: 'accept-epic', line: { next: false } });
    expect(waiting.effects.map(({ kind }) => kind)).not.toContain('clear-aside');
  });

  test('records one attempt for an epic that still waits after its acceptance', () => {
    const { live } = liveAcceptance();
    const { state, effects } = on.live['session-ended'](live, acceptanceEnd(1, true), acceptFacts);
    expect(state).toMatchObject({ kind: 'ending', result: { ok: true, end: { code: exits.done }, started: true } });
    expect(effects).toContainEqual({ kind: 'no-progress', issue, line: acceptanceLine(issue, wait) });
  });

  test('records no row for an acceptance that changed the result of its epic', () => {
    const { live } = liveAcceptance();
    const { effects } = on.live['session-ended'](live, acceptanceEnd(1, false), acceptFacts);
    expect(effects.map(({ kind }) => kind)).not.toContain('no-progress');
  });

  test('ends an acceptance of a set-aside epic with no session', () => {
    const admitting = initial(acceptInput, undefined) as StateOf<'admitting'>;
    const { state } = on.admitting.aside(admitting, { kind: 'aside', reason: 'r' }, acceptFacts);
    expect(state).toMatchObject({ kind: 'ending', result: { ok: true, end: { code: exits.done }, started: false } });
  });

  test('detaches only a detached failure or a detached usage block', () => {
    expect(detaches(failed(true))).toBe(true);
    expect(detaches(failed(false))).toBe(false);
    expect(detaches({ kind: 'usage-blocked', detached: true } as unknown as Event)).toBe(true);
    expect(detaches({ kind: 'usage-blocked', detached: false } as unknown as Event)).toBe(false);
    const end = on.starting.failed({ kind: 'starting' }, failed(true), numberFacts).state as StateOf<'ending'>;
    expect(end.kind).toBe('ending');
    expect(end.result).toMatchObject({ ok: true, end: { kind: 'detached' } });
  });

  // The expected lines below are hand copies of signalledLine in engine/lib/run/machine.ts.
  test('names each signalled set', () => {
    expect(signalledLine(issue, [])).toBe(null);
    const job: Signalled = { pid: 7, name: null, signal: 'job' };
    expect(signalledLine(issue, [job])).toBe('#490: the daemon ended 1 process of the attempt in its job (PIDs: 7)');
    const both: Signalled[] = [
      { pid: 7, name: 'bun', signal: 'SIGTERM' },
      { pid: 8, name: 'node', signal: 'SIGKILL' },
    ];
    expect(signalledLine(issue, both)).toBe(
      '#490: the daemon signalled 2 processes of the attempt (SIGTERM: 7 bun; SIGKILL: 8 node)',
    );
    const unnamed: Signalled[] = [
      { pid: 7, name: null, signal: 'SIGTERM' },
      { pid: 8, name: 'node', signal: 'SIGTERM' },
    ];
    expect(signalledLine(issue, unnamed)).toBe(
      '#490: the daemon signalled 2 processes of the attempt (SIGTERM: 7, 8 node; SIGKILL: none)',
    );
  });

  test('a session with no saved turn gives its cause to the queue entry', () => {
    const { issue: facts } = on.starting.started({ kind: 'starting' }, started, queueFacts).state as IssueAdmission;
    const next = { kind: 'run', step: 'plan', lane: 'bug', state: 'x' };
    const session = { host: 'claude', next, owned: { id: 'a' } };
    const ended = { host: 'claude', saved: false, code: 1, open: null, lastLine: 'Please sign in' };
    const live = {
      kind: 'live',
      scope: 'issue',
      fresh: true,
      issue: facts,
      session,
      terminal: 't',
      tab: 'T',
      wait: null,
    };
    const event = {
      kind: 'session-ended',
      code: 1,
      end: { scope: 'issue', saved: false, reported: false, session, facts: ended, at: 0 },
    };
    const closing = on.live['session-ended'](
      live as unknown as StateOf<'live'>,
      event as unknown as Extract<Event, { kind: 'session-ended' }>,
      queueFacts,
    );
    const reporting = on.closing.closed(
      closing.state as StateOf<'closing'>,
      { kind: 'closed', flags: { detached: false, queueWritable: true, storageFailed: false } },
      queueFacts,
    );
    const state = reporting.state as StateOf<'reporting'>;
    const reported = on.reporting.reported(state, { kind: 'reported', issue }, queueFacts);
    const line = '#490: the session failed: Setup fault (no start): Please sign in';
    const effects = [...closing.effects, ...reporting.effects, ...reported.effects];
    expect((state.error as Error).message).toBe(line);
    expect(effects.filter((effect) => effect.kind === 'say' && effect.line === line)).toHaveLength(1);
    expect(effects.filter((effect) => effect.kind === 'error-line')).toEqual([]);
    expect(effects).toContainEqual(expect.objectContaining({ kind: 'event', name: 'queue-error', message: line }));
  });

  test('a queue run that cannot save records a run defect at once', () => {
    const step = (error: Error) =>
      on.advancing.failed(
        { kind: 'advancing', number: issue },
        {
          kind: 'failed',
          failure: { detached: false, queueWritable: true, storageFailed: true, error },
          dropped: null,
        },
        queueFacts,
      );
    const error = new Error('old queue error');
    expect(step(error).effects).toContainEqual({
      kind: 'event',
      name: 'run-defect',
      message: 'old queue error',
      issue,
      error,
    });
    expect(step(new HostError('x', exits.blocked)).effects.map((effect) => effect.kind)).toEqual(['error-line']);
  });
});
