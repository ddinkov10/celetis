import { expect, test } from 'bun:test';
import type { Host } from '../config/core.ts';
import { type IssueKey, parseKey } from '../tracker/key.ts';
import type { Pair } from './capability.ts';
import {
  admitCall,
  type Context,
  closeTask,
  convertDispatchRecord,
  type Dispatch,
  DispatchError,
  type DispatchRecord,
  dispatchIdOf,
  emptyRecord,
  type HostCall,
  type HostResult,
  type JsonValue,
  namedDispatch,
  observeCall,
  observes,
  type Result,
  type Role,
  reportExecution,
  reportGate,
  reportReview,
  requestNext,
  type Score,
  validateExecutionReport,
  validateRecord,
} from './dispatch-record.ts';

const issue = parseKey('7') as IssueKey;
const task = { issue, task: '1' };
const score: Score = { digits: [1, 1, 1, 1, 1, 0], bias: 0 };
const pairs: [string, Pair['effort']][] = [
  ['sonnet', 'medium'],
  ['sonnet', 'high'],
  ['opus', 'high'],
];

function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function session(host: Host = 'claude') {
  let ids = 0;
  let calls = 0;
  const context: Context = {
    id: () => uuid(++ids),
    now: () => 'T',
    resolve: (_score, level, reviewer) => {
      const pair = pairs[level - 1];
      return pair ? { rank: level, model: pair[0], effort: pair[1], runtime: null, reviewer } : null;
    },
  };
  let record = freeze(emptyRecord(host, 's1'));
  const keep = <R>(out: { record: DispatchRecord; result: R }): R => {
    record = freeze(out.record);
    return out.result;
  };
  const self = {
    context,
    get record() {
      return record;
    },
    next: (role: Role = 'implementer', key = task, given = score) =>
      keep(requestNext(record, { ...key, role, score: given }, context)),
    gate: (result: 'pass' | 'fail') =>
      keep(reportGate(record, { ...task, result, name: 'verify', report: 'r' }, context)),
    review: (result: 'findings' | 'blocked' = 'findings') => keep(reportReview(record, { ...task, result }, context)),
    close: () => keep(closeTask(record, task, context)),
    admit(call: HostCall) {
      const out = admitCall(host, record, call, context);
      record = freeze(out.record as DispatchRecord);
      return out.result;
    },
    observe: (call: HostCall, result: HostResult) => keep(observeCall(record, call, result, context)),
    report: (dispatch: string, report: Parameters<typeof reportExecution>[1]['report']) =>
      keep(reportExecution(record, { dispatch, report }, context)),
    send(dispatch: Dispatch, worker = `w${calls + 1}`) {
      const call = callOf(dispatch, `c${++calls}`);
      expect(self.admit(call)).toEqual({ status: 'marked', dispatch: dispatch.id });
      const resume = dispatch.action === 'resume';
      return self.observe(call, {
        ok: true,
        result: resume ? { success: true, resumedAgentId: dispatch.child } : { isAsync: true, agentId: worker },
      });
    },
  };
  return self;
}

function callOf(dispatch: Dispatch, call: string): HostCall {
  const resume = dispatch.action === 'resume';
  return {
    session: 's1',
    call,
    fromChild: false,
    tool: resume ? 'SendMessage' : 'Agent',
    arguments: resume
      ? { to: dispatch.child, message: dispatch.line }
      : {
          subagent_type: 'celetis:worker',
          model: dispatch.pair.model,
          effort: dispatch.pair.effort,
          prompt: dispatch.line,
        },
  };
}
function ready(result: Result): Dispatch {
  if (result.status !== 'ready') throw new Error(JSON.stringify(result));
  return result.dispatch;
}
const act = (dispatch: Dispatch) => [dispatch.action, dispatch.attempt, dispatch.round, dispatch.level];
function refusal(result: Result, status: string, part: string): void {
  expect(result).toMatchObject({ status, reason: expect.stringContaining(part) });
}
function refuses(act: () => unknown, part: string): void {
  expect(act).toThrow(DispatchError);
  expect(act).toThrow(part);
}

function closed() {
  const s = session();
  s.send(ready(s.next()));
  s.send(ready(s.gate('pass')));
  s.close();
  return s;
}

test('a task goes from the first spawn to a close', () => {
  const s = session();
  const first = ready(s.next());
  expect(act(first)).toEqual(['spawn', 1, 0, 1]);
  expect(first.line).toBe(`CAP: J1 V1 B1 N1 S1 X0 = 5 → sonnet/medium [dispatch ${uuid(1)}]`);
  expect(s.send(first)).toMatchObject({ status: 'recorded', result: 'started' });
  refusal(s.close(), 'refused', 'needs a gate pass after the latest implementer');
  const reviewer = ready(s.gate('pass'));
  expect([reviewer.role, ...act(reviewer)]).toEqual(['reviewer', 'spawn', 1, 0, 1]);
  refusal(s.close(), 'refused', 'reviewer dispatch');
  expect(s.send(reviewer)).toMatchObject({ result: 'started' });
  expect(s.close()).toEqual({ status: 'closed', issue, task: '1' });
  refusal(s.next(), 'refused', 'the task is closed');
  expect(validateRecord(s.record, 'claude', 's1')).toEqual(s.record);
});

test('three gate failures stop the task', () => {
  const s = session();
  s.send(ready(s.next()));
  const second = ready(s.gate('fail'));
  expect(act(second)).toEqual(['replace', 2, 0, 2]);
  expect(second.line).toContain('[attempt 2]');
  s.send(second);
  const third = ready(s.gate('fail'));
  expect(act(third)).toEqual(['replace', 3, 0, 3]);
  s.send(third);
  refusal(s.gate('fail'), 'stop', 'attempt 4');
  refusal(s.next(), 'stop', 'attempt 4');
});

test('findings keep the implementer for three rounds, replace it for two, then stop', () => {
  const s = session();
  s.send(ready(s.next()));
  const expected: [Dispatch['action'], number, number, number][] = [
    ['resume', 1, 1, 1],
    ['resume', 1, 2, 1],
    ['resume', 1, 3, 1],
    ['replace', 1, 4, 3],
    ['replace', 1, 5, 3],
  ];
  for (const each of expected) {
    s.send(ready(s.gate('pass')));
    const fix = ready(s.review());
    expect(act(fix)).toEqual(each);
    s.send(fix);
  }
  s.send(ready(s.gate('pass')));
  refusal(s.review(), 'stop', 'fix round 5');
  refusal(s.next(), 'stop', 'fix round 5');
  expect(validateRecord(s.record, 'claude', 's1')).toEqual(s.record);
});

test('a blocked implementer is replaced at level 3', () => {
  const s = session();
  s.send(ready(s.next()));
  expect(act(ready(s.review('blocked')))).toEqual(['replace', 1, 1, 3]);
});

const biased: Score = { digits: score.digits, bias: 1 };

test.each<[string, (s: ReturnType<typeof session>) => Dispatch]>([
  [
    'two blocked reviews',
    (s) => {
      s.send(ready(s.review('blocked')));
      return ready(s.review('blocked'));
    },
  ],
  [
    'five rounds of findings',
    (s) => {
      for (let round = 1; round < 5; round++) {
        s.send(ready(s.gate('pass')));
        s.send(ready(s.review()));
      }
      s.send(ready(s.gate('pass')));
      return ready(s.review());
    },
  ],
])('a changed score keeps a forced replacement after %s', (_name, force) => {
  const s = session();
  s.send(ready(s.next()));
  const forced = force(s);
  expect([forced.action, forced.child]).toEqual(['replace', null]);
  for (const given of [biased, score]) {
    const again = ready(s.next('implementer', task, given));
    expect([again.action, again.child]).toEqual(['replace', null]);
  }
  expect(validateRecord(s.record, 'claude', 's1')).toEqual(s.record);
});

test('a sent replacement ends the forced state', () => {
  const s = session();
  s.send(ready(s.next()));
  s.send(ready(s.review('blocked')), 'w9');
  const fix = ready(s.gate('fail'));
  expect([fix.action, fix.child]).toEqual(['resume', 'w9']);
  const changed = ready(s.next('implementer', task, biased));
  expect([changed.action, changed.child]).toEqual(['resume', 'w9']);
});

test('rounds 1 to 3 resume after a changed score', () => {
  const s = session();
  s.send(ready(s.next()));
  s.send(ready(s.gate('pass')));
  ready(s.review());
  expect(ready(s.next('implementer', task, biased)).action).toBe('resume');
});

test('a reviewer waits for a gate pass, except the first reviewer of final', () => {
  const s = session();
  s.send(ready(s.next()));
  refusal(s.next('reviewer'), 'refused', 'gate pass');
  const reviewer = ready(session().next('reviewer', { issue, task: 'final' }));
  expect([reviewer.role, reviewer.action]).toEqual(['reviewer', 'spawn']);
});

function fixSent() {
  const s = session();
  s.send(ready(s.next()));
  s.send(ready(s.gate('pass')));
  const fix = ready(s.review());
  return { s, fix };
}

test('a gate pass before the findings admits no reviewer', () => {
  const { s } = fixSent();
  refusal(s.next('reviewer'), 'refused', 'gate pass');
});

test('a close needs a new review after the gate pass of a fix', () => {
  const { s, fix } = fixSent();
  s.send(fix);
  s.gate('pass');
  refusal(s.close(), 'refused', 'reviewer dispatch after the gate pass');
});

function mismatched() {
  const s = session();
  s.send(ready(s.next()), 'w1');
  const bad = ready(s.gate('pass'));
  expect(s.send(bad, 'w1')).toMatchObject({ result: 'mismatch' });
  return { s, bad };
}

test('one mismatch gets one fresh child, and a second mismatch stops', () => {
  const { s, bad } = mismatched();
  refusal(s.close(), 'refused', 'dispatch next 7 1 reviewer');
  refusal(s.next('implementer'), 'refused', 'dispatch next 7 1 reviewer');
  const repair = s.next('reviewer');
  expect(repair).toMatchObject({ status: 'ready', voided: [bad.id] });
  const fresh = ready(repair);
  expect([...act(fresh), fresh.child]).toEqual(['spawn', 1, 0, 1, null]);
  expect(fresh.id).not.toBe(bad.id);
  expect(s.send(fresh, 'w1')).toMatchObject({ result: 'mismatch' });
  refusal(s.next('reviewer'), 'setup', fresh.id);
});

test('an unsent dispatch is repeated, a changed score voids it, and a sent one stops', () => {
  const s = session();
  const first = ready(s.next());
  expect(ready(s.next())).toEqual(first);
  const biased = s.next('implementer', task, { digits: score.digits, bias: 1 });
  expect(biased).toMatchObject({ status: 'ready', voided: [first.id] });
  const second = ready(biased);
  expect(second.id).not.toBe(first.id);
  expect(second.line).toContain('= 5 +b1');
  s.admit(callOf(second, 'c1'));
  refusal(s.next('implementer', task, { digits: score.digits, bias: 1 }), 'setup', 'sent with no execution');
});

test('a failed call is voided by the next request', () => {
  const s = session();
  const first = ready(s.next());
  const call = callOf(first, 'c1');
  s.admit(call);
  expect(s.observe(call, { ok: false, error: 'no slot' })).toMatchObject({ result: 'failed', reason: null });
  expect(s.next()).toMatchObject({ status: 'ready', voided: [first.id] });
});

test('a result with no worker ID is incomplete and stops', () => {
  const s = session();
  const call = callOf(ready(s.next()), 'c1');
  s.admit(call);
  expect(s.observe(call, { ok: true, result: { isAsync: true } })).toMatchObject({ result: 'incomplete' });
  refusal(s.next(), 'setup', 'no usable worker identity');
});

const report = 'Resumed agent. Its final report is not in this message.';
const resumed = (id: string) => ({
  success: true,
  message: report,
  inlineHandback: { handback: 'send', handbackReport: { text: 'done', toolUseId: 't1' }, toolsUsed: ['Bash'] },
  pin: { id, name: id, ref: 'e4305d' },
});
test.each<[string, JsonValue, string, Result['status']]>([
  ['the resumed form', resumed('w1'), 'started', 'ready'],
  ['the resumed form as JSON text', [{ type: 'text', text: JSON.stringify(resumed('w1')) }], 'started', 'ready'],
  [
    'the queued form',
    { ...resumed('w1'), message: 'Teammate "t1" is already running; queued your message for its next turn.' },
    'started',
    'ready',
  ],
  ['the resumed form of another child', resumed('w9'), 'mismatch', 'refused'],
  ['the resumed form with no pin', { success: true, message: report }, 'incomplete', 'setup'],
  ['the resumed form with no success', { ...resumed('w1'), success: false }, 'incomplete', 'setup'],
  [
    'a message that was not delivered',
    { ...resumed('w1'), message: `Agent was not resumed, and your message was not delivered. ${report.slice(15)}` },
    'incomplete',
    'setup',
  ],
  [
    'the resumed form with one more sentence',
    { ...resumed('w1'), message: `${report} It may not have received this message.` },
    'incomplete',
    'setup',
  ],
])('on Claude a resume with %s', (_name, native, result, next) => {
  const s = session();
  s.send(ready(s.next()));
  s.send(ready(s.gate('pass')));
  const call = callOf(ready(s.review()), 'c3');
  s.admit(call);
  expect(s.observe(call, { ok: true, result: native })).toMatchObject({ result });
  expect(s.gate('pass').status).toBe(next);
  expect(validateRecord(s.record, 'claude', 's1')).toEqual(s.record);
});

test('the result of an unknown call changes nothing', () => {
  const s = session();
  const call = callOf(ready(s.next()), 'c1');
  s.admit(call);
  const before = s.record;
  expect(s.observe({ ...call, call: 'c9' }, { ok: true, result: { isAsync: true, agentId: 'w1' } })).toEqual({
    status: 'ignored',
  });
  expect(s.record).toBe(before);
});

test.each<[string, (call: HostCall, line: string) => Partial<HostCall>, string]>([
  ['a call from a child', () => ({ fromChild: true }), 'inside a child'],
  [
    'a changed CAP line',
    (c, line) => ({ arguments: { ...c.arguments, prompt: line.replace('J1', 'J2') } }),
    'first message line',
  ],
  ['another model', (c) => ({ arguments: { ...c.arguments, model: 'opus' } }), 'model must be sonnet'],
  ['another effort', (c) => ({ arguments: { ...c.arguments, effort: 'high' } }), 'effort must be medium'],
  [
    'another agent type',
    (c) => ({ arguments: { ...c.arguments, subagent_type: 'general-purpose' } }),
    'agent type must be celetis:worker',
  ],
  [
    'an unknown dispatch',
    (c, line) => ({ arguments: { ...c.arguments, prompt: line.replace(uuid(1), uuid(9)) } }),
    'unknown dispatch',
  ],
  ['no CAP line', (c) => ({ arguments: { ...c.arguments, prompt: 'build it' } }), 'needs a CAP line'],
  ['the wrong tool', (_c, line) => ({ tool: 'SendMessage', arguments: { to: 'w1', message: line } }), 'needs Agent'],
])('admitCall denies %s', (_name, change, part) => {
  const s = session();
  const dispatch = ready(s.next());
  const call = callOf(dispatch, 'c1');
  const before = s.record;
  expect(s.admit({ ...call, ...change(call, dispatch.line) })).toMatchObject({
    status: 'denied',
    reason: expect.stringContaining(part),
  });
  expect(s.record).toBe(before);
});

test('admitCall passes an unrelated call and marks a dispatch for one call only', () => {
  const s = session();
  const dispatch = ready(s.next());
  const call = callOf(dispatch, 'c1');
  const unrelated = { ...call, arguments: { subagent_type: 'Explore', prompt: 'look' } };
  expect(s.admit(unrelated)).toEqual({ status: 'pass' });
  expect(s.admit(call)).toEqual({ status: 'marked', dispatch: dispatch.id });
  const marked = s.record;
  expect(s.admit(call)).toEqual({ status: 'marked', dispatch: dispatch.id });
  expect(s.record).toBe(marked);
  expect(s.admit({ ...call, call: 'c2' })).toMatchObject({ reason: expect.stringContaining('already sent') });
});

function codexReport(dispatch: Dispatch, args: Record<string, string> = {}) {
  return {
    call: {
      tool: 'collaboration.spawn_agent',
      arguments: {
        message: dispatch.line,
        model: 'sonnet',
        reasoning_effort: 'medium',
        fork_turns: 'none',
        ...args,
      },
      result: { task_name: '/root/a' },
    },
    outcome: { result: 'started' as const, child: '/root/a', model: null, effort: null },
  };
}

test('on Codex a report records a spawn once', () => {
  const s = session('codex');
  const dispatch = ready(s.next());
  expect(s.report(dispatch.id, codexReport(dispatch))).toEqual({
    status: 'reported',
    dispatch: dispatch.id,
    result: 'started',
  });
  refusal(s.report(dispatch.id, codexReport(dispatch)), 'refused', 'already has execution evidence');
});

test('on Codex a first wrong call is refused, and a wrong repair stops for setup', () => {
  const s = session('codex');
  const first = ready(s.next());
  refusal(s.report(first.id, codexReport(first, { fork_turns: 'all' })), 'refused', 'isolated child');
  const repair = ready(s.next());
  refusal(s.report(repair.id, codexReport(repair, { model: 'opus' })), 'setup', 'model must be sonnet');
});

test('on Codex an unsupported operation stops for setup', () => {
  const s = session('codex');
  const dispatch = ready(s.next());
  const report = { call: null, outcome: { result: 'unsupported' as const, error: 'no spawn tool' } };
  refusal(s.report(dispatch.id, report), 'setup', 'no spawn tool');
});

test('on Claude the host hook records, and a report is refused', () => {
  const s = session();
  const dispatch = ready(s.next());
  refusal(s.report(dispatch.id, codexReport(dispatch)), 'refused', 'the host hook records');
});

function historical() {
  const s = session('codex');
  const first = ready(s.next());
  s.report(first.id, codexReport(first));
  s.gate('pass');
  const record = s.record;
  const old = (schema: 1 | 2 | 3) => {
    const key = schema === 3 ? issue : 7;
    return {
      ...record,
      schema,
      tasks: record.tasks.map((each) => ({ ...each, issue: key })),
      dispatches: record.dispatches.map(({ sent: _sent, execution, ...each }) => ({
        ...each,
        issue: key,
        execution:
          execution && schema === 1
            ? { ...execution, report: { host: 'codex', session: 's1', ...execution.report } }
            : execution,
      })),
    };
  };
  const converted = {
    ...record,
    dispatches: record.dispatches.map((each) => ({
      ...each,
      sent: each.execution ? { call: null, time: 'T' } : null,
    })),
  };
  return { old, converted };
}

test.each([1, 2, 3] as const)('a schema %i record converts to schema 4', (schema) => {
  const { old, converted } = historical();
  expect(converted.dispatches.map((each) => each.sent)).toEqual([{ call: null, time: 'T' }, null]);
  expect(convertDispatchRecord(freeze(old(schema)), 'codex', 's1', schema)).toEqual(converted);
});

test('conversion refuses a report of another session and another schema', () => {
  const { old } = historical();
  const foreign = structuredClone(old(1));
  Object.assign(foreign.dispatches[0]?.execution?.report as object, { session: 's2' });
  refuses(() => convertDispatchRecord(foreign, 'codex', 's1', 1), 'dispatches[0].execution.report.session');
  refuses(() => convertDispatchRecord({ ...old(3), schema: 2 }, 'codex', 's1', 3), 'invalid schema');
});

type Mutable = {
  [key: string]: unknown;
  tasks: (Record<string, unknown> & { entries: { kind: string; id?: string }[] })[];
  dispatches: { id: string; line: string; execution: { report: { outcome: { child: string } } } }[];
};
test.each<[string, (record: Mutable) => unknown, string]>([
  ['the attempt', (r) => Object.assign(r.tasks[0] as object, { attempt: 2 }), 'tasks[0].attempt'],
  ['the round', (r) => Object.assign(r.tasks[0] as object, { round: 1 }), 'tasks[0].round'],
  ['the escalation', (r) => Object.assign(r.tasks[0] as object, { escalated: true }), 'tasks[0].escalated'],
  [
    'the child of a report',
    (r) => Object.assign(r.dispatches[0]?.execution.report.outcome as object, { child: 'other' }),
    'dispatch.execution.result',
  ],
  [
    'a deleted gate pass',
    (r) => Object.assign(r.tasks[0] as object, { entries: r.tasks[0]?.entries.filter((e) => e.kind !== 'gate') }),
    'reviewer gate',
  ],
  [
    'a deleted review',
    (r) => {
      const reviewer = r.dispatches.pop();
      Object.assign(r.tasks[0] as object, { entries: r.tasks[0]?.entries.filter((e) => e.id !== reviewer?.id) });
    },
    'tasks[0].closed',
  ],
  ['an extra field', (r) => Object.assign(r, { extra: true }), 'invalid extra'],
  ['the schema', (r) => Object.assign(r, { schema: 5 }), 'invalid schema'],
])('validateRecord refuses %s', (_name, change, part) => {
  const record = structuredClone(closed().record) as unknown as Mutable;
  change(record);
  refuses(() => validateRecord(record, 'claude', 's1'), part);
});

test('validateRecord refuses a changed CAP line', () => {
  const s = session();
  s.next();
  const record = structuredClone(s.record);
  const dispatch = record.dispatches[0] as Dispatch;
  dispatch.line = dispatch.line.replace('J1', 'J2');
  refuses(() => validateRecord(record, 'claude', 's1'), 'dispatches[0].line');
});

test('validateRecord refuses another host and another session', () => {
  const { record } = closed();
  refuses(() => validateRecord(record, 'codex', 's1'), 'invalid host');
  refuses(() => validateRecord(record, 'claude', 's2'), 'invalid session');
});

test('only a first-line CAP line names a dispatch', () => {
  const line = ready(session().next()).line;
  expect(dispatchIdOf(`${line}\nbrief`)).toBe(uuid(1));
  expect(dispatchIdOf(`brief\n${line}`)).toBeNull();
  expect(namedDispatch('claude', { tool: 'Agent', arguments: { prompt: `${line}\nbrief` } })).toBe(uuid(1));
  expect(namedDispatch('claude', { tool: 'Agent', arguments: { prompt: `brief\n${line}` } })).toBeNull();
  expect(namedDispatch('claude', { tool: 'Read', arguments: { prompt: line } })).toBeNull();
});

test.each([
  ['claude', true],
  ['codex', false],
  ['opencode', true],
] as const)('the hook of %s observes: %p', (host, observed) => {
  expect(observes(host)).toBe(observed);
});

test('validateExecutionReport names the wrong field', () => {
  const call = { tool: 'Agent', arguments: {}, result: null };
  const outcome = { result: 'failed', noWorkerStarted: true, error: 'no slot' };
  refuses(() => validateExecutionReport({ call, outcome, extra: true }), 'invalid report.extra');
  refuses(() => validateExecutionReport({ call: null, outcome }), 'invalid report.call');
  refuses(
    () => validateExecutionReport({ call, outcome: { ...outcome, noWorkerStarted: false } }),
    'invalid report.outcome.noWorkerStarted',
  );
});

test('an empty session, a wrong task, and a wrong digit are refused', () => {
  refuses(() => emptyRecord('claude', ''), 'invalid session');
  refuses(() => session().next('implementer', { issue, task: 'x' }), 'invalid task');
  refuses(
    () => session().next('implementer', task, { digits: [3, 1, 1, 1, 1, 0], bias: 0 }),
    'invalid score.digits[0]',
  );
});
