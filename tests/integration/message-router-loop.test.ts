import { afterAll, beforeAll, expect, test } from 'bun:test';
import {
  appendFileSync,
  chmodSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
  writeSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { deliver } from '../../engine/lib/message-router/check.ts';
import { mailFile, toldFile } from '../../engine/lib/message-router/mail.ts';
import { createMessageRouter } from '../../engine/lib/message-router/message-router.ts';
import { register } from '../../engine/lib/message-router/register.ts';
import { routerSession } from '../../engine/lib/state/state.ts';
import { writeBase } from '../../engine/lib/workflow/base.ts';
import { openLab } from '../lab.ts';

const names = [...'abcdefghijklmnopqrstuvwxy'];
type Name = (typeof names)[number];
const pathOf = (name: Name) => `src/${name}.ts`;
const oldText = (name: Name) => `export const ${name} = readTheOldThingOf('${name}');`;
const newText = (name: Name) => `export const ${name} = readTheNewThingOf('${name}');`;

let lab: ReturnType<typeof openLab>;
let remote: string;
let key = 1000000;

beforeAll(async () => {
  lab = openLab({ herdr: false });
  await lab.createProject('');
  remote = await lab.clone('remote');
  mkdirSync(join(remote, 'src'));
  for (const name of names) writeFileSync(join(remote, pathOf(name)), `${oldText(name)}\n`);
  await lab.git(remote, 'add', '.');
  await lab.git(remote, 'commit', '-m', 'feat: base');
  await publish();
}, 120_000);

afterAll(() => lab.close(), 120_000);

async function publish(branch = 'main') {
  await lab.git(remote, 'push', 'origin', `HEAD:${branch}`);
  await lab.git(lab.project, 'fetch', 'origin');
  return lab.git(remote, 'rev-parse', 'HEAD');
}

async function land(name: Name, n = ++key) {
  writeFileSync(join(remote, pathOf(name)), `${newText(name)}\n`);
  await lab.git(remote, 'commit', '-am', `feat: x (#${n})`);
  return { n: String(n), commit: await publish() };
}

const row = (type: string, item: object) =>
  `${JSON.stringify({ isSidechain: false, type, message: { content: [item] } })}\n`;
const opened = (path: string) => row('assistant', { type: 'tool_use', name: 'Read', input: { file_path: path } });
const shown = (text: string) => row('user', { type: 'tool_result', tool_use_id: 'toolu_1', content: `1\t${text}` });

async function lane({ base = 'main' } = {}) {
  const n = ++key;
  const branch = `feat/${n}-loop`;
  const root = join(lab.project, '.claude/worktrees', String(n));
  await lab.git(lab.project, 'worktree', 'add', '--no-track', '-b', branch, root, `origin/${base}`);
  if (base !== 'main') await writeBase(branch, base, root);
  const session = crypto.randomUUID();
  const gitDir = await lab.git(root, 'rev-parse', '--absolute-git-dir');
  const record = join(lab.fixture, 'projects/main', `${session}.jsonl`);
  mkdirSync(dirname(record), { recursive: true });
  writeFileSync(record, `${JSON.stringify({ type: 'user', timestamp: new Date().toISOString() })}\n`);
  const files = routerSession(gitDir, session);
  expect(await register({ host: 'claude', session, cwd: root, record, startedAt: null })).toBe(true);
  return {
    n,
    branch,
    root,
    session,
    gitDir,
    record,
    files,
    reads: (name: Name) => appendFileSync(record, opened(join(root, pathOf(name))) + shown(oldText(name))),
    mail: () => (existsSync(files.mail) ? mailFile.parse(JSON.parse(readFileSync(files.mail, 'utf8'))).entries : []),
    told: () => toldFile.parse(JSON.parse(readFileSync(files.told, 'utf8'))),
  };
}

function router(onLine: (line: string) => void = () => {}) {
  const lines: string[] = [];
  const errors: string[] = [];
  const place = { main: lab.project, common: join(lab.project, '.git') };
  const { pass } = createMessageRouter(place, {
    log: (line: string) => {
      lines.push(line);
      onLine(line);
    },
    error: (line: string) => errors.push(line),
  });
  const of = (part: string) => (line: string) => line.includes(part);
  return {
    pass,
    lines: (session: string) => lines.filter(of(session)),
    errors: (part: string) => errors.filter(of(part)),
  };
}

const full = (name: Name, commit: string) => ({
  commit,
  places: [{ path: pathOf(name), line: 1, old: [oldText(name)], new: [newText(name)] }],
});

test('a landed change goes to the mailbox one time', async () => {
  const session = await lane();
  session.reads('a');
  const { n, commit } = await land('a');
  const { pass } = router();
  await pass();
  await pass();
  expect(session.mail()).toMatchObject([{ ...full('a', commit), issue: n, subject: `feat: x (#${n})` }]);
  expect(session.told()).toEqual({ schema: 1, told: [commit], closed: [] });
}, 120_000);

test('two changes wait oldest first', async () => {
  const session = await lane();
  session.reads('b');
  session.reads('c');
  const { pass } = router();
  const first = await land('c');
  await pass();
  const second = await land('b');
  await pass();
  expect(session.mail()).toMatchObject([full('c', first.commit), full('b', second.commit)]);
}, 120_000);

test('a read after the landing gives the note', async () => {
  const session = await lane();
  const { commit } = await land('d');
  const { pass } = router();
  await pass();
  expect(session.mail()).toEqual([]);
  session.reads('d');
  await pass();
  expect(session.mail()).toMatchObject([full('d', commit)]);
}, 120_000);

test('a merged change is compared one last time', async () => {
  const [linked, unlinked] = [await lane(), await lane()];
  linked.reads('e');
  const { commit } = await land('e');
  for (const { root } of [linked, unlinked]) await lab.git(root, 'merge', 'origin/main');
  const { pass } = router();
  await pass();
  expect(linked.mail()).toMatchObject([full('e', commit)]);
  expect(unlinked.told()).toEqual({ schema: 1, told: [], closed: [commit] });
  unlinked.reads('e');
  await pass();
  await router().pass();
  expect(linked.mail()).toHaveLength(1);
  expect(unlinked.mail()).toEqual([]);
}, 120_000);

test('the own landing gives nothing and writes nothing', async () => {
  const session = await lane();
  session.reads('f');
  await land('f', session.n);
  const { folder, lock } = session.files;
  // The registration leaves its lock file, which would hide a new lock.
  rmSync(lock.path);
  const { mtimeMs } = statSync(folder.path);
  const { pass } = router();
  await pass();
  await pass();
  await router().pass();
  expect(readdirSync(folder.path)).toEqual(['session.json']);
  expect(statSync(folder.path).mtimeMs).toBe(mtimeMs);
}, 120_000);

test('an epic base counts each landing', async () => {
  await lab.git(remote, 'branch', 'epic');
  await lab.git(remote, 'push', 'origin', 'epic');
  await lab.git(lab.project, 'fetch', 'origin');
  const session = await lane({ base: 'epic' });
  session.reads('g');
  session.reads('h');
  const first = await land('g');
  const second = await land('h');
  const { pass } = router();
  await pass();
  expect(session.mail()).toEqual([]);
  await lab.git(remote, 'checkout', 'epic');
  await lab.git(remote, 'merge', '--no-ff', '-m', 'Merge main into epic', 'main');
  await publish('epic');
  await lab.git(remote, 'checkout', 'main');
  await pass();
  expect(session.mail()).toMatchObject([full('g', first.commit), full('h', second.commit)]);
}, 120_000);

test('a new router misses nothing', async () => {
  const session = await lane();
  session.reads('i');
  await router().pass();
  const { commit } = await land('i');
  await router().pass();
  expect(session.mail()).toMatchObject([full('i', commit)]);
  expect(await deliver(session.gitDir, session.session, async () => {})).toBe(true);
  await router().pass();
  expect(session.mail()).toEqual([]);
}, 120_000);

test('a crash between the mail and the told list adds no second entry', async () => {
  const session = await lane();
  session.reads('j');
  const { commit } = await land('j');
  await router().pass();
  rmSync(session.files.told);
  await router().pass();
  expect(session.mail()).toMatchObject([full('j', commit)]);
  expect(session.told().told).toEqual([commit]);
}, 120_000);

test('a half row waits for the next read', async () => {
  const session = await lane();
  const rows = opened(join(session.root, pathOf('k'))) + shown(oldText('k'));
  appendFileSync(session.record, rows.slice(0, 40));
  const { commit } = await land('k');
  const { pass } = router();
  await pass();
  expect(session.mail()).toEqual([]);
  appendFileSync(session.record, rows.slice(40));
  await pass();
  expect(session.mail()).toMatchObject([full('k', commit)]);
}, 120_000);

test('a half row closes no merged change', async () => {
  const session = await lane();
  const rows = opened(join(session.root, pathOf('u'))) + shown(oldText('u'));
  appendFileSync(session.record, rows.slice(0, 40));
  const { commit } = await land('u');
  await lab.git(session.root, 'merge', 'origin/main');
  const { pass } = router();
  await pass();
  expect(existsSync(session.files.told)).toBe(false);
  appendFileSync(session.record, rows.slice(40));
  await pass();
  expect(session.mail()).toMatchObject([full('u', commit)]);
}, 120_000);

test('a commit that Git cannot read stops no other commit', async () => {
  const session = await lane();
  for (const name of ['v', 'w', 'x']) session.reads(name);
  const merged = await lane();
  const [first, unread, last] = [await land('v'), await land('w'), await land('x')];
  await lab.git(merged.root, 'merge', 'origin/main');
  const blob = await lab.git(lab.project, 'rev-parse', `${unread.commit}:${pathOf('w')}`);
  const object = join(lab.project, '.git/objects', blob.slice(0, 2), blob.slice(2));
  const hidden = join(lab.fixture, blob);
  renameSync(object, hidden);
  const { pass, errors } = router();
  await pass();
  appendFileSync(session.record, shown('more'));
  await pass();
  renameSync(hidden, object);
  expect(session.mail()).toMatchObject([
    full('v', first.commit),
    { commit: unread.commit, issue: unread.n, places: [], files: [pathOf('w')] },
    full('x', last.commit),
  ]);
  expect(merged.told().closed).toEqual([first.commit, last.commit]);
  expect(errors('')).toEqual([`daemon: message router: ${unread.commit}: cannot read the whole change`]);
}, 120_000);

test('a moved transcript is found', async () => {
  const session = await lane();
  session.reads('l');
  const moved = join(lab.fixture, 'projects/lane', `${session.session}.jsonl`);
  mkdirSync(dirname(moved), { recursive: true });
  renameSync(session.record, moved);
  const { commit } = await land('l');
  await router().pass();
  expect(session.mail()).toMatchObject([full('l', commit)]);
}, 120_000);

test('a missing transcript closes no change', async () => {
  const session = await lane();
  session.reads('m');
  const rows = readFileSync(session.record);
  rmSync(session.record);
  const { commit } = await land('m');
  await lab.git(session.root, 'merge', 'origin/main');
  const { pass } = router();
  await pass();
  expect(existsSync(session.files.told)).toBe(false);
  writeFileSync(session.record, rows);
  await pass();
  expect(session.mail()).toMatchObject([full('m', commit)]);
}, 120_000);

test('an error of one session is logged one time', async () => {
  const [broken, session] = [await lane(), await lane()];
  writeFileSync(broken.files.session, '{}');
  session.reads('n');
  const { commit } = await land('n');
  const { pass, errors } = router();
  await pass();
  await pass();
  expect(errors(broken.session)).toHaveLength(1);
  expect(session.mail()).toMatchObject([full('n', commit)]);
}, 120_000);

test('the log has no output of Git', async () => {
  const session = await lane();
  const file = JSON.parse(readFileSync(session.files.session, 'utf8'));
  writeFileSync(session.files.session, JSON.stringify({ ...file, start: 'f'.repeat(40) }));
  const { pass, errors } = router();
  await pass();
  expect(errors(session.session)).toEqual([
    `daemon: message router: ${session.session}: git rev-list failed (exit 128)`,
  ]);
  rmSync(session.files.session);
}, 120_000);

test('a record that gives nothing is logged one time', async () => {
  const session = await lane();
  const other = `${JSON.stringify({ type: 'other', tool: 'Read' })}\n`;
  appendFileSync(session.record, other.repeat(9));
  await land('o');
  const { pass, lines } = router();
  await pass();
  appendFileSync(session.record, other);
  await pass();
  expect(lines(session.session)).toEqual([
    `daemon: message router: ${session.session} ${session.branch}: no tool call in the 10 rows of the session record`,
  ]);
}, 120_000);

test('the log has one line for each change', async () => {
  const session = await lane();
  session.reads('p');
  appendFileSync(session.record, opened(join(session.root, pathOf('q'))));
  const [first, second] = [await land('p'), await land('q')];
  const { pass, lines } = router();
  await pass();
  await pass();
  const start = `daemon: message router: ${session.session} ${session.branch}:`;
  expect(lines(session.session)).toEqual([
    `${start} #${first.n} ${first.commit} full`,
    `${start} #${second.n} ${second.commit} line`,
  ]);
}, 120_000);

test('a removed worktree is no error', async () => {
  const sessions = [await lane(), await lane()];
  for (const session of sessions) session.reads('r');
  await land('r');
  const { pass, errors } = router((line) => {
    if (!sessions.some(({ session }) => line.includes(session))) return;
    for (const { session, root, gitDir } of sessions)
      if (!line.includes(session)) for (const path of [root, gitDir]) rmSync(path, { recursive: true, force: true });
  });
  await pass();
  expect(sessions.map((session) => session.mail().length).sort()).toEqual([0, 1]);
  for (const { session } of sessions) expect(errors(session)).toEqual([]);
}, 120_000);

test('a worktree that goes during the read of a commit hides it from no other session', async () => {
  await lab.git(remote, 'checkout', '-b', 'half');
  await publish('half');
  const lanes = [await lane({ base: 'half' }), await lane({ base: 'half' })];
  for (const session of lanes) session.reads('y');
  writeFileSync(join(remote, pathOf('y')), `${newText('y')}\n`);
  await lab.git(remote, 'commit', '-am', 'feat: half');
  const commit = await publish('half');
  await lab.git(remote, 'checkout', 'main');
  const order = readdirSync(join(lab.project, '.git/worktrees'));
  const [gone, other] = lanes.sort((a, b) => order.indexOf(String(a.n)) - order.indexOf(String(b.n)));
  if (!gone || !other) throw new Error('two lanes are necessary');
  const bin = join(lab.fixture, 'removing-git');
  mkdirSync(bin);
  writeFileSync(
    join(bin, 'git'),
    `#!/bin/sh\nPATH="\${PATH#*:}"\nexport PATH\ncase " $* " in *" diff-tree "*) rm -rf '${gone.gitDir}' ;; esac\nexec git "$@"\n`,
  );
  chmodSync(join(bin, 'git'), 0o755);
  const { pass, errors } = router();
  const path = process.env.PATH;
  process.env.PATH = `${bin}:${path}`;
  try {
    await pass();
  } finally {
    process.env.PATH = path;
  }
  expect(existsSync(gone.gitDir)).toBe(false);
  expect(existsSync(gone.root)).toBe(true);
  expect(other.mail()).toMatchObject([full('y', commit)]);
  for (const part of [commit, gone.session, other.session]) expect(errors(part)).toEqual([]);
}, 120_000);

test('a large record is read in parts', async () => {
  const session = await lane();
  const filler = Buffer.from(shown('Some other text of a tool result. '.repeat(600)).repeat(50));
  const file = openSync(session.record, 'a');
  for (let size = 0; size < 200 * 1024 * 1024; size += filler.length) writeSync(file, filler);
  closeSync(file);
  session.reads('s');
  const { commit } = await land('s');
  const { pass } = router();
  Bun.gc(true);
  const before = process.memoryUsage.rss();
  let most = before;
  let last = performance.now();
  let gap = 0;
  const beat = () => {
    gap = Math.max(gap, performance.now() - last);
    last = performance.now();
    most = Math.max(most, process.memoryUsage.rss());
  };
  const timer = setInterval(beat, 50);
  await pass();
  clearInterval(timer);
  beat();
  console.log(`large record: longest gap ${Math.round(gap)} ms, memory +${Math.round((most - before) / 2 ** 20)} MB`);
  expect(session.mail()).toMatchObject([full('s', commit)]);
  expect(gap).toBeLessThan(1000);
  expect(most - before).toBeLessThan(100 * 2 ** 20);
}, 120_000);

test('close ends the watch', async () => {
  const session = await lane();
  session.reads('t');
  const place = { main: lab.project, common: join(lab.project, '.git') };
  const { watch, close } = createMessageRouter(place, { log: () => {}, error: () => {} });
  watch();
  const { commit } = await land('t');
  while (session.mail().length === 0) await Bun.sleep(100);
  expect(session.mail()).toMatchObject([full('t', commit)]);
  await close();
}, 120_000);
