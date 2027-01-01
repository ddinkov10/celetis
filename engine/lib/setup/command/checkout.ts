import { join, posix, resolve } from 'node:path';
import { HostError } from '../../command/errors.ts';
import type { Operation } from '../../command/operation.ts';
import { exits } from '../../contract/contract.ts';
import { runGit, spawnGit } from '../../process/git.ts';
import { laneFolder } from '../../state/state.ts';
import { codexRules, configFile, lockFile, oldRecord, opencodePlugin, settings, topPath } from '../wiring.ts';
import { fail } from './refusal.ts';
import type { Report } from './report.ts';

const setupPaths = [
  configFile,
  lockFile,
  oldRecord,
  codexRules,
  opencodePlugin,
  settings,
  '.gitignore',
  '.gitattributes',
  'AGENTS.md',
  'CLAUDE.md',
  '.claude/CLAUDE.md',
];

export class Checkout {
  constructor(
    private readonly report: Report,
    readonly operation: Operation,
  ) {
    this.cwd = operation.checkout.cwd;
  }

  cwd: string;
  affected = new Set(setupPaths);
  #top = '';
  #folder = '';
  #testLane = '';

  get top() {
    return this.#top;
  }
  private set top(value) {
    this.#top = value;
  }
  get folder() {
    return this.#folder;
  }
  private set folder(value) {
    this.#folder = value;
  }
  get testLane() {
    return this.#testLane;
  }
  private set testLane(value) {
    this.#testLane = value;
  }

  async onOrigin(branch: string): Promise<boolean> {
    const result = await runGit(['ls-remote', '--exit-code', '--heads', 'origin', `refs/heads/${branch}`], {
      cwd: this.cwd,
    });
    if (result.code === 2) return false;
    if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
    return true;
  }
  async git(args: string[]): Promise<string> {
    const result = await runGit(args, { cwd: this.cwd });
    if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
    process.stderr.write(result.stderr);
    return result.stdout.trimEnd();
  }
  async live(args: string[], message?: string): Promise<void> {
    const code = await spawnGit(args, { cwd: this.cwd, stdio: ['inherit', this.report.diagnostic ? 2 : 1, 2] });
    if (code !== 0) {
      if (message) fail(message, exits.blocked);
      throw new HostError('', exits.blocked);
    }
  }
  async checkMain(): Promise<void> {
    try {
      this.top = resolve(await this.git(['rev-parse', '--show-toplevel']));
    } catch (error) {
      throw new HostError(
        error instanceof Error ? error.message : String(error),
        error instanceof HostError ? error.code : exits.blocked,
      );
    }
    if (
      (await this.git(['rev-parse', '--path-format=absolute', '--git-dir'])) !==
      (await this.git(['rev-parse', '--path-format=absolute', '--git-common-dir']))
    )
      fail(`run setup in the main checkout, not in a linked worktree: ${this.top}`);
    this.folder = this.operation.checkout.folder ?? '';
    this.cwd = join(this.top, this.folder);
    this.testLane = join(laneFolder(this.top), 'setup-try');
    if (!this.folder) return;
    this.affected.add(topPath(this.folder));
    this.report.output(`setup: project root ${this.cwd}\n`);
  }
  async changedPaths(): Promise<string[]> {
    const result = await runGit(
      ['--literal-pathspecs', 'status', '--porcelain', '-z', '--untracked-files=all', '--', ...this.affected],
      {
        cwd: this.cwd,
      },
    );
    if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
    const rows = result.stdout.split('\0');
    const paths: string[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i] as string;
      if (!row) continue;
      paths.push(posix.relative(this.folder, row.slice(3)));
      if (row[0] === 'R' || row[0] === 'C') i++;
    }
    return paths;
  }
  async checkStaged(): Promise<void> {
    const result = await runGit(['diff', '--cached', '--quiet'], { cwd: this.cwd });
    if (result.code !== 0) fail('the index holds staged changes; commit or unstage them first');
  }
}
