import { afterEach, expect, test } from 'bun:test';
import { appendFileSync, existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { open as openFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { bunArgs } from '../../engine/lib/process/process.ts';
import { openLab } from '../lab.ts';

const checkout = resolve(import.meta.dir, '../..');

// Identity values come from their readers and are not confirmed against the real program:
// app claude-code (engine/lib/host/claude/adapter.ts:23), transcript row (same file, lines 12-17 and 80-110),
// plugin id celetis@celetis (engine/lib/plugin/metadata.ts:49). No engine code reads the answer to --version.
const fakeHost = String.raw`
const { appendFileSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const [plugin, ...args] = process.argv.slice(2);
if (args[0] === '--version') {
  console.log('2.1.358 (Claude Code)');
  process.exit(0);
}
if (args.join(' ') === 'plugin list --json') {
  console.log(JSON.stringify([{ id: 'celetis@celetis', scope: 'user', enabled: true, installPath: plugin }]));
  process.exit(0);
}
const hosts = join(__dirname, 'hosts');
mkdirSync(hosts, { recursive: true });
const value = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
const prompt = args.at(-1);
const resumed = value('--resume');
const session = resumed ?? value('--session-id');
const roleFile = join(hosts, session + '.role');
const role = resumed
  ? readFileSync(roleFile, 'utf8')
  : prompt === '/celetis:chief'
    ? 'chief'
    : prompt === '/celetis:coordinate'
      ? 'coordinator'
      : 'run-' + / #(.+)$/.exec(prompt)[1];
writeFileSync(roleFile, role);
const at = (name) => join(hosts, role + '.' + name);
writeFileSync(at('in'), '');
writeFileSync(at('args'), JSON.stringify(args));
appendFileSync(at('spawns'), session + ' ' + process.pid + ' ' + process.env.HC_TERMINAL_ID + '\n');
const project = join(process.env.HOME, '.claude', 'projects', 'fake');
mkdirSync(project, { recursive: true });
writeFileSync(
  join(project, session + '.jsonl'),
  JSON.stringify({ sessionId: session, type: 'user', cwd: process.cwd(), timestamp: new Date().toISOString() }) + '\n',
);
const report = (state) => process.stdout.write('\x1b]7501;state=' + state + ':app=claude-code\x1b\\');
process.stdin.setRawMode(true);
process.stdin.on('data', (chunk) => appendFileSync(at('in'), chunk));
report('working');
setTimeout(() => report('idle'), 1500);
setInterval(() => {
  let command;
  try {
    command = JSON.parse(readFileSync(at('do'), 'utf8'));
  } catch {
    return;
  }
  unlinkSync(at('do'));
  if (command.print !== undefined) process.stdout.write(command.print + '\r\n');
  if (command.state !== undefined) report(command.state);
  if (command.exit !== undefined) process.exit(command.exit);
  appendFileSync(at('done'), '.');
}, 20);
`;

const claude = `#!/bin/sh
exec '${process.execPath}' "$(dirname "$0")/../fake-host.cjs" '${join(checkout, 'plugins/celetis')}' "$@"
`;

let lab: ReturnType<typeof openLab> | undefined;

afterEach(async () => {
  // A live daemon starts a new hc core while `down` stops the lab, so `down` keeps the lab.
  await lab?.celetis(lab.project, 'daemon', 'stop').catch(() => {});
  await lab?.close();
  lab = undefined;
}, 120_000);

const until = async <T>(what: string, read: () => T | Promise<T>): Promise<NonNullable<T>> => {
  const end = Date.now() + 60_000;
  for (;;) {
    const value = await read();
    if (value) return value as NonNullable<T>;
    if (Date.now() > end) throw new Error(`no ${what} in 60 seconds`);
    await Bun.sleep(200);
  }
};

const readText = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : '');

type Status = {
  unattended?: boolean;
  runs: { issue: string; terminal?: string | null; state?: string; attention?: { state: string } | null }[];
};
type ChiefStatus = { chief: boolean; coordinator: boolean; entries: { id: number; sender: string }[] };
type Kind = 'chief' | 'coordinator';

const open = async (autoLanes = '[]') => {
  lab = openLab({ claude });
  const opened = lab;
  const { fixture, project, git, celetis, exec, inLab } = opened;
  writeFileSync(join(fixture, 'fake-host.cjs'), fakeHost);
  await opened.createProject('');
  writeFileSync(join(project, '.gitignore'), '.celetis/\n');
  await git(project, 'commit', '-am', 'track the settings');
  await celetis(
    project,
    'setup',
    'write',
    '--tracker',
    'local',
    '--hosts',
    'claude',
    '--landing',
    'merge',
    '--suite',
    'suite.ts',
  );
  writeFileSync(
    join(project, '.celetis.yaml'),
    `${readFileSync(join(project, '.celetis.yaml'), 'utf8')}maxAgents: 5\nautoLanes: ${autoLanes}\n`,
  );
  await git(project, 'add', '-A');
  await git(project, 'commit', '-m', 'configure');
  await git(project, 'push', 'origin', 'main');
  await celetis(project, 'daemon', 'start');

  const engine = (args: string[]) => bunArgs(join(checkout, 'engine/celetis'), ['--agent', 'claude', ...args]);
  const cli = (...args: string[]) => exec(project, process.execPath, ...engine(args));
  const record = (kind: Kind) =>
    JSON.parse(readText(join(project, `.git/celetis/daemon/${kind}.json`)) || 'null') as {
      terminal: string;
      token: string;
      barrier: { pid: number; start: string };
    } | null;
  const as = (kind: Kind, ...args: string[]) => {
    const variable = kind === 'chief' ? 'CELETIS_CHIEF' : 'CELETIS_COORDINATOR';
    return exec(project, 'env', `${variable}=${record(kind)?.token}`, process.execPath, ...engine(args));
  };
  const done = async (kind: Kind, ...args: string[]) => {
    const result = await as(kind, ...args);
    expect(result.code, `${args.join(' ')}: ${result.stdout}${result.stderr}`).toBe(0);
    return result.stdout.trim();
  };
  const status = async () => JSON.parse(await celetis(project, 'coordinator', 'status')) as Status;
  const chiefStatus = async () => JSON.parse(await celetis(project, 'chief', 'status')) as ChiefStatus;
  const file = (name: string, content: string) => {
    const path = join(fixture, name);
    writeFileSync(path, content);
    return path;
  };

  const host = (role: string, name: string) => join(fixture, 'hosts', `${role}.${name}`);
  const input = (role: string) => readText(host(role, 'in'));
  const spawns = (role: string) => readText(host(role, 'spawns')).split('\n').filter(Boolean);
  const tell = async (role: string, command: { print?: string; state?: string; exit?: number }) => {
    const before = readText(host(role, 'done')).length;
    writeFileSync(`${host(role, 'do')}.new`, JSON.stringify(command));
    renameSync(`${host(role, 'do')}.new`, host(role, 'do'));
    if (command.exit === undefined)
      await until(`the fake host ${role} to act`, () => readText(host(role, 'done')).length > before);
  };
  const terminalOf = (role: string) => spawns(role).at(-1)?.split(' ')[2] ?? '';
  const hc = (...args: string[]) => inLab(project, 'hc', ...args);
  // hc can answer "was removed" to the kill that ends the terminal.
  const kill = (terminal: string) =>
    hc('kill', terminal).catch((error: Error) => {
      if (!error.message.includes('was removed')) throw error;
    });
  const seen = async (terminal: string) =>
    JSON.parse(await hc('get', terminal, '--json')) as { status?: { app?: string; state?: string } };

  return {
    lab: opened,
    fixture,
    project,
    celetis,
    git,
    cli,
    as,
    done,
    record,
    status,
    chiefStatus,
    file,
    host,
    input,
    spawns,
    tell,
    terminalOf,
    hc,
    kill,
    seen,
  };
};

type World = Awaited<ReturnType<typeof open>>;

const atClaude = (w: World, terminal: string) =>
  until('claude status', async () => (await w.seen(terminal)).status?.app === 'claude-code');

const openChief = async (w: World) => {
  const opened = await w.cli('chief');
  expect(opened.code, opened.stderr).toBe(0);
  for (const kind of ['coordinator', 'chief'] as const) await atClaude(w, w.record(kind)?.terminal ?? '');
};

const decisions = (w: World) =>
  JSON.parse(readText(join(w.project, '.git/celetis/daemon/decisions.json')) || '{"entries":[],"answers":[]}') as {
    entries: { id: number; issue: string | null; sender: string }[];
    answers: { issue: string; authority: string; coordinator: { pid: number } }[];
  };

const runView = async (w: World, key: string) =>
  (await w.status()).runs.find((run) => run.issue === key && run.terminal);

const waiting = (w: World, key: string) =>
  until(`a waiting run of #${key}`, async () => (await runView(w, key))?.state === 'waiting');

const createWork = async (w: World) => {
  const key = await w.lab.createIssue(`work ${Math.random().toString(36).slice(2)}`);
  await w.celetis(w.project, 'issue', key, 'route', 'chore');
  const lane = await w.celetis(w.project, 'worktree', key);
  writeFileSync(join(lane, 'change.txt'), 'change\n');
  await w.git(lane, 'add', 'change.txt');
  await w.git(lane, 'commit', '-m', 'test: add the change');
  return key;
};

const startRun = async (w: World, key: string) => {
  const before = w.spawns(`run-${key}`).length;
  await w.celetis(w.project, 'run', key);
  await until('a new run host', () => w.spawns(`run-${key}`).length > before);
  await waiting(w, key);
};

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
    time: 'Off',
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
    const [chief, status] = await Promise.all([w.chiefStatus(), w.status()]);
    return {
      stage: await stageNow(),
      decider: deciderNow(),
      asker,
      start,
      report: chief.entries.length ? tells : 'Nothing open',
      time: status.unattended ? 'On' : 'Off',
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
  const unattended = async () => {
    await w.done('chief', 'chief', 'unattended');
    await until('the unattended time', async () => (await w.status()).unattended);
  };
  const unattendedEnds = async () => {
    await w.celetis(w.project, 'daemon', 'auto', 'off');
    await until('the end of the unattended time', async () => !(await w.status()).unattended);
  };
  const restart = async (kind: Kind) => {
    const before = w.spawns(kind).length;
    await w.kill(terminal(kind));
    await until(`the end of the ${kind}`, async () => !(await w.chiefStatus())[kind]);
    if (kind === 'chief') {
      shown = 0;
      chiefFrom = 0;
      await openChief(w);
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
    unattended,
    unattendedEnds,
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

scenario('Order, open question', async (s) => {
  await asked(s);
  await passed(s);
  await reachedYou(s);
  await s.step(s.unattended, withYou, { time: 'On' });
  await youAnswered(s);
  await reachedRun(s);
});

scenario('Time ends', async (s) => {
  await s.step(s.unattended, works, { time: 'On' });
  await s.step(s.unattendedEnds, works, { time: 'Off' });
  await asked(s);
  await passed(s);
  await chiefDecides(s);
});

scenario('Double order', async (s) => {
  await s.step(s.unattended, works, { time: 'On' });
  await s.step(s.unattended, works);
  await s.step(s.unattendedEnds, works, { time: 'Off' });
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

const newIssue = async (w: World) => {
  const key = await w.lab.createIssue('bump a pin');
  await w.celetis(w.project, 'issue', key, 'route', 'chore');
  return key;
};

const decisionsFile = (w: World) => join(w.project, '.git/celetis/daemon/decisions.json');

const savedAnswer = async () => {
  const s = await scene();
  await asked(s);
  await passed(s);
  await chiefDecides(s);
  return s;
};

const hasChiefHeader = (w: World, key: string) => {
  const args = JSON.parse(readText(w.host(`run-${key}`, 'args'))) as string[];
  expect(args[args.indexOf('--disallowedTools') + 1]).toBe('AskUserQuestion');
  expect(args[args.indexOf('--append-system-prompt') + 1]).toContain('- chief: yes');
  return args;
};

test('two opens make one session', async () => {
  const w = await open();
  const results = await Promise.all([w.cli('chief'), w.cli('chief')]);
  for (const result of results) expect(result.code, result.stdout + result.stderr).toBe(0);
  for (const kind of ['coordinator', 'chief'] as const) await atClaude(w, w.record(kind)?.terminal ?? '');
  expect([w.spawns('chief').length, w.spawns('coordinator').length]).toEqual([1, 1]);
}, 120_000);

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
    ['chief', 'unattended'],
    ['chief', 'coordinator'],
    ['coordinator', 'send', key, text, '--as', 'coordinator'],
    ['coordinator', 'pass', text],
    ['coordinator', 'deliver', key],
    ['coordinator', 'end', key],
  ])
    await lacksToken(w, ...form);
  expect([w.input('chief'), w.input('coordinator')]).toEqual(input);
  expect(existsSync(decisionsFile(w))).toBe(false);
  expect((await w.status()).unattended).toBeFalsy();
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
  await held.writeFile(JSON.stringify({ schema: 1, next: 1, entries: [], answers: [], timeNote: null }));
  await held.close();
  const refused = await answering;
  expect(refused.code, refused.stdout + refused.stderr).toBe(3);
  expect(decisions(s.w)).toMatchObject({ entries: [], answers: [] });
  expect(s.w.input('coordinator')).toBe(input);
}, 120_000);

test('a start barrier of more than 10 s gives the normal open', async () => {
  const w = await open();
  const profile = join(w.fixture, 'home/.zprofile');
  const before = readText(profile);
  appendFileSync(profile, '\nsleep 12\n');
  try {
    const started = Date.now();
    await openChief(w);
    expect(Date.now() - started).toBeGreaterThan(12_000);
  } finally {
    writeFileSync(profile, before);
  }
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
  const w = await open('[chore]\ngates:\n  chore: auto');
  await openChief(w);
  const key = await newIssue(w);
  await w.celetis(w.project, 'daemon', 'auto', 'on');
  await until('an auto start', () => w.spawns(`run-${key}`).length);
  hasChiefHeader(w, key);
  expect((await w.status()).unattended).toBeFalsy();
}, 120_000);
