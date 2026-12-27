import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

// A run gets this file alone, so it imports nothing from the checkout.
const folder = import.meta.dir;

const command = (name: string, args: string[], cwd: string) =>
  execFileSync(name, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trimEnd();
const git = (cwd: string, ...args: string[]) => command('git', args, cwd);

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

function end() {
  for (const file of ['result.bundle', 'result.json']) rmSync(join(folder, file), { force: true });
  const { lane, branch } = JSON.parse(readFileSync(join(folder, 'start.json'), 'utf8')) as {
    lane: string;
    branch: string;
  };
  const uncommitted = git(lane, 'status', '--porcelain', '--untracked-files=all');
  if (uncommitted) throw new Error(`${lane} has work that no commit holds:\n${uncommitted}`);
  const current = git(lane, 'rev-parse', '--abbrev-ref', 'HEAD');
  if (current !== branch) throw new Error(`${lane} is on ${current}, not on ${branch}`);

  const temporary = mkdtempSync(join(tmpdir(), 'end-'));
  try {
    const bundle = join(temporary, 'result.bundle');
    git(lane, 'bundle', 'create', '-q', bundle, `refs/heads/${branch}`);
    const saved = join(folder, 'result.bundle');
    copyFileSync(bundle, saved);
    if (!readFileSync(saved).equals(readFileSync(bundle))) throw new Error(`${saved} did not keep its content`);
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
  const head = git(lane, 'rev-parse', 'HEAD');
  const endedAt = new Date().toISOString();
  writeFileSync(join(folder, 'result.json'), `${JSON.stringify({ head, endedAt, versions: versions() })}\n`);
  console.log(`Saved ${branch} at ${head}`);
}

try {
  end();
} catch (error) {
  console.error(`end.ts: ${(error as Error).message}`);
  process.exitCode = 1;
}
