import { afterEach, expect, test } from 'bun:test';
import { randomUUID } from 'node:crypto';
import { chmodSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Duty, home, opensUsed, stageOf, stoppedLine } from '../../engine/lib/chief/duty.ts';
import { processState } from '../../engine/lib/process/identity.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';
import {
  atClaude,
  checkout,
  chores,
  closeLab,
  createWork,
  failingIssue,
  finishedEpic,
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

const none = 'No chief';
const works = 'The chief works and decides for you';
const closed = 'The chief session is closed';
const onlyYou = 'Only you can open the chief';
const limited = 'The chief waits for the usage limit';
const stageNames = {
  noChief: none,
  'open.works': works,
  closed,
  stopped: onlyYou,
  'open.limited': limited,
} as const;
const standOf: Record<string, string> = {
  [none]: 'Nobody',
  [works]: 'The chief',
  [closed]: 'Nobody until the chief is back',
  [onlyYou]: 'Nobody',
  [limited]: 'Nobody until the usage limit ends',
};
const autoNames = { on: 'On', off: 'Off', stopping: 'Stopping' } as const;
const question = 'A question';
const readyStep = 'A step that is ready';
const epicFinished = 'A finished epic';

const dutyPath = (w: World) => join(w.project, '.git/celetis/daemon/duty.json');
const duty = (w: World) => JSON.parse(readText(dutyPath(w)) || JSON.stringify(home)) as Duty;
const daemonPid = async (w: World) => {
  const pid = Number(/^daemon: PID (\d+)/m.exec(await w.celetis(w.project, 'daemon', 'status'))?.[1]);
  expect(pid).toBeGreaterThan(1);
  return pid;
};
const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
const autoChanges = async (w: World) =>
  (await w.celetis(w.project, 'daemon', 'events'))
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { type: string; data: { to: keyof typeof autoNames } })
    .filter(({ type }) => type === 'auto.status')
    .map(({ data }) => data.to);
const hostArgs = (w: World, role: string) => JSON.parse(readText(w.host(role, 'args'))) as string[];
const exited = async (w: World, kind: Kind) => {
  const record = w.record(kind);
  if (!record) throw new Error(`no ${kind} record`);
  return () => processState(record.barrier.pid, record.barrier.start).then((state) => state === 'gone');
};
const leave = async (w: World) => {
  const result = await w.cli('chief', '--auto');
  expect(result.code, result.stdout + result.stderr).toBe(0);
  for (const kind of ['coordinator', 'chief'] as const) await atClaude(w, w.record(kind)?.terminal ?? '');
  return result.stdout;
};
const opensNoChief = async (w: World) => {
  const before = w.spawns('chief').length;
  await Bun.sleep(6_000);
  expect(w.spawns('chief')).toHaveLength(before);
};

const openWork = async (w: World, key: string) => {
  const rows = (await w.celetis(w.project, 'next-step', '--open')).split('\n');
  return rows.find((row) => row.startsWith(`${key}\t`)) ?? '';
};

const turnEnd = async (w: World, key: string) => {
  const attention = (await runView(w, key))?.attention;
  return attention?.state === 'turn-ended' ? attention.changedMs : null;
};

const scene = async (withRun: boolean, lanes?: string) => {
  const w = await open(lanes);
  const key = withRun ? await createWork(w) : '';
  const run = `run-${key}`;
  if (withRun) {
    await startRun(w, key);
    await until('the first turn end in the status', async () => (await turnEnd(w, key)) !== null);
    expect(hostArgs(w, run).join('\n')).not.toMatch(/^- unattended: yes$/m);
  }
  let asks = 0;
  let askedAt = 0;
  let turnBefore: number | null = null;
  let work: { key: string; ordersFrom: number } | null = null;
  let expected = {
    stage: none as string,
    auto: 'Off',
    stand: 'Nobody',
    waits: 'Nothing',
    decider: 'Nobody yet',
    opens: '0 of 3',
    may: 'No',
  };
  const answered = () => (withRun ? w.input(run).slice(askedAt) : '');
  const waits = async () => {
    if (work !== null) {
      if (w.spawns(`run-${work.key}`).length > 0) return 'Nothing';
      const row = await openWork(w, work.key);
      if (row.includes(`stop #${work.key} waits for its acceptance: `)) return epicFinished;
      return row.includes(`run /celetis:chore #${work.key}`) ? readyStep : row;
    }
    if (asks === 0 || answered() !== '') return 'Nothing';
    const turn = await turnEnd(w, key);
    return turn !== null && turn !== turnBefore ? question : 'The status shows no question';
  };
  const decider = () => {
    if (work !== null) {
      const orders = w.input('coordinator').slice(work.ordersFrom);
      const authority = /\[celetis chief session\] authority: (\w+)/.exec(orders)?.[1];
      return authority === 'chief' ? 'The chief' : 'Nobody yet';
    }
    if (answered().includes('TYPED')) return 'You';
    const authority = /\[celetis coordinator session\] authority: (\w+)/.exec(answered())?.[1];
    return authority === undefined ? 'Nobody yet' : authority === 'chief' ? 'The chief' : authority;
  };
  type Life = { stage: string; opens: string; may: string; auto: string };
  const life = async (): Promise<Life> => {
    const { stage, opens, together, auto } = await w.chiefStatus();
    return { stage: stageNames[stage], opens: `${opens} of 3`, may: together ? 'Yes' : 'No', auto: autoNames[auto] };
  };
  const facts = async (seen: Life) => ({
    ...seen,
    stand: standOf[seen.stage],
    waits: await waits(),
    decider: decider(),
  });
  const step = async (act: () => Promise<unknown>, changes: Partial<typeof expected> = {}, seen = life) => {
    await act();
    expected = { ...expected, ...changes };
    expected.stand = standOf[expected.stage] ?? '';
    expect(await facts(await seen())).toEqual(expected);
  };

  const inputHas = (role: string, part: string, from = 0) =>
    until(`"${part}" in the input of ${role}`, () => w.input(role).slice(from).includes(part));
  const text = (content: string) => w.file('text.txt', content);
  const asksQuestion = async () => {
    asks += 1;
    turnBefore = await turnEnd(w, key);
    askedAt = w.input(run).length;
    await w.tell(run, { print: `QUESTION ${key} ${asks}`, state: 'working' });
    await w.tell(run, { state: 'idle' });
    await waiting(w, key);
    await until('the question in the status', async () => (await waits()) === question);
  };
  const typed = async () => {
    const terminal = (await runView(w, key))?.terminal ?? '';
    await w.hc('send', terminal, '--', `TYPED ${asks}`);
    await inputHas(run, `TYPED ${asks}`);
  };
  const chiefAnswers = async () => {
    const from = w.input('coordinator').length;
    await w.done('chief', 'chief', 'answer', key, text(`ANSWER ${asks}`), '--as', 'chief');
    await inputHas('coordinator', `An answer for #${key} is saved. Its authority: chief.`, from);
  };
  const chiefActs = async () => {
    await chiefAnswers();
    await w.done('coordinator', 'coordinator', 'deliver', key);
    await inputHas(run, `ANSWER ${asks}`);
  };
  const workWaits = async (key: string) => {
    work = { key, ordersFrom: w.input('coordinator').length };
    await Bun.sleep(3_000);
  };
  const chiefStarts = async (...form: string[]) => {
    const order = `START ${form.join(' ')}`;
    await w.done('chief', 'chief', 'order', text(order), '--as', 'chief');
    await inputHas('coordinator', order);
    await w.done('coordinator', 'run', ...form);
    const role = `run-${form.at(-1)}`;
    await until(`a start of ${role}`, () => w.spawns(role).length > 0);
    expect(hostArgs(w, role).join('\n')).not.toMatch(/^- unattended: yes$/m);
  };
  let ended = '';
  const held = async <T>(work: () => Promise<T>): Promise<T> => {
    const pid = await daemonPid(w);
    process.kill(pid, 'SIGSTOP');
    try {
      return await work();
    } finally {
      process.kill(pid, 'SIGCONT');
    }
  };
  const chiefDies = async () => {
    const record = w.record('chief');
    ended = record?.token ?? '';
    const gone = await exited(w, 'chief');
    await w.kill(record?.terminal ?? '');
    await until('the end of the chief', gone);
  };
  const recorded = async (): Promise<Life> => {
    const now = duty(w);
    const live = w.record('chief') !== null && !(await (await exited(w, 'chief'))());
    return {
      stage: stageNames[stageOf(now, live, false)],
      opens: `${opensUsed(now, Date.now())} of 3`,
      may: now.together ? 'Yes' : 'No',
      auto: autoNames[(await autoChanges(w)).at(-1) ?? 'off'],
    };
  };
  const opensAgain = async () => {
    await until('a new chief', () => {
      const token = w.record('chief')?.token;
      return token !== undefined && token !== ended;
    });
    await atClaude(w, w.record('chief')?.terminal ?? '');
  };
  const dayPasses = async () => {
    const now = duty(w);
    writeFileSync(`${dutyPath(w)}.test`, JSON.stringify({ ...now, opens: now.opens.map((at) => at - 86_400_000) }));
    renameSync(`${dutyPath(w)}.test`, dutyPath(w));
  };

  await step(async () => {});
  return {
    w,
    key,
    run,
    step,
    inputHas,
    text,
    asksQuestion,
    typed,
    chiefAnswers,
    chiefActs,
    workWaits,
    chiefStarts,
    held,
    chiefDies,
    recorded,
    opensAgain,
    dayPasses,
  };
};

type Scene = Awaited<ReturnType<typeof scene>>;
const scenario = (name: string, withRun: boolean, replay: (s: Scene) => Promise<void>) =>
  test(name, async () => replay(await scene(withRun)), 120_000);
const autoScenario = (name: string, replay: (s: Scene) => Promise<void>, ms = 120_000) =>
  test(name, async () => replay(await scene(false, chores)), ms);

const left = { stage: works, auto: 'On', may: 'Yes' };
const youLeft = (s: Scene) => s.step(() => leave(s.w), left);
const youOpened = (s: Scene) => s.step(() => openChief(s.w), { stage: works, opens: '0 of 3' });
const asked = (s: Scene) => s.step(s.asksQuestion, { waits: question });
const chiefActed = (s: Scene) => s.step(s.chiefActs, { waits: 'Nothing', decider: 'The chief' });
const youActed = (s: Scene) => s.step(s.typed, { waits: 'Nothing', decider: 'You' });
const ended = (s: Scene, opens: string) => {
  const seen = () =>
    s.held(async () => {
      await s.chiefDies();
      return s.recorded();
    });
  return s.step(async () => {}, { stage: closed, opens }, seen);
};
const openedAgain = (s: Scene, opens: string) => s.step(s.opensAgain, { stage: works, opens });
const notOpened = (s: Scene) => s.step(() => opensNoChief(s.w));

scenario('Your night', true, async (s) => {
  await youLeft(s);
  for (const kind of ['chief', 'coordinator'] as const) {
    const args = hostArgs(s.w, kind);
    expect([args[args.indexOf('--permission-mode') + 1], s.w.record(kind)?.mode]).toEqual(['auto', 'auto']);
  }
  await asked(s);
  await chiefActed(s);
});

scenario('No chief', true, async (s) => {
  await s.step(() => s.w.celetis(s.w.project, 'daemon', 'auto', 'on'), { auto: 'On' });
  await asked(s);
  await s.step(async () => {
    const refused = await s.w.as('chief', 'chief', 'answer', s.key, s.text('ANSWER'), '--as', 'chief');
    expect(refused.code).toBe(3);
  });
  await youActed(s);
});

scenario('Chief ends', true, async (s) => {
  await youLeft(s);
  await asked(s);
  await ended(s, '0 of 3');
  await openedAgain(s, '1 of 3');
  expect(s.w.record('chief')?.mode).toBe('auto');
  await chiefActed(s);
});

scenario('Three opens', false, async (s) => {
  const { w } = s;
  const stoppedNow = async () => {
    await until('the last stage of the chief', async () => (await w.chiefStatus()).stage === 'stopped');
    await s.inputHas('coordinator', 'the daemon opens it no more after 3 opens in 24 hours');
  };
  await youOpened(s);
  for (const count of [0, 1, 2]) {
    await ended(s, `${count} of 3`);
    await openedAgain(s, `${count + 1} of 3`);
  }
  await ended(s, '3 of 3');
  const before = w.spawns('chief').length;
  await s.step(stoppedNow, { stage: onlyYou });
  await opensNoChief(w);
  expect(w.spawns('chief')).toHaveLength(before);
  expect(await w.celetis(w.project, 'daemon', 'status')).toContain(stoppedLine);
  const from = w.input('coordinator').length;
  await w.celetis(w.project, 'daemon', 'stop');
  await w.celetis(w.project, 'daemon', 'start');
  await s.inputHas('coordinator', 'the daemon opens it no more after 3 opens in 24 hours', from);
  await s.step(async () => {
    await s.dayPasses();
    await opensNoChief(w);
  });
  await youOpened(s);
});

scenario('A day passes', false, async (s) => {
  await youOpened(s);
  await ended(s, '0 of 3');
  await openedAgain(s, '1 of 3');
  await s.step(s.dayPasses, { opens: '0 of 3' });
  await ended(s, '0 of 3');
  await openedAgain(s, '1 of 3');
});

scenario('Sent home', true, async (s) => {
  const { w } = s;
  await youLeft(s);
  const gone = await exited(w, 'chief');
  await s.step(
    async () => {
      await w.done('chief', 'chief', 'end');
      await s.inputHas('chief', '/exit');
      await w.tell('chief', { exit: 0 });
      await until('the end of the chief', gone);
    },
    { stage: none, may: 'No' },
  );
  await notOpened(s);
  await asked(s);
  await youActed(s);
});

scenario('You are first', true, async (s) => {
  const { w, key, run } = s;
  await youLeft(s);
  await asked(s);
  const works = async () => {
    await w.tell(run, { state: 'working' });
    await until('the work of the run', async () => (await runView(w, key))?.attention == null);
  };
  await s.step(
    async () => {
      await Promise.all([s.chiefAnswers(), s.typed()]);
      await works();
    },
    { waits: 'Nothing', decider: 'You' },
  );
  const refusedLate = async (line: string) => {
    const late = await w.as('coordinator', 'coordinator', 'deliver', key);
    expect([late.code, late.stderr]).toEqual([3, expect.stringContaining(line)]);
    expect(w.input(run)).not.toContain('ANSWER');
  };
  await s.step(() => refusedLate('no longer waits'));
  expect((await w.chiefStatus()).entries).toEqual([]);
  await s.step(s.asksQuestion, { waits: question, decider: 'Nobody yet' });
  await s.step(() => refusedLate('no saved answer waits'));
  await s.step(
    async () => {
      await s.typed();
      await works();
    },
    { waits: 'Nothing', decider: 'You' },
  );
  await s.step(async () => {
    const input = w.input('coordinator');
    const late = await w.as('chief', 'chief', 'answer', key, s.text('ANSWER 2'), '--as', 'chief');
    expect([late.code, late.stderr]).toEqual([3, expect.stringContaining('no ended turn')]);
    expect((await w.chiefStatus()).entries).toEqual([]);
    expect(w.input('coordinator')).toBe(input);
  });
  await s.step(() => refusedLate('no saved answer waits'));
  await w.done('chief', 'chief', 'answer', key, s.text('STEER'), '--as', 'maintainer');
  await w.done('coordinator', 'coordinator', 'deliver', key);
  await s.inputHas(run, 'STEER');
});

scenario('Usage limit', true, async (s) => {
  const { w } = s;
  const prompt_id = randomUUID();
  const hook = async (event: Record<string, unknown>) => {
    await w.tell('chief', { hook: { prompt_id, ...event } });
    expect(readText(w.host('chief', 'hook-error'))).toBe('');
  };
  await youOpened(s);
  await s.step(
    () =>
      hook({
        hook_event_name: 'StopFailure',
        error: 'rate_limit',
        last_assistant_message: "You've hit your session limit · resets 3:45pm",
      }),
    { stage: limited },
  );
  await asked(s);
  await s.step(async () => {});
  await s.step(() => hook({ hook_event_name: 'Stop', stop_hook_active: false, last_assistant_message: 'done' }), {
    stage: works,
  });
  await chiefActed(s);
});

scenario('Double start', true, async (s) => {
  await s.step(async () => {
    await Promise.all([leave(s.w), leave(s.w)]);
  }, left);
  await s.step(async () => {
    for (const kind of ['chief', 'coordinator'] as const) expect(s.w.spawns(kind)).toHaveLength(1);
  });
  await asked(s);
  await chiefActed(s);
});

const workWaited = (s: Scene, key: string, waits: string) => s.step(() => s.workWaits(key), { waits });
const chiefStarted = (s: Scene, ...form: string[]) =>
  s.step(() => s.chiefStarts(...form), { waits: 'Nothing', decider: 'The chief' });
const acceptanceOf = (w: World, epic: string) => {
  const args = hasChiefHeader(w, epic);
  expect(args[args.indexOf('--permission-mode') + 1]).toBe('auto');
  expect(args[args.indexOf('--append-system-prompt') + 1]).toStartWith('Celetis acceptance session\n');
  expect(args.at(-1)).toBe(`/celetis:accept-epic #${epic}`);
};
const accept = (w: World, key: string) => w.cli('run', 'accept', key);
const noEpicWaits = (key: string) => `run: #${key} is no epic that waits for its acceptance`;

scenario('Ready step', false, async (s) => {
  await youLeft(s);
  const key = await newIssue(s.w);
  await workWaited(s, key, readyStep);
  await chiefStarted(s, key);
  hasChiefHeader(s.w, key);
});

scenario('Finished epic', false, async (s) => {
  await youLeft(s);
  const epic = await finishedEpic(s.w);
  await workWaited(s, epic, epicFinished);
  await chiefStarted(s, 'accept', epic);
  acceptanceOf(s.w, epic);
});

scenario('Only the chief', false, async (s) => {
  await youOpened(s);
  const epic = await finishedEpic(s.w);
  await workWaited(s, epic, epicFinished);
  await chiefStarted(s, 'accept', epic);
  acceptanceOf(s.w, epic);
});

test('a second acceptance is refused', async () => {
  const w = await open();
  const epic = await finishedEpic(w);
  const results = await Promise.all([accept(w, epic), accept(w, epic)]);
  expect(results.map(({ code }) => code).sort()).toEqual([0, 3]);
  await until('the acceptance', () => w.spawns(`run-${epic}`).length > 0);
  const late = await accept(w, epic);
  expect([late.code, late.stderr]).toEqual([3, expect.stringContaining(`works on #${epic}`)]);
  await Bun.sleep(3_000);
  expect(w.spawns(`run-${epic}`)).toHaveLength(1);
}, 120_000);

test('an issue that is no waiting epic exits 3', async () => {
  const w = await open();
  const key = await newIssue(w);
  const refused = await accept(w, key);
  expect([refused.code, refused.stdout, refused.stderr.trim()]).toEqual([3, '', noEpicWaits(key)]);
  expect((await w.status()).runs).toEqual([]);
  expect(w.spawns(`run-${key}`)).toEqual([]);
}, 120_000);

test('an acceptance with no chief can ask', async () => {
  const w = await open();
  const epic = await finishedEpic(w);
  const result = await accept(w, epic);
  expect(result.code, result.stderr).toBe(0);
  await until('the acceptance', () => w.spawns(`run-${epic}`).length > 0);
  const args = hostArgs(w, `run-${epic}`);
  for (const flag of ['--disallowedTools', '--append-system-prompt', '--permission-mode'])
    expect(args).not.toContain(flag);
}, 120_000);

test('an acceptance waits in the line for a free slot', async () => {
  const w = await open();
  const config = join(w.project, '.celetis.yaml');
  writeFileSync(config, readText(config).replace('maxAgents: 5', 'maxAgents: 1'));
  await w.git(w.project, 'commit', '-am', 'one agent');
  await w.git(w.project, 'push', 'origin', 'main');
  const busy = await newIssue(w);
  await w.celetis(w.project, 'run', busy);
  await until('the run that holds the slot', () => w.spawns(`run-${busy}`).length > 0);
  await w.tell(`run-${busy}`, { state: 'working' });
  const epic = await finishedEpic(w);
  const result = await accept(w, epic);
  expect([result.code, result.stdout], result.stderr).toEqual([
    0,
    expect.stringContaining('waits for a free slot (1 of 1 work)'),
  ]);
  expect(await w.celetis(w.project, 'daemon', 'status')).toContain(`waits for a free slot: #${epic} accept-epic`);
  await w.tell(`run-${busy}`, { exit: 1 });
  await until('the acceptance', () => w.spawns(`run-${epic}`).length > 0);
}, 120_000);

const client = join(import.meta.dir, '../../engine/lib/daemon/client.ts');
const stopRun = async (w: World, key: string) => {
  const terminal = (await runView(w, key))?.terminal;
  const request = JSON.stringify({ kind: 'halt', number: key, terminal });
  const common = JSON.stringify(join(w.project, '.git'));
  const script = w.file(
    'halt.ts',
    `import { askDaemon } from ${JSON.stringify(client)};
const { answer } = await askDaemon(${common}, ${request}, 'run');
if (!answer.accepted) throw new Error(answer.line);
`,
  );
  await w.lab.inLab(w.project, process.execPath, ...bunArgs(script, []));
};
const acceptanceEnded = (w: World, epic: string) =>
  until(
    'the end of the acceptance',
    async () => !(await w.status()).runs.some((run) => run.issue === epic && run.terminal),
  );

test('an epic that the maintainer set aside takes no acceptance', async () => {
  const w = await open();
  const aside = join(w.project, '.git/celetis/set-aside');
  const epic = await finishedEpic(w);
  expect((await accept(w, epic)).code).toBe(0);
  await until('the acceptance', () => w.spawns(`run-${epic}`).length > 0);
  await until('its terminal', async () => runView(w, epic));
  await stopRun(w, epic);
  await until('the set-aside row', () => readText(aside) === `${epic}\n`);
  await acceptanceEnded(w, epic);

  const refused = await accept(w, epic);
  expect([refused.code, refused.stdout, refused.stderr.trim()]).toEqual([
    3,
    '',
    `run: #${epic} is set aside, so nothing started; only the maintainer starts its acceptance: celetis accept-epic ${epic}`,
  ]);
  expect(readText(aside)).toBe(`${epic}\n`);

  rmSync(aside);
  mkdirSync(aside);
  const unread = await accept(w, epic);
  expect([unread.code, unread.stderr]).toEqual([6, expect.stringContaining('cannot read the set-aside record')]);
  await Bun.sleep(3_000);
  expect(w.spawns(`run-${epic}`)).toHaveLength(1);
}, 120_000);

test('an acceptance that changed nothing starts again only after a change of the epic', async () => {
  const w = await open();
  const epic = await finishedEpic(w);
  const spawns = () => w.spawns(`run-${epic}`).length;
  expect((await accept(w, epic)).code).toBe(0);
  await until('the acceptance', () => spawns() > 0);
  await w.tell(`run-${epic}`, { exit: 0 });
  await until('the row of the attempt', () =>
    readText(join(w.project, '.git/celetis/no-progress')).includes(`#${epic} 1/1`),
  );
  await acceptanceEnded(w, epic);

  const refused = await accept(w, epic);
  expect([refused.code, refused.stdout, refused.stderr.trim()]).toEqual([
    3,
    '',
    `run: an earlier acceptance of #${epic} changed nothing (the close of the epic did not run); for a second attempt, run celetis accept-epic ${epic}`,
  ]);
  await Bun.sleep(3_000);
  expect(spawns()).toBe(1);

  const child = await w.lab.createIssue('a second feature');
  await w.celetis(w.project, 'issue', epic, 'link', child);
  await w.celetis(w.project, 'issue', child, 'wontfix', w.file('reason.md', 'Not needed.\n'));
  const again = await accept(w, epic);
  expect(again.code, again.stderr).toBe(0);
  await until('the second acceptance', () => spawns() === 2);
}, 120_000);

const autoOff = (w: World) => until('auto mode off', async () => (await w.chiefStatus()).auto === 'off');
const runHost = (w: World, key: string) =>
  until(`a run host of #${key}`, () => Number(w.spawns(`run-${key}`).at(-1)?.split(' ')[1]));
const runFails = async (w: World, key: string) => {
  await runHost(w, key);
  await w.tell(`run-${key}`, { exit: 1 });
  await autoOff(w);
};
const resume = (w: World) => w.as('chief', 'chief', 'resume');
const resumed = (s: Scene) =>
  s.step(
    async () => {
      const result = await resume(s.w);
      expect([result.code, result.stdout.trim()], result.stderr).toEqual([0, 'chief: turned auto mode on again']);
    },
    { auto: 'On' },
  );
const resumeRefused = (s: Scene, why: string) =>
  s.step(async () => {
    const result = await resume(s.w);
    expect([result.code, result.stderr.trim()]).toEqual([3, `chief: no resume of auto mode: ${why}`]);
  });
const failed = (s: Scene, key: string) => s.step(() => runFails(s.w, key), { auto: 'Off' });
const youTurnedAuto = (s: Scene, to: 'on' | 'off', changes: Parameters<Scene['step']>[1]) =>
  s.step(() => s.w.celetis(s.w.project, 'daemon', 'auto', to), changes);
const notTogether = 'the chief and auto mode were not started together';

autoScenario('A run fails', async (s) => {
  const { w } = s;
  const key = await failingIssue(w);
  const other = await newIssue(w);
  await youLeft(s);
  await s.step(
    async () => {
      await runHost(w, key);
      await runHost(w, other);
      await waiting(w, other);
      await w.tell(`run-${key}`, { exit: 1 });
      await until('the failed run', () => duty(w).failures.length);
      const refused = await w.cli('daemon', 'auto', 'on');
      expect([refused.code, refused.stderr]).toEqual([
        3,
        expect.stringContaining(
          'daemon: auto mode ends because a run failed; when daemon status says auto mode off, run the command again',
        ),
      ]);
      await w.tell(`run-${other}`, { exit: 0 });
      await autoOff(w);
    },
    { auto: 'Off' },
  );
  const { failures, resume: possible } = await w.chiefStatus();
  expect<unknown>(failures).toEqual([
    {
      issue: key,
      step: 'chore',
      cause: 'setup-no-start',
      error: null,
      detail: expect.any(String),
      at: expect.any(Number),
    },
  ]);
  expect(possible).toEqual({ possible: true, why: null });
  await s.inputHas('chief', 'You can turn auto mode on again: celetis --agent claude chief resume');
  expect(w.input('chief')).toContain(`#${key}, step chore, cause: Setup fault (no start)`);
  await resumed(s);
});

const personOnly =
  'chief: only a person starts the chief with auto mode, and this is an agent session; run celetis chief --auto in your own terminal';
const withVariables = (w: World, variables: string[], ...args: string[]) =>
  w.lab.exec(w.project, 'env', ...variables, process.execPath, ...bunArgs(join(checkout, 'engine/celetis'), args));
const agentIsRefused = async (w: World) => {
  const state = async () => ({
    duty: readText(dutyPath(w)),
    status: await w.chiefStatus(),
    chiefs: w.spawns('chief'),
    coordinators: w.spawns('coordinator'),
  });
  const before = await state();
  for (const variable of ['CLAUDE_CODE_SESSION_ID', 'OPENCODE_SESSION_ID'])
    for (const command of [['chief', '--auto'], ['sauron']])
      for (const agent of [[], ['--agent', 'claude']]) {
        const words = [...agent, ...command];
        const refused = await withVariables(w, [`${variable}=ses_1`], ...words);
        expect([refused.code, refused.stdout, refused.stderr], `${variable} ${words.join(' ')}`).toEqual([
          3,
          '',
          `${personOnly}\n`,
        ]);
      }
  expect(await state()).toEqual(before);
};

autoScenario('An agent session starts no chief with auto mode', async (s) => {
  const { w } = s;
  const outside = ['CLAUDE_CODE_SESSION_ID=', 'CODEX_SESSION_ID=', 'OPENCODE_SESSION_ID='];
  await s.step(() => agentIsRefused(w));
  const key = await failingIssue(w);
  await youLeft(s);
  await failed(s, key);
  expect(duty(w).failures).toHaveLength(1);
  await s.step(() => agentIsRefused(w));
  await s.step(async () => {
    const plain = await withVariables(w, ['CLAUDE_CODE_SESSION_ID=ses_1'], 'chief');
    expect(plain.code, plain.stderr).toBe(0);
  });
  await s.step(
    async () => {
      const permitted = await withVariables(w, outside, 'chief', '--auto');
      expect(permitted.code, permitted.stderr).toBe(0);
    },
    { auto: 'On' },
  );
  expect(duty(w).failures).toEqual([]);
  await s.step(async () => {
    const alias = await withVariables(w, outside, 'sauron');
    expect([alias.code, alias.stdout], alias.stderr).toEqual([
      0,
      expect.stringMatching(
        /\S\n\nchief: a chief session runs; its tab Chief is at the front\ndaemon: auto mode on\n$/,
      ),
    ]);
  });
});

autoScenario('Same failure', async (s) => {
  const { w } = s;
  const first = await failingIssue(w);
  await youLeft(s);
  await failed(s, first);
  const second = await failingIssue(w);
  await resumed(s);
  await failed(s, second);
  await s.inputHas('chief', 'No resume is possible: the same failure came twice.');
  await resumeRefused(s, 'the same failure came twice');
  await youTurnedAuto(s, 'on', { auto: 'On' });
});

autoScenario('Not together', async (s) => {
  const key = await failingIssue(s.w);
  await youTurnedAuto(s, 'on', { auto: 'On' });
  await youOpened(s);
  await failed(s, key);
  await resumeRefused(s, notTogether);
});

autoScenario('You stop it', async (s) => {
  const key = await failingIssue(s.w);
  await youLeft(s);
  await failed(s, key);
  await youTurnedAuto(s, 'off', { may: 'No' });
  await resumeRefused(s, notTogether);
});

autoScenario('Failure, no chief', async (s) => {
  const { w } = s;
  const key = await failingIssue(w);
  await youLeft(s);
  const pid = await runHost(w, key);
  await s.held(async () => {
    await s.step(s.chiefDies, { stage: closed }, s.recorded);
    await s.step(
      async () => {
        await w.tell(`run-${key}`, { exit: 1 });
        await until('the end of the run host', () => !alive(pid));
      },
      {},
      s.recorded,
    );
  });
  await autoOff(w);
  const { auto, may } = await s.recorded();
  expect([auto, may]).toEqual(['Off', 'Yes']);
  await s.step(s.opensAgain, { stage: works, opens: '1 of 3', auto: 'Off' });
  await s.inputHas('chief', 'You can turn auto mode on again');
  await resumed(s);
});

autoScenario('Computer restart', async (s) => {
  const { w } = s;
  await youLeft(s);
  await s.step(
    async () => {
      const pid = await daemonPid(w);
      process.kill(pid, 'SIGKILL');
      await until('the end of the daemon', () => !alive(pid));
      await s.chiefDies();
      const gone = await exited(w, 'coordinator');
      await w.kill(w.record('coordinator')?.terminal ?? '');
      await until('the end of the coordinator', gone);
    },
    { stage: closed, auto: 'Off', may: 'No' },
    async () => {
      const status = await w.cli('daemon', 'status');
      const refused = await resume(w);
      return {
        ...(await s.recorded()),
        auto: status.code === 3 ? 'Off' : `${status.code}: ${status.stdout}${status.stderr}`,
        may: refused.code === 3 ? 'No' : 'Yes',
      };
    },
  );
  const key = await failingIssue(w);
  await s.step(
    async () => {
      await w.celetis(w.project, 'daemon', 'start');
      await s.opensAgain();
    },
    { stage: works, opens: '1 of 3' },
  );
  await youTurnedAuto(s, 'on', { auto: 'On' });
  await failed(s, key);
  await resumeRefused(s, notTogether);
});

autoScenario('two resumes start one loop', async (s) => {
  const { w } = s;
  const key = await failingIssue(w);
  await youLeft(s);
  await failed(s, key);
  await s.step(
    async () => {
      const results = await Promise.all([resume(w), resume(w)]);
      expect(results.map(({ code }) => code).sort()).toEqual([0, 3]);
      expect(results.map(({ stderr }) => stderr).join('')).toContain('auto mode is on');
    },
    { auto: 'On' },
  );
  expect((await autoChanges(w)).filter((to) => to === 'on')).toHaveLength(2);
});

autoScenario(
  'an internal error gives no resume',
  async (s) => {
    const { w } = s;
    await youLeft(s);
    await s.step(
      async () => {
        const key = await newIssue(w);
        // The lock names no owner record, so the next pick fails. Auto mode with no work picks again after 60 seconds.
        await w.git(w.project, 'update-ref', `refs/celetis/locks/issue-${key}`, 'HEAD');
        await Bun.sleep(55_000);
        await until('the end of auto mode', async () => (await autoChanges(w)).at(-1) === 'off');
      },
      { auto: 'Off' },
    );
    expect(duty(w)).toMatchObject({ autoStop: 'error', failures: [] });
    await s.inputHas('chief', 'Auto mode ended because of an internal error.');
    await resumeRefused(s, 'auto mode did not stop by a failed run');
  },
  180_000,
);

scenario('proposed COMPUTER_RESTARTED -> proposed', false, async (s) => {
  await s.step(async () => {
    await s.w.celetis(s.w.project, 'daemon', 'stop');
    await s.w.celetis(s.w.project, 'daemon', 'start');
  });
});

scenario('proposed.open YOU_OPENED_CHIEF -> proposed.open', false, async (s) => {
  await youLeft(s);
  await youOpened(s);
});

test('a chief that exits after chief end gives way to a new chief of celetis chief', async () => {
  const w = await open();
  await openChief(w);
  const before = w.record('chief')?.token;
  await w.done('chief', 'chief', 'end');
  await until('the exit request', () => w.input('chief').includes('/exit'));
  const opening = w.cli('chief');
  await Bun.sleep(1_500);
  await w.tell('chief', { exit: 0 });
  const opened = await opening;
  expect(opened.code, opened.stderr).toBe(0);
  expect(w.record('chief')?.token).not.toBe(before);
  await atClaude(w, w.record('chief')?.terminal ?? '');
  expect((await w.chiefStatus()).stage).toBe('open.works');
}, 120_000);

test('a damaged duty record opens nothing and stays', async () => {
  const w = await open();
  await w.celetis(w.project, 'daemon', 'stop');
  writeFileSync(dutyPath(w), '{');
  await w.celetis(w.project, 'daemon', 'start');
  await opensNoChief(w);
  expect(readText(dutyPath(w))).toBe('{');
  for (const args of [['status'], [], ['--auto']]) {
    const refused = await w.cli('chief', ...args);
    expect([refused.code, refused.stderr]).toEqual([6, expect.stringContaining(dutyPath(w))]);
  }
  expect(w.spawns('chief')).toEqual([]);
}, 120_000);

test.each([
  ['with bad JSON', (path: string) => writeFileSync(path, '{')],
  ['that cannot be read', (path: string) => chmodSync(path, 0)],
])(
  'a chief record %s opens no chief, and celetis chief replaces it',
  async (_name, damage) => {
    const w = await open();
    await openChief(w);
    const alive = await exited(w, 'chief');
    const path = join(w.project, '.git/celetis/daemon/chief.json');
    await w.celetis(w.project, 'daemon', 'stop');
    damage(path);
    await w.celetis(w.project, 'daemon', 'start');
    await opensNoChief(w);
    expect(await alive()).toBe(false);
    expect(duty(w)).toMatchObject({ state: 'wanted', opens: [] });
    const log = readText(join(w.project, '.git/celetis/daemon/daemon.log'));
    expect(log.split(`${path} is no valid chief record`)).toHaveLength(2);
    await openChief(w);
    expect(w.spawns('chief')).toHaveLength(2);
    await until('the chief in the status', async () => (await w.chiefStatus()).stage === 'open.works');
  },
  120_000,
);

test('a live chief with no duty record stays at work after a start of the daemon', async () => {
  const w = await open();
  await openChief(w);
  const before = w.record('chief')?.token;
  await w.celetis(w.project, 'daemon', 'stop');
  rmSync(dutyPath(w));
  await w.celetis(w.project, 'daemon', 'start');
  expect((await w.chiefStatus()).stage).toBe('open.works');
  expect(w.record('chief')?.token).toBe(before);
}, 120_000);

test('chief end of an agent needs the token of the chief', async () => {
  const w = await open();
  await openChief(w);
  const refused = await w.cli('chief', 'end');
  expect([refused.code, refused.stdout]).toEqual([3, '']);
  expect(duty(w).state).toBe('wanted');
  await w.done('chief', 'chief', 'end');
  expect(duty(w).state).toBe('home');
}, 120_000);
