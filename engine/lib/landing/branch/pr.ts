import type { CheckRun, Pull } from '../../code-host/code-host.ts';
import { printable } from '../../config/core.ts';
import { baseRefspec } from '../../workflow/base.ts';
import { printFlaky, pullNumber, waitForGreen } from '../checks.ts';
import { described, type LandingTools } from '../frame.ts';
import { temporaryNames } from '../target.ts';
import type { BranchMechanism, Combined } from './branch.ts';
import { dropTemporary, originTip } from './removal.ts';

type Waited = Readonly<{ pr: number; url: string; confirm(): Promise<void>; flaky: readonly CheckRun[] }>;

const code = (text: string) => {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = '`'.repeat(longest + 1);
  const space = longest > 0 ? ' ' : '';
  return `${fence}${space}${text}${space}${fence}`;
};

export const pullBody = (branch: string, defaultBranch: string): string =>
  `This PR lands the branch ${code(branch)} on ${code(defaultBranch)} as one merge commit.`;

const refused = (error: unknown) => /\bHTTP 4\d\d\b/.test(described(error));

export function prBranch(tools: LandingTools, combined: Combined): BranchMechanism {
  const { git, gitRaw, tracked, checked, die, interrupted, emitError } = tools;
  const { branch, defaultBranch, base, tip, tree, subject, make, preflight, arrived } = combined;
  const { ref } = temporaryNames(branch);
  const shown = printable(defaultBranch);
  let lease = '';
  let waited: Waited;

  const openPull = async () =>
    (
      await checked(
        ({ codeHost }) => codeHost.pulls({ head: ref, state: 'all' }),
        `cannot list the PRs of ${ref} on GitHub`,
      )
    ).find((pull) => pull.state === 'open' && pull.head.ref === ref && pull.base.ref === defaultBranch);

  const createPull = async (): Promise<Readonly<{ pr: number; url: string }>> => {
    const fields = { base: defaultBranch, head: ref, title: subject, body: pullBody(branch, defaultBranch) };
    let url: string;
    try {
      url = await tracked(({ codeHost }) => codeHost.createPull(fields));
    } catch (error) {
      interrupted();
      emitError(error);
      const open = await openPull();
      if (open) return { pr: open.number, url: open.url };
      return die(
        'blocked',
        refused(error)
          ? `GitHub refused the PR of ${ref}; no PR was created`
          : `the PR of ${ref} can exist; read the open PRs of ${ref} before you create one by hand`,
      );
    }
    return { pr: pullNumber(tools, url), url };
  };

  return {
    async ready() {
      const { mergeCommits } = await checked(
        ({ codeHost }) => codeHost.repository(),
        'cannot read the merge settings of the repository from GitHub',
      );
      if (mergeCommits === false)
        die(
          'prerequisite',
          `the repository does not permit merge commits; turn on the setting "Allow merge commits" on GitHub, then land ${printable(branch)} again`,
        );
    },
    async commit() {
      if ((await originTip(tools, ref)) === null) return make();
      await git(['fetch', '-q', 'origin', baseRefspec(ref)], ['blocked', `cannot fetch ${ref} from origin`]);
      lease = await git(['rev-parse', `refs/remotes/origin/${ref}`]);
      const content = await git(['log', '-1', '--no-show-signature', '--format=%T %P', lease]);
      return content === `${tree} ${base} ${tip}` ? lease : make();
    },
    async check(commit) {
      if (commit !== lease) {
        const push = await gitRaw([
          'push',
          '-q',
          `--force-with-lease=refs/heads/${ref}:${lease}`,
          'origin',
          `${commit}:refs/heads/${ref}`,
        ]);
        process.stderr.write(push.stderr);
        if (push.code !== 0 && (await originTip(tools, ref)) !== commit)
          die('blocked', `cannot push ${ref} to origin; ${shown} is as it was`);
      }
      const open = await openPull();
      const { pr, url } = open ? { pr: open.number, url: open.url } : await createPull();
      const matches = (pull: Pull | null) =>
        pull?.head.sha === commit &&
        pull.head.ref === ref &&
        pull.base.sha === base &&
        pull.base.ref === defaultBranch &&
        !pull.mergedAt;
      const mismatch = `the PR head or base does not match ${ref} at ${commit} on ${shown}; close the PR, then land again`;
      waited = { pr, url, ...(await waitForGreen(tools, { pr, url, sha: commit, mismatch, matches }, preflight)) };
    },
    async put(commit) {
      const { pr, url, confirm, flaky } = waited;
      await confirm();
      try {
        await tracked(({ codeHost }) => codeHost.mergePull(pr, commit, { method: 'merge', title: subject }));
      } catch (error) {
        interrupted();
        emitError(error);
        if (!(await arrived(commit)))
          die(
            'blocked',
            refused(error)
              ? `cannot merge PR #${pr} at ${commit}; the PR stays open: ${url}`
              : `PR #${pr} can be merged after this failure; read its state before another act: ${url}`,
          );
      }
      await dropTemporary(tools, ref, commit);
      printFlaky(pr, flaky);
    },
  };
}
