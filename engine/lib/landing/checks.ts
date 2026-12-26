import { bucket, type CheckRun, type Pull, runBucket, type WorkflowRun } from '../code-host/code-host.ts';
import { HostError } from '../command/errors.ts';
import type { LandingTools } from './frame.ts';

export type CheckedPull = Readonly<{
  pr: number;
  url: string;
  sha: string;
  mismatch: string;
  onMismatch?: () => Promise<unknown>;
  matches(pull: Pull): boolean;
}>;

export function pullNumber(tools: Pick<LandingTools, 'die'>, url: string): number {
  const number = url.split('/').at(-1) ?? '';
  return /^[0-9]+$/.test(number)
    ? Number(number)
    : tools.die('blocked', `cannot read the number of the new PR: ${url}`);
}

export function printFlaky(pr: number, flaky: readonly CheckRun[]): void {
  for (const check of flaky)
    console.log(
      `land: the check ${check.name} of PR #${pr} failed, then passed on its re-run; look for a flaky test: ${check.url}`,
    );
}

export async function waitForGreen(
  tools: LandingTools,
  pull: CheckedPull,
  preflight: () => Promise<unknown>,
): Promise<Readonly<{ confirm(): Promise<void>; flaky: readonly CheckRun[] }>> {
  const { tracked, checked, die, interrupted, stopped, emitError, signal } = tools;
  const { pr, url, sha: tip, mismatch, onMismatch } = pull;
  let buckets = '';
  let reruns: number[] = [];
  let flaky: CheckRun[] = [];
  const unread = (what: string, error: unknown) => {
    buckets = `cannot read ${what}: ${(error as Error).message.split('\n')[0]}`;
    return 'unread' as const;
  };
  const notGreen = () => die('checks', `PR #${pr} has a check that is not green (${buckets}): ${url}`);
  const rerunPick = async (): Promise<boolean> => {
    let red: CheckRun[], failed: boolean, runs: readonly WorkflowRun[];
    try {
      red = (await tracked(({ codeHost }) => codeHost.checkRuns(tip))).filter((check) =>
        ['fail', 'cancel'].includes(bucket(check)),
      );
      failed = (await tracked(({ codeHost }) => codeHost.statuses(tip))).some((status) => bucket(status) === 'fail');
      runs = await tracked(({ codeHost }) => codeHost.workflowRuns(tip));
    } catch (error) {
      emitError(error);
      return notGreen();
    }
    if (!red.length || failed) return notGreen();
    const ids = new Set<number>();
    let busy = false;
    for (const check of red) {
      if (check.app !== 'github-actions' || !['failure', 'timed_out'].includes(check.conclusion ?? ''))
        return notGreen();
      const run = runs.find((run) => run.suite === check.suite && run.attempt === 1);
      if (!run) return notGreen();
      if (run.status !== 'completed') busy = true;
      ids.add(run.id);
    }
    if (busy) {
      buckets = 'the workflow run of a failed check is not done';
      return false;
    }
    reruns = [...ids];
    flaky = red;
    return true;
  };
  const green = async (): Promise<0 | 1 | 2 | 'unread'> => {
    let head: Pull;
    try {
      head = await tracked(({ codeHost }) => codeHost.pull(pr), true);
    } catch (error) {
      return unread('the PR', error);
    }
    if (!pull.matches(head)) {
      await onMismatch?.();
      buckets = mismatch;
      return 1;
    }
    for (const id of reruns) {
      let run: WorkflowRun;
      try {
        run = await tracked(({ codeHost }) => codeHost.workflowRun(id), true);
      } catch (error) {
        return unread('the re-run', error);
      }
      if (run.attempt < 2 || run.status !== 'completed') {
        buckets = 'the re-run is not done';
        return 1;
      }
    }
    let runsError: unknown;
    const runs = await tracked(({ codeHost }) => codeHost.workflowRuns(tip), true).catch((error: unknown) => {
      runsError = error;
      return null;
    });
    let checkRuns: readonly CheckRun[] = [];
    let red: readonly WorkflowRun[] = [];
    try {
      checkRuns = await tracked(({ codeHost }) => codeHost.checkRuns(tip), true);
      const added = (runs ?? []).map((run) => ({ run, value: runBucket(run, checkRuns) }));
      red = added.filter(({ value }) => value === 'fail' || value === 'cancel').map(({ run }) => run);
      const values = [
        ...checkRuns.map(bucket),
        ...(await tracked(({ codeHost }) => codeHost.statuses(tip), true)).map(bucket),
        ...added.flatMap(({ value }) => value ?? []),
      ];
      buckets = [...new Set(values)].sort().join(' ');
    } catch (error) {
      return unread('the checks', error);
    }
    if (!runs && (!buckets || buckets === 'skipping')) return unread('the workflow runs', runsError);
    if (buckets === 'pass' || buckets === 'pass skipping') {
      if (!runs) return unread('the workflow runs', runsError);
      if (checkRuns.some((check) => check.app === 'github-actions' && !runs.some((run) => run.suite === check.suite)))
        buckets = 'the workflow run of a check is not listed';
      else if (runs.some((run) => run.status !== 'completed')) buckets = 'the workflow runs are not done';
      else return 0;
      return 1;
    }
    if (!buckets || buckets.includes('pending')) return 1;
    const [first] = red;
    if (first)
      die(
        'checks',
        `PR #${pr} has a workflow run that is not green (${red.map((run) => `${run.name}: ${run.conclusion}`).join(', ')}): ${first.url}`,
      );
    if (buckets === 'skipping') die('blocked', `no check ran on PR #${pr}: each check was skipped: ${url}`);
    if (reruns.length) die('checks', `PR #${pr} has a check that is not green after the re-run (${buckets}): ${url}`);
    return (await rerunPick()) ? 2 : 1;
  };
  const waitGreen = async () => {
    for (let i = 0; i < 60; i++) {
      interrupted();
      const status = await green();
      if (status !== 1 && status !== 'unread') return status;
      await new Promise<void>((resolve, reject) => {
        const done = () => {
          signal.removeEventListener('abort', stop);
          resolve();
        };
        const timer = setTimeout(done, 15_000);
        const stop = () => {
          clearTimeout(timer);
          reject(new HostError('', stopped()));
        };
        signal.addEventListener('abort', stop, { once: true });
        if (signal.aborted) stop();
      });
    }
    return 1;
  };
  console.log(`Waiting up to 15 minutes for the checks of PR #${pr} at ${tip}`);
  let status = await waitGreen();
  if (status === 2) {
    for (const id of reruns) {
      await preflight();
      await checked(
        ({ codeHost }) => codeHost.rerunFailedJobs(id),
        `GitHub refused the re-run of the failed checks of PR #${pr}: ${url}`,
      );
    }
    console.log(`Waiting up to 15 more minutes for the re-run of the failed checks of PR #${pr} at ${tip}`);
    status = await waitGreen();
  }
  if (status !== 0)
    die(
      'blocked',
      `the checks of PR #${pr} did not finish in 15 minutes${reruns.length ? ' after the re-run' : ''} (${buckets || 'no check runs'}): ${url}`,
    );
  const confirm = async () => {
    await preflight();
    const status = await green();
    if (status === 'unread') {
      interrupted();
      die('blocked', `PR #${pr}: ${buckets}: ${url}`);
    }
    if (status !== 0) notGreen();
  };
  return { confirm, flaky };
}
