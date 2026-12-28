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
const { endpoint } = require(__GH_TARGET__).guardGh(args, 'example/project', path.join(dir, 'calls.log'));
const reply = (value) => { process.stdout.write(JSON.stringify(value)); process.exit(0); };
const fail = (text) => { process.stderr.write(text + '\n'); process.exit(1); };
if (args[0] === 'auth') process.exit(0);
if (args[0] === 'issue' && args[1] === 'comment') { process.stdout.write('https://github.com/example/project/issues/' + args[2] + '#issuecomment-1\n'); process.exit(0); }
let method = 'GET';
let input = {};
const target = endpoint ?? '';
for (let i = 1; i < args.length; i++) {
  const arg = args[i];
  if (arg === '-X') method = args[++i];
  else if (arg === '--input') input = JSON.parse(fs.readFileSync(args[++i], 'utf8'));
}
const number = Number(/^repos\/example\/project\/issues\/(\d+)(?=\/|$)/.exec(target)?.[1]);
const issue = number === 1 ? store : store.issues?.[number];
const issuePath = issue ? 'repos/example/project/issues/' + number : null;
if (issue?.answer) fail(issue.answer);
if (method === 'GET') {
  if (target === 'user') reply({ login: 'owner' });
  if (target === 'repos/example/project') reply({ id: 1, full_name: 'example/project', html_url: 'https://github.com/example/project', default_branch: 'main' });
  if (target === issuePath) reply({ number, title: issue.title, html_url: 'https://github.com/example/project/issues/' + number, url: 'https://api.github.com/repos/example/project/issues/' + number, state: issue.state, labels: issue.labels.map((name) => ({ name })), body: issue.body, comments: issue.comments.length, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', closed_at: null, author_association: 'OWNER', user: { login: 'owner' }, ...(issue.pull ? { pull_request: {} } : {}) });
  if ((issue && target.startsWith(issuePath + '/timeline')) || target.startsWith('repos/example/project/labels')) reply([[]]);
  if (target.startsWith('repos/example/project/pulls?')) {
    if (store.pullsAnswer) fail(store.pullsAnswer);
    const query = new URLSearchParams(target.slice(target.indexOf('?') + 1));
    const head = query.get('head');
    reply([(store.pulls || []).filter((pull) => pull.state === query.get('state') && (!head || head === 'example:' + pull.head.ref))]);
  }
  fail('gh: the fake has no GET ' + target);
}
if (mode === 'refuse422' && issue && target.startsWith(issuePath)) fail('gh: Validation Failed (HTTP 422)');
if (method === 'POST' && target === issuePath + '/comments') issue.comments.push(input.body);
else if (method === 'POST' && target === issuePath + '/labels') { for (const name of input.labels) if (!issue.labels.includes(name)) issue.labels.push(name); }
else if (method === 'DELETE' && issue && target.startsWith(issuePath + '/labels/')) issue.labels = issue.labels.filter((name) => name !== decodeURIComponent(target.slice((issuePath + '/labels/').length)));
else if (method === 'PATCH' && target === issuePath) { if ('body' in input) issue.body = input.body; if ('state' in input) issue.state = input.state; }
else if (method === 'POST' && target === 'repos/example/project/labels') {}
else fail('gh: the fake has no ' + method + ' ' + target);
fs.writeFileSync(storePath, JSON.stringify(store, null, 2) + '\n');
if (mode === 'store502' && issue && target.startsWith(issuePath)) fail('gh: HTTP 502');
reply(target === issuePath + '/comments' ? { html_url: 'https://github.com/example/project/issues/' + number + '#issuecomment-' + issue.comments.length } : {});
`;
const fixtures: string[] = [];

type FakeIssue = { state?: 'open' | 'closed'; labels?: string[]; pull?: boolean; answer?: string };

export function removeFixtures() {
  for (const fixture of fixtures.splice(0)) rmSync(fixture, { recursive: true, force: true });
}

export async function setup(
  mode: 'ok' | 'store502' | 'refuse422',
  labels: string[],
  body = 'A change.',
  {
    cloud = false,
    landing = 'merge',
    issues = {},
  }: { cloud?: boolean; landing?: 'merge' | 'pr'; issues?: Record<number, FakeIssue> } = {},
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
  writeFileSync(script, fakeGh.replace('__GH_TARGET__', JSON.stringify(resolve(import.meta.dir, 'gh-target.ts'))));
  writeFileSync(
    join(bin, 'gh'),
    `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(script)} "$@"\n`,
    { mode: 0o755 },
  );
  writeFileSync(
    join(dir, 'store.json'),
    `${JSON.stringify(
      {
        title: 'change',
        body,
        state: 'open',
        labels,
        comments: [],
        issues: Object.fromEntries(
          Object.entries(issues).map(([key, issue]) => [
            key,
            { title: 'change', body: '', state: 'open', labels: [], comments: [], ...issue },
          ]),
        ),
      },
      null,
      2,
    )}\n`,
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
  const { CLAUDE_CODE_REMOTE: _, GH_HOST: _host, GH_REPO: _repo, ...caller } = process.env;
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
  const pull = (branch: string, sha: string, fields: object) =>
    update({
      pulls: [
        {
          number: 2,
          html_url: 'https://github.com/example/project/pull/2',
          head: { ref: branch, sha },
          base: { ref: 'main', sha },
          ...fields,
        },
      ],
    });
  const mergedPull = (branch: string, sha: string) =>
    pull(branch, sha, { state: 'closed', merged_at: '2026-01-01T00:00:00Z' });
  const openPull = (branch: string, sha: string) => pull(branch, sha, { state: 'open', merged_at: null });
  const exec = (cwd: string, command: string, ...args: string[]) => run(command, args, { cwd, env });
  const secondClone = async () => {
    const second = join(fixture, 'second');
    await git('clone', '-q', origin, second);
    await git('-C', second, 'config', 'user.name', 'test');
    await git('-C', second, 'config', 'user.email', 'test@example.com');
    await git('-C', second, 'config', 'commit.gpgsign', 'false');
    await git('-C', second, 'config', `url.${origin}.insteadOf`, 'https://github.com/example/project.git');
    await git('-C', second, 'remote', 'set-url', 'origin', 'https://github.com/example/project.git');
    return second;
  };
  return {
    project,
    act,
    celetis,
    git,
    run: inProject,
    exec,
    secondClone,
    note,
    reopen,
    mergedPull,
    openPull,
    store,
    update,
  };
}
