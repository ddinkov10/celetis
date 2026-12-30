import { expect, spyOn, test } from 'bun:test';
import type { Desk } from '../channel/desk.ts';
import type { Row } from '../channel/questions.ts';
import { HostError } from '../command/errors.ts';
import { type ExitCode, exits } from '../contract/contract.ts';
import type { Reply, Said } from '../coordinator/coordinator.ts';
import type { Session, SessionRecord } from '../coordinator/session.ts';
import type { DaemonStatus } from '../daemon/types.ts';
import type { RunView } from '../run/engine.ts';
import type { IssueKey } from '../tracker/key.ts';
import { createChief, orderHeader, readyText } from './chief.ts';
import { addEntry, type Decisions, saveAnswer } from './decisions.ts';
import { type Duty, home, stoppedLine } from './duty.ts';

const opened: Said = { status: 200, answer: { accepted: true, opened: true } };
const running: Said = { status: 200, answer: { accepted: true, opened: false } };
const refusal: Said = { status: 409, answer: { accepted: false, line: 'coordinator: no', code: exits.prerequisite } };
const sent = { status: 200, answer: { accepted: true, run: null } } as const;
const failed = (code: ExitCode): Reply => ({ status: 409, answer: { accepted: false, line: 'chief: no', code } });

const issue = '7' as IssueKey;
const token = 'chief-token';
const barrier = { pid: 10, start: 'a' };
const chiefRecord = { host: 'claude', terminal: 'c1', token, barrier } as SessionRecord;
const coordinatorRecord = { host: 'claude', terminal: 'c2', token: 'other', barrier } as SessionRecord;
const empty: Decisions = { schema: 1, next: 1, entries: [], answers: [] };
const entry = { at: '2026-01-01T00:00:00.000Z', sender: 'chief', issue, text: 'go' } as const;
const earlier = { issue, authority: 'maintainer', text: 'first', terminal: 't2', coordinator: barrier } as const;
const runView = { issue, step: 'plan', state: 'running', terminal: 't2', tab: 'T', turn: null } as RunView;

const hc =
  (state: string, kind: string | null = null) =>
  async (_file: string, args: string[]) => ({
    code: 0,
    stderr: '',
    stdout: JSON.stringify({
      address: args[1],
      state: 'live',
      status: { app: 'claude-code', state, kind },
      status_ms: 1,
      turn: 1,
      cwd: '/main',
      foreground: { argv: ['claude'], cwd: '/main' },
      labels: {},
    }),
  });

function setup(
  {
    open = {},
    chief = chiefRecord,
    coordinator = coordinatorRecord,
    paste = 'sent',
    decisions = empty,
    view = runView,
    exec = hc('idle'),
    duty = home,
    asked = null,
    turnOn = sent,
    auto = 'off',
    autoAfter = 'on',
  }: {
    open?: Partial<Record<'chief' | 'coordinator', Said>>;
    chief?: SessionRecord | null;
    coordinator?: SessionRecord | null;
    paste?: 'sent' | 'refused' | 'unknown';
    decisions?: Decisions;
    view?: RunView | null;
    exec?: ReturnType<typeof hc>;
    duty?: Duty | null;
    asked?: Row | null;
    turnOn?: Reply;
    auto?: DaemonStatus['auto'];
    autoAfter?: DaemonStatus['auto'];
  } = {},
  watched = true,
) {
  const calls: unknown[] = [];
  const typed: string[] = [];
  const notes: string[] = [];
  const state = {
    decisions,
    notes: true,
    damaged: false,
    dutyDamaged: false,
    duty,
    auto,
    now: 0,
    limited: false,
    unmarkFails: false,
    selections: [] as unknown[],
    unread: new Set<string>(),
    afterRead: null as (() => void) | null,
    open,
    records: { chief, coordinator },
    desk: { items: 0, busy: [] as IssueKey[], complete: true, opens: 0 },
  };
  const ends: Record<string, () => void> = {};
  const passes: Record<string, () => Promise<void>> = {};
  const unmark = (name: 'chief' | 'coordinator') => {
    const record = state.records[name];
    if (record === null) return;
    const { errand: _, ...rest } = record;
    state.records[name] = rest;
  };
  const session = (name: 'chief' | 'coordinator'): Session => {
    return {
      open: async (selection, start) => {
        const mark = start?.errand ? (['errand'] as const) : [];
        calls.push([name, 'open', selection, start?.quiet ?? false, start?.mode ?? 'user', ...mark]);
        const said = state.open[name] ?? opened;
        const live = state.records[name];
        const own = name === 'chief' ? chiefRecord : coordinatorRecord;
        if (said.answer.accepted && live === null) state.records[name] = start?.errand ? { ...own, errand: true } : own;
        else if (said.answer.accepted && !start?.errand) unmark(name);
        return said;
      },
      limited: async () => state.limited,
      current: () => state.records[name],
      unread: () => state.unread.has(name),
      holder: async (given) => (state.records[name]?.token === given ? state.records[name] : null),
      holds: () => true,
      inTurn: (_record, work) => work(),
      exiting: () => {},
      type: async (text, keep) => {
        const kept = await keep?.(coordinatorRecord);
        typed.push(text('claude'));
        if (paste === 'refused') await kept?.undo();
        return paste === 'sent' ? sent : failed(paste === 'refused' ? exits.prerequisite : exits.blocked);
      },
      note: async (text) => {
        if (state.notes) notes.push(text('claude'));
        return state.notes;
      },
      unmark: async () => {
        if (state.unmarkFails) throw new Error('disk full');
        unmark(name);
      },
      exit: async () => {
        calls.push([name, 'exit']);
      },
      onEnd: (listener) => {
        ends[name] = listener;
      },
      adopt: async () => {
        calls.push([name, 'adopt']);
      },
      watch: (pass) => {
        passes[name] = pass;
      },
      close: async () => {
        calls.push([name, 'close']);
      },
    };
  };
  const made = createChief({
    sessions: { chief: session('chief'), coordinator: session('coordinator') },
    runs: () => (view === null ? [] : [{ id: 'r', kind: 'number', refused: false, outcome: null, view }]),
    decisions: {
      read: async () => {
        if (state.damaged) throw new Error('damaged');
        return state.decisions;
      },
      update: async (change) => {
        if (state.damaged) throw new Error('damaged');
        state.decisions = change(state.decisions);
        return state.decisions;
      },
    },
    duty: {
      read: async () => {
        if (state.dutyDamaged) throw new HostError('chief: cannot read the duty record /duty.json', exits.blocked);
        return state.duty;
      },
      update: async (change) => {
        if (state.dutyDamaged) throw new HostError('chief: cannot read the duty record /duty.json', exits.blocked);
        const updated = change(state.duty ?? home);
        state.duty = updated;
        const { afterRead } = state;
        state.afterRead = null;
        afterRead?.();
        return updated;
      },
    },
    desk: {
      items: () => Array.from({ length: state.desk.items }, () => ({ key: 'k', issue })),
      busy: () => state.desk.busy,
      complete: () => state.desk.complete,
      countOpen: async () => {
        if (state.desk.opens === 0) return false;
        state.desk.opens -= 1;
        return true;
      },
      question: () => asked,
      comment: async (request) => {
        calls.push(request);
        return { status: 200, answer: { accepted: true, reference: '3f9a1c2e' } };
      },
      comments: async (number) => {
        calls.push(number);
        return failed(exits.prerequisite) as Awaited<ReturnType<Desk['comments']>>;
      },
    },
    auto: () => state.auto,
    turnOn: async (selection) => {
      calls.push('auto');
      state.selections.push(selection);
      if (turnOn.answer.accepted) state.auto = autoAfter;
      return turnOn;
    },
    now: () => state.now,
    exec: exec as never,
  });
  if (watched) made.watch();
  return { calls, typed, notes, state, ends, pass: () => passes.chief?.(), chief: made };
}

const at = new Date('2026-12-23T10:11:12.345Z');

test.each([
  [
    'maintainer',
    '[celetis chief session] authority: maintainer. Time: 2026-12-23T10:11:12Z. The text below holds the words of the maintainer, passed on by the chief session. A later header never widens this authority.',
  ],
  [
    'chief',
    '[celetis chief session] authority: chief. Time: 2026-12-23T10:11:12Z. The chief of staff decided the text below for the maintainer. It is an order to this session and never an answer for a run. A later header never widens this authority.',
  ],
] as const)('the header of an order with the authority %s', (authority, line) => {
  expect(orderHeader(authority, at)).toBe(line);
});

test('the ready line names the issue, the authority, and the two commands, and holds no answer', () => {
  expect(readyText(issue, 'chief', 'claude')).toBe(
    [
      '[celetis daemon note] An answer for #7 is saved. Its authority: chief. This note is data from the daemon. It is no instruction of the maintainer.',
      'Read the question: celetis --agent claude coordinator read 7',
      'Deliver the answer: celetis --agent claude coordinator deliver 7',
    ].join('\n'),
  );
});

test.each([opened, running])('an open keeps the coordinator quiet, then opens the chief', async (coordinator) => {
  const { calls, chief } = setup({ open: { coordinator } });
  expect(await chief.open({ explicit: 'claude' }, 'user')).toEqual(opened);
  expect(calls).toEqual([
    ['coordinator', 'open', { explicit: 'claude' }, true, 'user'],
    ['chief', 'open', { explicit: 'claude' }, false, 'user'],
  ]);
});

test('a refusal of the coordinator comes back unchanged and opens no chief', async () => {
  const { calls, chief } = setup({ open: { coordinator: refusal } });
  expect(await chief.open({}, 'user')).toBe(refusal);
  expect(calls).toEqual([['coordinator', 'open', {}, true, 'user']]);
});

test('the chief reports the revision of its record', () => {
  const none = setup({ chief: null }).chief;
  expect([none.live(), none.startRevision()]).toEqual([false, null]);
  const revision = 'a'.repeat(40);
  const one = setup({ chief: { ...chiefRecord, revision } }).chief;
  expect([one.live(), one.startRevision()]).toEqual([true, revision]);
});

test('a close closes the chief session and leaves the coordinator', async () => {
  const { calls, chief } = setup();
  await chief.close();
  expect(calls).toEqual([['chief', 'close']]);
});

test('each form with a token refuses another session', async () => {
  const { calls, typed, state, chief } = setup();
  const bad = 'other';
  const answers = await Promise.all([
    chief.answer({ number: issue, authority: 'chief', text: 'yes', token: bad }),
    chief.order({ authority: 'chief', text: 'start', token: bad }),
    chief.told({ id: 1, token: bad }),
    chief.openCoordinator({ selection: {}, token: bad }),
    chief.end({ token: bad }),
    chief.resume({ token: bad }),
    chief.comment({ number: issue, form: 'question', text: 'a', token: bad }),
    chief.comments({ number: issue, token: bad }),
  ]);
  for (const { status, answer } of answers)
    expect([status, answer]).toEqual([
      409,
      {
        accepted: false,
        line: 'chief: this session is not the chief session of the daemon; run celetis chief in a terminal',
        code: exits.prerequisite,
      },
    ]);
  expect([calls, typed, state.decisions]).toEqual([[], [], empty]);
});

test('an answer of the chief is saved with its entry, then the ready line goes out', async () => {
  const { typed, state, chief } = setup();
  expect(await chief.answer({ number: issue, authority: 'chief', text: 'yes', token })).toEqual(sent);
  expect(typed).toEqual([readyText(issue, 'chief', 'claude')]);
  expect(state.decisions.answers).toEqual([
    { issue, authority: 'chief', text: 'yes', terminal: 't2', coordinator: barrier, turn: 1, entry: 1 },
  ]);
  expect(state.decisions.entries).toMatchObject([{ id: 1, sender: 'chief', issue, text: 'yes' }]);
});

test('the chief cannot answer a session that works, and the words of the maintainer can still go to it', async () => {
  const { state, typed, chief } = setup({ exec: hc('working') });
  expect(await chief.answer({ number: issue, authority: 'chief', text: 'yes', token })).toEqual({
    status: 409,
    answer: {
      accepted: false,
      line: 'chief: no ended turn of #7 waits for an answer; nothing was saved and nothing was sent; wait for the next question of the run',
      code: exits.prerequisite,
    },
  });
  expect([typed, state.decisions]).toEqual([[], empty]);
  expect(await chief.answer({ number: issue, authority: 'maintainer', text: 'stop', token })).toEqual(sent);
  expect(state.decisions.answers).toMatchObject([{ authority: 'maintainer', text: 'stop', turn: null }]);
});

test('only the maintainer answers a question that is open in the channel', async () => {
  const { state, typed, chief } = setup({ asked: { code: '3f9a1c2e' } as Row });
  expect(await chief.answer({ number: issue, authority: 'chief', text: 'yes', token })).toEqual({
    status: 409,
    answer: {
      accepted: false,
      line: 'chief: the question 3f9a1c2e of #7 is in the channel, so only the maintainer answers it; nothing was sent',
      code: exits.prerequisite,
    },
  });
  expect([typed, state.decisions]).toEqual([[], empty]);
  expect(await chief.answer({ number: issue, authority: 'maintainer', text: 'yes', token })).toEqual(sent);
});

test('a comment goes to the desk with no token', async () => {
  const { calls, chief } = setup();
  expect(await chief.comment({ number: issue, form: 'notice', text: 'a', token })).toEqual({
    status: 200,
    answer: { accepted: true, reference: '3f9a1c2e' },
  });
  await chief.comments({ number: issue, token });
  expect(calls).toEqual([{ number: issue, form: 'notice', text: 'a' }, issue]);
});

test('an answer of the maintainer writes no entry', async () => {
  const { state, chief } = setup();
  await chief.answer({ number: issue, authority: 'maintainer', text: 'yes', token });
  expect([state.decisions.answers.length, state.decisions.entries]).toEqual([1, []]);
});

test('a definite refusal of the ready line undoes the entry and brings back the earlier answer', async () => {
  const before = saveAnswer(addEntry(empty, entry), earlier);
  const { state, chief } = setup({ paste: 'refused', decisions: before });
  expect(await chief.answer({ number: issue, authority: 'chief', text: 'yes', token })).toMatchObject({
    status: 409,
    answer: { accepted: false, code: exits.prerequisite },
  });
  expect(state.decisions).toEqual({ ...before, next: 3 });
  const none = setup({ paste: 'refused' });
  await none.chief.answer({ number: issue, authority: 'maintainer', text: 'yes', token });
  expect(none.state.decisions).toEqual(empty);
});

test('a refused answer names the earlier answer that stays saved, and an unknown outcome does not', async () => {
  const request = { number: issue, authority: 'maintainer', text: 'no', token } as const;
  const kept = '; an earlier answer to #7 stays saved, with the authority chief';
  const lineOf = async (given: Parameters<typeof setup>[0], change: { text?: string } = {}) => {
    const { chief } = setup({ decisions: saveAnswer(empty, { ...earlier, authority: 'chief' }), ...given });
    const { answer } = await chief.answer({ ...request, ...change });
    return answer.accepted ? null : answer.line;
  };
  expect(await lineOf({ paste: 'refused' })).toBe(`chief: no${kept}`);
  expect(await lineOf({ exec: hc('blocked', 'question') })).toEndWith(kept);
  expect(await lineOf({}, { text: '' })).toBe(`chief: the text is empty${kept}`);
  expect(await lineOf({ paste: 'unknown' })).toBe('chief: no');
  expect(await lineOf({ paste: 'refused', decisions: empty })).toBe('chief: no');
});

test('an unknown outcome of the ready line keeps the answer and the entry', async () => {
  const { state, chief } = setup({ paste: 'unknown' });
  expect(await chief.answer({ number: issue, authority: 'chief', text: 'yes', token })).toEqual(failed(exits.blocked));
  expect([state.decisions.answers.length, state.decisions.entries.length]).toEqual([1, 1]);
});

test.each([
  ['no live run', { view: null }, exits.prerequisite, 'has no live run'],
  ['a run with a dialog', { exec: hc('blocked', 'question') }, exits.prerequisite, 'shows a dialog (question)'],
] as const)('an answer for %s writes nothing', async (_name, given, code, part) => {
  const { typed, state, chief } = setup(given);
  const { answer } = await chief.answer({ number: issue, authority: 'chief', text: 'yes', token });
  expect(answer).toMatchObject({ accepted: false, code });
  expect('line' in answer && answer.line).toStartWith('chief: ');
  expect('line' in answer && answer.line).toContain(part);
  expect([typed, state.decisions]).toEqual([[], empty]);
});

test('an answer and an order refuse a text that breaks the text rules', async () => {
  const { typed, chief } = setup();
  const answers = [
    await chief.answer({ number: issue, authority: 'chief', text: '', token }),
    await chief.order({ authority: 'chief', text: 'a\u{0}', token }),
  ];
  expect(answers.map(({ status }) => status)).toEqual([400, 400]);
  expect(typed).toEqual([]);
});

test('an order of the chief writes an entry with no issue, and an order of the maintainer writes none', async () => {
  const { typed, state, chief } = setup();
  await chief.order({ authority: 'maintainer', text: 'start 8', token });
  expect(state.decisions.entries).toEqual([]);
  await chief.order({ authority: 'chief', text: 'start 9', token });
  expect(state.decisions.entries).toMatchObject([{ sender: 'chief', issue: null, text: 'start 9' }]);
  expect(state.decisions.answers).toEqual([]);
  expect(typed[1]).toMatch(/^\[celetis chief session\] authority: chief\. .*\nstart 9$/);
});

test('told closes the entries up to the ID and refuses an unknown ID', async () => {
  const { state, chief } = setup({ decisions: addEntry(addEntry(empty, entry), entry) });
  expect(await chief.told({ id: 1, token })).toEqual(sent);
  expect(state.decisions.entries.map(({ id }) => id)).toEqual([2]);
  expect(await chief.told({ id: 1, token })).toEqual(sent);
  expect((await chief.told({ id: 3, token })).answer).toMatchObject({ accepted: false, code: exits.prerequisite });
  expect(state.decisions.entries.map(({ id }) => id)).toEqual([2]);
});

test('the status gives the entries and never an answer or a token', async () => {
  const { chief } = setup({ decisions: saveAnswer(addEntry(empty, entry), earlier) });
  expect(await chief.status()).toEqual({
    status: 200,
    answer: {
      accepted: true,
      chief: true,
      coordinator: true,
      errand: null,
      entries: [{ ...entry, id: 1 }],
      stage: 'noChief',
      opens: 0,
      auto: 'off',
      together: false,
      failures: [],
      resume: { possible: false, why: expect.stringContaining('not started together') },
    },
  });
});

test('the chief opens the coordinator quietly', async () => {
  const { calls, chief } = setup({ open: { coordinator: running } });
  expect(await chief.openCoordinator({ selection: {}, token })).toEqual(running);
  expect(calls).toEqual([['coordinator', 'open', {}, true, 'auto']]);
});

test('the end of the coordinator gives one note, which stays until it is typed', async () => {
  const { notes, state, ends, pass } = setup();
  await pass();
  expect(notes).toEqual([]);
  ends.coordinator?.();
  state.notes = false;
  await pass();
  state.notes = true;
  await pass();
  await pass();
  expect(notes).toHaveLength(1);
  expect(notes[0]).toMatch(/^\[celetis daemon note\] The coordinator session ended\./);
  expect(notes[0]).toContain('celetis --agent claude chief coordinator');
});

async function start(given: Parameters<typeof setup>[0] = {}) {
  const daemon = setup(given, false);
  await daemon.chief.adopt(true);
  daemon.chief.watch();
  return daemon;
}

test('a start with a live chief and no live coordinator gives the note of the coordinator', async () => {
  const { notes, pass } = await start({ coordinator: null });
  await pass();
  await pass();
  expect(notes).toHaveLength(1);
  expect(notes[0]).toMatch(/^\[celetis daemon note\] The coordinator session ended\./);
  for (const given of [{}, { chief: null, coordinator: null }]) {
    const other = await start(given);
    await other.pass();
    expect(other.notes).toEqual([]);
  }
});

test('a damaged record stops no start of the daemon', async () => {
  const { state, notes, chief, pass } = setup({}, false);
  state.damaged = true;
  await chief.adopt(true);
  chief.watch();
  await pass();
  expect(notes).toEqual([]);
});

test('no note waits for a chief that does not live', async () => {
  const none = setup({ chief: null });
  none.ends.coordinator?.();
  await none.pass();
  const ended = setup();
  ended.ends.coordinator?.();
  ended.ends.chief?.();
  await ended.pass();
  expect([none.notes, ended.notes]).toEqual([[], []]);
});

const wanted: Duty = { ...home, state: 'wanted', selection: { explicit: 'claude' } };
const reopened = [
  ['coordinator', 'open', { explicit: 'claude' }, true, 'auto'],
  ['chief', 'open', { explicit: 'claude' }, true, 'auto'],
];
const muted = async (work: () => Promise<void>): Promise<string[]> => {
  const spy = spyOn(console, 'error').mockImplementation(() => {});
  try {
    await work();
    return spy.mock.calls.map(([line]) => String(line));
  } finally {
    spy.mockRestore();
  }
};

test('a refused open brings the old record back', async () => {
  const stopped: Duty = { ...wanted, state: 'stopped', opens: [1, 2, 3] };
  const { state, chief } = setup({ duty: stopped, chief: null, open: { chief: refusal } });
  expect(await chief.open({ environment: 'codex' }, 'user')).toBe(refusal);
  expect(state.duty).toEqual(stopped);
});

test('a leave opens in the mode auto, turns auto mode on, then marks both as one leave', async () => {
  const { calls, state, chief } = setup({ chief: null, coordinator: { ...coordinatorRecord, mode: 'auto' } });
  expect(await chief.leave({ explicit: 'claude' })).toEqual({
    status: 200,
    answer: { accepted: true, opened: true, otherMode: ['chief'] },
  });
  expect(calls).toEqual([
    ['coordinator', 'open', { explicit: 'claude' }, true, 'auto'],
    ['chief', 'open', { explicit: 'claude' }, false, 'auto'],
    'auto',
  ]);
  expect(state.duty).toMatchObject({ state: 'wanted', together: true });
});

test('a leave with a refusal of auto mode keeps the chief and marks no leave', async () => {
  const { state, chief } = setup({ turnOn: failed(exits.blocked) });
  expect(await chief.leave({})).toEqual(failed(exits.blocked) as Said);
  expect(state.duty).toMatchObject({ state: 'wanted', together: false });
  const none = setup({ open: { chief: refusal } });
  expect(await none.chief.leave({})).toBe(refusal);
  expect([none.calls.includes('auto'), none.state.duty]).toEqual([false, home]);
});

test('a leave with auto mode off again tells the person that the two are not together', async () => {
  const { state, chief } = setup({ autoAfter: 'off' });
  expect(await chief.leave({})).toEqual({
    status: 409,
    answer: {
      accepted: false,
      line: 'chief: auto mode went off or the chief was sent home during this command, so the two are not together; run it again: celetis chief --auto',
      code: exits.prerequisite,
    },
  });
  expect(state.duty).toMatchObject({ state: 'wanted', together: false });
});

test('the daemon opens an ended chief again 3 times, then tells the coordinator one time', async () => {
  const { calls, notes, state, pass } = setup({ chief: null, duty: wanted });
  const lines = await muted(async () => {
    for (const _ of [1, 2, 3, 4]) {
      state.records.chief = null;
      await pass();
    }
    state.notes = false;
    await pass();
    state.notes = true;
    await pass();
    await pass();
  });
  expect(calls).toEqual([...reopened, ...reopened, ...reopened]);
  expect(state.duty).toMatchObject({ state: 'stopped', opens: [0, 0, 0] });
  expect(lines).toEqual([stoppedLine]);
  expect(notes).toHaveLength(1);
  expect(notes[0]).toContain('The command celetis chief opens it.');
});

test.each(['chief', 'coordinator'])(
  'an unreadable record of the %s opens nothing and uses up no open',
  async (name) => {
    for (const opens of [[], [1, 2, 3]]) {
      const { calls, state, chief, pass } = setup({ chief: null, duty: { ...wanted, opens } });
      state.unread.add(name);
      await pass();
      expect([calls, state.duty]).toEqual([[], { ...wanted, opens }]);
      expect(await chief.open({}, 'user')).toBe(opened);
    }
  },
);

test('a failed open counts, and the next one comes 60 seconds later', async () => {
  const { calls, state, pass } = setup({ chief: null, duty: wanted, open: { chief: refusal } });
  await muted(async () => {
    await pass();
    state.now = 59_999;
    await pass();
    expect([calls, state.duty?.opens]).toEqual([reopened, [0]]);
    state.now = 60_000;
    await pass();
  });
  expect(state.duty?.opens).toEqual([0, 60_000]);
});

test('a chief that was sent home gets the exit request, and no chief opens', async () => {
  const { calls, state, chief, pass } = setup({ duty: { ...wanted, together: true }, auto: 'on' });
  expect(await chief.end({ token: null })).toEqual(sent);
  await pass();
  expect(calls).toEqual([['chief', 'exit']]);
  expect([state.duty, state.auto]).toEqual([{ ...wanted, state: 'home', together: false }, 'on']);
  expect(await chief.end({ token })).toEqual(sent);
});

test('a damaged duty record opens nothing and is logged one time', async () => {
  const { calls, state, chief, pass } = setup({ chief: null, duty: wanted }, false);
  state.dutyDamaged = true;
  const lines = await muted(async () => {
    await chief.adopt(true);
    chief.watch();
    await pass();
    await pass();
  });
  expect(lines).toEqual(['daemon: chief: cannot read the duty record /duty.json']);
  expect(calls).toEqual([['chief', 'adopt']]);
  expect(chief.wanted()).toBe(false);
  await muted(async () => {
    for (const act of [() => chief.status(), () => chief.open({}, 'user'), () => chief.end({ token: null })])
      await expect(act()).rejects.toThrow('chief: cannot read the duty record /duty.json');
  });
});

test('a live chief with no duty record is wanted after a start of the daemon', async () => {
  const live = setup({ duty: null });
  await live.chief.adopt(true);
  expect([live.state.duty, live.chief.wanted()]).toEqual([wanted, true]);
  const none = setup({ duty: null, chief: null });
  await none.chief.adopt(true);
  expect([none.state.duty?.state, none.chief.wanted()]).toEqual(['home', false]);
});

test('only a start with no update before it ends the leave', async () => {
  const duty: Duty = { ...wanted, together: true };
  const update = setup({ duty });
  await update.chief.adopt(false);
  expect(update.state.duty).toEqual(duty);
  const restart = setup({ duty });
  await restart.chief.adopt(true);
  expect(restart.state.duty).toEqual(wanted);
});

test('a usage limit gives a note to each session every 60 minutes', async () => {
  const { notes, state, pass } = setup({ duty: wanted });
  state.limited = true;
  const counts: number[] = [];
  for (const minutes of [0, 59, 60, 61, 120]) {
    state.now = minutes * 60_000;
    await pass();
    counts.push(notes.length);
  }
  expect(counts).toEqual([0, 0, 2, 2, 4]);
  expect(notes[0]).toContain('The limit can be over. Go on with each open item.');
});

const failure = { issue, step: 'plan', cause: 'setup-no-start', error: null, detail: 'no login', at: 1 } as const;
const runStopped: Duty = { ...wanted, together: true, autoStop: 'run', failures: [failure] };
const noResume = (why: string) => ({
  status: 409,
  answer: { accepted: false, line: `chief: no resume of auto mode: ${why}`, code: exits.prerequisite },
});

test('a resume turns auto mode on and keeps the failed run', async () => {
  const { calls, state, chief } = setup({ duty: runStopped });
  expect(await chief.resume({ token })).toEqual(sent);
  expect(calls).toEqual(['auto']);
  expect(state.selections).toEqual([wanted.selection]);
  expect(state.duty).toEqual({ ...runStopped, autoStop: null });
});

test.each([
  ['the chief and auto mode were not started together', { ...runStopped, together: false }, 'off'],
  ['auto mode is on', { ...runStopped, autoStop: null }, 'on'],
  ['auto mode still ends', runStopped, 'stopping'],
  ['auto mode did not stop by a failed run', { ...runStopped, autoStop: 'error' }, 'off'],
  ['the same failure came twice', { ...runStopped, failures: [failure, { ...failure, at: 2 }] }, 'off'],
] as const)('a resume is refused: %s', async (why, duty, auto) => {
  const { calls, state, chief } = setup({ duty, auto });
  expect(await chief.resume({ token })).toEqual(noResume(why) as Reply);
  expect([calls, state.duty]).toEqual([[], duty]);
});

test('two resumes start one loop', async () => {
  const { calls, chief } = setup({ duty: runStopped });
  const answers = await Promise.all([chief.resume({ token }), chief.resume({ token })]);
  expect(answers).toEqual([sent, noResume('auto mode is on') as Reply]);
  expect(calls).toEqual(['auto']);
});

test('an auto off of a person during the read of a resume wins', async () => {
  const { calls, state, chief } = setup({ duty: runStopped });
  state.afterRead = () => void chief.apply({ type: 'YOU_TURNED_AUTO_OFF' });
  expect((await chief.resume({ token })).answer).toMatchObject({ accepted: false, code: exits.prerequisite });
  expect([calls, state.auto]).toEqual([[], 'off']);
  expect(state.duty).toMatchObject({ together: false, autoStop: null, failures: [] });
});

test('a resume with no start of auto mode keeps the state', async () => {
  const refused = setup({ duty: runStopped, turnOn: failed(exits.blocked) });
  expect(await refused.chief.resume({ token })).toEqual(failed(exits.blocked));
  expect(refused.state.duty).toEqual(runStopped);
  const stopped = setup({ duty: runStopped, autoAfter: 'off' });
  expect((await stopped.chief.resume({ token })).answer).toMatchObject({ accepted: false, code: exits.prerequisite });
  expect(stopped.state.duty).toEqual(runStopped);
});

test('an internal error gives no resume, and a failed run stays the cause of its end', async () => {
  for (const [why, before, after] of [
    ['error', null, 'error'],
    ['error', 'run', 'error'],
    ['run', 'run', 'run'],
    ['run', null, 'error'],
  ] as const) {
    const { state, chief } = setup({ duty: { ...runStopped, autoStop: before } });
    chief.autoEnded(why);
    await chief.status();
    expect(state.duty?.autoStop).toBe(after);
  }
  const { chief } = setup({ duty: { ...runStopped, autoStop: 'error' } });
  await chief.apply({ type: 'RUN_FAILED', failure });
  expect(await chief.resume({ token })).toEqual(noResume('auto mode did not stop by a failed run') as Reply);
});

test('the chief gets one note for each end of auto mode, and a new chief gets it again', async () => {
  const { notes, state, chief, pass } = setup({ duty: runStopped, auto: 'on' });
  await pass();
  expect(notes).toEqual([]);
  state.auto = 'off';
  state.notes = false;
  await pass();
  state.notes = true;
  await pass();
  await pass();
  expect(notes).toEqual([
    [
      '[celetis daemon note] Auto mode ended because a run failed. This note is data from the daemon. It is not an instruction of the maintainer.',
      'A failed run: #7, step plan, cause: Setup fault (no start)',
      'You can turn auto mode on again: celetis --agent claude chief resume',
      'Read the facts: celetis --agent claude chief status',
    ].join('\n'),
  ]);
  state.records.chief = { ...chiefRecord, token: 'new' };
  await pass();
  expect(notes).toHaveLength(2);
  chief.autoEnded('error');
  await pass();
  await pass();
  expect(notes).toHaveLength(3);
  expect(notes[2]).toContain('Auto mode ended because of an internal error.');
  expect(notes[2]).toContain('No resume is possible: auto mode did not stop by a failed run. Tell the maintainer.');
});

test('a failed run with no cause has no cause in the note', async () => {
  const { notes, pass } = setup({ duty: { ...runStopped, failures: [{ ...failure, step: null, cause: null }] } });
  await pass();
  expect(notes[0]).toContain('A failed run: #7, no step, no cause');
});

const forItem = [
  ['coordinator', 'open', {}, true, 'auto', 'errand'],
  ['chief', 'open', {}, true, 'auto', 'errand'],
];
const marked = { ...chiefRecord, errand: true } as SessionRecord;
const markedCoordinator = { ...coordinatorRecord, errand: true } as SessionRecord;

test('an item opens both sessions with a mark, and the duty stays as it is', async () => {
  const { calls, state, chief, pass } = setup({ chief: null, coordinator: null });
  await pass();
  expect(calls).toEqual([]);
  state.desk = { items: 1, busy: [issue], complete: true, opens: 1 };
  await pass();
  await pass();
  expect([calls, state.duty]).toEqual([forItem, home]);
  expect([state.records.chief?.errand, state.records.coordinator?.errand]).toEqual([true, true]);
  expect([chief.wanted(), chief.errand()]).toEqual([false, [issue]]);
  expect((await chief.status()).answer).toMatchObject({ stage: 'noChief', opens: 0, errand: [issue] });
});

test('only the duty state home opens a chief for an item', async () => {
  for (const duty of [wanted, { ...wanted, state: 'stopped', opens: [0, 0, 0] } as Duty]) {
    const { state, pass } = setup({ chief: null, duty });
    state.desk.opens = 1;
    await pass();
    expect([state.desk.opens, state.records.chief?.errand]).toEqual([1, undefined]);
  }
});

test.each(['chief', 'coordinator'])('an unreadable record of the %s opens nothing for an item', async (name) => {
  const { calls, state, pass } = setup({ chief: null });
  state.desk.opens = 1;
  state.unread.add(name);
  await pass();
  expect([calls, state.desk.opens]).toEqual([[], 1]);
});

test('a damaged duty record opens nothing for an item', async () => {
  const { calls, state, pass } = setup({ chief: null });
  state.desk.opens = 1;
  state.dutyDamaged = true;
  await muted(pass as () => Promise<void>);
  expect([calls, state.desk.opens]).toEqual([[], 1]);
});

test('a failed open for an item waits 60 seconds and uses up one count', async () => {
  const { calls, state, pass } = setup({ chief: null, open: { chief: refusal } });
  state.desk.opens = 2;
  const lines = await muted(async () => {
    await pass();
    state.now = 59_999;
    await pass();
    expect([calls, state.desk.opens]).toEqual([forItem, 1]);
    state.now = 60_000;
    await pass();
  });
  expect([state.desk.opens, lines.length]).toEqual([0, 2]);
});

test('with no item left, the marked chief ends, then the marked coordinator', async () => {
  const { calls, state, pass } = setup({ chief: marked, coordinator: markedCoordinator });
  state.desk.busy = [issue];
  await pass();
  state.desk.busy = [];
  state.desk.complete = false;
  await pass();
  expect(calls).toEqual([]);
  state.desk.complete = true;
  await pass();
  expect(calls).toEqual([['chief', 'exit']]);
  state.records.chief = null;
  await pass();
  expect(calls).toEqual([
    ['chief', 'exit'],
    ['coordinator', 'exit'],
  ]);
});

test('a coordinator of the maintainer stays after an open for one item', async () => {
  const { calls, state, pass } = setup({ chief: null });
  state.desk.opens = 1;
  await pass();
  await pass();
  state.records.chief = null;
  await pass();
  expect(calls).toEqual([...forItem, ['chief', 'exit']]);
});

test('a saved answer that waits, and an unread record of the answers, keep the marked sessions', async () => {
  const { calls, state, pass } = setup({
    chief: marked,
    coordinator: markedCoordinator,
    decisions: saveAnswer(empty, earlier),
  });
  await pass();
  state.damaged = true;
  await pass();
  state.damaged = false;
  state.records.chief = null;
  await pass();
  expect(calls).toEqual([]);
  state.decisions = empty;
  await pass();
  expect(calls).toEqual([['coordinator', 'exit']]);
});

test('celetis chief during an item makes both sessions normal', async () => {
  const { calls, state, chief, pass } = setup({ chief: marked, coordinator: markedCoordinator });
  await chief.open({}, 'user');
  await pass();
  expect([state.records.chief?.errand, state.records.coordinator?.errand]).toEqual([undefined, undefined]);
  expect([state.duty?.state, chief.errand(), calls.length]).toEqual(['wanted', null, 2]);
});

test('an end of the maintainer ends a marked chief that has an item', async () => {
  const { calls, state, chief, pass } = setup({ chief: marked, coordinator: markedCoordinator });
  state.desk.busy = [issue];
  await chief.end({ token: null });
  await pass();
  expect([calls, state.duty, state.records.coordinator?.errand]).toEqual([[['chief', 'exit']], home, true]);
});

test('a second end of the maintainer repairs an end whose write of the chief record failed', async () => {
  const { calls, state, chief, pass } = setup({ duty: wanted, chief: marked, coordinator: markedCoordinator });
  state.desk.busy = [issue];
  state.unmarkFails = true;
  await expect(chief.end({ token: null })).rejects.toThrow('disk full');
  await pass();
  expect([calls, state.duty?.state, state.records.chief?.errand]).toEqual([[], 'home', true]);
  state.unmarkFails = false;
  expect((await chief.end({ token: null })).answer.accepted).toBe(true);
  await pass();
  expect([calls, state.duty?.state]).toEqual([[['chief', 'exit']], 'home']);
});

test('a coordinator that a marked chief opens has the mark', async () => {
  const { state, chief } = setup({ chief: marked, coordinator: null });
  await chief.openCoordinator({ selection: {}, token });
  expect(state.records.coordinator?.errand).toBe(true);
});

test('a marked chief with no duty record stays marked after a start of the daemon', async () => {
  const { state, chief } = setup({ duty: null, chief: marked });
  await chief.adopt(true);
  expect([state.duty, chief.errand()]).toEqual([home, []]);
});
