import { describe, expect, test } from 'bun:test';
import { HostError } from '../command/errors.ts';
import { passThrough } from '../contract/contract.ts';
import type { IssueKey } from '../tracker/key.ts';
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
});
