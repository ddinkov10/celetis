import { expect, test } from 'bun:test';
import { type ExitCode, exits } from '../contract/contract.ts';
import type { Reply, Said } from '../coordinator/coordinator.ts';
import type { Session, SessionRecord } from '../coordinator/session.ts';
import type { RunView } from '../run/engine.ts';
import type { IssueKey } from '../tracker/key.ts';
import { createChief, orderHeader, readyText } from './chief.ts';
import { addEntry, type Decisions, saveAnswer } from './decisions.ts';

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
const empty: Decisions = { schema: 1, next: 1, entries: [], answers: [], timeNote: null };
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
  }: {
    open?: Partial<Record<'chief' | 'coordinator', Said>>;
    chief?: SessionRecord | null;
    coordinator?: SessionRecord | null;
    paste?: 'sent' | 'refused' | 'unknown';
    decisions?: Decisions;
    view?: RunView | null;
    exec?: ReturnType<typeof hc>;
  } = {},
  watched = true,
) {
  const calls: unknown[] = [];
  const typed: string[] = [];
  const notes: string[] = [];
  const state = { decisions, notes: true, damaged: false };
  const ends: Record<string, () => void> = {};
  const passes: Record<string, () => Promise<void>> = {};
  const session = (name: 'chief' | 'coordinator'): Session => {
    let record = name === 'chief' ? chief : coordinator;
    return {
      open: async (selection, quiet) => {
        calls.push([name, 'open', selection, quiet ?? false]);
        const said = open[name] ?? opened;
        if (said.answer.accepted) record ??= name === 'chief' ? chiefRecord : coordinatorRecord;
        return said;
      },
      current: () => record,
      holder: async (given) => (record?.token === given ? record : null),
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
    auto: async (request) => {
      calls.push(['auto', request]);
      return sent;
    },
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
  expect(await chief.open({ explicit: 'claude' })).toEqual(opened);
  expect(calls).toEqual([
    ['coordinator', 'open', { explicit: 'claude' }, true],
    ['chief', 'open', { explicit: 'claude' }, false],
  ]);
});

test('a refusal of the coordinator comes back unchanged and opens no chief', async () => {
  const { calls, chief } = setup({ open: { coordinator: refusal } });
  expect(await chief.open({})).toBe(refusal);
  expect(calls).toEqual([['coordinator', 'open', {}, true]]);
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
    chief.unattended({ token: bad }),
    chief.openCoordinator({ selection: {}, token: bad }),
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
    { issue, authority: 'chief', text: 'yes', terminal: 't2', coordinator: barrier },
  ]);
  expect(state.decisions.entries).toMatchObject([{ id: 1, sender: 'chief', issue, text: 'yes' }]);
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
    answer: { accepted: true, chief: true, coordinator: true, entries: [{ ...entry, id: 1 }] },
  });
});

test('unattended calls the auto function of the daemon and returns its answer', async () => {
  const { calls, chief } = setup();
  expect(await chief.unattended({ token })).toBe(sent);
  expect(calls).toEqual([['auto', { on: true, selection: {}, unattended: true }]]);
});

test('the chief opens the coordinator quietly', async () => {
  const { calls, chief } = setup({ open: { coordinator: running } });
  expect(await chief.openCoordinator({ selection: {}, token })).toEqual(running);
  expect(calls).toEqual([['coordinator', 'open', {}, true]]);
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

test('the end of the unattended time gives one note, and a new time drops it', async () => {
  const { notes, chief, pass } = setup();
  chief.time(false);
  chief.time(true);
  await pass();
  expect(notes).toEqual([]);
  chief.time(false);
  await pass();
  await pass();
  expect(notes).toHaveLength(1);
  expect(notes[0]).toMatch(/^\[celetis daemon note\] The unattended time ended\./);
});

// The start of the daemon: the time of a carried auto mode, both adoptions, then the watch.
async function start({ time, ...given }: Parameters<typeof setup>[0] & { time?: true } = {}) {
  const daemon = setup(given, false);
  if (time) daemon.chief.time(true);
  await daemon.chief.adopt();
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

test.each([
  ['a crash in the open time', async () => {}],
  ['a stop, which ends the time', async ({ chief }) => chief.time(false)],
  [
    'a stop with a note that waited',
    async ({ chief, state, pass }) => {
      chief.time(false);
      state.notes = false;
      await pass();
    },
  ],
] as const satisfies [string, (first: ReturnType<typeof setup>) => Promise<void>][])(
  'after %s, the next daemon gives one note that the unattended time ended',
  async (_name, end) => {
    const first = await start();
    first.chief.time(true);
    await end(first);
    const second = await start({ decisions: first.state.decisions });
    await second.pass();
    expect(second.notes).toHaveLength(1);
    expect(second.notes[0]).toMatch(/^\[celetis daemon note\] The unattended time ended\./);
    const third = await start({ decisions: second.state.decisions });
    await third.pass();
    expect(third.notes).toEqual([]);
  },
);

test('a restart that keeps the unattended time gives no note, and its end gives one', async () => {
  const first = await start();
  first.chief.time(true);
  const second = await start({ decisions: first.state.decisions, time: true });
  await second.pass();
  expect(second.notes).toEqual([]);
  second.chief.time(false);
  await second.pass();
  expect(second.notes).toHaveLength(1);
});

test('a time that opens before the adoption, or before the open of the chief, stays over a restart', async () => {
  const adopted = await start({ time: true });
  const later = await start({ chief: null, time: true });
  await later.chief.open({});
  for (const first of [adopted, later]) {
    const next = await start({ decisions: first.state.decisions });
    await next.pass();
    expect(next.notes).toHaveLength(1);
  }
});

test.each([true, false])('a damaged record stops no start of the daemon, with the time open: %p', async (time) => {
  const { state, notes, chief, pass } = setup({}, false);
  state.damaged = true;
  if (time) chief.time(true);
  await chief.adopt();
  chief.watch();
  await pass();
  expect(notes).toEqual([]);
});

test('a new chief gets no note of the time of an earlier chief', async () => {
  const first = await start();
  first.chief.time(true);
  const chief = { ...chiefRecord, barrier: { pid: 11, start: 'b' } } as SessionRecord;
  const second = await start({ chief, decisions: first.state.decisions });
  await second.pass();
  expect(second.notes).toEqual([]);
});

test('no note waits for a chief that does not live', async () => {
  const none = setup({ chief: null });
  none.ends.coordinator?.();
  none.chief.time(false);
  await none.pass();
  const ended = setup();
  ended.ends.coordinator?.();
  ended.ends.chief?.();
  await ended.pass();
  expect([none.notes, ended.notes]).toEqual([[], []]);
});
