import { join } from 'node:path';
import { type Config, printable } from '../config/core.ts';
import { streamBun } from '../process/process.ts';
import { keyedCommit, landedKey } from '../workflow/landed.ts';
import { keyedSubject } from '../workflow/workflow.ts';
import { arrived } from './arrival.ts';
import { moveMain, onBranch, readyMain } from './checkout.ts';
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
        if (marked) await git(['config', landedKey(branch), commit]);
      };
      let commit: string;
      if (tree === (await git(['rev-parse', `${base}^{tree}`]))) {
        const found = await keyedCommit(git, n, laneBase);
        commit =
          found ?? die('repair', `${branch} has no net change against ${shown}; commit the change or discard #${n}`);
        setCleanup(open);
        await record(commit);
        offBase = !(await moveMain(context, laneBase)).moved;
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
        const push = await gitRaw([
          'push',
          '-q',
          `--force-with-lease=refs/heads/${laneBase}:${base}`,
          'origin',
          `${commit}:refs/heads/${laneBase}`,
        ]);
        process.stderr.write(push.stderr);
        if (push.code !== 0) {
          interrupted();
          const there = await arrived(context, {
            target: laneBase,
            base,
            commit,
            unread: `cannot read ${shown} from origin, so the change can be on it; run celetis --agent <host> land again`,
            moved: `the head of ${shown} changed; ${stale}`,
          });
          if (!there) die('blocked', `cannot push ${shown} to origin; ${shown} is as it was`);
        }
        if (!offBase) {
          setCleanup(
            `the change is on origin/${shown}, but the main checkout did not move; run git pull there, then run celetis --agent <host> land again`,
          );
          await git(['merge', '-q', '--ff-only', commit], undefined, main);
        }
        setCleanup(open);
      }
      if (!marked) await closeIssue(`Landed on ${shown} in ${commit}.`);
      return commit;
    },
    lateMarks: () => [],
    async after() {
      const onBase = await onBranch(context, laneBase);
      if ((offBase || !onBase) && (onBase || laneBase === trunk))
        console.log(`land: the main checkout did not move to origin/${shown}; run git pull on ${shown} there`);
    },
  };
}
