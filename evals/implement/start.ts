import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

// A run gets this file alone, so it imports nothing from the checkout.
const folder = import.meta.dir;
const work = resolve(process.argv[2] ?? '/home/user/work');
const project = join(work, 'project');
const origin = join(work, 'origin.git');
const record = join(folder, 'start.json');
const identity = {
  GIT_AUTHOR_NAME: 'celetis',
  GIT_AUTHOR_EMAIL: 'celetis@celetis.invalid',
  GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z',
  GIT_COMMITTER_NAME: 'celetis',
  GIT_COMMITTER_EMAIL: 'celetis@celetis.invalid',
  GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z',
};

const command = (name: string, args: string[], cwd: string, env = process.env) =>
  execFileSync(name, args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
const git = (cwd: string, ...args: string[]) => command('git', args, cwd);
const celetis = (...args: string[]) => command('celetis', ['--agent', 'claude', ...args], project);

function versions() {
  const cache = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'plugins/cache');
  const names = (path: string) => (existsSync(path) ? readdirSync(path) : []);
  const superpowers = names(cache)
    .flatMap((market) => names(join(cache, market, 'superpowers')))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  return {
    celetis: command('celetis', ['--version'], folder),
    superpowers: superpowers.at(-1) ?? 'none',
    claude: command('claude', ['--version'], folder),
    bun: Bun.version,
  };
}

function start() {
  if (existsSync(record)) throw new Error(`a run already started in ${JSON.parse(readFileSync(record, 'utf8')).lane}`);
  if (existsSync(project)) throw new Error(`${project} exists from a start that did not finish: remove ${work}`);
  process.umask(0o022);
  mkdirSync(project, { recursive: true });
  command('tar', ['--no-same-permissions', '-xf', join(folder, 'base.tar')], project);
  git(project, 'init', '-q', '-b', 'main');
  git(project, 'add', '-A', '-f');
  command('git', ['-c', 'commit.gpgsign=false', 'commit', '-q', '--no-verify', '-m', 'base'], project, {
    ...process.env,
    ...identity,
  });
  git(work, 'init', '-q', '--bare', '-b', 'main', origin);
  git(project, 'remote', 'add', 'origin', origin);
  git(project, 'push', '-q', '-u', 'origin', 'main');
  git(project, 'remote', 'set-head', 'origin', 'main');

  const key = celetis('issue', 'create', join(folder, 'issue.md')).replace('local:', '');
  celetis('issue', key, 'route', 'feature');
  celetis('issue', key, 'spec', join(folder, 'spec.md'));
  celetis('issue', key, 'plan', join(folder, 'plan.md'));
  const lane = celetis('worktree', key);
  const branch = git(lane, 'rev-parse', '--abbrev-ref', 'HEAD');
  const [base, tree] = git(project, 'rev-parse', 'HEAD', 'HEAD^{tree}').split('\n');
  const startedAt = new Date().toISOString();
  writeFileSync(record, `${JSON.stringify({ key, branch, lane, base, tree, startedAt, versions: versions() })}\n`);
  console.log(
    [
      `Work folder: ${lane}`,
      `Branch: ${branch}`,
      `Issue key: ${key}`,
      `Spec: ${join(folder, 'spec.md')}`,
      `Plan: ${join(folder, 'plan.md')}`,
    ].join('\n'),
  );
}

try {
  start();
} catch (error) {
  console.error(`start.ts: ${(error as Error).message}`);
  process.exitCode = 1;
}
