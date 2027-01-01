import { exits } from '../../contract/contract.ts';
import { runGit } from '../../process/git.ts';
import { parseOldRecord, parseSetupLock, placedRecord, type SetupRecord } from '../record.ts';
import { lockFile, oldRecord } from '../wiring.ts';
import type { Checkout } from './checkout.ts';
import type { WiringFiles } from './files.ts';
import type { Ownership } from './ownership.ts';
import { fail } from './refusal.ts';
import type { Report } from './report.ts';
import type { TrunkCheck } from './trunk.ts';

const subject = 'chore(celetis): wire the project for the celetis lanes';

export class Commit {
  constructor(
    private readonly report: Report,
    private readonly checkout: Checkout,
    private readonly trunkCheck: TrunkCheck,
    private readonly wiring: WiringFiles,
    private readonly ownership: Ownership,
  ) {}

  private async stage(paths: string[]): Promise<void> {
    // git add warns on a deleted path whose folder is gone; --update stages the deletion silently.
    for (const path of paths)
      await this.checkout.git([
        '--literal-pathspecs',
        'add',
        ...((await this.wiring.there(path)) ? [] : ['--update']),
        '--',
        path,
      ]);
  }
  async push(): Promise<void> {
    await this.trunkCheck.checkTrunk();
    await this.checkout.checkStaged();
    const current = await this.ownership.readRecord();
    let previous: SetupRecord = { files: [], entries: {} };
    const lock = await runGit(['show', `HEAD:./${lockFile}`], { cwd: this.checkout.cwd });
    const old = lock.code === 0 ? null : await runGit(['show', `HEAD:./${oldRecord}`], { cwd: this.checkout.cwd });
    if (lock.code === 0) previous = placedRecord(parseSetupLock(lock.stdout, `HEAD:${lockFile}`), this.checkout.folder);
    else if (old?.code === 0) previous = parseOldRecord(old.stdout, `HEAD:${oldRecord}`);
    for (const path of [
      ...current.files,
      ...previous.files,
      ...Object.keys(current.entries),
      ...Object.keys(previous.entries),
    ])
      this.checkout.affected.add(path);
    const paths = await this.checkout.changedPaths();
    for (const path of paths) await this.wiring.checkDestination(path);
    if (!paths.length) {
      this.report.output('setup: no file changed; nothing to commit\n');
      if (!this.trunkCheck.ahead) return;
    } else {
      await this.stage(paths);
      try {
        await this.checkout.live(['commit', '-q', '-m', subject]);
      } catch {
        await this.checkout.git(['--literal-pathspecs', 'reset', '-q', '--', ...paths]);
        fail('the commit failed; the files stay uncommitted', exits.blocked);
      }
    }
    await this.checkout.live(
      ['push', '-q', 'origin', `refs/heads/${this.trunkCheck.trunk}:refs/heads/${this.trunkCheck.trunk}`],
      `the push failed; the commit stays on the local ${this.trunkCheck.trunk}`,
    );
  }
  async commitWiring(): Promise<void> {
    const paths = await this.checkout.changedPaths();
    if (!paths.length) return;
    await this.stage(paths);
    try {
      const tree = await this.checkout.git(['write-tree']);
      const commit = await this.checkout.git([
        '-c',
        'user.name=celetis',
        '-c',
        'user.email=setup@celetis.invalid',
        'commit-tree',
        '--no-gpg-sign',
        '-p',
        'HEAD',
        '-m',
        subject,
        tree,
      ]);
      await this.checkout.git(['update-ref', 'HEAD', commit]);
    } catch (error) {
      if (error instanceof Error && error.message) console.error(error.message);
      fail('the commit failed in the test lane', exits.blocked);
    }
  }
}
