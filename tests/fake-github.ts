import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { configSchema } from '../engine/lib/config/core.ts';
import { bunArgs, run } from '../engine/lib/process/process.ts';

const checkout = resolve(import.meta.dir, '..');
const celetisEntry = join(checkout, 'engine/celetis');
const fakeGh = String.raw`const fs = require('node:fs');
const path = require('node:path');
const dir = process.env.FAKE_GH_DIR;
const storePath = path.join(dir, 'store.json');
const store = JSON.parse(fs.readFileSync(storePath, 'utf8'));
const mode = fs.readFileSync(path.join(dir, 'mode'), 'utf8').trim();
const args = process.argv.slice(2);
fs.appendFileSync(path.join(dir, 'calls.log'), JSON.stringify(args) + '\n');
const issuePath = 'repos/{owner}/{repo}/issues/1';
const reply = (value) => { process.stdout.write(JSON.stringify(value)); process.exit(0); };
const fail = (text) => { process.stderr.write(text + '\n'); process.exit(1); };
if (args[0] === 'auth') process.exit(0);
if (args[0] === 'issue' && args[1] === 'comment') { process.stdout.write('https://github.com/example/project/issues/1#issuecomment-1\n'); process.exit(0); }
let method = 'GET';
let input = {};
let target = '';
for (let i = 1; i < args.length; i++) {
  const arg = args[i];
  if (arg === '-X') method = args[++i];
  else if (arg === '--input') input = JSON.parse(fs.readFileSync(args[++i], 'utf8'));
  else if (!arg.startsWith('--')) target = arg;
}
if (method === 'GET') {
  if (target === 'user') reply({ login: 'owner' });
  if (target === 'repos/{owner}/{repo}') reply({ id: 1, full_name: 'example/project', html_url: 'https://github.com/example/project', default_branch: 'main' });
  if (target === issuePath) reply({ number: 1, title: store.title, html_url: 'https://github.com/example/project/issues/1', url: 'https://api.github.com/repos/example/project/issues/1', state: store.state, labels: store.labels.map((name) => ({ name })), body: store.body, comments: store.comments.length, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', closed_at: null, author_association: 'OWNER', user: { login: 'owner' } });
  if (target.startsWith(issuePath + '/timeline') || target.startsWith('repos/{owner}/{repo}/labels')) reply([[]]);
  if (target.startsWith('repos/{owner}/{repo}/pulls?')) {
    const query = new URLSearchParams(target.slice(target.indexOf('?') + 1));
    const head = query.get('head');
    reply([(store.pulls || []).filter((pull) => pull.state === query.get('state') && (!head || head === '{owner}:' + pull.head.ref))]);
  }
  fail('gh: the fake has no GET ' + target);
}
if (mode === 'refuse422' && target.startsWith(issuePath)) fail('gh: Validation Failed (HTTP 422)');
if (method === 'POST' && target === issuePath + '/comments') store.comments.push(input.body);
else if (method === 'POST' && target === issuePath + '/labels') { for (const name of input.labels) if (!store.labels.includes(name)) store.labels.push(name); }
else if (method === 'DELETE' && target.startsWith(issuePath + '/labels/')) store.labels = store.labels.filter((name) => name !== decodeURIComponent(target.slice((issuePath + '/labels/').length)));
else if (method === 'PATCH' && target === issuePath) { if ('body' in input) store.body = input.body; if ('state' in input) store.state = input.state; }
else if (method === 'POST' && target === 'repos/{owner}/{repo}/labels') {}
else fail('gh: the fake has no ' + method + ' ' + target);
fs.writeFileSync(storePath, JSON.stringify(store, null, 2) + '\n');
if (mode === 'store502' && target.startsWith(issuePath)) fail('gh: HTTP 502');
reply(target === issuePath + '/comments' ? { html_url: 'https://github.com/example/project/issues/1#issuecomment-' + store.comments.length } : {});
`;
const fixtures: string[] = [];

export function removeFixtures() {
  for (const fixture of fixtures.splice(0)) rmSync(fixture, { recursive: true, force: true });
}

export async function setup(
  mode: 'ok' | 'store502' | 'refuse422',
  labels: string[],
  body = 'A change.',
  { cloud = false, landing = 'merge' }: { cloud?: boolean; landing?: 'merge' | 'pr' } = {},
) {
  const fixture = realpathSync(mkdtempSync(join(tmpdir(), 'celetis-issue-write-')));
  fixtures.push(fixture);
  const bin = join(fixture, 'bin');
  const dir = join(fixture, 'gh');
  const project = join(fixture, 'project');
  const origin = join(fixture, 'origin.git');
  mkdirSync(bin);
  mkdirSync(dir);
  mkdirSync(project);
  const script = join(dir, 'fake-gh.js');
  writeFileSync(script, fakeGh);
  writeFileSync(
    join(bin, 'gh'),
    `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(script)} "$@"\n`,
    { mode: 0o755 },
  );
  writeFileSync(
    join(dir, 'store.json'),
    `${JSON.stringify({ title: 'change', body, state: 'open', labels, comments: [] }, null, 2)}\n`,
  );
  writeFileSync(join(dir, 'mode'), mode);
  writeFileSync(
    join(project, '.celetis.yaml'),
    [
      'agents: {order: [claude]}',
      `schema: ${configSchema}`,
      'tracker: github',
      `landing: ${landing}`,
      ...(landing === 'merge' ? ['suite: suite.ts'] : []),
      '',
    ].join('\n'),
  );
  writeFileSync(join(project, 'suite.ts'), '');
  writeFileSync(join(project, '.gitignore'), '.celetis/\n.claude/\n');
  const { CLAUDE_CODE_REMOTE: _, ...caller } = process.env;
  const env = { ...caller, PATH: `${bin}:${process.env.PATH ?? ''}`, FAKE_GH_DIR: dir, CELETIS_TRACKER: 'github' };
  const inProject = async (command: string, ...args: string[]) => {
    const done = await run(command, args, { cwd: project, env });
    if (done.code !== 0)
      throw new Error(`${[command, ...args].join(' ')}: exit ${done.code}\n${done.stdout}\n${done.stderr}`);
    return done.stdout.trim();
  };
  const git = (...args: string[]) => inProject('git', ...args);
  const celetis = (...args: string[]) =>
    inProject(process.execPath, ...bunArgs(celetisEntry, ['--agent', 'claude', ...args]));
  await git('init', '-q', '--bare', '-b', 'main', origin);
  await git('init', '-q', '-b', 'main');
  await git('config', 'user.name', 'test');
  await git('config', 'user.email', 'test@example.com');
  await git('config', 'commit.gpgsign', 'false');
  await git('config', `url.${origin}.insteadOf`, 'https://github.com/example/project.git');
  await git('remote', 'add', 'origin', 'https://github.com/example/project.git');
  await git('add', '.');
  await git('commit', '-q', '-m', 'init');
  await git('push', '-q', 'origin', 'main');
  await git('remote', 'set-head', 'origin', 'main');
  const act = (...args: string[]) =>
    run(process.execPath, bunArgs(celetisEntry, ['--agent', 'claude', 'issue', '1', ...args]), {
      cwd: project,
      env: cloud ? { ...env, CLAUDE_CODE_REMOTE: 'true' } : env,
    });
  const note = join(fixture, 'note.md');
  const store = () => readFileSync(join(dir, 'store.json'), 'utf8');
  const update = (fields: object) =>
    writeFileSync(join(dir, 'store.json'), JSON.stringify({ ...JSON.parse(store()), ...fields }));
  const reopen = () => update({ state: 'open' });
  const mergedPull = (branch: string, sha: string) =>
    update({
      pulls: [
        {
          number: 2,
          html_url: 'https://github.com/example/project/pull/2',
          head: { ref: branch, sha },
          base: { ref: 'main', sha },
          state: 'closed',
          merged_at: '2026-01-01T00:00:00Z',
        },
      ],
    });
  return { project, act, celetis, git, run: inProject, note, reopen, mergedPull, store };
}
