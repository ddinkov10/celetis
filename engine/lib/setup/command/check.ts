import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, posix, resolve } from 'node:path';
import { exits } from '../../contract/contract.ts';
import { runGit } from '../../process/git.ts';
import { setupFile } from '../../workflow/worktree.ts';
import { encodeWiring } from '../bytes.ts';
import {
  exposedFiles,
  exposedRefusal,
  folderExclude,
  parentFolders,
  retiredIgnores,
  withoutLines,
} from '../exposed.ts';
import type { SetupRecord } from '../record.ts';
import { configFile, ignoreLines, opencodeConfig } from '../wiring.ts';
import type { Checkout } from './checkout.ts';
import type { ProjectConfig } from './config.ts';
import type { WiringFiles } from './files.ts';
import type { Ownership } from './ownership.ts';
import { fail } from './refusal.ts';
import type { TrunkCheck } from './trunk.ts';

export class ProjectCheck {
  constructor(
    private readonly checkout: Checkout,
    private readonly project: ProjectConfig,
    private readonly trunkCheck: TrunkCheck,
    private readonly wiring: WiringFiles,
    private readonly ownership: Ownership,
  ) {}

  private async checkSetupSource(reference: string): Promise<void> {
    await setupFile(this.checkout.cwd, reference);
    const tracked = await runGit(
      ['--literal-pathspecs', 'ls-files', '--stage', '--error-unmatch', '-z', '--', reference],
      { cwd: this.checkout.cwd },
    );
    if (tracked.code !== 0) fail(`cannot check ${reference} in the index: ${tracked.stderr.trimEnd()}`, exits.blocked);
    const [entry, path] = tracked.stdout.split('\t');
    if (!/^100(?:644|755) [0-9a-f]+ 0$/.test(entry ?? '') || path !== `${reference}\0`)
      fail(`${reference} is no regular tracked file; commit it on ${this.trunkCheck.trunk} first`);
    for (const cached of [true, false]) {
      const result = await runGit(
        [
          '--literal-pathspecs',
          'diff',
          '--no-ext-diff',
          '--quiet',
          ...(cached ? ['--cached', 'HEAD'] : []),
          '--',
          reference,
        ],
        { cwd: this.checkout.cwd },
      );
      if (result.code === 1)
        fail(
          `${reference} differs in the ${cached ? 'index from local trunk HEAD' : 'working tree from the index'}; commit it first`,
        );
      if (result.code !== 0) fail(`cannot check ${reference}: ${result.stderr.trimEnd()}`, exits.blocked);
    }
    const hash = await runGit(['hash-object', `--path=${reference}`, '--', reference], { cwd: this.checkout.cwd });
    if (hash.code !== 0) fail(`cannot check ${reference}: ${hash.stderr.trimEnd()}`, exits.blocked);
    if (hash.stdout.trimEnd() !== entry?.split(' ')[1])
      fail(`${reference} differs in the working tree from the index; commit it first`);
  }
  async check(reference = ''): Promise<void> {
    await this.trunkCheck.checkTrunk();
    if (reference) await this.checkSetupSource(reference);
    if (/^i\/(?:crlf|mixed)/.test(await this.checkout.git(['ls-files', '--eol', '--', configFile])))
      fail(`the index holds ${configFile} with CRLF line endings; convert it to LF and commit it first`);
    const record = await this.ownership.readRecord();
    for (const path of [...record.files, ...Object.keys(record.entries)]) this.checkout.affected.add(path);
    if ((this.ownership.previousHosts ?? this.project.teamOrder)?.includes('opencode'))
      this.checkout.affected.add(opencodeConfig);
    const dirty = await this.checkout.changedPaths();
    if (dirty.length) fail(`commit or drop the uncommitted changes of these files first: ${dirty.join(' ')}`);
    await this.checkout.checkStaged();
    await this.checkExposed(record);
  }
  private async checkExposed(record: SetupRecord): Promise<void> {
    const retired = retiredIgnores(
      record,
      await this.wiring.get('.gitignore'),
      ignoreLines(this.checkout.folder).project,
    );
    if (!retired.length) return;
    const listing = ['ls-files', '-z', '-o', '--exclude-standard'];
    const candidates = exposedFiles(
      await this.checkout.git(listing),
      await this.checkout.git([
        ...listing,
        ...retired.map((line) => `--exclude=!${folderExclude(this.checkout.folder, line)}`),
      ]),
    );
    if (!candidates.length) return;
    const files = await this.notIgnoredWithout(retired, candidates);
    if (files.length) fail(exposedRefusal(retired, files));
  }
  // `--exclude=!` also overrides the other ignore rules, so ask git again with only the retired lines gone.
  private async notIgnoredWithout(retired: readonly string[], paths: readonly string[]): Promise<string[]> {
    const gitDir = await this.checkout.git(['rev-parse', '--path-format=absolute', '--git-dir']);
    // A relative core.excludesFile would resolve against the mirror.
    const configured = await runGit(['config', '--path', '--get', 'core.excludesFile'], { cwd: this.checkout.cwd });
    if (configured.code > 1) fail(`cannot check the ignore rules: ${configured.stderr.trimEnd()}`, exits.blocked);
    const excludes = configured.stdout.trim();
    const settings = excludes ? ['-c', `core.excludesFile=${resolve(this.checkout.cwd, excludes)}`] : [];
    const mirror = await mkdtemp(join(tmpdir(), 'celetis-ignore.'));
    const placed = (path: string) => posix.join(this.checkout.folder, path);
    try {
      for (const above of parentFolders([`${this.checkout.folder}/`]).filter(
        (folder) => folder !== this.checkout.folder,
      )) {
        await mkdir(join(mirror, above), { recursive: true });
        const file = posix.join(posix.relative(this.checkout.folder, above), '.gitignore');
        await writeFile(
          join(mirror, above, '.gitignore'),
          encodeWiring(file, this.checkout.folder, await this.wiring.get(file)),
        );
      }
      for (const folder of parentFolders(paths)) {
        await mkdir(join(mirror, this.checkout.folder, folder), { recursive: true });
        const file = folder ? `${folder}/.gitignore` : '.gitignore';
        const rules = await this.wiring.get(file);
        const kept = folder ? rules : withoutLines(rules, retired);
        await writeFile(join(mirror, this.checkout.folder, file), encodeWiring(file, this.checkout.folder, kept));
      }
      for (const path of paths.filter((item) => item.endsWith('/')))
        await mkdir(join(mirror, this.checkout.folder, path), { recursive: true });
      const result = await runGit(
        [...settings, `--git-dir=${gitDir}`, `--work-tree=${mirror}`, 'check-ignore', '--no-index', '-z', '--stdin'],
        { cwd: mirror, input: paths.map((path) => `${placed(path)}\0`).join('') },
      );
      if (result.code > 1) fail(`cannot check the ignore rules: ${result.stderr.trimEnd()}`, exits.blocked);
      const ignored = new Set(result.stdout.split('\0'));
      return paths.filter((path) => !ignored.has(placed(path)));
    } finally {
      await rm(mirror, { recursive: true, force: true });
    }
  }
}
