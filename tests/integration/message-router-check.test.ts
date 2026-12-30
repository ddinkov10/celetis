import { afterAll, beforeAll, expect, test } from 'bun:test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { type LandedEntry, mailFile, sessionFile } from '../../engine/lib/message-router/mail.ts';
import { noteText } from '../../engine/lib/message-router/note.ts';
import { routerSession } from '../../engine/lib/state/state.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import { openLab } from '../lab.ts';

const events = ['PostToolBatch', 'UserPromptSubmit'] as const;
type Event = (typeof events)[number];
type Hook = { type: string; command: string; timeout?: number; onFailure?: string };

const { hooks } = JSON.parse(readFileSync(resolve(import.meta.dir, '../../plugins/celetis/hooks/hooks.json'), 'utf8'));
const groups = (event: Event): { matcher?: string; hooks: Hook[] }[] => hooks[event] ?? [];
const quiet = { code: 0, stdout: '', stderr: '' };

let lab: ReturnType<typeof openLab>;
let commit: string;

beforeAll(async () => {
  lab = openLab({ herdr: false, celetis: true });
  await lab.createProject('');
  await lab.git(lab.project, 'commit', '--allow-empty', '-m', 'fix: a (#1234567)');
  commit = await lab.git(lab.project, 'rev-parse', 'HEAD');
}, 120_000);

afterAll(() => lab.close(), 120_000);

async function lane(name: string) {
  const root = join(lab.project, '.claude/worktrees', name);
  await lab.git(lab.project, 'worktree', 'add', '-b', `feat/${name}`, root, 'HEAD~1');
  const session = crypto.randomUUID();
  const files = routerSession(await lab.git(root, 'rev-parse', '--absolute-git-dir'), session);
  mkdirSync(files.folder.path, { recursive: true, mode: 0o700 });
  const start = await lab.git(root, 'rev-parse', 'HEAD');
  writeFileSync(
    files.session,
    JSON.stringify(
      sessionFile.parse({ schema: 1, host: 'claude', session, lane: `feat/${name}`, start, record: null }),
    ),
    { mode: 0o600 },
  );
  return { root, session, files };
}

const landed = (): LandedEntry => ({
  kind: 'landed',
  commit,
  issue: '1234567' as IssueKey,
  subject: 'fix: a (#1234567)',
  places: [{ path: 'a.md', line: 1, old: ['The old line.'], new: ['The "new" line.'] }],
  morePlaces: 0,
  moreIn: [],
  files: [],
  viewed: false,
});

const send = (path: string) =>
  writeFileSync(path, JSON.stringify(mailFile.parse({ schema: 1, entries: [landed()] })), { mode: 0o600 });

const laneRecords = () => join(lab.fixture, 'projects/lane');

async function hook(
  { root, session }: { root: string; session: string },
  { event = 'PostToolBatch', input = {}, bin }: { event?: Event; input?: object; bin?: string } = {},
) {
  const file = join(lab.fixture, 'input.json');
  writeFileSync(
    file,
    JSON.stringify({
      session_id: session,
      transcript_path: join(laneRecords(), `${session}.jsonl`),
      cwd: root,
      hook_event_name: event,
      ...input,
    }),
  );
  const command = groups(event)[0]?.hooks[0]?.command;
  if (command === undefined) throw new Error(`hooks.json has no hook for ${event}`);
  const { code, stdout, stderr } = await lab.exec(
    root,
    'env',
    `CLAUDE_CODE_SESSION_ID=${session}`,
    ...(bin ? [`PATH=${bin}:/usr/bin:/bin`] : []),
    'sh',
    '-c',
    'exec sh -c "$1" < "$2"',
    'sh',
    command,
    file,
  );
  return { code, stdout, stderr };
}

function fakeEngine(name: string, body: string) {
  const bin = join(lab.fixture, name);
  const mark = join(bin, 'started');
  mkdirSync(bin);
  writeFileSync(join(bin, 'celetis'), `#!/bin/sh\necho start >> '${mark}'\n${body}\n`, { mode: 0o755 });
  return { bin, starts: () => (existsSync(mark) ? readFileSync(mark, 'utf8').trim().split('\n').length : 0) };
}

const context = (event: Event, has: string[]) => ({
  hookSpecificOutput: { hookEventName: event, additionalContext: noteText([landed()], new Set(has)) },
});

test('each hook has a time limit and never blocks on a failure', () => {
  for (const event of events)
    expect(groups(event)).toEqual([
      { hooks: [{ type: 'command', command: expect.any(String), timeout: 10, onFailure: 'continue' }] },
    ]);
});

test('a waiting mail is printed and removed', async () => {
  const session = await lane('printed');
  for (const event of events) {
    send(session.files.mail);
    const done = await hook(session, { event });
    expect({ ...done, stdout: JSON.parse(done.stdout) }).toEqual({ ...quiet, stdout: context(event, []) });
    expect(existsSync(session.files.mail)).toBe(false);
    expect(await hook(session, { event })).toEqual(quiet);
  }
}, 120_000);

test('the lane state is read at the delivery', async () => {
  const session = await lane('state');
  send(session.files.mail);
  const before = await hook(session);
  expect(before.stdout).toContain('Your lane does not have it yet.');
  await lab.git(session.root, 'merge', commit);
  send(session.files.mail);
  const after = await hook(session);
  expect(after.stdout).toContain('Your lane has it now.');
}, 120_000);

test('a subagent takes no mail', async () => {
  const session = await lane('subagent');
  send(session.files.mail);
  expect(await hook(session, { input: { agent_id: 'a59674723af3e6a55' } })).toEqual(quiet);
  expect(existsSync(session.files.mail)).toBe(true);
}, 120_000);

test('no mail starts no engine', async () => {
  const { bin, starts } = fakeEngine('marked', 'exit 0');
  const session = await lane('no-mail');
  const main = join(lab.fixture, 'worktrees/main');
  await lab.git(lab.fixture, 'init', main);
  for (const root of [session.root, lab.project, main, lab.fixture])
    expect(await hook({ ...session, root }, { bin })).toEqual(quiet);
  expect(existsSync(join(main, '.git/celetis-message-router'))).toBe(false);
  expect(starts()).toBe(0);
  send(session.files.mail);
  await hook(session, { bin });
  expect(starts()).toBe(1);
}, 120_000);

test('an unreadable mail is set aside one time', async () => {
  const session = await lane('unreadable');
  writeFileSync(session.files.mail, '{}', { mode: 0o600 });
  expect(await hook(session)).toEqual(quiet);
  expect(existsSync(session.files.mail)).toBe(false);
  expect(readFileSync(session.files.refused, 'utf8')).toBe('{}');
  const { bin, starts } = fakeEngine('after-refusal', 'exit 0');
  expect(await hook(session, { bin })).toEqual(quiet);
  expect(starts()).toBe(0);
}, 120_000);

test('a failed engine is quiet', async () => {
  const { bin, starts } = fakeEngine('failed', 'echo broken >&2\nexit 2');
  const session = await lane('failed');
  send(session.files.mail);
  expect(await hook(session, { bin })).toEqual(quiet);
  expect(starts()).toBe(1);
  expect(existsSync(session.files.mail)).toBe(true);
}, 120_000);

let remote: string;
let clock = Math.floor(Date.now() / 1000);

async function land(subject: string): Promise<{ commit: string; at: number }> {
  remote ??= await lab.clone('remote');
  await lab.git(remote, 'commit', '--allow-empty', '-m', subject);
  await lab.git(remote, 'push', 'origin', 'HEAD:main');
  clock += 100;
  await lab.inLab(lab.project, 'env', `GIT_COMMITTER_DATE=@${clock} +0000`, 'git', 'fetch', 'origin');
  return { commit: await lab.git(remote, 'rev-parse', 'HEAD'), at: clock };
}

function transcript(session: string, at: number, folder = laneRecords()) {
  mkdirSync(folder, { recursive: true });
  const rows = [{ type: 'last-prompt' }, { type: 'user', timestamp: new Date(at * 1000).toISOString() }];
  writeFileSync(join(folder, `${session}.jsonl`), rows.map((row) => `${JSON.stringify(row)}\n`).join(''));
}

async function unregistered(branch: string, at: string) {
  const root = join(lab.project, '.claude/worktrees', branch.replaceAll('/', '-'));
  await lab.git(lab.project, 'worktree', 'add', '--no-track', '-b', branch, root, at);
  const session = crypto.randomUUID();
  const files = routerSession(await lab.git(root, 'rev-parse', '--absolute-git-dir'), session);
  return { root, session, files };
}

const registered = (path: string) => sessionFile.parse(JSON.parse(readFileSync(path, 'utf8')));

test('the start mark is the tip at the first row', async () => {
  const a = await land('fix: before the session');
  const b = await land('fix: after the session started');
  const session = await unregistered('feat/0000001-new', b.commit);
  transcript(session.session, a.at + 50);
  expect(await hook(session)).toEqual(quiet);
  expect(registered(session.files.session)).toEqual({
    schema: 1,
    host: 'claude',
    session: session.session,
    lane: 'feat/0000001-new',
    start: a.commit,
    record: join(laneRecords(), `${session.session}.jsonl`),
  });
}, 120_000);

test('the first row comes from the project folder that holds the transcript', async () => {
  const a = await land('fix: before the session of another folder');
  const b = await land('fix: after the session of another folder started');
  const session = await unregistered('feat/0000007-folder', b.commit);
  const projects = join(lab.fixture, 'projects');
  transcript(session.session, a.at + 50, join(projects, 'main'));
  const record = join(projects, 'lane', `${session.session}.jsonl`);
  expect(await hook(session, { input: { transcript_path: record } })).toEqual(quiet);
  expect(registered(session.files.session)).toMatchObject({ start: a.commit, record });
}, 120_000);

test('an old lane starts at its last merge', async () => {
  const a = await land('fix: the lane has it');
  const b = await land('fix: the lane does not have it');
  const session = await unregistered('feat/0000002-old', a.commit);
  transcript(session.session, b.at + 50);
  expect(await hook(session)).toEqual(quiet);
  expect(registered(session.files.session).start).toBe(a.commit);
}, 120_000);

test('a session outside a lane is not registered', async () => {
  const session = await unregistered('worktree-x', 'HEAD');
  expect(await hook(session)).toEqual(quiet);
  expect(existsSync(session.files.folder.path)).toBe(true);
  expect(existsSync(session.files.session)).toBe(false);
  const { bin, starts } = fakeEngine('outside', 'exit 0');
  expect(await hook(session, { bin })).toEqual(quiet);
  expect(starts()).toBe(0);
}, 120_000);

test('a failed registration starts no second engine', async () => {
  const session = await unregistered('feat/0000003-failed', 'HEAD');
  const { bin, starts } = fakeEngine('refused', 'exit 2');
  for (let run = 0; run < 2; run++) expect(await hook(session, { bin })).toEqual(quiet);
  expect(starts()).toBe(1);
  const none = await unregistered('feat/0000004-missing', 'HEAD');
  for (let run = 0; run < 2; run++) expect(await hook(none, { bin: join(lab.fixture, 'nowhere') })).toEqual(quiet);
}, 120_000);

test('a second registration changes nothing', async () => {
  const session = await unregistered('feat/0000005-twice', 'HEAD');
  expect(await hook(session)).toEqual(quiet);
  const first = readFileSync(session.files.session, 'utf8');
  transcript(session.session, clock + 50);
  send(session.files.mail);
  expect((await hook(session)).stdout).toContain('[celetis message router]');
  expect(readFileSync(session.files.session, 'utf8')).toBe(first);
}, 120_000);

test('an input with another transcript name is refused', async () => {
  const session = await unregistered('feat/0000006-input', 'HEAD');
  const done = await hook(session, { input: { transcript_path: join(laneRecords(), 'other.jsonl') } });
  expect(done).toEqual(quiet);
  expect(existsSync(session.files.session)).toBe(false);
}, 120_000);
