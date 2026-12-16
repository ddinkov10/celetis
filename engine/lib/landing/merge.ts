import { join } from 'node:path';
import { type Config, printable } from '../config/core.ts';
import { streamBun } from '../process/process.ts';
import { landedKey } from '../workflow/landed.ts';
import { keyedSubject } from '../workflow/workflow.ts';
import { onBranch, readyMain } from './checkout.ts';
import type { LandingContext, Mechanism } from './landing.ts';

export function mergeMechanism(context: LandingContext, config: Extract<Config, { landing: 'merge' }>): Mechanism {
  const { suite } = config;
  const { n, subject, main, laneBase, trunk, branch, tip, base, checkout, stale, signal } = context;
  const { folder, marked, git, gitRaw, die, interrupted, preflight, closeIssue, setCleanup } = context;
  const shown = printable(laneBase);
  let offBase = false;
  return {
    async check() {
      offBase = await readyMain(context, laneBase, base);
      const ancestor = await gitRaw(['merge-base', '--is-ancestor', base, tip]);
      process.stderr.write(ancestor.stderr);
      if (ancestor.code !== 0) die('repair', `${branch} does not contain the head of ${shown}; ${stale}`);
    },
    async land() {
      const merge = await gitRaw(['merge-tree', '--write-tree', base, tip]);
      const tree = merge.code === 0 ? merge.stdout.trimEnd() : '';
      const open = `the change is on ${shown}, but #${n} is open; run celetis --agent <host> land again`;
      const record = async (commit: string) => {
        if (marked && commit) await git(['config', landedKey(branch), commit]);
      };
      let commit: string;
      if (tree === (await git(['rev-parse', `${base}^{tree}`]))) {
        if (!marked) setCleanup(open);
        commit = await git([
          'log',
          '-n',
          '1',
          '--format=%H',
          '--fixed-strings',
          `--grep=${keyedSubject('', n).trimStart()}`,
          `origin/${laneBase}`,
        ]);
        if (marked && !commit)
          die('blocked', `cannot read the commit of #${n} on ${shown}; run celetis --agent <host> land again`);
        setCleanup(open);
        await record(commit);
      } else {
        await preflight();
        if (!checkout) die('repair', `the lane worktree of ${branch} is missing`);
        const root = join(checkout, folder);
        const status = await streamBun(join(root, suite), [], root, signal);
        interrupted();
        if (status !== 0) die('checks', `the suite ${suite} failed with status ${status} at ${tip}`);
        commit = await git(['commit-tree', `${tip}^{tree}`, '-p', base, '-m', keyedSubject(subject, n)]);
        await preflight();
        await record(commit);
        await git(
          [
            'push',
            '-q',
            `--force-with-lease=refs/heads/${laneBase}:${base}`,
            'origin',
            `${commit}:refs/heads/${laneBase}`,
          ],
          ['blocked', `cannot push ${shown} to origin; ${shown} is as it was`],
        );
        if (!offBase) {
          setCleanup(
            `the change is on origin/${shown}, but the main checkout did not move; run git pull there, then run celetis --agent <host> land again`,
          );
          await git(['merge', '-q', '--ff-only', commit], undefined, main);
        }
        setCleanup(open);
      }
      if (!marked) await closeIssue(`Landed on ${shown}${commit ? ` in ${commit}` : ''}.`);
      return commit || null;
    },
    lateMarks: () => [],
    async after() {
      const onBase = await onBranch(context, laneBase);
      if ((offBase || !onBase) && (onBase || laneBase === trunk))
        console.log(`land: the main checkout did not move to origin/${shown}; run git pull on ${shown} there`);
    },
  };
}
