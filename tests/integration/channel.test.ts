import { afterEach, expect, test } from 'bun:test';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { emptyQuestions, type Questions } from '../../engine/lib/channel/questions.ts';
import { bunArgs } from '../../engine/lib/process/process.ts';
import {
  atClaude,
  checkout,
  closeLab,
  createWork,
  decisions,
  type Kind,
  open,
  openChief,
  readText,
  runView,
  startRun,
  until,
  type World,
  waiting,
} from '../chief-lab.ts';

const place = 'https://dev.azure.com/lab/abc';
const item = `${place}/_workitems/edit/1`;
const footer = /\n\nSent automatically by lab factory · ([0-9a-f]{8})$/;

const otherCode = '0123abcd';

const nowhere = 'nowhere';
const both = 'the chief session and the channel';
const channel = 'the channel';
const failed = 'the chief session, which says that the call failed';
const onlyMaintainer = 'Only the maintainer can answer this question.';
const wentOn = 'This question is closed. The run already went on.';

let stopFake = () => {};
afterEach(async () => {
  stopFake();
  stopFake = () => {};
  await closeLab();
}, 120_000);

type Comment = { id: number; by: string; text: string };
type Shown = {
  question: { reference: string; text: string; state: string; closed: string | null };
  comments: { id: number; text: string; state: string }[];
};

const fakeOf = (proxy: string) => {
  const call = async (path: string, body?: string) => {
    const response = await fetch(`${proxy}/__fake/${path}`, body === undefined ? {} : { method: 'POST', body });
    expect(response.status, path).toBe(200);
    return response.json();
  };
  const comments = async () => (await call('comments')) as Comment[];
  const requests = async () => (await call('requests')) as { method: string; path: string }[];
  return {
    comments,
    requests,
    posts: async () => (await requests()).filter(({ method }) => method === 'POST').length,
    next: async (...acts: string[]) => {
      for (const act of acts) await call('next', act);
    },
    go: () => call('go', ''),
    remove: (id: number) => call('delete', String(id)),
    comment: (by: 'maintainer' | 'colleague', text: string) => call('comment', JSON.stringify({ item: '1', by, text })),
  };
};

// The shim holds or fails one call of hc for one terminal. Each other call goes to the real hc.
const shim = (real: string, folder: string) => `#!/bin/sh
if [ "$1" = send ] && [ "$2" = "$(cat '${folder}/hc.hold' 2>/dev/null)" ]; then
  touch '${folder}/hc.held'
  while [ -e '${folder}/hc.hold' ]; do sleep 0.1; done
fi
if [ "$2" = "$(cat "${folder}/hc.fail-$1" 2>/dev/null)" ]; then echo 'no answer' >&2; exit 1; fi
exec '${real}' "$@"
`;

const openWorld = async (configured = true, withChief = true) => {
  let proxy = '';
  const w = await open('[]', async ({ fixture, start, inLab }) => {
    const [output, errors] = [join(fixture, 'azure.out'), join(fixture, 'azure.err')];
    const words = [
      process.execPath,
      ...bunArgs(join(checkout, 'scripts/fake-azure.ts'), [join(fixture, 'azure.json')]),
    ];
    const command = `exec ${words.map((word) => `'${word}'`).join(' ')} >'${output}' 2>'${errors}'`;
    stopFake = (await start(fixture, 'sh', '-c', command)).stop;
    await until('the fake Azure', () => readText(output).includes('\n'));
    const fake = JSON.parse(readText(output)) as { proxy: string; ca: string };
    proxy = fake.proxy;
    const shims = join(fixture, 'shims');
    mkdirSync(shims);
    writeFileSync(join(shims, 'hc'), shim(Bun.which('hc') ?? '', fixture), { mode: 0o755 });
    const path = await inLab(fixture, 'printenv', 'PATH');
    return {
      config: configured ? `channels:\n  - {kind: azure-boards, url: "${place}", name: lab factory}\n` : '',
      env: [
        `PATH=${shims}:${path}`,
        `HTTPS_PROXY=${proxy}`,
        `NODE_EXTRA_CA_CERTS=${fake.ca}`,
        'AZURE_DEVOPS_EXT_PAT=fake-key',
      ],
    };
  });
  if (withChief) await openChief(w);
  return { w, fake: fakeOf(proxy) };
};

const linked = async (w: World, link = true) => {
  const key = await createWork(w);
  if (link) await w.celetis(w.project, 'issue', key, 'channel', item);
  await startRun(w, key);
  return key;
};

const recordFile = (w: World) => join(w.project, '.git/celetis/daemon/questions.json');
const recorded = (w: World) => JSON.parse(readText(recordFile(w)) || JSON.stringify(emptyQuestions)) as Questions;

const spawned = (w: World, kind: Kind, count: number) =>
  until(`the open ${count} of the ${kind}`, () => w.spawns(kind).length >= count);
const exits = async (w: World, kind: Kind) => {
  await until(`the exit request of the ${kind}`, () => w.input(kind).includes('/exit'));
  await w.tell(kind, { exit: 0 });
  await until(`the end of the ${kind}`, async () => !(await w.chiefStatus())[kind]);
};
const opensNoChief = async (w: World) => {
  const before = w.spawns('chief').length;
  await Bun.sleep(8_000);
  expect(w.spawns('chief')).toHaveLength(before);
};

const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

const scene = async () => {
  const { w, fake } = await openWorld();
  const key = await linked(w);
  const run = `run-${key}`;
  const question = `Does the run #${key} keep the old name?`;
  let askedAt = 0;
  let expected = { place: nowhere, answers: 0, words: 'none', comments: 0, reply: 'none' };

  const text = (content: string) => w.file('text.txt', content);
  const input = () => w.input(run).slice(askedAt);
  const inputHas = (role: string, part: string, from = 0) =>
    until(`"${part}" in the input of ${role}`, () => w.input(role).slice(from).includes(part));
  const command = async (code: number, ...args: string[]) => {
    const result = await w.as(args[0] as 'chief' | 'coordinator', ...args);
    expect(result.code, `${args.join(' ')}: ${result.stdout}${result.stderr}`).toBe(code);
    return code === 0 ? result.stdout.trim() : result.stderr;
  };
  const shown = async () => JSON.parse(await command(0, 'chief', 'comments', key)) as Shown;
  const state = (wanted: string) => until(`the state ${wanted}`, async () => (await shown()).question.state === wanted);
  const closed = (why: string) => until(`the close ${why}`, async () => (await shown()).question.closed === why);
  const posts = (count: number) => until(`post ${count}`, async () => (await fake.posts()) >= count);
  const noted = (part: string) => w.input('chief').split(part).length - 1;
  const note = (part: string) => inputHas('chief', part);

  const asked = () => recorded(w).rows.findLast((row) => row.kind === 'question' && row.wait.issue === key);
  const authority = () => {
    const sent = /\[celetis coordinator session\] authority: (\w+)/.exec(input())?.[1];
    const found = sent ?? decisions(w).answers.find((answer) => answer.issue === key)?.authority;
    if (found !== undefined) return found === 'maintainer' ? 'you' : 'the factory';
    return input().includes('TYPED') || asked()?.answers.length ? 'you' : 'none';
  };
  const placeNow = async () => {
    const { chief } = await w.chiefStatus();
    const row = asked();
    if (authority() !== 'none' || row === undefined || row.closed !== null) return nowhere;
    if (row.post.state === 'posted') return chief ? both : channel;
    return chief && noted('the post of the question failed') > 0 ? failed : nowhere;
  };
  const facts = async () => {
    const factory = (await fake.comments()).filter((one) => footer.test(one.text) && !one.text.endsWith(otherCode));
    const replies = factory.filter((one) => !one.text.includes(question));
    return {
      place: await placeNow(),
      answers:
        input().split('[celetis coordinator session] authority:').length - 1 + (input().includes('TYPED') ? 1 : 0),
      words: authority(),
      comments: factory.length - replies.length,
      reply:
        replies
          .at(-1)
          ?.text.replace(footer, '')
          .replace(/^@<[^>]+>\n\n/, '') ?? 'none',
    };
  };
  const step = async (act: () => Promise<unknown>, changes: Partial<typeof expected> = {}) => {
    await act();
    expected = { ...expected, ...changes };
    expect(await facts()).toEqual(expected);
  };

  const runAsks = async () => {
    askedAt = w.input(run).length;
    const from = w.input('coordinator').length;
    await w.tell(run, { print: `QUESTION ${key}`, state: 'working' });
    await w.tell(run, { state: 'idle' });
    await waiting(w, key);
    await inputHas('coordinator', `#${key} chore: turn-ended`, from);
  };
  const sends = async () => {
    const count = await fake.posts();
    await fake.next('pause');
    const line = await command(0, 'chief', 'comment', key, text(question), '--question');
    expect(line).toMatch(/its reference is [0-9a-f]{8}$/);
    await posts(count + 1);
  };
  const appears = async () => {
    await fake.go();
    await state('posted');
    await note('the question is posted');
  };
  const drops = async () => {
    await fake.next('drop');
    await fake.go();
    await state('checks');
  };
  const answers = async (as: 'chief' | 'maintainer') => {
    const from = w.input('coordinator').length;
    await command(0, 'chief', 'answer', key, text('ANSWER'), '--as', as);
    await inputHas('coordinator', `An answer for #${key} is saved. Its authority: ${as}.`, from);
  };
  const replies = async (words = 'Keep it.') => {
    await fake.comment('maintainer', words);
    await note('the maintainer replied on the work item');
    expect((await shown()).comments.at(-1)?.text).toBe(words);
  };
  const answersInChannel = async () => {
    await replies();
    await answers('maintainer');
  };
  const reaches = async () => {
    await command(0, 'coordinator', 'deliver', key);
    await inputHas(run, 'ANSWER', askedAt);
  };
  // A real host reports a turn for each text that it takes. The fake host reports it here.
  const turns = async () => {
    await w.tell(run, { state: 'working' });
    await w.tell(run, { state: 'idle' });
    await waiting(w, key);
  };
  const types = async () => {
    await w.hc('send', (await runView(w, key))?.terminal ?? '', '--', 'TYPED');
    await inputHas(run, 'TYPED', askedAt);
    await turns();
  };
  const kills = async () => {
    const pid = Number(/^daemon: PID (\d+)/m.exec(await w.celetis(w.project, 'daemon', 'status'))?.[1]);
    expect(pid).toBeGreaterThan(1);
    process.kill(pid, 'SIGKILL');
    await until('the end of the daemon', () => !alive(pid));
  };
  const sessionEnds = async () => {
    await command(0, 'chief', 'end');
    await exits(w, 'chief');
  };
  const chiefOpens = async (act: () => Promise<unknown>) => {
    const before = w.spawns('chief').length;
    await act();
    await spawned(w, 'chief', before + 1);
    await until('the record of the chief', () => w.record('chief')?.errand);
    expect(w.spawns('coordinator')).toHaveLength(1);
  };
  const restarts = async () => {
    await kills();
    await w.startDaemon();
    await waiting(w, key);
  };
  const hold = async () => w.file('hc.hold', (await runView(w, key))?.terminal ?? '');
  const fail = async (call: 'send' | 'get') => w.file(`hc.fail-${call}`, (await runView(w, key))?.terminal ?? '');
  const held = () => until('the held send', () => existsSync(join(w.fixture, 'hc.held')));
  const release = (name: string) => rmSync(join(w.fixture, name));

  await step(async () => {});
  return {
    ...{ w, fake, key, run, question, step, text, input, inputHas, command, shown, state, closed, posts, noted, note },
    ...{ runAsks, sends, appears, drops, answers, replies, answersInChannel, reaches, turns, types, restarts },
    ...{ hold, held, fail, release, sessionEnds, chiefOpens },
  };
};

type Scene = Awaited<ReturnType<typeof scene>>;
const scenario = (name: string, replay: (s: Scene) => Promise<void>) =>
  test(name, async () => replay(await scene()), 300_000);

const posted = async (s: Scene) => {
  await s.step(s.runAsks);
  await s.step(s.sends);
  await s.step(s.appears, { place: both, comments: 1 });
};

scenario('Answer from the phone', async (s) => {
  await posted(s);
  const [comment] = await s.fake.comments();
  const { reference } = (await s.shown()).question;
  expect(comment?.text).toBe(`@<maintainer>\n\n${s.question}\n\nSent automatically by lab factory · ${reference}`);
  await s.step(() =>
    s.fake.comment('maintainer', `The run waits.\n\nSent automatically by lab factory · ${otherCode}`),
  );
  await s.step(s.answersInChannel, { place: nowhere, words: 'you' });
  await s.step(s.reaches, { answers: 1 });
  await s.closed('delivered');
});

scenario('Post fails, then a new try', async (s) => {
  await s.step(s.runAsks);
  await s.step(s.sends);
  await s.step(s.drops);
  await s.step(async () => {
    await s.fake.next('pause');
    await s.posts(2);
  });
  await s.step(s.drops);
  await s.step(() => s.note('the post of the question failed'), { place: failed });
  const { reference } = (await s.shown()).question;
  await s.step(s.sends);
  expect((await s.shown()).question.reference).toBe(reference);
  await s.step(s.appears, { place: both, comments: 1 });
  await s.step(
    async () => {
      await s.w.tell(s.run, { exit: 0 });
      await s.closed('ended');
    },
    { place: nowhere },
  );
});

scenario('Restart, colleague answers', async (s) => {
  await s.step(s.runAsks);
  await s.step(s.sends);
  await s.step(s.restarts);
  await s.step(s.appears, { place: both, comments: 1 });
  expect(await s.fake.posts()).toBe(1);
  await s.step(
    async () => {
      await s.fake.comment('colleague', 'I think that it can go.');
      await until('the fixed reply', async () => (await s.fake.comments()).at(-1)?.text.startsWith(onlyMaintainer));
    },
    { reply: onlyMaintainer },
  );
  await s.fake.comment('colleague', 'Really.');
  await s.step(s.answersInChannel, { place: nowhere, words: 'you' });
  expect(await s.fake.posts()).toBe(2);
});

scenario('Answer in the run tab', async (s) => {
  await posted(s);
  await s.step(() => s.answers('maintainer'), { place: nowhere, words: 'you' });
  await s.step(s.types, { answers: 1 });
  await s.step(() => s.command(3, 'coordinator', 'deliver', s.key));
  await s.closed('moved');
});

scenario('A late second answer', async (s) => {
  await posted(s);
  await s.step(() => s.answers('maintainer'), { place: nowhere, words: 'you' });
  await s.step(s.reaches, { answers: 1 });
  await s.step(
    async () => {
      await s.fake.comment('maintainer', 'Do not keep it.');
      await s.note('the maintainer replied after the question closed');
      await s.command(0, 'chief', 'comment', s.key, s.text(wentOn));
      await until('the reply', async () => (await s.fake.comments()).at(-1)?.text.includes(wentOn));
    },
    { reply: wentOn },
  );
});

scenario('Restart during the answer', async (s) => {
  await posted(s);
  await s.step(() => s.answers('maintainer'), { place: nowhere, words: 'you' });
  await s.hold();
  const delivery = s.w.as('coordinator', 'coordinator', 'deliver', s.key);
  await s.held();
  await s.step(s.restarts);
  expect((await delivery).code).not.toBe(0);
  await s.step(
    async () => {
      s.release('hc.hold');
      await s.inputHas(s.run, 'ANSWER');
      expect(await s.command(0, 'coordinator', 'read', s.key)).toContain('QUESTION');
      await s.turns();
    },
    { answers: 1 },
  );
  await s.step(() => s.command(3, 'coordinator', 'deliver', s.key));
});

scenario('The same comment twice', async (s) => {
  await posted(s);
  await s.step(s.answersInChannel, { place: nowhere, words: 'you' });
  await s.step(async () => {
    await s.fake.next('twice');
    expect((await s.shown()).comments).toHaveLength(1);
    await Bun.sleep(3_000);
    expect(s.noted('the maintainer replied on the work item')).toBe(1);
  });
  await s.step(s.reaches, { answers: 1 });
});

scenario('Answer with no question', async (s) => {
  await s.step(async () => {
    await s.fake.comment('maintainer', 'Keep it.');
    expect(await s.command(3, 'chief', 'comments', s.key)).toContain('no question');
  });
  await s.step(s.runAsks);
  await s.step(() => s.answers('chief'), { words: 'the factory' });
  await s.step(s.reaches, { answers: 1 });
  expect(await s.fake.posts()).toBe(0);
});

scenario('proposed DAEMON_RESTARTS -> proposed', async (s) => {
  await s.step(s.restarts);
});

scenario('proposed.question.looks RUN_STILL_WAITS -> proposed.question.sends', async (s) => {
  await s.step(s.runAsks);
  await s.step(() => s.answers('chief'), { words: 'the factory' });
  await s.step(s.restarts);
  await s.step(async () => {
    expect(await s.command(0, 'coordinator', 'read', s.key)).toContain('QUESTION');
  });
  await s.step(s.reaches, { answers: 1 });
});

scenario('No session, refused post', async (s) => {
  await s.step(async () => {
    await s.w.tell(s.run, { state: 'working' });
    await s.sessionEnds();
  });
  await s.step(() => s.chiefOpens(s.runAsks));
  await s.step(() => atClaude(s.w, s.w.record('chief')?.terminal ?? ''));
  await s.step(s.sends);
  await s.step(
    async () => {
      await s.fake.next('refuse 403');
      await s.fake.go();
      await s.note('the post of the question failed');
    },
    { place: failed },
  );
  await s.step(() => s.answers('maintainer'), { place: nowhere, words: 'you' });
});

scenario('Session closes, you reply', async (s) => {
  await posted(s);
  await s.step(s.sessionEnds, { place: channel });
  await opensNoChief(s.w);
  await s.step(() => s.chiefOpens(() => s.fake.comment('maintainer', 'Keep it.')), { place: nowhere, words: 'you' });
  await s.step(() => s.note('the maintainer replied on the work item'));
  await s.answers('maintainer');
  await s.step(s.reaches, { answers: 1 });
});

scenario('proposed.question SESSION_ENDS [openFromChannel] -> proposed.question.returns', async (s) => {
  await posted(s);
  await s.step(s.replies, { place: nowhere, words: 'you' });
  await s.step(() => s.chiefOpens(s.sessionEnds));
});

scenario('proposed.question.reads SESSION_ENDS -> proposed.question.opens', async (s) => {
  await s.step(s.runAsks);
  await s.step(() => s.chiefOpens(s.sessionEnds));
});

scenario('proposed.question.posts COMMENT_REFUSED [sessionClosed] -> proposed.question.opens', async (s) => {
  await s.step(s.runAsks);
  await s.step(s.sends);
  await s.step(s.sessionEnds);
  await s.step(() =>
    s.chiefOpens(async () => {
      await s.fake.next('refuse 403');
      await s.fake.go();
    }),
  );
});

scenario('proposed.question.checks COMMENT_NOT_FOUND [triedAndClosed] -> proposed.question.opens', async (s) => {
  const loses = async () => {
    await s.fake.next('drop');
    await s.restarts();
    await s.fake.go();
  };
  await s.step(s.runAsks);
  await s.step(s.sends);
  await s.step(s.sessionEnds);
  await s.step(loses);
  await s.step(async () => {
    await s.fake.next('pause');
    await s.posts(2);
  });
  await s.step(loses);
  await s.step(() => s.chiefOpens(async () => {}));
});

test('a link that comes later opens both sessions, and the end of the item ends them', async () => {
  const { w } = await openWorld(true, false);
  const key = await linked(w, false);
  await opensNoChief(w);
  await w.celetis(w.project, 'issue', key, 'channel', item);
  await spawned(w, 'chief', 1);
  await until('the marks', () => w.record('chief')?.errand && w.record('coordinator')?.errand);
  expect([w.record('chief')?.mode, w.record('coordinator')?.mode]).toEqual(['auto', 'auto']);
  expect(await w.chiefStatus()).toMatchObject({ errand: [key], opens: 0, coordinator: true });

  await w.celetis(w.project, 'daemon', 'stop');
  await w.startDaemon();
  await waiting(w, key);
  await Bun.sleep(6_000);
  expect((await w.chiefStatus()).errand).toEqual([key]);
  expect([w.input('chief'), w.input('coordinator')].join('')).not.toContain('/exit');

  const words = w.file('text.txt', 'Keep it.');
  await w.done('coordinator', 'coordinator', 'send', key, words, '--as', 'coordinator');
  await until('the answer', () => w.input(`run-${key}`).includes('Keep it.'));
  await w.tell(`run-${key}`, { state: 'working' });
  await exits(w, 'chief');
  await exits(w, 'coordinator');
  await opensNoChief(w);
  expect([w.spawns('chief').length, w.spawns('coordinator').length]).toEqual([1, 1]);
}, 300_000);

test('celetis chief during an item keeps that chief as the normal chief', async () => {
  const { w } = await openWorld(true, false);
  const key = await linked(w);
  await spawned(w, 'chief', 1);
  await atClaude(w, w.record('chief')?.terminal ?? '');
  await openChief(w);
  expect((await w.chiefStatus()).errand).toBeNull();
  await w.tell(`run-${key}`, { state: 'working' });
  await opensNoChief(w);
  expect(await w.chiefStatus()).toMatchObject({ chief: true, coordinator: true, stage: 'open.works' });
  expect([w.input('chief'), w.input('coordinator')].join('')).not.toContain('/exit');
}, 300_000);

test('a run that ended with a hold opens the chief three times at most', async () => {
  const { w } = await openWorld();
  const key = await linked(w);
  await w.tell(`run-${key}`, { state: 'working' });
  await w.done('chief', 'chief', 'end');
  await exits(w, 'chief');
  await w.celetis(w.project, 'issue', key, 'needs-info', w.file('text.txt', 'Which name?'));
  await w.tell(`run-${key}`, { exit: 0 });
  for (const count of [2, 3, 4]) {
    await spawned(w, 'chief', count);
    await atClaude(w, w.record('chief')?.terminal ?? '');
    expect(await w.chiefStatus()).toMatchObject({ errand: [key], opens: 0 });
    await w.done('chief', 'chief', 'end');
    await exits(w, 'chief');
  }
  await opensNoChief(w);
  await w.celetis(w.project, 'daemon', 'stop');
  await w.startDaemon();
  await opensNoChief(w);
  expect(w.spawns('coordinator')).toHaveLength(1);
  expect(w.input('coordinator')).not.toContain('/exit');
}, 300_000);

test('no channels', async () => {
  const { w, fake } = await openWorld(false);
  const key = await linked(w, false);
  const path = w.file('text.txt', 'Which name?');
  for (const args of [
    ['comment', key, path, '--question'],
    ['comment', key, path, '--notice'],
    ['comments', key],
  ]) {
    const refused = await w.as('chief', 'chief', ...args);
    expect(refused.code, refused.stdout + refused.stderr).toBe(3);
  }
  await Bun.sleep(3_000);
  expect(await fake.requests()).toEqual([]);
  expect(existsSync(recordFile(w))).toBe(false);
}, 300_000);

scenario('notices', async (s) => {
  const { w, fake, key, run } = s;
  const notice = (code: number, content: string) =>
    s.command(code, 'chief', 'comment', key, s.text(content), '--notice');
  const last = (part: string) =>
    until(`the comment ${part}`, async () => (await fake.comments()).at(-1)?.text.includes(part));
  const releases = 'A reply here does not release the hold. Tell the chief session.';

  await w.tell(run, { state: 'working' });
  await notice(3, 'too early');
  await w.tell(run, { state: 'blocked:kind=permission' });
  await until('the dialog', async () => (await runView(w, key))?.attention?.state === 'dialog');
  await s.command(3, 'chief', 'comment', key, s.text('a question'), '--question');
  await notice(0, 'first notice');
  await last('first notice\n\nA reply here does not reach the run. Answer in its tab.');
  expect(await notice(3, 'again')).toContain('already has the notice');

  await w.tell(run, { state: 'idle' });
  await waiting(w, key);
  await w.celetis(w.project, 'issue', key, 'needs-info', s.text('Which name?'));
  await s.types();
  await notice(0, 'second notice');
  await last(`second notice\n\n${releases}`);

  await w.tell(run, { exit: 0 });
  await until('the end of the run', async () => !(await runView(w, key)));
  await until('the end in the record', () => readText(recordFile(w)).includes('"ends":[{'));
  await notice(0, 'third notice');
  await last(`third notice\n\n${releases}`);
  expect(await notice(3, 'again')).toContain('already has the notice');
  expect(await fake.posts()).toBe(3);
});

scenario('the entry leaves the config while a question is open', async (s) => {
  const { w, key } = s;
  await posted(s);
  const config = join(w.project, '.celetis.yaml');
  writeFileSync(config, readFileSync(config, 'utf8').replace(/channels:\n.*\n/, ''));
  await w.git(w.project, 'commit', '-am', 'remove the channel');
  await s.fake.comment('colleague', 'A word of another person.');
  await s.replies();
  expect(await s.command(3, 'chief', 'comment', key, s.text('Thank you.'))).toContain('no entry');
  const token = w.record('chief')?.token;
  await w.kill(w.record('chief')?.terminal ?? '');
  await until('the end of the chief', () => w.record('chief')?.token !== token);
  await openChief(w);
  await atClaude(w, w.record('chief')?.terminal ?? '');
  const { reference } = (await s.shown()).question;
  await s.note(`- #${key} ${reference}: the question is open`);
  await s.note(`- #${key} ${reference}: the maintainer replied on the work item`);
});

scenario('a deleted question comment', async (s) => {
  await posted(s);
  await s.fake.remove((await s.fake.comments())[0]?.id ?? 0);
  await s.replies();
});

scenario('a delivery with an unknown outcome', async (s) => {
  await posted(s);
  for (const [words, name, act] of [
    ['chief', 'chief', 'answer'],
    ['coordinator', 'coordinator', 'send'],
  ] as const)
    expect(await s.command(3, name, act, s.key, s.text('ROUTINE'), '--as', words)).toContain('the channel');
  await s.answers('maintainer');
  await s.fail('send');
  expect(await s.command(6, 'coordinator', 'deliver', s.key)).toContain(`the answer to #${s.key} stays saved`);
  s.release('hc.fail-send');
  await s.reaches();
  await s.closed('delivered');
});

scenario('a failed hc read closes nothing', async (s) => {
  await posted(s);
  await s.fail('get');
  await Bun.sleep(6_000);
  expect((await s.shown()).question.closed).toBeNull();
  s.release('hc.fail-get');
  await s.types();
  await s.closed('moved');
});

scenario('the comments of a silent server', async (s) => {
  await posted(s);
  await s.fake.next('silent', 'silent');
  expect(await s.command(6, 'chief', 'comments', s.key)).toContain('gave no answer');
  expect((await s.shown()).question.closed).toBeNull();
});

scenario('a refused post', async (s) => {
  await s.runAsks();
  await s.fake.next('refuse 403');
  await s.command(0, 'chief', 'comment', s.key, s.text(s.question), '--question');
  await s.note('the post of the question failed: Azure answered HTTP 403; nothing was written');
  expect(await s.fake.comments()).toEqual([]);
  await s.answers('chief');
});

scenario('a restart with no stored comment posts one time more', async (s) => {
  await s.runAsks();
  await s.fake.next('hold');
  await s.command(0, 'chief', 'comment', s.key, s.text(s.question), '--question');
  await s.posts(1);
  expect(await s.command(3, 'chief', 'answer', s.key, s.text('ROUTINE'), '--as', 'chief')).toContain('the channel');
  await s.restarts();
  await s.state('posted');
  expect(await s.fake.posts()).toBe(2);
  expect(await s.fake.comments()).toHaveLength(1);
});

scenario('a question that closes while its post is on its way gets no second post', async (s) => {
  await s.runAsks();
  await s.sends();
  await s.types();
  await s.closed('moved');
  await s.fake.next('drop');
  await s.fake.go();
  await Bun.sleep(36_000);
  expect(await s.fake.posts()).toBe(1);
  expect(s.noted('the question')).toBe(0);
});
