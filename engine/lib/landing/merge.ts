import { join } from 'node:path';
import { HostError } from '../command/errors.ts';
import { type Config, printable } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { streamBun } from '../process/process.ts';
import { keyedSubject } from '../workflow/workflow.ts';
import type { LandingContext, Mechanism } from './landing.ts';

export function mergeMechanism(context: LandingContext, config: Extract<Config, { landing: 'merge' }>): Mechanism {
  const { suite } = config;
  const { n, subject, main, laneBase, defaultBranch, branch, tip, base, checkout, stale, signal } = context;
  const { git, gitRaw, die, interrupted, preflight, closeIssue, setCleanup } = context;
  const shown = printable(laneBase);
  let offBase = false;
  return {
    async check() {
      offBase = (await git(['branch', '--show-current'], undefined, main)) !== laneBase;
      if (!offBase) {
        const [firstChange, ...otherChanges] = (await git(['status', '--porcelain'], undefined, main))
          .split('\n')
          .filter(Boolean);
        if (firstChange !== undefined)
          die(
            'blocked',
            `the main checkout has uncommitted changes, your work: ${main}: ${firstChange.slice(3)}${otherChanges.length ? ` and ${otherChanges.length} more` : ''}; commit or stash them there, then land again`,
          );
        const head = await git(['rev-parse', 'HEAD'], undefined, main);
        if (head !== base) {
          const ancestry = await gitRaw(['merge-base', '--is-ancestor', 'HEAD', base], main);
          process.stderr.write(ancestry.stderr);
          if (ancestry.code === 0)
            await git(
              ['merge', '-q', '--ff-only', base],
              ['blocked', `cannot fast-forward the main checkout to origin/${shown}: ${main}`],
              main,
            );
          else if (ancestry.code === 1) {
            const ahead = (await git(['log', '--format=%h %s', `${base}..HEAD`], undefined, main)).split('\n');
            die(
              'blocked',
              `the main checkout has ${ahead.length} commit(s) that origin/${shown} does not have, your work: ${main}: ${ahead[0]}; push them, or move them to a branch there, then land again`,
            );
          } else throw new HostError(ancestry.stderr.trimEnd(), exits.blocked);
        }
      }
      const ancestor = await gitRaw(['merge-base', '--is-ancestor', base, tip]);
      process.stderr.write(ancestor.stderr);
      if (ancestor.code !== 0) die('repair', `${branch} does not contain the head of ${shown}; ${stale}`);
    },
    async land() {
      const merge = await gitRaw(['merge-tree', '--write-tree', base, tip]);
      const tree = merge.code === 0 ? merge.stdout.trimEnd() : '';
      const open = `the change is on ${shown}, but #${n} is open; run celetis --agent <host> land again`;
      let commit: string;
      if (tree === (await git(['rev-parse', `${base}^{tree}`]))) {
        setCleanup(open);
        commit = await git([
          'log',
          '-n',
          '1',
          '--format=%H',
          '--fixed-strings',
          `--grep=${keyedSubject('', n).trimStart()}`,
          `origin/${laneBase}`,
        ]);
      } else {
        await preflight();
        if (!checkout) die('repair', `the lane worktree of ${branch} is missing`);
        const status = await streamBun(join(checkout, suite), [], checkout, signal);
        interrupted();
        if (status !== 0) die('checks', `the suite ${suite} failed with status ${status} at ${tip}`);
        commit = await git(['commit-tree', `${tip}^{tree}`, '-p', base, '-m', keyedSubject(subject, n)]);
        await preflight();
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
      await closeIssue(`Landed on ${shown}${commit ? ` in ${commit}` : ''}.`);
    },
    async after() {
      const current = await gitRaw(['branch', '--show-current'], main);
      process.stderr.write(current.stderr);
      const onBase = current.code === 0 && current.stdout.trimEnd() === laneBase;
      if ((offBase || !onBase) && (onBase || laneBase === defaultBranch))
        console.log(`land: the main checkout did not move to origin/${shown}; run git pull on ${shown} there`);
    },
  };
}
