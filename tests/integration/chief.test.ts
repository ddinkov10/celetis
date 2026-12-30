import { afterEach, expect, test } from 'bun:test';
import { randomUUID } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { open as openFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createSession, sessionKinds } from '../../engine/lib/coordinator/session.ts';
import { receiveClaudeUsage } from '../../engine/lib/host/claude/usage.ts';
import { hostAdapter } from '../../engine/lib/host/hosts.ts';
import { processStart } from '../../engine/lib/process/identity.ts';
import { repositoryLayout } from '../../engine/lib/state/state.ts';
import {
  atClaude,
  checkout,
  chores,
  closeLab,
  createWork,
  decisions,
  hasChiefHeader,
  type Kind,
  newIssue,
  open,
  openChief,
  readText,
  runView,
  startRun,
  until,
  type World,
  waiting,
} from '../chief-lab.ts';

afterEach(closeLab, 120_000);

const works = 'The run works';
const withCoordinator = 'The coordinator has the question';
const withChief = 'The chief has the question';
const withYou = 'The question waits for you';
const answering = 'The answer goes to the run';
const landed = 'The change landed';
const stopped = 'The run stopped';
const dialog = 'A host dialog waits in the tab';
const undone = 'A new issue undoes the decision';
const tells = 'The chief tells you at your next message';

const authorityNames: Record<string, string> = {
  maintainer: 'You',
  chief: 'The chief',
  coordinator: 'The coordinator',
};

const scene = async () => {
  const w = await open();
  await openChief(w);
  const key = await createWork(w);
  await startRun(w, key);
  const run = `run-${key}`;

  let asks = 0;
  let askedAt = 0;
  let shown = 0;
  let chiefFrom = 0;
  let asker = 'Nobody yet';
  let start = 'Nobody yet';
  let rejectedAfterLanding = false;
  let expected = {
    stage: works,
    decider: 'Nobody yet',
    asker: 'Nobody yet',
    start: 'Nobody yet',
    report: 'Nothing open' as unknown,
  };

  const terminal = (kind: Kind) => w.record(kind)?.terminal ?? '';
  const runTerminal = async () => (await runView(w, key))?.terminal ?? '';
  const answered = () => w.input(run).slice(askedAt);
  const saved = () =>
    decisions(w).answers.find(
      (answer) => answer.issue === key && answer.coordinator.pid === w.record('coordinator')?.barrier.pid,
    );
  const closed = async () =>
    (JSON.parse(await w.celetis(w.project, 'issue', key, 'view')) as { state: string }).state === 'closed';

  const stageNow = async () => {
    if (await closed()) return rejectedAfterLanding ? undone : landed;
    const view = await runView(w, key);
    if (!view?.terminal) return stopped;
    if ((await w.seen(view.terminal)).status?.state === 'blocked') return dialog;
    if (asks === 0 || answered() !== '') return works;
    if (saved()) return answering;
    if (shown === asks) return withYou;
    if (w.input('chief').slice(chiefFrom).includes(`PASS ${key} ${asks}`)) return withChief;
    return view.attention?.state === 'turn-ended' ? withCoordinator : 'The status shows no question';
  };
  const deciderNow = () => {
    const headers = [...answered().matchAll(/\[celetis coordinator session\] authority: (\w+)/g)].map(
      (found) => found[1],
    );
    if (answered().includes('TYPED') || headers.includes('maintainer')) return 'You';
    const authority = headers.at(-1) ?? saved()?.authority;
    return authority ? authorityNames[authority] : 'Nobody yet';
  };
  const facts = async () => {
    const chief = await w.chiefStatus();
    return {
      stage: await stageNow(),
      decider: deciderNow(),
      asker,
      start,
      report: chief.entries.length ? tells : 'Nothing open',
    };
  };
  const step = async (act: () => Promise<unknown>, stage: string, changes: Partial<typeof expected> = {}) => {
    await act();
    expected = { ...expected, stage, ...changes };
    expect(await facts()).toEqual(expected as never);
  };

  const inputHas = (role: string, part: string, from = 0) =>
    until(`"${part}" in the input of ${role}`, () => w.input(role).slice(from).includes(part));
  const text = (content: string) => w.file('text.txt', content);
  const typed = async (into: string, words: string) => {
    await w.hc('send', into, '--', words);
  };

  const asks_ = async () => {
    asks += 1;
    askedAt = w.input(run).length;
    await w.tell(run, { print: `QUESTION ${key} ${asks}`, state: 'working' });
    await w.tell(run, { state: 'idle' });
    await waiting(w, key);
    if (asks === 1) await inputHas('coordinator', `#${key} chore: turn-ended`);
  };
  const send = async (authority: 'coordinator' | 'maintainer', words: string) => {
    const from = w.input(run).length;
    await w.done('coordinator', 'coordinator', 'send', key, text(words), '--as', authority);
    await inputHas(run, words, from);
  };
  const passUp = async () => {
    await w.done('coordinator', 'coordinator', 'pass', text(`PASS ${key} ${asks}`));
    await inputHas('chief', `PASS ${key} ${asks}`, chiefFrom);
  };
  const answer = async (authority: 'chief' | 'maintainer') => {
    const from = w.input('coordinator').length;
    await w.done('chief', 'chief', 'answer', key, text(`ANSWER ${asks}`), '--as', authority);
    await inputHas('coordinator', `An answer for #${key} is saved. Its authority: ${authority}.`, from);
  };
  const deliver = async () => {
    const from = w.input(run).length;
    await w.done('coordinator', 'coordinator', 'deliver', key);
    await inputHas(run, `ANSWER ${asks}`, from);
  };
  const reachYou = async () => {
    await w.tell('chief', { print: `QUESTION ${key} ${asks}` });
    await until('the question on the screen of the chief', async () =>
      (await w.hc('read', terminal('chief'), '--lines', '200', '--json')).includes(`QUESTION ${key} ${asks}`),
    );
    shown = asks;
    asker = 'The chief';
  };
  const youAnswer = async () => {
    const words = `TYPED in the chief tab ${asks}`;
    await typed(terminal('chief'), words);
    await inputHas('chief', words);
    await answer('maintainer');
  };
  const answerInTab = async () => {
    const words = `TYPED in the run tab ${asks}`;
    await typed(await runTerminal(), words);
    await inputHas(run, words);
  };
  const land = async () => {
    const result = await w.cli('land', key, 'test: add the change');
    expect(result.code, result.stdout + result.stderr).toBe(0);
  };
  const stop = async () => {
    await w.tell(run, { exit: 0 });
    await until('the run to stop', async () => !(await runView(w, key)));
  };
  const order = async (authority: 'chief' | 'maintainer') => {
    const from = w.input('coordinator').length;
    await w.done('chief', 'chief', 'order', text(`start #${key}`), '--as', authority);
    await inputHas('coordinator', `[celetis chief session] authority: ${authority}.`, from);
    start = authorityNames[authority] ?? '';
    await startRun(w, key);
  };
  const closeEntries = async () => {
    const last = decisions(w).entries.at(-1);
    if (last) await w.done('chief', 'chief', 'told', String(last.id));
  };
  const reject = async () => {
    const from = w.input('coordinator').length;
    await w.done('chief', 'chief', 'order', text(`undo the decision on #${key}`), '--as', 'maintainer');
    await inputHas('coordinator', `undo the decision on #${key}`, from);
    if (await closed()) {
      await w.lab.createIssue(`undo #${key}`);
      rejectedAfterLanding = true;
    } else await send('maintainer', 'REJECT');
    await closeEntries();
  };
  const restart = async (kind: Kind) => {
    const before = w.spawns(kind).length;
    const token = w.record(kind)?.token;
    await w.kill(terminal(kind));
    await until(`the end of the ${kind}`, () => w.record(kind)?.token !== token);
    if (kind === 'chief') {
      shown = 0;
      chiefFrom = 0;
    } else {
      chiefFrom = w.input('chief').length;
      await w.done('chief', 'chief', 'coordinator');
    }
    await until(`a new ${kind}`, () => w.spawns(kind).length > before);
    await atClaude(w, terminal(kind));
  };
  const showDialog = async () => {
    await w.tell(run, { state: 'blocked:kind=permission' });
    await until('the dialog', async () => (await w.seen(await runTerminal())).status?.state === 'blocked');
  };
  const answerDialog = async () => {
    await w.hc('keys', await runTerminal(), 'enter');
    await w.tell(run, { state: 'idle' });
    await waiting(w, key);
  };

  await step(async () => {}, works);

  return {
    w,
    key,
    run,
    step,
    asks: asks_,
    send,
    passUp,
    answer,
    deliver,
    reachYou,
    youAnswer,
    answerInTab,
    answerDialog,
    showDialog,
    land,
    stop,
    order,
    reject,
    restart,
    closeEntries,
    text,
    runTerminal,
  };
};

type Scene = Awaited<ReturnType<typeof scene>>;
const scenario = (name: string, replay: (s: Scene) => Promise<void>) =>
  test(name, async () => replay(await scene()), 120_000);

const coordinatorAnswers = (s: Scene) =>
  s.step(() => s.send('coordinator', 'ANSWER routine'), works, { decider: 'The coordinator', report: tells });
const asked = (s: Scene) => s.step(s.asks, withCoordinator);
const passed = (s: Scene) => s.step(s.passUp, withChief);
const chiefDecides = (s: Scene) => s.step(() => s.answer('chief'), answering, { decider: 'The chief', report: tells });
const reachedRun = (s: Scene) => s.step(s.deliver, works);
const reachedYou = (s: Scene) => s.step(s.reachYou, withYou, { asker: 'The chief' });
const youAnswered = (s: Scene) => s.step(s.youAnswer, answering, { decider: 'You' });
const answeredInTab = (s: Scene, changes = {}) => s.step(s.answerInTab, works, { decider: 'You', ...changes });
const runLanded = (s: Scene) => s.step(s.land, landed);

scenario('Routine question', async (s) => {
  await asked(s);
  await coordinatorAnswers(s);
  await runLanded(s);
});

scenario('Spec approval', async (s) => {
  await asked(s);
  await passed(s);
  await chiefDecides(s);
  await reachedRun(s);
  await runLanded(s);
});

scenario('Your decision', async (s) => {
  await asked(s);
  await passed(s);
  await reachedYou(s);
  await youAnswered(s);
  await reachedRun(s);
});

scenario('Chief misjudges', async (s) => {
  await asked(s);
  await passed(s);
  await s.answer('chief');
  await s.deliver();
  expect(s.w.input(s.run)).toContain('it settles none of the six blocks');
  const anyReport = { report: expect.anything() };
  const asksAgain = async () => {
    await s.asks();
    await s.passUp();
  };
  await s.step(asksAgain, withChief, { decider: 'Nobody yet', ...anyReport });
  await s.step(s.reachYou, withYou, { asker: 'The chief' });
  await youAnswered(s);
  await reachedRun(s);
});

scenario('You are first', async (s) => {
  await asked(s);
  await passed(s);
  await chiefDecides(s);
  await answeredInTab(s);
  await reachedRun(s);
});

scenario('Early no', async (s) => {
  await asked(s);
  await passed(s);
  await chiefDecides(s);
  await reachedRun(s);
  await s.step(s.reject, works, { decider: 'You', report: 'Nothing open' });
  await runLanded(s);
});

scenario('Late no', async (s) => {
  await asked(s);
  await passed(s);
  await chiefDecides(s);
  await reachedRun(s);
  await runLanded(s);
  await s.step(s.reject, undone, { report: 'Nothing open' });
});

scenario('Stopped run', async (s) => {
  await s.step(s.stop, stopped);
  await s.step(() => s.order('chief'), works, { start: 'The chief', report: tells });
  await runLanded(s);
});

scenario('Chief restarts', async (s) => {
  await asked(s);
  await passed(s);
  await s.step(() => s.restart('chief'), withCoordinator);
  await passed(s);
  await chiefDecides(s);
  await reachedRun(s);
});

scenario('Coordinator restarts', async (s) => {
  await asked(s);
  await passed(s);
  await chiefDecides(s);
  await s.step(() => s.restart('coordinator'), withCoordinator, { decider: 'Nobody yet' });
  await passed(s);
  await chiefDecides(s);
});

scenario('Report lost', async (s) => {
  await asked(s);
  await coordinatorAnswers(s);
  await s.restart('chief');
  expect((await s.w.chiefStatus()).entries).toMatchObject([{ sender: 'coordinator' }]);
});

scenario('Host dialog', async (s) => {
  await s.step(s.showDialog, dialog);
  await s.step(async () => {
    const refused = await s.w.as('chief', 'chief', 'answer', s.key, s.text('ANSWER'), '--as', 'chief');
    expect(refused.code, refused.stdout + refused.stderr).toBe(3);
    expect(refused.stderr).toContain('shows a dialog');
  }, dialog);
  await s.step(s.answerDialog, works);
});

scenario('proposed COORDINATOR_RESTARTED -> proposed', async (s) => {
  await s.step(() => s.restart('coordinator'), works);
});

scenario('proposed.asked YOU_ANSWERED_IN_TAB -> proposed.working', async (s) => {
  await asked(s);
  await answeredInTab(s);
});

scenario('proposed.withChief YOU_ANSWERED_IN_TAB -> proposed.working', async (s) => {
  await asked(s);
  await passed(s);
  await answeredInTab(s);
});

scenario('proposed.withYou YOU_ANSWERED_IN_TAB -> proposed.working', async (s) => {
  await asked(s);
  await passed(s);
  await reachedYou(s);
  await answeredInTab(s);
});

scenario('proposed.withYou CHIEF_RESTARTED -> proposed.asked', async (s) => {
  await asked(s);
  await passed(s);
  await reachedYou(s);
  await s.step(() => s.restart('chief'), withCoordinator);
});

scenario('proposed.stopped YOU_ORDERED_START -> proposed.working', async (s) => {
  await s.step(s.stop, stopped);
  await s.step(() => s.order('maintainer'), works, { start: 'You' });
});

const lacksToken = async (w: World, ...args: string[]) => {
  const result = await w.cli(...args);
  expect(result.code, `${args.join(' ')}: ${result.stdout}${result.stderr}`).toBe(3);
};

const decisionsFile = (w: World) => join(w.project, '.git/celetis/daemon/decisions.json');

const savedAnswer = async () => {
  const s = await scene();
  await asked(s);
  await passed(s);
  await chiefDecides(s);
  return s;
};

test('two opens make one session', async () => {
  const w = await open();
  const results = await Promise.all([w.cli('chief'), w.cli('chief')]);
  for (const result of results) expect(result.code, result.stdout + result.stderr).toBe(0);
  for (const kind of ['coordinator', 'chief'] as const) await atClaude(w, w.record(kind)?.terminal ?? '');
  expect([w.spawns('chief').length, w.spawns('coordinator').length]).toEqual([1, 1]);
}, 120_000);

test('a chief of a person starts in the user mode with a usage capture', async () => {
  const w = await open();
  await openChief(w);
  const captures = (['coordinator', 'chief'] as const).map((kind) => {
    const args = JSON.parse(readText(w.host(kind, 'args'))) as string[];
    const record = w.record(kind);
    const capture = join(w.project, '.git/celetis/usage-captures', record?.usage?.id ?? '');
    expect(args.filter((arg) => arg === '--session-id')).toHaveLength(1);
    expect(args[args.indexOf('--settings') + 1]).toBe(join(capture, 'settings.json'));
    expect(args).not.toContain('--permission-mode');
    expect(args).not.toContain('--append-system-prompt');
    expect([record?.mode, record?.usage?.sessionId]).toEqual(['user', record?.session ?? '']);
    expect(existsSync(capture)).toBe(true);
    return capture;
  });
  await w.done('chief', 'chief', 'end');
  await w.kill(w.record('chief')?.terminal ?? '');
  await until('the end of the chief', () => w.record('chief') === null && !existsSync(captures[1] ?? ''));
  expect(existsSync(captures[0] ?? '')).toBe(true);
}, 120_000);

test('a session is limited only while its last turn ended at a usage limit', async () => {
  const common = realpathSync(mkdtempSync(join(tmpdir(), 'celetis-limited-')));
  try {
    const state = repositoryLayout(common);
    const kind = sessionKinds(state).chief;
    const id = randomUUID();
    const usage = {
      id: randomUUID(),
      host: 'claude',
      main: checkout,
      startedAt: 1,
      sessionId: id,
      model: null,
    } as const;
    await hostAdapter('claude').prepareUsage(usage, state, { resumed: false });
    mkdirSync(dirname(kind.path), { recursive: true, mode: 0o700 });
    const adopted = async (attempt?: typeof usage) => {
      const record = {
        schema: 1,
        host: 'claude',
        terminal: 'ch',
        barrier: { pid: process.pid, start: await processStart(process.pid) },
        folder: `${state.startPrefix}x`,
        token: randomUUID(),
        session: id,
        prompt: '/celetis:chief',
        startedAt: 1,
        usage: attempt,
      };
      writeFileSync(kind.path, JSON.stringify(record));
      const session = createSession(
        kind,
        { main: checkout, top: checkout, common, state, root: checkout },
        {
          cwd: checkout,
          main: checkout,
          active: checkout,
          mainTop: checkout,
          activeTop: checkout,
          folder: null,
          common,
        },
      );
      await session.adopt();
      expect(session.current()?.token).toBe(record.token);
      return session;
    };
    const capture = state.usageCapture(usage.id).path;
    const ends = {
      limit: {
        hook_event_name: 'StopFailure',
        error: 'rate_limit',
        last_assistant_message: "You've hit your session limit · resets 3:45pm",
      },
      stop: { hook_event_name: 'Stop', stop_hook_active: false, last_assistant_message: 'done' },
    };
    const turn = (end: keyof typeof ends, prompt: string = randomUUID()) =>
      receiveClaudeUsage(capture, usage.id, { session_id: id, prompt_id: prompt, cwd: checkout, ...ends[end] });
    const session = await adopted(usage);
    expect(await session.limited()).toBe(false);
    await turn('limit');
    expect(await session.limited()).toBe(true);
    expect(await (await adopted()).limited()).toBe(false);
    await turn('stop');
    expect(await session.limited()).toBe(false);
    for (const order of [
      ['stop', 'limit', 'stop'],
      ['limit', 'stop', 'limit'],
    ] as const) {
      const prompt = randomUUID();
      for (const end of order) {
        await turn(end, prompt);
        expect(await session.limited(), `${order}: ${end}`).toBe(end === 'limit');
      }
      const events = readText(join(capture, 'events.json'));
      expect(events).not.toBe('');
      await turn(order[2], prompt);
      expect(readText(join(capture, 'events.json'))).toBe(events);
    }
    rmSync(capture, { recursive: true });
    expect(await session.limited()).toBe(true);
    expect(await (await adopted(usage)).limited()).toBe(false);
  } finally {
    rmSync(common, { recursive: true, force: true });
  }
});

test('a saved answer survives a restart of the daemon', async () => {
  const s = await savedAnswer();
  await s.w.celetis(s.w.project, 'daemon', 'stop');
  await s.w.celetis(s.w.project, 'daemon', 'start');
  await s.deliver();
  expect(s.w.input(s.run).split('ANSWER 1').length).toBe(2);
  expect(decisions(s.w).answers).toEqual([]);
}, 120_000);

test('a second deliver exits 3', async () => {
  const s = await savedAnswer();
  await s.deliver();
  const input = s.w.input(s.run);
  const again = await s.w.as('coordinator', 'coordinator', 'deliver', s.key);
  expect(again.code, again.stdout + again.stderr).toBe(3);
  expect(again.stderr).toContain('no saved answer waits');
  expect(s.w.input(s.run)).toBe(input);
}, 120_000);

test('a damaged record refuses and stays', async () => {
  const s = await scene();
  await asked(s);
  writeFileSync(decisionsFile(s.w), 'damaged');
  const input = s.w.input('coordinator');
  const refused = await s.w.as('chief', 'chief', 'answer', s.key, s.text('ANSWER'), '--as', 'chief');
  expect(refused.code, refused.stdout + refused.stderr).toBe(6);
  expect(refused.stderr).toContain('daemon/decisions.json');
  expect(readText(decisionsFile(s.w))).toBe('damaged');
  expect(s.w.input('coordinator')).toBe(input);
}, 120_000);

test('each token form exits 3 with no token', async () => {
  const w = await open();
  await openChief(w);
  const text = w.file('text.txt', 'words');
  const key = 'abcdef1';
  const input = [w.input('chief'), w.input('coordinator')];
  for (const form of [
    ['chief', 'answer', key, text, '--as', 'chief'],
    ['chief', 'order', text, '--as', 'chief'],
    ['chief', 'told', '1'],
    ['chief', 'comment', key, text],
    ['chief', 'comments', key],
    ['chief', 'coordinator'],
    ['chief', 'end'],
    ['coordinator', 'send', key, text, '--as', 'coordinator'],
    ['coordinator', 'pass', text],
    ['coordinator', 'deliver', key],
    ['coordinator', 'end', key],
  ])
    await lacksToken(w, ...form);
  expect([w.input('chief'), w.input('coordinator')]).toEqual(input);
  expect(existsSync(decisionsFile(w))).toBe(false);
}, 120_000);

test('pass with no chief exits 3', async () => {
  const w = await open();
  await w.celetis(w.project, 'coordinator');
  await atClaude(w, w.record('coordinator')?.terminal ?? '');
  const passed = await w.as('coordinator', 'coordinator', 'pass', w.file('text.txt', 'words'));
  expect(passed.code, passed.stdout + passed.stderr).toBe(3);
}, 120_000);

test('the daemon sees a chief end and adopts a chief after its restart', async () => {
  const w = await open();
  await openChief(w);
  const gone = async () => {
    await w.done('chief', 'chief', 'end');
    await w.kill(w.record('chief')?.terminal ?? '');
    await until('the end of the chief', async () => !(await w.chiefStatus()).chief && w.record('chief') === null);
  };
  await gone();
  await openChief(w);
  const terminal = w.record('chief')?.terminal;
  await w.celetis(w.project, 'daemon', 'stop');
  await w.celetis(w.project, 'daemon', 'start');
  expect((await w.chiefStatus()).chief).toBe(true);
  expect(w.record('chief')?.terminal).toBe(terminal);
  await w.kill(w.record('coordinator')?.terminal ?? '');
  await until('the note to the adopted chief', () =>
    w.input('chief').includes('[celetis daemon note] The coordinator session ended.'),
  );
  await gone();
}, 120_000);

test('a dialog after the status read undoes the answer and the entry', async () => {
  const s = await scene();
  await asked(s);
  await passed(s);
  const path = decisionsFile(s.w);
  rmSync(path, { force: true });
  const made = Bun.spawnSync(['mkfifo', path]);
  expect(made.exitCode).toBe(0);
  const input = s.w.input('coordinator');
  const answering = s.w.as('chief', 'chief', 'answer', s.key, s.text('ANSWER'), '--as', 'chief');
  // The open resolves when the daemon reads the record, which is after its status read of the coordinator.
  const held = await openFile(path, 'w');
  await s.w.tell('coordinator', { state: 'blocked:kind=permission' });
  const terminal = s.w.record('coordinator')?.terminal ?? '';
  await until('the dialog', async () => (await s.w.seen(terminal)).status?.state === 'blocked');
  await held.writeFile(JSON.stringify({ schema: 1, next: 1, entries: [], answers: [] }));
  await held.close();
  const refused = await answering;
  expect(refused.code, refused.stdout + refused.stderr).toBe(3);
  expect(decisions(s.w)).toMatchObject({ entries: [], answers: [] });
  expect(s.w.input('coordinator')).toBe(input);
}, 120_000);

function addToLoginFiles(home: string, line: string): () => void {
  const saved = ['.bash_profile', '.profile', '.zprofile']
    .map((name) => join(home, name))
    .map((file) => ({ file, text: readText(file) }));
  for (const { file } of saved) appendFileSync(file, `\n${line}\n`);
  return () => {
    for (const { file, text } of saved) writeFileSync(file, text);
  };
}

test('a start barrier of more than 10 s gives the normal open', async () => {
  const w = await open();
  const restore = addToLoginFiles(join(w.fixture, 'home'), 'sleep 12');
  try {
    const started = Date.now();
    await openChief(w);
    expect(Date.now() - started).toBeGreaterThan(12_000);
  } finally {
    restore();
  }
}, 120_000);

test('a failed start leaves no record and no usage capture', async () => {
  const w = await open();
  const restore = addToLoginFiles(join(w.fixture, 'home'), 'exit 1');
  try {
    const failed = await w.cli('chief');
    expect(failed.code, failed.stdout + failed.stderr).toBe(6);
    expect(failed.stderr).toContain('ended before its start barrier reported');
  } finally {
    restore();
  }
  expect([w.record('coordinator'), w.record('chief')]).toEqual([null, null]);
  expect((await w.chiefStatus()).stage).toBe('noChief');
  expect(readdirSync(join(w.project, '.git/celetis/usage-captures'))).toEqual([]);
}, 120_000);

test('a run with a live chief starts and resumes with the chief header', async () => {
  const w = await open();
  await openChief(w);
  const key = await newIssue(w);
  await startRun(w, key);
  hasChiefHeader(w, key);
  const session = () =>
    JSON.parse(readText(join(w.project, `.git/celetis/sessions/${key}.json`))) as { chief?: boolean };
  expect(session().chief).toBe(true);
  await w.done('chief', 'chief', 'end');
  await w.kill(w.record('chief')?.terminal ?? '');
  await until('the end of the chief', async () => !(await w.chiefStatus()).chief);
  await w.tell(`run-${key}`, { exit: 0 });
  await until('the run to stop', async () => !(await runView(w, key)));
  // A resumed run stays `running` after its turn, so `startRun` does not fit here.
  const before = w.spawns(`run-${key}`).length;
  await w.celetis(w.project, 'run', 'resume', key);
  await until('a resumed run host', () => w.spawns(`run-${key}`).length > before);
  expect(hasChiefHeader(w, key)).toContain('--resume');
}, 120_000);

test('an attended auto start with a live chief has the chief header', async () => {
  const w = await open(chores);
  await openChief(w);
  const key = await newIssue(w);
  await w.celetis(w.project, 'daemon', 'auto', 'on');
  await until('an auto start', () => w.spawns(`run-${key}`).length);
  hasChiefHeader(w, key);
}, 120_000);

test('with no chief, only a step of a linked issue has the chief header', async () => {
  const w = await open();
  const config = join(w.project, '.celetis.yaml');
  const before = readText(config);
  const entry = (project: string) =>
    `  - {kind: azure-boards, url: "https://dev.azure.com/org/${project}", name: ${project}}\n`;
  const commit = async (text: string) => {
    writeFileSync(config, text);
    await w.git(w.project, 'commit', '-am', 'set the channels');
    await w.git(w.project, 'push', 'origin', 'main');
  };
  await commit(`${before}channels:\n${entry('kept')}${entry('gone')}`);
  const link = async (key: string, project: string) => {
    await w.celetis(w.project, 'issue', key, 'channel', `https://dev.azure.com/org/${project}/_workitems/edit/1`);
  };
  const plain = await newIssue(w);
  const linked = await newIssue(w);
  await link(linked, 'kept');
  const quick = await w.lab.createIssue('a quick change');
  await w.celetis(w.project, 'issue', quick, 'route', 'quick');
  await link(quick, 'kept');
  const stale = await newIssue(w);
  await link(stale, 'gone');
  await commit(`${before}channels:\n${entry('kept')}`);
  await startRun(w, linked);
  hasChiefHeader(w, linked);
  for (const key of [plain, quick, stale]) {
    await startRun(w, key);
    expect(JSON.parse(readText(w.host(`run-${key}`, 'args')))).not.toContain('--disallowedTools');
  }
}, 180_000);
