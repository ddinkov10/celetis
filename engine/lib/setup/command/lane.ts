import { lstat, rm } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { HostError } from '../../command/errors.ts';
import { exits } from '../../contract/contract.ts';
import { runGit } from '../../process/git.ts';
import { laneFolder, laneFolderName } from '../../state/state.ts';
import { markerOf, removeCheckout, runSetup, worktrees } from '../../workflow/worktree.ts';
import { configFile } from '../wiring.ts';
import type { Checkout } from './checkout.ts';
import { fail } from './refusal.ts';

export class Lanes {
  constructor(private readonly checkout: Checkout) {}

  async removeTestLane(): Promise<void> {
    if ((await worktrees(this.checkout.cwd)).some((tree) => tree.path === this.checkout.testLane)) {
      await removeCheckout(this.checkout.testLane, this.checkout.cwd, true);
      await this.checkout.git(['worktree', 'prune']);
    } else if (await lstat(this.checkout.testLane).catch(() => null))
      fail(`${laneFolderName}/setup-try is no worktree of git; remove it first`);
  }
  async lane(input: string): Promise<void> {
    const result = await runGit(['-C', input, 'rev-parse', '--show-toplevel'], { cwd: this.checkout.cwd });
    const path = result.code === 0 ? resolve(result.stdout.trimEnd()) : '';
    await this.checkout.checkMain();
    const contained = relative(laneFolder(this.checkout.top), path);
    if (
      !path ||
      !contained ||
      isAbsolute(contained) ||
      contained === '..' ||
      contained.startsWith(`..${sep}`) ||
      path === this.checkout.testLane ||
      !(await worktrees(this.checkout.cwd)).some((tree) => tree.path === path)
    )
      fail(`${input} is no lane worktree in ${laneFolderName}/ of this repository`, exits.usage);
    const config = this.checkout.operation.mainConfig;
    if (!config?.worktreeSetup) fail(`the main ${configFile} has no worktreeSetup to run`);
    await rm(await markerOf(path), { force: true });
    const code = await runSetup(join(path, this.checkout.folder), config, this.checkout.cwd).catch((error: unknown) => {
      if (!(error instanceof HostError)) throw error;
      console.error(error.message);
      return fail(`the worktree setup failed in ${path}`, error.code);
    });
    if (code !== 0) fail(`the worktree setup failed in ${path}`, exits.blocked);
  }
}
