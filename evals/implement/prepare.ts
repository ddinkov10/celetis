import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../../engine/lib/process/process.ts';
import { readCase, type Side } from './case.ts';

const checkout = join(import.meta.dir, '../..');
const identity = {
  GIT_AUTHOR_NAME: 'celetis',
  GIT_AUTHOR_EMAIL: 'celetis@celetis.invalid',
  GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z',
  GIT_COMMITTER_NAME: 'celetis',
  GIT_COMMITTER_EMAIL: 'celetis@celetis.invalid',
  GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z',
};

export async function command(name: string, args: string[], cwd: string): Promise<string> {
  const done = await run(name, args, { cwd, env: { ...process.env, ...identity }, timeout: 120_000 });
  if (done.code !== 0) throw new Error(`${name} ${args.join(' ')}: exit ${done.code}\n${done.stderr}`);
  return done.stdout.trim();
}

export const git = (cwd: string, ...args: string[]) => command('git', ['-c', 'commit.gpgsign=false', ...args], cwd);

export async function startCopy(start: string, target: string): Promise<string> {
  const present = await run('git', ['cat-file', '-e', `${start}^{commit}`], { cwd: checkout, timeout: 10_000 });
  if (present.code !== 0) await git(checkout, 'fetch', '--depth', '1', 'origin', start);
  mkdirSync(target, { recursive: true });
  if (readdirSync(target).length) throw new Error(`${target} is not empty`);
  const temporary = mkdtempSync(join(tmpdir(), 'trial-archive-'));
  const archive = join(temporary, 'start.tar');
  const mask = process.umask(0o022);
  try {
    await git(checkout, 'archive', '--format=tar', '-o', archive, start);
    await command('tar', ['--no-same-permissions', '-xf', archive], target);
    const config = join(target, '.celetis.yaml');
    const settings = readFileSync(config, 'utf8');
    if (!/^tracker: .*$/m.test(settings)) throw new Error(`${start} has no tracker line in .celetis.yaml`);
    writeFileSync(config, settings.replace(/^tracker: .*$/m, 'tracker: local'));
  } finally {
    process.umask(mask);
    rmSync(temporary, { recursive: true, force: true });
  }
  await git(target, 'init', '-q', '-b', 'main');
  await git(target, 'add', '-A', '-f');
  await git(target, 'commit', '-q', '--no-verify', '-m', 'base');
  return git(target, 'rev-parse', 'HEAD^{tree}');
}

function copy(content: Buffer | string, path: string): void {
  writeFileSync(path, content);
  if (!readFileSync(path).equals(Buffer.from(content))) throw new Error(`${path} did not keep its content`);
}

export async function prepare(caseFolder: string, side: Side, folder: string): Promise<void> {
  const { start, title } = readCase(caseFolder);
  const files: Record<string, () => Buffer | string> = {
    'issue.md': () => `# Intent: ${title}\n\nThe spec and the plan of this issue hold the work.\n`,
    'spec.md': () => readFileSync(join(caseFolder, 'spec.txt')),
    'plan.md': () => readFileSync(join(caseFolder, 'plan.txt')),
    'start.ts': () => readFileSync(join(import.meta.dir, 'start.ts')),
    'end.ts': () => readFileSync(join(import.meta.dir, 'end.ts')),
    ...(side === 'short' ? { 'method.md': () => readFileSync(join(import.meta.dir, 'method.md')) } : {}),
  };
  mkdirSync(folder, { recursive: true });
  const known = ['base.tar', ...Object.keys(files)];
  const other = readdirSync(folder).filter((name) => !known.includes(name));
  if (other.length) throw new Error(`${folder} holds other files: ${other.join(', ')}`);

  const temporary = mkdtempSync(join(tmpdir(), 'trial-copy-'));
  try {
    const tree = join(temporary, 'tree');
    await startCopy(start, tree);
    const archive = join(temporary, 'base.tar');
    await git(tree, 'archive', '--format=tar', '-o', archive, 'HEAD');
    copy(readFileSync(archive), join(folder, 'base.tar'));
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
  for (const [name, content] of Object.entries(files)) copy(content(), join(folder, name));
}
