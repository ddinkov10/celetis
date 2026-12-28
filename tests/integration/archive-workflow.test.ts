import { afterEach, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { run } from '../../engine/lib/process/process.ts';

const workflowFile = resolve(import.meta.dir, '../../.github/workflows/archive-prototypes.yml');
const fakeGh = String.raw`const [command, ...args] = process.argv.slice(2);
const fail = (text) => { process.stderr.write('gh: ' + text + '\n'); process.exit(1); };
if (!process.env.GH_TOKEN) fail('set the GH_TOKEN environment variable');
if (command === 'auth' && args.join(' ') === 'setup-git') process.exit(0);
if (command !== 'api') fail('the fake has no ' + command);
let filter = '.';
let isPaginated = false;
let target = '';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--jq') filter = args[++i];
  else if (args[i] === '--paginate') isPaginated = true;
  else if (args[i].startsWith('-')) fail('the fake has no ' + args[i]);
  else target = args[i];
}
const [path, query] = target.split('?');
if (path !== 'repos/origin.git/pulls') fail('Not Found (HTTP 404)');
const { pulls, answer } = JSON.parse(process.env.FAKE_PULLS);
if (answer) fail(answer);
const field = new URLSearchParams(query);
const state = field.get('state') ?? 'open';
const size = Number(field.get('per_page') ?? 30);
const found = pulls.filter((pull) => state === 'all' || pull.state === state);
for (let at = 0; at === 0 || (isPaginated && at < found.length); at += size) {
  const done = Bun.spawnSync(['jq', '-r', filter], { stdin: Buffer.from(JSON.stringify(found.slice(at, at + size))) });
  if (!done.success) fail(done.stderr.toString());
  process.stdout.write(done.stdout);
}
`;

type Step = { run?: string; env?: Record<string, string> };
type Workflow = {
  on: unknown;
  permissions: unknown;
  jobs: Record<string, { permissions: unknown; steps: Step[] }>;
};
type Pull = { state: 'open' | 'closed'; head: { ref: string }; base: { ref: string } };

const expressions: Record<string, string> = { 'github.token': 'token', 'github.event.issue.number': '7' };
const fixtures: string[] = [];

afterEach(() => {
  for (const fixture of fixtures.splice(0)) rmSync(fixture, { recursive: true, force: true });
});

const readWorkflow = () => Bun.YAML.parse(readFileSync(workflowFile, 'utf8')) as Workflow;

const readStep = () => {
  const { run: script = '', env = {} } = readWorkflow().jobs.archive?.steps[0] ?? {};
  const values = Object.entries(env).map(([name, text]) => {
    const value = expressions[/^\$\{\{ (.+) \}\}$/.exec(text)?.[1] ?? ''];
    if (value === undefined) throw new Error(`the test has no value for ${name}: ${text}`);
    return [name, value];
  });
  return { script, env: Object.fromEntries(values) as Record<string, string> };
};

const open = async () => {
  const step = readStep();
  const fixture = realpathSync(mkdtempSync(join(tmpdir(), 'celetis-archive-workflow-')));
  fixtures.push(fixture);
  const bin = join(fixture, 'bin');
  const wrapper = join(fixture, 'wrapper');
  const other = join(fixture, 'other');
  const origin = join(fixture, 'origin.git');
  for (const folder of [bin, wrapper]) mkdirSync(folder);
  writeFileSync(join(fixture, 'fake-gh.js'), fakeGh);
  writeFileSync(join(fixture, 'step.sh'), step.script);
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\nexec '${process.execPath}' '${join(fixture, 'fake-gh.js')}' "$@"\n`, {
    mode: 0o755,
  });
  const env = {
    HOME: fixture,
    PATH: `${bin}:${process.env.PATH ?? ''}`,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'test',
    GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'test',
    GIT_COMMITTER_EMAIL: 'test@example.com',
  };
  const git = async (...args: string[]) => {
    const done = await run('git', args, { cwd: fixture, env });
    if (done.code !== 0) throw new Error(`git ${args.join(' ')}: exit ${done.code}\n${done.stderr}`);
    return done.stdout.trim();
  };
  await git('init', '-q', '--bare', '-b', 'main', origin);
  await git('init', '-q', '-b', 'main', other);
  await git('-C', other, 'remote', 'add', 'origin', origin);
  await git('-C', other, 'commit', '-q', '--allow-empty', '-m', 'base');
  await git('-C', other, 'push', '-q', 'origin', 'main');
  const commit = (parent: string, text: string) =>
    git('-C', other, 'commit-tree', '-p', parent, '-m', text, 'main^{tree}');
  const prototype = async (branch: string) => {
    const tip = await commit(await commit('main', branch), branch);
    await git('-C', other, 'push', '-q', 'origin', `${tip}:refs/heads/${branch}`);
    return { branch, tip };
  };
  const refs = async (repository = origin) => {
    const listed = await git('-C', repository, 'for-each-ref', '--format=%(refname) %(objectname)');
    return listed.split('\n').filter((line) => !line.startsWith('refs/heads/main '));
  };
  let runs = 0;
  const close = async ({
    pulls = [],
    answer,
    before,
  }: {
    pulls?: Pull[];
    answer?: string;
    before?: { command: 'fetch' | 'push'; act: string };
  } = {}) => {
    const work = join(fixture, `work-${runs++}`);
    mkdirSync(work);
    if (before)
      writeFileSync(
        join(wrapper, 'git'),
        `#!/bin/sh
PATH="\${PATH#*:}"
export PATH
case " $* " in
  *" ${before.command} "*"prototype/7-a"*) ${before.act} ;;
esac
exec git "$@"
`,
        { mode: 0o755 },
      );
    const done = await run('bash', ['--noprofile', '--norc', '-eo', 'pipefail', join(fixture, 'step.sh')], {
      cwd: work,
      env: {
        ...env,
        ...step.env,
        PATH: before ? `${wrapper}:${env.PATH}` : env.PATH,
        FAKE_PULLS: JSON.stringify({ pulls, answer }),
        GITHUB_SERVER_URL: `file://${fixture}`,
        GITHUB_REPOSITORY: 'origin.git',
      },
    });
    return { ...done, work };
  };
  return { fixture, origin, other, git, commit, prototype, refs, close };
};

type Branch = { branch: string; tip: string };
const kept = ({ branch, tip }: Branch) => `refs/heads/${branch} ${tip}`;
const archived = ({ branch, tip }: Branch) => `refs/celetis/${branch}/${tip} ${tip}`;
const pull = (head: string, base = 'main', state: Pull['state'] = 'open'): Pull => ({
  state,
  head: { ref: head },
  base: { ref: base },
});

test('the workflow starts at a close, and its one job writes contents and runs no action', () => {
  const { on, permissions, jobs } = readWorkflow();
  expect(on).toEqual({ issues: { types: ['closed'] } });
  expect(permissions).toEqual({ contents: 'read' });
  expect(Object.keys(jobs)).toEqual(['archive']);
  expect(jobs.archive?.permissions).toEqual({ contents: 'write', 'pull-requests': 'read' });
  expect(jobs.archive?.steps).toHaveLength(1);
  expect(jobs.archive?.steps[0]).not.toHaveProperty('uses');
  expect(jobs.archive?.steps[0]?.run).not.toContain('${{');
});

test('a close archives each branch of its issue only, also a second time', async () => {
  const { other, git, prototype, refs, close } = await open();
  const own = await prototype('prototype/7-a');
  const quoted = await prototype('prototype/7-b/"$(id>pwned)');
  const staying = [await prototype('prototype/70-x'), await prototype('x/refs/heads/prototype/7-z')];
  const first = await close({ pulls: [pull('prototype/7-a', 'main', 'closed')] });
  expect(first).toMatchObject({ code: 0, stderr: '' });
  expect(existsSync(join(first.work, 'pwned'))).toBe(false);
  const after = [...[own, quoted].map(archived), ...staying.map(kept)];
  expect(await refs()).toEqual(after);

  await git('-C', other, 'push', '-q', 'origin', `${own.tip}:refs/heads/${own.branch}`);
  expect(await close()).toMatchObject({ code: 0, stderr: '' });
  expect(await refs()).toEqual(after);
}, 60_000);

test('a branch that is the head or the base of an open pull request stays', async () => {
  const { prototype, refs, close } = await open();
  const free = await prototype('prototype/7-a');
  const head = await prototype('prototype/7-a-head');
  const base = await prototype('prototype/7-base');
  const fill = Array.from({ length: 100 }, (_, at) => pull(`feat/${at}-x`));
  const done = await close({ pulls: [...fill, pull(head.branch), pull('feat/200-x', base.branch)] });
  expect(done).toMatchObject({ code: 0, stderr: '' });
  expect(await refs()).toEqual([archived(free), kept(head), kept(base)]);
}, 60_000);

test('a failed read of the pull requests keeps each branch and fails the run', async () => {
  const { prototype, refs, close } = await open();
  const own = [await prototype('prototype/7-a'), await prototype('prototype/7-b')];
  const done = await close({ answer: 'no answer (HTTP 500)' });
  expect(done.code).not.toBe(0);
  expect(done.stderr).toContain('no answer (HTTP 500)');
  expect(await refs()).toEqual(own.map(kept));
}, 60_000);

test.each(['fetch', 'push'] as const)(
  'a branch that moves before the %s stays, and the run fails',
  async (command) => {
    const { other, prototype, commit, refs, close } = await open();
    const own = await prototype('prototype/7-a');
    const next = await prototype('prototype/7-b');
    const newer = { ...own, tip: await commit(own.tip, 'newer') };
    const act = `git -C '${other}' push -q origin ${newer.tip}:refs/heads/${own.branch}`;
    expect((await close({ before: { command, act } })).code).toBe(1);
    expect(await refs()).toEqual([archived(next), kept(newer)]);
  },
  60_000,
);

test.each(['fetch', 'push'] as const)(
  'a branch that a landing archives before the %s is done',
  async (command) => {
    const { other, prototype, refs, close } = await open();
    const own = await prototype('prototype/7-a');
    const next = await prototype('prototype/7-b');
    const ref = `refs/celetis/${own.branch}/${own.tip}`;
    const act = `git -C '${other}' push -q --atomic origin ${own.tip}:${ref} :refs/heads/${own.branch}`;
    expect((await close({ before: { command, act } })).code).toBe(0);
    expect(await refs()).toEqual([own, next].map(archived));
  },
  60_000,
);

test('a branch that cannot be read after a failed push is not done', async () => {
  const { fixture, origin, prototype, refs, close } = await open();
  const own = await prototype('prototype/7-a');
  const away = join(fixture, 'away.git');
  expect((await close({ before: { command: 'push', act: `mv '${origin}' '${away}'` } })).code).toBe(1);
  expect(await refs(away)).toEqual([kept(own)]);
}, 60_000);

test('a close with no branch passes', async () => {
  const { prototype, refs, close } = await open();
  const other = await prototype('prototype/70-x');
  expect(await close({ answer: 'no answer (HTTP 500)' })).toMatchObject({ code: 0, stderr: '' });
  expect(await refs()).toEqual([kept(other)]);
}, 60_000);
