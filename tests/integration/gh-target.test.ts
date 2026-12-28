import { afterEach, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { bunArgs, run } from '../../engine/lib/process/process.ts';
import { removeFixtures, setup } from '../fake-github.ts';
import { ghTarget } from '../gh-target.ts';

const checkout = resolve(import.meta.dir, '../..');
const folders: string[] = [];
const { GH_HOST: _host, GH_REPO: _repo, ...caller } = process.env;

afterEach(() => {
  removeFixtures();
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

function folder(): string {
  const made = realpathSync(mkdtempSync(join(tmpdir(), 'celetis-gh-target-')));
  folders.push(made);
  return made;
}

async function repository(origin: string): Promise<string> {
  const cwd = folder();
  for (const args of [
    ['init', '-q'],
    ['remote', 'add', 'origin', origin],
  ])
    expect((await run('git', args, { cwd, env: caller })).code).toBe(0);
  return cwd;
}

type Fake = {
  program: [command: string, ...args: string[]];
  env: Record<string, string>;
  log: string;
};

const fakes: { name: string; serves: string; open: () => Promise<Fake> }[] = [
  {
    name: 'tests/fake-gh.ts',
    serves: 'lab/project',
    open: async () => {
      const state = folder();
      writeFileSync(join(state, 'github.json'), JSON.stringify({ origin: state, labels: [], items: [] }));
      return {
        program: [process.execPath, ...bunArgs(join(checkout, 'tests/fake-gh.ts'), [state])],
        env: {},
        log: join(state, 'gh.log'),
      };
    },
  },
  {
    name: 'tests/fake-github.ts',
    serves: 'example/project',
    open: async () => {
      const fixture = dirname((await setup('ok', [])).project);
      return {
        program: [join(fixture, 'bin/gh')],
        env: { FAKE_GH_DIR: join(fixture, 'gh') },
        log: join(fixture, 'gh', 'calls.log'),
      };
    },
  },
];

for (const { name, serves, open } of fakes) {
  test(`${name} answers only a call on its repository`, async () => {
    const fake = await open();
    const own = await repository(`https://github.com/${serves}.git`);
    const gh = async (args: string[], env: Record<string, string> = {}, cwd = own) => {
      const [command, ...first] = fake.program;
      const done = await run(command, [...first, ...args], { cwd, env: { ...caller, ...fake.env, ...env } });
      const lines = readFileSync(fake.log, 'utf8').trim().split('\n');
      return { ...done, line: JSON.parse(lines.at(-1) ?? '') };
    };
    const call = ['api', 'repos/{owner}/{repo}'];
    const answered = await gh(call);
    expect(answered.code, answered.stderr).toBe(0);
    expect(answered.line).toEqual({ args: call, GH_HOST: null, GH_REPO: null, target: `github.com/${serves}` });

    const refused = async (args: string[], env: Record<string, string> = {}, cwd = own) => {
      const done = await gh(args, env, cwd);
      expect(done.code, done.stderr).toBe(1);
      expect(done.stderr).toStartWith(`gh: the fake serves github.com/${serves}`);
      expect(done.stderr).not.toContain('HTTP ');
      return done;
    };
    const other = await refused(call, { GH_REPO: 'other/repo' });
    expect(other.stderr).toContain('github.com/other/repo');
    expect(other.line).not.toEqual(answered.line);

    const unpinned = await gh(call, { GH_REPO: `gitlab.com/${serves}` });
    expect(unpinned.code, unpinned.stderr).toBe(0);
    expect(unpinned.line.target).toBe(`github.com/${serves}`);

    await refused(call, { GH_REPO: `gitlab.com/${serves}`, GH_HOST: 'gitlab.com' });
    await refused([...call, '--hostname', 'gitlab.com']);
    expect((await refused(['api', 'repos/cli/browser'])).stderr).toContain('cli/browser');
    await refused(call, {}, await repository(`https://gitlab.com/${serves}.git`));
    expect((await refused(call, {}, folder())).line.target).toBeNull();
    await refused(['auth', 'status', '--hostname', 'gitlab.com']);
  }, 120000);
}

const origin = { origin: 'https://github.com/o/r.git' };
const api = (endpoint: string, env = {}, remotes: Record<string, string> = origin) =>
  ghTarget(['api', endpoint], env, remotes);
const found = (repository: string | null, endpoint: string | null, host = 'github.com') => ({
  kind: 'target' as const,
  host,
  repository,
  endpoint,
});

test('the old placeholders and a query take GH_REPO', () => {
  expect(api('repos/:owner/:repo/pulls?head={owner}:x', { GH_REPO: 'a/b' })).toEqual(
    found('a/b', 'repos/a/b/pulls?head=a:x'),
  );
});

test('a command other than api takes the host of GH_REPO', () => {
  expect(ghTarget(['issue', 'comment', '1'], { GH_REPO: 'h.example/a/b' }, origin)).toEqual(
    found('a/b', null, 'h.example'),
  );
});

test('a command other than api with two different hosts is refused', () => {
  const env = { GH_REPO: 'h.example/a/b', GH_HOST: 'github.com' };
  expect(ghTarget(['issue', 'comment', '1'], env, origin).kind).toBe('refused');
});

test('a GH_REPO with no owner is refused', () => {
  expect(api('repos/{owner}/{repo}', { GH_REPO: 'cli' }).kind).toBe('refused');
});

for (const url of ['git@github.com:o/r.git', 'ssh://git@github.com/o/r'])
  test(`the origin ${url} names its repository`, () => {
    expect(api('repos/{owner}/{repo}', {}, { origin: url })).toEqual(found('o/r', 'repos/o/r'));
  });

test('a second remote is refused', () => {
  expect(api('repos/{owner}/{repo}', {}, { ...origin, upstream: 'https://github.com/a/b' }).kind).toBe('refused');
});

test('a second remote has no effect with GH_REPO', () => {
  const remotes = { ...origin, upstream: 'https://github.com/a/b' };
  expect(api('repos/{owner}/{repo}', { GH_REPO: 'o/r' }, remotes)).toEqual(found('o/r', 'repos/o/r'));
});

for (const args of [
  ['api', 'repos/{owner}/{repo}/branches/{branch}'],
  ['api', 'https://api.github.com/repos/o/r'],
  ['api', 'graphql'],
  ['api', 'repos/{owner}/{repo}', '--repo', 'o/r'],
])
  test(`${args.join(' ')} is refused`, () => {
    expect(ghTarget(args, {}, origin).kind).toBe('refused');
  });

test('an endpoint with no repository has only a host', () => {
  expect(api('user')).toEqual(found(null, 'user'));
});

test('setup status refuses a GitHub origin on a host with no login', async () => {
  const { project, git, exec } = await setup('ok', ['chore'], 'A change.', { landing: 'pr' });
  await git('remote', 'set-url', 'origin', 'https://gitlab.com/example/project.git');
  expect((await exec(project, 'sh', '-c', 'command -v gh')).stdout.trim()).toBe(join(dirname(project), 'bin/gh'));
  const status = await exec(
    project,
    process.execPath,
    ...bunArgs(join(checkout, 'engine/celetis'), ['--agent', 'claude', 'setup', 'status']),
  );
  expect(status.stdout).toContain(
    'setup: invalid: origin: the host gitlab.com of origin is no GitHub host that gh is logged in to',
  );
}, 120000);
