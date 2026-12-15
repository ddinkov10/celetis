import { join } from 'node:path';
import { type Config, printable } from '../../config/core.ts';
import { streamBun } from '../../process/process.ts';
import { runSetup } from '../../workflow/worktree.ts';
import { readyMain } from '../checkout.ts';
import type { LandingTools } from '../frame.ts';
import type { BranchMechanism, Combined } from './branch.ts';

export function mergeBranch(
  tools: LandingTools,
  combined: Combined,
  config: Extract<Config, { landing: 'merge' }>,
): BranchMechanism {
  const { main, signal, gitRaw, die, interrupted } = tools;
  const { defaultBranch, base, worktree, make, arrived } = combined;
  const { suite } = config;
  const shown = printable(defaultBranch);
  return {
    async ready() {
      await readyMain(tools, defaultBranch, base);
    },
    commit: make,
    async check(commit) {
      const setup = await runSetup(worktree, config, main, (file, args, cwd) => streamBun(file, args, cwd, signal));
      interrupted();
      if (setup !== 0) die('checks', `the setup ${config.worktreeSetup} failed with status ${setup} at ${commit}`);
      const status = await streamBun(join(worktree, suite), [], worktree, signal);
      interrupted();
      if (status !== 0) die('checks', `the suite ${suite} failed with status ${status} at ${commit}`);
    },
    async put(commit) {
      const ref = `refs/heads/${defaultBranch}`;
      const push = await gitRaw(['push', '-q', `--force-with-lease=${ref}:${base}`, 'origin', `${commit}:${ref}`]);
      process.stderr.write(push.stderr);
      if (push.code !== 0 && !(await arrived(commit)))
        die('blocked', `cannot push ${shown} to origin; ${shown} is as it was`);
    },
  };
}
