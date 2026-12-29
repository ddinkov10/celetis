import { afterAll, beforeAll, expect, test } from 'bun:test';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { type LandedEntry, mailFile, sessionFile } from '../../engine/lib/message-router/mail.ts';
import { noteText } from '../../engine/lib/message-router/note.ts';
import { routerSession } from '../../engine/lib/state/state.ts';
import type { IssueKey } from '../../engine/lib/tracker/key.ts';
import { openLab } from '../lab.ts';

const plugin = resolve(import.meta.dir, '../../engine/lib/host/opencode/plugin.ts');

let lab: ReturnType<typeof openLab>;
let driver: string;
let remote: string;
let commit: string;

beforeAll(async () => {
  lab = openLab({ herdr: false, celetis: true });
  await lab.createProject('');
  await lab.git(lab.project, 'commit', '--allow-empty', '-m', 'fix: a (#1234567)');
  commit = await lab.git(lab.project, 'rev-parse', 'HEAD');
  await lab.git(lab.project, 'push', 'origin', 'HEAD:main');
  remote = await lab.clone('remote');
  driver = join(lab.fixture, 'driver.ts');
  writeFileSync(
    driver,
    `import { readFileSync, writeFileSync } from 'node:fs';
import plugin from ${JSON.stringify(plugin)};

const { calls, parallel, parent, directory, out } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
let after;
await plugin.setup({
  session: { get: async () => ({ parentID: parent, location: { directory } }) },
  tool: { hook: (name, handler) => name === 'execute.after' && (after = handler) },
});
const events = calls.map(({ size, between, ...call }, at) => {
  const result = { content: [{ type: 'text', text: size ? String(at).padEnd(size, 'x') : 'old ' + at }] };
  return { status: 'completed', tool: 'bash', id: 'call' + at, ...(call.status !== 'error' && { result }), ...call };
});
if (parallel) await Promise.all(events.map(after));
else
  for (const [at, event] of events.entries()) {
    const { between } = calls[at];
    if (between) {
      // A reflog time has a precision of one second.
      await Bun.sleep(1100);
      if (Bun.spawnSync(between).exitCode !== 0) throw new Error(between.join(' '));
    }
    await after(event);
  }
writeFileSync(out, JSON.stringify(events.map((event) => (event.result?.content[0].text.length > 100 ? null : event.result))));
`,
  );
}, 120_000);

afterAll(() => lab.close(), 120_000);

type Call = { input?: object; status?: string; size?: number; between?: string[]; tool?: string; codemode?: boolean };

async function run(
  sessionID: string,
  calls: Call[],
  { parallel = false, parent, bin }: { parallel?: boolean; parent?: string; bin?: string } = {},
) {
  const out = join(lab.fixture, 'out.json');
  const file = join(lab.fixture, 'calls.json');
  writeFileSync(
    file,
    JSON.stringify({
      calls: calls.map((call) => ({ sessionID, input: {}, ...call })),
      parallel,
      parent,
      directory: lab.project,
      out,
    }),
  );
  if (bin) await lab.inLab(lab.project, 'env', `PATH=${bin}:/usr/bin:/bin`, process.execPath, driver, file);
  else await lab.inLab(lab.project, process.execPath, driver, file);
  return JSON.parse(readFileSync(out, 'utf8')) as ({ content: { type: string; text: string }[] } | null)[];
}

async function lane(name: string) {
  const root = join(lab.project, '.claude/worktrees', name);
  await lab.git(lab.project, 'worktree', 'add', '--no-track', '-b', `feat/${name}`, root, 'HEAD');
  const session = `ses_${crypto.randomUUID().replaceAll('-', '').slice(0, 26)}`;
  const files = routerSession(await lab.git(root, 'rev-parse', '--absolute-git-dir'), session);
  return { root, session, files };
}

const rows = (path: string) =>
  readFileSync(path, 'utf8')
    .trimEnd()
    .split('\n')
    .map((line) => JSON.parse(line) as { at: number; tool: string; input: object; result?: string });

const landed = (): LandedEntry => ({
  kind: 'landed',
  commit,
  issue: '1234567' as IssueKey,
  subject: 'fix: a (#1234567)',
  places: [{ path: 'a.md', line: 1, old: ['The old line.'], new: ['The new line.'] }],
  morePlaces: 0,
  moreIn: [],
  files: [],
  viewed: false,
});

const send = (path: string) =>
  writeFileSync(path, JSON.stringify(mailFile.parse({ schema: 1, entries: [landed()] })), { mode: 0o600 });

function fakeEngine(name: string) {
  const bin = join(lab.fixture, name);
  const mark = join(bin, 'started');
  mkdirSync(bin);
  writeFileSync(join(bin, 'celetis'), `#!/bin/sh\necho start >> '${mark}'\nexit 2\n`, { mode: 0o755 });
  return { bin, starts: () => (existsSync(mark) ? readFileSync(mark, 'utf8').trim().split('\n').length : 0) };
}

test('the first call that names the lane registers the session', async () => {
  const now = Math.floor(Date.now() / 1000);
  const land = async (subject: string) => {
    await lab.git(remote, 'commit', '--allow-empty', '-m', subject);
    await lab.git(remote, 'push', 'origin', 'HEAD:main');
    return lab.git(remote, 'rev-parse', 'HEAD');
  };
  const before = await land('fix: before the session');
  await lab.inLab(lab.project, 'env', `GIT_COMMITTER_DATE=@${now - 1} +0000`, 'git', 'fetch', 'origin');
  await land('fix: after the session started');
  // A fetch by URL brings the commit to the lanes and leaves origin/main for the landing between the calls.
  await lab.git(lab.project, 'fetch', `file://${lab.origin}`, 'main');
  await lab.git(lab.project, 'merge', '--ff-only', 'FETCH_HEAD');
  const named = await lane('0000001-named');
  await run(named.session, [{}, {}, { input: { workdir: named.root }, between: ['git', 'fetch', 'origin'] }]);
  expect(sessionFile.parse(JSON.parse(readFileSync(named.files.session, 'utf8')))).toEqual({
    schema: 1,
    host: 'opencode',
    session: named.session,
    lane: 'feat/0000001-named',
    start: before,
    record: null,
  });
  if (process.platform !== 'win32') expect(statSync(named.files.record).mode & 0o777).toBe(0o600);
  expect(rows(named.files.record)).toHaveLength(3);
  const short = await lane('0000002-relative');
  const path = `${relative(lab.project, short.root)}/a.ts`;
  await run(short.session, [{ input: { filePath: path } }]);
  expect(existsSync(short.files.session)).toBe(true);
  const command = await lane('0000008-command');
  await run(command.session, [{ input: { command: `cat ${command.root}/a.ts` } }]);
  expect(existsSync(command.files.session)).toBe(true);
}, 120_000);

test('a session gets the lane that follows a removed lane', async () => {
  const first = await lane('0000010-first');
  const next = await lane('0000011-next');
  const files = routerSession(await lab.git(next.root, 'rev-parse', '--absolute-git-dir'), first.session);
  const call = { input: { workdir: next.root } };
  await run(first.session, [
    { input: { workdir: first.root } },
    { ...call, between: ['git', 'worktree', 'remove', '--force', first.root] },
  ]);
  expect(existsSync(files.session)).toBe(true);
  expect(rows(files.record)).toHaveLength(1);
}, 120_000);

test('a waiting mail goes into the result', async () => {
  const one = await lane('0000003-mail');
  const call = { input: { workdir: one.root } };
  await run(one.session, [call]);
  send(one.files.mail);
  const [first, second] = await run(one.session, [call, call]);
  expect(first?.content).toEqual([
    { type: 'text', text: 'old 0' },
    { type: 'text', text: noteText([landed()], new Set([commit])) },
  ]);
  expect(second?.content).toEqual([{ type: 'text', text: 'old 1' }]);
  expect(existsSync(one.files.mail)).toBe(false);
  expect(rows(one.files.record).map((row) => row.result)).toEqual(['old 0', 'old 0', 'old 1']);
}, 120_000);

test('a call inside execute leaves the mail for the execute call', async () => {
  const one = await lane('0000012-nested');
  const input = { workdir: one.root };
  const nested = { tool: 'shell', codemode: true, input };
  await run(one.session, [nested]);
  expect(existsSync(one.files.session)).toBe(true);
  send(one.files.mail);
  const [inner] = await run(one.session, [nested]);
  expect(inner?.content).toEqual([{ type: 'text', text: 'old 0' }]);
  expect(existsSync(one.files.mail)).toBe(true);
  const [outer, next] = await run(one.session, [
    { tool: 'execute', codemode: false, input },
    { tool: 'shell', codemode: false, input },
  ]);
  expect(outer?.content).toEqual([
    { type: 'text', text: 'old 0' },
    { type: 'text', text: noteText([landed()], new Set([commit])) },
  ]);
  expect(next?.content).toEqual([{ type: 'text', text: 'old 1' }]);
  expect(existsSync(one.files.mail)).toBe(false);
  const kept = rows(one.files.record);
  expect(kept.map((row) => row.input)).toEqual([input, input, input, input]);
  expect(kept.map((row) => row.result)).toEqual([undefined, undefined, 'old 0', 'old 1']);
}, 120_000);

test('a failed call leaves the mail', async () => {
  const one = await lane('0000004-error');
  const call = { input: { workdir: one.root } };
  await run(one.session, [call]);
  send(one.files.mail);
  await run(one.session, [{ ...call, status: 'error' }]);
  expect(existsSync(one.files.mail)).toBe(true);
}, 120_000);

test('a child session gets no note', async () => {
  const one = await lane('0000005-child');
  const [result] = await run(one.session, [{ input: { workdir: one.root } }], { parent: 'ses_parent' });
  expect(result?.content).toEqual([{ type: 'text', text: 'old 0' }]);
  expect(existsSync(one.files.folder.path)).toBe(false);
}, 120_000);

test('parallel calls write whole rows', async () => {
  const one = await lane('0000006-parallel');
  await run(one.session, Array(20).fill({ input: { workdir: one.root } }), { parallel: true });
  expect(rows(one.files.record)).toHaveLength(20);
}, 120_000);

test('a failed registration stops the rows', async () => {
  const one = await lane('0000007-refused');
  const { bin, starts } = fakeEngine('refused');
  const call = { input: { workdir: one.root } };
  const results = await run(one.session, [call, call, call], { bin });
  expect(starts()).toBe(1);
  expect(results.map((result) => result?.content[0]?.text)).toEqual(['old 0', 'old 1', 'old 2']);
  expect(rows(one.files.record)).toHaveLength(1);
}, 120_000);

test('a session with no lane keeps at most 64 MiB', async () => {
  const one = await lane('0000009-large');
  const large = Array(100).fill({ size: 1024 * 1024 });
  await run(one.session, [...large, { input: { workdir: one.root } }]);
  expect(statSync(one.files.record).size).toBeLessThanOrEqual(64 * 1024 * 1024);
  const kept = rows(one.files.record);
  expect(kept.length).toBeGreaterThan(60);
  expect(kept.at(-2)?.result?.startsWith('99x')).toBe(true);
}, 120_000);
