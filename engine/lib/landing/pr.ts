import type { Pull } from '../code-host/code-host.ts';
import { HostError } from '../command/errors.ts';
import { printable } from '../config/core.ts';
import { writeRefreshHint } from '../tracker/refresh-hints.ts';
import { markedBranches } from '../workflow/also.ts';
import { ownTipLease } from '../workflow/origin.ts';
import { branchPattern, keyedSubject, linkLine, relinkedBody } from '../workflow/workflow.ts';
import { moveMain } from './checkout.ts';
import { type CheckedPull, printFlaky, pullNumber, waitForGreen } from './checks.ts';
import type { LandingContext, Mechanism } from './landing.ts';

export async function mergedPull({
  checked,
  branch,
  laneBase,
  tip,
}: Pick<LandingContext, 'checked' | 'branch' | 'laneBase' | 'tip'>): Promise<Pull | undefined> {
  const closed = await checked(
    ({ codeHost }) => codeHost.pulls({ head: branch, state: 'closed' }),
    `cannot list the PRs of ${branch} on GitHub`,
  );
  return closed.find((pull) => pull.mergedAt && pull.base.ref === laneBase && pull.head.sha === tip);
}

export function prMechanism(context: LandingContext): Mechanism {
  const { n, subject, main, laneBase, trunk, defaultBranch, branch, tip, base, stale, marked, signal } = context;
  const { git, gitRaw, tracked, checked, die, interrupted, emitError, preflight, closeIssue, setCleanup } = context;
  const shown = printable(laneBase);
  const matches = (pull: Pull) =>
    pull.head.sha === tip &&
    pull.head.ref === branch &&
    pull.base.ref === laneBase &&
    pull.base.sha === base &&
    !pull.mergedAt;
  let merging: number | undefined;
  let read: Pull | undefined;
  let late: readonly string[] = [];
  const closeOnBase = async (url: string) => {
    if (laneBase === defaultBranch || marked || (laneBase === trunk && late.length > 0)) return;
    setCleanup(`the change is on ${shown}, but #${n} is open; run celetis --agent <host> land again`);
    await closeIssue(`Landed on ${shown} by ${url}.`);
  };
  return {
    async check() {
      if (merging === undefined) return;
      const pr = merging;
      read = await tracked(({ codeHost }) => codeHost.pull(pr));
      if (!matches(read)) die('repair', `the head or base of PR #${pr} changed; ${stale}`);
    },
    async land() {
      const landed = await mergedPull(context);
      if (landed) {
        await closeOnBase(landed.url);
        return landed.mergeCommit;
      }
      if ((await gitRaw(['merge-tree', '--write-tree', base, tip])).code !== 0)
        die('repair', `${branch} conflicts with ${shown}; ${stale}`);
      const open = await checked(
        ({ codeHost }) => codeHost.pulls({ state: 'open' }),
        'cannot list the open PRs on GitHub',
      );
      const lane = open.filter((pull) => branchPattern(n).test(pull.head.ref));
      for (const pull of lane) {
        if (pull.base.ref !== laneBase)
          die(
            'blocked',
            `PR #${pull.number} of #${n} has the base ${printable(pull.base.ref)}, not ${shown}; change its base, or close it: ${pull.url}`,
          );
      }
      if (lane.length > 1)
        die('blocked', `several open PRs match #${n}: ${lane.map((pull) => pull.head.ref).join(' ')}; keep one`);
      const pull = lane[0];
      if (pull && pull.head.ref !== branch)
        die(
          'blocked',
          `PR #${pull.number} of #${n} is on ${pull.head.ref}, not on ${branch}; keep one branch: ${pull.url}`,
        );
      await preflight();
      await git(
        ['push', '-q', ...(await ownTipLease(branch, main, signal)), 'origin', `${tip}:refs/heads/${branch}`],
        ['blocked', `cannot push ${branch} to origin`],
      );
      let pr: number;
      let url: string;
      if (pull) {
        pr = pull.number;
        url = pull.url;
      } else {
        const body = linkLine(n, markedBranches((await preflight()).labels).length > 0);
        url = await checked(
          ({ codeHost }) =>
            codeHost.createPull({ base: laneBase, head: branch, title: keyedSubject(subject, n), body }),
          `cannot open the PR of ${branch}`,
        );
        await writeRefreshHint(main, n);
        pr = pullNumber(context, url);
      }
      const checkedPull: CheckedPull = {
        pr,
        url,
        sha: tip,
        mismatch: `the PR head or base does not match ${branch} at ${tip} on ${shown}`,
        matches,
      };
      const { confirm, flaky } = await waitForGreen(context, checkedPull, preflight);
      await confirm();
      merging = pr;
      late = markedBranches((await preflight()).labels);
      const body = read && relinkedBody(read.body, n, late.length > 0);
      if (body)
        await checked(
          ({ codeHost }) => codeHost.editPull(pr, { body }),
          `cannot change the body of PR #${pr}; the PR stays open with no merge: ${url}`,
        );
      const done = await tracked(({ codeHost }) => codeHost.mergePull(pr, tip, { method: 'squash' })).catch(
        (error: unknown) => {
          interrupted();
          if (!(error instanceof HostError)) throw error;
          emitError(error);
          return die(
            'blocked',
            /\bHTTP 4\d\d\b/.test(error.message)
              ? `cannot merge PR #${pr} at ${tip}; the PR stays open: ${url}`
              : `the merge of PR #${pr} at ${tip} gave no answer, and the PR can be merged; land again to read it: ${url}`,
          );
        },
      );
      await writeRefreshHint(main, n);
      await closeOnBase(url);
      printFlaky(pr, flaky);
      return done.sha;
    },
    lateMarks: () => late,
    async after() {
      const { onBase, moved } = await moveMain(context, laneBase);
      if (!onBase && laneBase !== trunk) return;
      if (!moved)
        console.log(`land: the main checkout did not move to origin/${shown}; run git pull on ${shown} there`);
    },
  };
}
