import { HostError } from '../command/errors.ts';
import { type Config, printable } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { completeEpic } from '../epic/epic.ts';
import { lineOf } from '../resolver/lines.ts';
import { services } from '../services/services.ts';
import type { LockOwner } from '../state/locks.ts';
import type { IssueKey } from '../tracker/key.ts';
import { writeRefreshHint } from '../tracker/refresh-hints.ts';
import { type Issue, TrackerError } from '../tracker/tracker.ts';
import { baseRefspec, differsLine, landingBase, missingLine, namedBase, onOrigin } from '../workflow/base.ts';
import { holdApplies, holdOf } from '../workflow/hold.ts';
import { branchGlobs, decide, landable, laneOf } from '../workflow/workflow.ts';
import { checkoutOf, deleteRemoteBranches, pullLine, refusedDeletion, removeLane } from '../workflow/worktree.ts';
import { runBranchLanding } from './branch/branch.ts';
import { checkLessons } from './checkout.ts';
import { described, framed, type Landed, type LandingEnd, type LandingTools } from './frame.ts';
import { carriesRelease, holdGate, patchId } from './hold.ts';
import { mergeMechanism } from './merge.ts';
import { mergedPull, prMechanism } from './pr.ts';
import { againCommand, type IssueLanding, type Landing, targetLock, targetOf } from './target.ts';

export type Mechanism = Readonly<{ check(): Promise<void>; land(): Promise<void>; after(): Promise<void> }>;
export type LandingContext = LandingTools &
  Readonly<{
    n: IssueKey;
    subject: string;
    laneBase: string;
    defaultBranch: string;
    branch: string;
    tip: string;
    base: string;
    checkout: string;
    stale: string;
    preflight(): Promise<void>;
    closeIssue(text: string): Promise<void>;
  }>;

function select(config: Config, context: LandingContext): Mechanism {
  switch (config.landing) {
    case 'merge':
      return mergeMechanism(context, config);
    case 'pr':
      return prMechanism(context);
    default: {
      const unknown: never = config;
      return unknown;
    }
  }
}

export async function runLanding(landing: IssueLanding, main: string, signal: AbortSignal): Promise<LandingEnd> {
  const n = landing.number;
  const subject = landing.subject;
  return framed(landing.selection, main, signal, async (tools) => {
    const { common, config, git, gitRaw, tracked, checked, die, interrupted, sameSettings, setCleanup, setLanded } =
      tools;
    let started = false;
    return await services(config, main, signal)
      .tracker.synced('land', async (): Promise<LandingEnd> => {
        started = true;
        const codeHostName = services(config, main, signal).codeHost.name;
        const repo = await checked(
          ({ codeHost }) => codeHost.repository(),
          `cannot read the default branch from ${codeHostName}`,
        );
        const { defaultBranch } = repo;
        const branch = await git(['branch', '--list', '--format=%(refname:lstrip=2)', ...branchGlobs(n)]);
        if (!branch) die('usage', `no lane branch matches #${n}; nothing to land`);
        if (branch.includes('\n'))
          die('blocked', `several branches match #${n}: ${branch.replaceAll('\n', ' ')}; keep one`);
        const found = await landingBase(n, branch, defaultBranch, main, signal);
        if (found.kind === 'refused') return die('prerequisite', found.reason);
        const laneBase = found.branch;
        const shown = printable(laneBase);
        const landed: Landed | null = laneBase === defaultBranch ? { trunk: defaultBranch } : null;
        setLanded(landed);
        const checkout = await checkoutOf(branch, main, signal);
        if (checkout === main) die('blocked', `switch the main checkout off ${branch} first`);
        if (checkout) {
          if (landing.from === checkout)
            die('usage', `leave ${checkout} first: run celetis --agent <host> land from the main checkout`);
          await checkLessons(tools, checkout, branch);
          if (await git(['status', '--porcelain'], undefined, checkout))
            die('usage', `the lane worktree is dirty: ${checkout}; commit first`);
        }
        await git(['fetch', '-q', 'origin', baseRefspec(laneBase)], ['blocked', `cannot fetch ${shown} from origin`]);
        const base = await git(['rev-parse', `origin/${laneBase}`]);
        const merged =
          config.landing === 'pr' &&
          laneBase !== defaultBranch &&
          (await mergedPull({ checked, branch, laneBase, tip: await git(['rev-parse', `refs/heads/${branch}`]) }));
        if (!merged && !(await git(['rev-list', '-n', '1', `origin/${laneBase}..${branch}`])))
          die('usage', `${branch} has no commit that ${shown} lacks; nothing to land`);
        const checkName = async (read?: Issue) => {
          const tracker = services(config, main, signal).tracker.name;
          const issue = read ?? (await checked((gh) => gh.tracker.issue(n), `cannot read #${n} from ${tracker}`));
          const named = await checked(
            (gh) => namedBase(gh.tracker, issue, defaultBranch),
            `cannot read the base of #${n} from ${tracker}`,
          );
          if (named.kind === 'refused') return die('prerequisite', named.reason);
          if (named.branch !== laneBase) die('prerequisite', differsLine(n, named.branch, laneBase, branch, checkout));
          if (laneBase !== defaultBranch && !(await onOrigin(laneBase, main, signal)))
            die('prerequisite', missingLine(n, laneBase));
        };
        const gate = merged
          ? ({ kind: 'free' } as const)
          : await holdGate({
              n,
              subject,
              main,
              laneBase,
              branch,
              checkout,
              base,
              setting: config.holdLanding === true,
              signal,
              git,
              gitRaw,
              tracked,
              die,
              checkName,
            });
        if (gate.kind === 'held') return { status: exits.held, defect: null, landed: null };
        const tip = await git(['rev-parse', `refs/heads/${branch}`]);
        const stale = `merge origin/${shown} into ${branch}, run the verify gate of the project again, then land again`;
        const preflight = async () => {
          const fresh = await sameSettings();
          const gh = services(config, main, signal).tracker;
          const read = await gh.read(n).catch(() => null);
          process.stderr.write(gh.stderr());
          interrupted();
          const { issue, data } = read ?? die('blocked', `cannot read #${n} from ${gh.name}`);
          const decision = decide(data);
          if (!landable(decision)) die('prerequisite', `#${n} is not ready to land: ${lineOf(n, decision)}`);
          await checkName(issue);
          const lane = laneOf(data.labels);
          if (lane.kind === 'lane' && holdApplies(data, lane.lane, fresh.holdLanding === true)) {
            const { latest } = holdOf(data);
            if (
              gate.kind !== 'released' ||
              latest?.kind !== 'released' ||
              latest.patch !== gate.patch ||
              (await patchId(base, tip, main, signal)) !== gate.patch ||
              (await carriesRelease(latest.head, base, tip, main, signal)) !== 'same'
            )
              die('prerequisite', `#${n} has no release for this content; press Land on the board again`);
          }
          if (
            (
              await checked(
                ({ codeHost }) => codeHost.repository(),
                `cannot read the default branch from ${codeHostName}`,
              )
            ).defaultBranch !== defaultBranch
          )
            die('blocked', `the default branch changed from ${printable(defaultBranch)}; invoke landing again`);
          await git(['fetch', '-q', 'origin', baseRefspec(laneBase)], ['blocked', `cannot fetch ${shown} from origin`]);
          if ((await git(['rev-parse', `origin/${laneBase}`])) !== base)
            die('repair', `the head of ${shown} changed; ${stale}`);
          const current = await git(['branch', '--list', '--format=%(refname:lstrip=2)', ...branchGlobs(n)]);
          if (current !== branch || (await git(['rev-parse', `refs/heads/${branch}`])) !== tip)
            die('repair', `the lane branch or its tip changed; ${stale}`);
          if ((await checkoutOf(branch, main, signal)) !== checkout)
            die('repair', `the lane checkout changed; ${stale}`);
          if (checkout && (await git(['status', '--porcelain'], undefined, checkout)))
            die('usage', `the lane worktree is dirty: ${checkout}; commit first`);
          await mechanism.check();
          await sameSettings();
        };
        const context: LandingContext = {
          ...tools,
          n,
          subject,
          laneBase,
          defaultBranch,
          branch,
          tip,
          base,
          checkout,
          stale,
          preflight,
          closeIssue: async (text) => {
            if ((await tracked(({ tracker }) => tracker.issue(n))).state === 'closed') return;
            const gh = services(config, main, signal).tracker;
            await gh.comment(n, text);
            await gh.edit(n, { state: 'closed', state_reason: 'completed' });
            process.stderr.write(gh.stderr());
          },
        };
        const mechanism = select(config, context);
        const completeParent = async () => {
          let parent: IssueKey;
          try {
            interrupted();
            const { tracker } = services(config, main, signal);
            const found = await tracker.parent(n);
            parent = found.key;
            const located = tracker.forms.issueKey(found.url);
            if (located === null) throw new Error(`${found.url}: need a canonical issue URL`);
            const project = config.landing === 'pr' ? tracker.forms.repository(repo.url) : await tracker.project();
            if (located.repository !== project) {
              console.log(
                `land: parent ${found.url} is in another repository; run /celetis:accept-epic #${parent} in that repository's main checkout`,
              );
              return;
            }
          } catch (error) {
            if (!(error instanceof TrackerError && error.notFound))
              console.log(
                `land: warning: cannot read the parent of #${n}: ${error instanceof TrackerError ? error.text : described(error)}`,
              );
            return;
          }
          try {
            const result = await completeEpic(config, main, common, parent, undefined, signal);
            if (result.kind === 'pending')
              console.log(`land: parent #${parent} remains open: ${result.reason}; run ${result.nextAction}`);
          } catch (error) {
            console.log(
              `land: warning: cannot complete parent #${parent}; run /celetis:accept-epic #${parent}: ${described(error)}`,
            );
          }
        };
        await mechanism.land();
        setCleanup(
          `the change is on ${shown}, but the removal of ${branch} stopped; run celetis --agent <host> land again`,
        );
        console.log(`land: #${n} is on ${shown}`);
        await mechanism.after();
        if (laneBase !== defaultBranch) {
          const pull = await pullLine(laneBase, main, signal);
          if (pull !== null) console.log(pull);
        }
        await completeParent();
        interrupted();
        const refused = await deleteRemoteBranches([branch], main, signal);
        interrupted();
        await removeLane(n, branch, checkout, main, signal);
        interrupted();
        for (const name of refused) console.log(`land: warning: ${refusedDeletion(name)}`);
        if (refused.length === 0) console.log(`land: ${branch} and its worktree are gone`);
        await writeRefreshHint(main, n);
        return { status: exits.done, defect: null, landed };
      })
      .catch((error: unknown) => {
        if (!started && error instanceof HostError) die('prerequisite', error.message);
        throw error;
      });
  });
}

export async function lockedLanding(
  landing: Landing,
  main: string,
  owner: LockOwner,
  signal: AbortSignal,
): Promise<LandingEnd> {
  const name = targetLock(targetOf(landing));
  try {
    const holder = await owner.take(name);
    if (holder !== null) {
      console.error(
        `land: prerequisite: the lock ${name} has the owner PID ${holder}; wait until that landing ends, then run ${againCommand(landing)} again`,
      );
      return { status: exits.prerequisite, defect: null, landed: null };
    }
    return 'branch' in landing
      ? await runBranchLanding(landing, main, signal)
      : await runLanding(landing, main, signal);
  } catch (error) {
    if (!(error instanceof HostError)) {
      console.error(described(error));
      return { status: exits.internal, defect: { error }, landed: null };
    }
    console.error(`land: blocked: ${error.message}`);
    return { status: exits.blocked, defect: null, landed: null };
  } finally {
    const cause = (await owner.release(name)) === null ? null : await owner.release(name);
    if (cause !== null)
      console.log(
        `land: warning: cannot release the lock ${name}: ${cause}; restart the daemon: celetis daemon stop, then celetis daemon start`,
      );
  }
}
