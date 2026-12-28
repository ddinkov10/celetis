import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { HostError } from '../command/errors.ts';
import { type Config, printable } from '../config/core.ts';
import { type ExitCode, exits } from '../contract/contract.ts';
import { completeEpic } from '../epic/epic.ts';
import { lineOf } from '../resolver/lines.ts';
import { pullHost, services } from '../services/services.ts';
import type { LockOwner } from '../state/locks.ts';
import { laneFolder } from '../state/state.ts';
import type { IssueKey } from '../tracker/key.ts';
import { writeRefreshHint } from '../tracker/refresh-hints.ts';
import { type Issue, TrackerError } from '../tracker/tracker.ts';
import { trunkOf } from '../trunk/trunk.ts';
import { markedBranches } from '../workflow/also.ts';
import { baseRefspec, differsLine, landingBase, missingLine, namedBase, onOrigin } from '../workflow/base.ts';
import { holdApplies, holdOf } from '../workflow/hold.ts';
import { landedCommit, readMarks } from '../workflow/landed.ts';
import { computerLimit, endRemoteLane, type RemoteEnd, sendLane, staysHere } from '../workflow/origin.ts';
import { archivePrototypes } from '../workflow/prototype.ts';
import { branchGlobs, decide, type IssueData, landable, laneOf } from '../workflow/workflow.ts';
import { checkoutOf, prototypeInMain, pullLine, refusedDeletion, removeLane } from '../workflow/worktree.ts';
import { backMerge, runUpdateLanding } from './backmerge/backmerge.ts';
import { finalStop, type Left, leftOf, type Outcome } from './backmerge/left.ts';
import { onOrigin as remoteRef, runBranchLanding } from './branch/branch.ts';
import { checkLessons } from './checkout.ts';
import { described, framed, type Landed, type LandingEnd, type LandingTools } from './frame.ts';
import { carriesRelease, holdGate, patchId } from './hold.ts';
import { openLessonCheck, requireRecord } from './lesson-check.ts';
import { mergeMechanism } from './merge.ts';
import { mergedPull, prMechanism } from './pr.ts';
import { againCommand, type IssueLanding, type Landing, targetLock, targetOf, temporaryNames } from './target.ts';

export type Mechanism = Readonly<{
  check(): Promise<void>;
  land(): Promise<string | null>;
  lateMarks(): readonly string[];
  after(): Promise<void>;
}>;

function endLine(branch: string, end: RemoteEnd): string {
  switch (end.kind) {
    case 'gone':
      return `${branch} and its worktree are gone`;
    case 'parked':
      return `the worktree of ${branch} is gone; origin/${branch} has no own work at ${end.commit} and can be deleted at any time`;
    case 'kept':
      return `warning: origin/${branch} has commits at ${end.tip} that the landing did not see; the branch stays`;
    case 'refused':
      return `warning: ${refusedDeletion(branch)}`;
  }
}

export type LandingContext = LandingTools &
  Readonly<{
    n: IssueKey;
    subject: string;
    laneBase: string;
    trunk: string;
    defaultBranch: string;
    branch: string;
    tip: string;
    base: string;
    checkout: string;
    stale: string;
    marked: boolean;
    preflight(): Promise<IssueData>;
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

export async function runLanding(
  landing: IssueLanding,
  main: string,
  owner: LockOwner,
  signal: AbortSignal,
): Promise<LandingEnd> {
  const n = landing.number;
  const subject = landing.subject;
  return framed(landing.selection, main, signal, async (tools) => {
    const {
      top,
      common,
      config,
      git,
      gitRaw,
      tracked,
      checked,
      die,
      interrupted,
      emitError,
      sameSettings,
      setCleanup,
      setLanded,
      keepLanded,
    } = tools;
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
        const trunk = trunkOf(config, defaultBranch);
        const branch = await git(['branch', '--list', '--format=%(refname:lstrip=2)', ...branchGlobs(n)]);
        if (!branch) {
          const { data } = await tracked(({ tracker }) => tracker.read(n));
          const marks = markedBranches(data.labels);
          const close = data.state === 'closed' ? '' : `, then close #${n}`;
          die(
            'usage',
            marks.length === 0
              ? `no lane branch matches #${n}; nothing to land`
              : `no lane branch matches #${n}; run ${marks.map((mark) => `celetis land --update ${printable(mark)}`).join(', ')}${close}`,
          );
        }
        if (branch.includes('\n'))
          die('blocked', `several branches match #${n}: ${branch.replaceAll('\n', ' ')}; keep one`);
        const found = await landingBase(n, branch, defaultBranch, main, signal);
        if (found.kind === 'refused') return die('prerequisite', found.reason);
        const laneBase = found.branch;
        const shown = printable(laneBase);
        const landed: Landed | null = laneBase === defaultBranch ? { trunk: defaultBranch } : null;
        setLanded(landed);
        const checkout = await checkoutOf(branch, main, signal);
        if (checkout === top) die('blocked', `switch the main checkout off ${branch} first`);
        const prototype = await prototypeInMain(n, top, signal);
        if (prototype) die('blocked', `switch the main checkout off ${prototype} first`);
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
        const read = merged && laneBase !== trunk ? null : await tracked(({ tracker }) => tracker.read(n));
        const marks = read === null ? [] : markedBranches(read.data.labels);
        const landedAt =
          read !== null && (config.landing === 'merge' || marks.length > 0)
            ? await landedCommit({
                branch,
                trunk,
                landing: config.landing,
                cwd: main,
                signal,
                codeHost: services(config, main, signal).codeHost,
              })
            : null;
        const markedIssue = async () =>
          leftOf({
            state: read?.issue.state ?? 'open',
            landed: landedAt,
            laneBase,
            trunk,
            defaultBranch,
            mergeCommits: config.landing === 'pr' ? repo.mergeCommits : null,
            marks: await readMarks(marks, landedAt, main, signal),
          });
        const left: Left | null =
          read === null || (landedAt === null && (marks.length === 0 || read.issue.state === 'closed'))
            ? null
            : await markedIssue();
        const closeIssue = async (text: string) => {
          if ((await tracked(({ tracker }) => tracker.issue(n))).state === 'closed') return;
          const gh = services(config, main, signal).tracker;
          await gh.comment(n, text);
          await gh.edit(n, { state: 'closed', state_reason: 'completed' });
          process.stderr.write(gh.stderr());
        };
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
        const removal = `the change is on ${shown}, but the removal of ${branch} stopped; run celetis --agent <host> land again`;
        const shownTrunk = printable(trunk);
        const again = `run ${againCommand(landing)} again`;
        const openCheck = async () => {
          setCleanup('');
          keepLanded();
          try {
            await openLessonCheck(tools, services(config, main, signal).tracker, trunk, n);
            interrupted();
          } catch (error) {
            console.error(`land: the change of #${n} is on ${shownTrunk}; ${again}`);
            throw error;
          }
          setCleanup(removal);
        };
        const mergeInto = async (target: string, commit: string): Promise<Outcome> => {
          const lock = targetLock({ update: target });
          const stop = (code: ExitCode, text: string): Outcome => {
            const line = `land: the change of #${n} is on ${shownTrunk}; ${text.replace(/^land: /, '')}`;
            console.error(line);
            const repair = join(laneFolder(top), temporaryNames(target, 'repair').folder);
            return {
              branch: target,
              kind: 'stopped',
              code,
              repair: (code === exits.repair || code === exits.checks) && existsSync(repair) ? repair : null,
              line,
            };
          };
          const holder = await owner.take(lock);
          if (holder !== null)
            return stop(
              exits.prerequisite,
              `the lock ${lock} has the owner PID ${holder}; wait until that landing ends, then ${again}`,
            );
          try {
            const end = await backMerge(tools, {
              branch: target,
              trunk,
              defaultBranch,
              landed: commit,
              again,
              stillWanted: async () =>
                markedBranches((await tracked(({ tracker }) => tracker.read(n))).data.labels).includes(target),
            });
            return end.kind === 'done'
              ? { branch: target, kind: 'done', commit: end.commit }
              : { branch: target, kind: 'dropped' };
          } catch (error) {
            interrupted();
            if (!(error instanceof HostError)) throw error;
            return stop(error.code, error.message);
          } finally {
            const cause = await owner.release(lock);
            if (cause !== null) console.log(`land: warning: cannot release the lock ${lock}: ${cause}`);
          }
        };
        const finish = async (
          commit: string,
          outcomes: readonly Outcome[],
          marks: readonly string[],
        ): Promise<LandingEnd> => {
          setCleanup(removal);
          const lines: string[] = [];
          const kept = marks.filter(
            (mark) => !outcomes.some((each) => each.branch === mark && each.kind === 'dropped'),
          );
          if (kept.length > 0)
            await git(
              ['fetch', '-q', 'origin', ...kept.map(baseRefspec)],
              ['blocked', `cannot fetch ${kept.map(printable).join(' ')} from origin`],
            );
          for (const mark of marks)
            lines.push(
              `- ${mark}: ${kept.includes(mark) ? await git(['rev-parse', remoteRef(mark)]) : 'no longer marked'}`,
            );
          await closeIssue(
            [`Landed on ${trunk} in ${commit}.`, ...(lines.length > 0 ? ['', ...lines] : [])].join('\n'),
          );
          await completeParent();
          await openCheck();
          return removeAll();
        };
        const archiveClosed = async () => {
          const stop = AbortSignal.any([signal, AbortSignal.timeout(computerLimit)]);
          const { tracker } = services(config, main, stop);
          const standing = async (key: IssueKey) => {
            try {
              const issue = await tracker.issue(key);
              return issue.pull ? 'none' : issue.state;
            } catch (error) {
              if (error instanceof TrackerError && error.notFound) return 'none';
              throw error;
            }
          };
          await archivePrototypes(
            n,
            {
              standing,
              openPulls: () => pullHost(config, main, stop).pulls({ state: 'open' }),
              log: (line) => console.log(`land: ${line}`),
              warn: (line) => console.log(`land: warning: ${line}`),
            },
            main,
            stop,
          );
        };
        const removeAll = async (): Promise<LandingEnd> => {
          interrupted();
          const end = await endRemoteLane({ branch, base: laneBase }, main, signal);
          interrupted();
          await removeLane(n, branch, checkout, main, signal);
          interrupted();
          console.log(`land: ${endLine(printable(branch), end)}`);
          await writeRefreshHint(main, n);
          if (!tools.cloud) await archiveClosed();
          return { status: exits.done, defect: null, landed };
        };
        const mergeAll = async (
          waiting: readonly string[],
          commit: string,
          marks: readonly string[],
        ): Promise<LandingEnd> => {
          setCleanup('');
          keepLanded();
          const outcomes: Outcome[] = [];
          try {
            for (const target of waiting.toSorted()) outcomes.push(await mergeInto(target, commit));
          } catch (error) {
            console.error(`land: the change of #${n} is on ${shownTrunk}; ${again}`);
            throw error;
          }
          const stop = finalStop(outcomes);
          if (stop !== null) return { status: stop.code, defect: null, landed };
          return finish(commit, outcomes, marks);
        };
        const waitComment = (commit: string, waiting: readonly string[]) =>
          tracked(({ tracker }) =>
            tracker.comment(
              n,
              `Landed on ${trunk} in ${commit}. These branches wait for the change: ${waiting.join(', ')}.`,
            ),
          );
        const resume = async (
          found: Exclude<Left, { kind: 'land' }>,
          commit: string,
          resumed: readonly string[],
          fresh: boolean,
          commented: boolean,
        ): Promise<LandingEnd> => {
          switch (found.kind) {
            case 'refused':
              for (const line of found.lines) console.error(`land: prerequisite: ${line}`);
              return { status: exits.prerequisite, defect: null, landed: fresh ? landed : null };
            case 'closed':
              setCleanup(removal);
              for (const mark of found.update)
                console.log(
                  `land: #${n} is closed, and ${printable(mark)} lacks its change; run celetis land --update ${printable(mark)}`,
                );
              return removeAll();
            case 'close':
              return finish(commit, [], resumed);
            case 'backMerge':
              if (!commented) await waitComment(commit, found.waiting);
              return mergeAll(found.waiting, commit, resumed);
          }
        };
        if (left !== null && left.kind !== 'land') {
          const commented =
            read?.data.history.some(
              (entry) => entry.kind === 'comment' && entry.body.startsWith(`Landed on ${trunk} in ${landedAt}.`),
            ) === true;
          return resume(left, landedAt as string, marks, false, commented);
        }
        if ((tools.cloud || config.pushLanes !== false) && !merged) {
          const push = await sendLane(
            { branch, base: laneBase },
            (stop) => services(config, main, stop).codeHost,
            main,
            { limit: tools.cloud ? null : computerLimit, signal },
          );
          if (push.kind === 'behind')
            die(
              'blocked',
              `${printable(branch)} on origin has the commit ${push.tip}, which this lane lacks; run celetis --agent <host> worktree ${n}, then land again`,
            );
          if (push.kind === 'failed' && !tools.cloud) console.log(`land: warning: ${staysHere(branch)}\n${push.text}`);
          else if (push.kind === 'failed') {
            emitError(push.text);
            die('blocked', `cannot push ${printable(branch)} to origin`);
          }
        }
        const checkName = async (read?: Issue) => {
          const { tracker } = services(config, main, signal);
          const issue = read ?? (await checked((gh) => gh.tracker.issue(n), `cannot read #${n} from ${tracker.name}`));
          const named = await checked(
            (gh) => namedBase(gh.tracker, issue, trunk),
            `cannot read the base of #${n} from ${tracker.name}`,
          );
          if (named.kind === 'refused') return die('prerequisite', named.reason);
          if (named.branch !== laneBase) die('prerequisite', differsLine(n, named.branch, laneBase, branch, checkout));
          if (laneBase !== defaultBranch && !(await onOrigin(laneBase, main, signal)))
            die('prerequisite', missingLine(n, laneBase));
          await requireRecord(tools, tracker, issue, branch);
        };
        const gate =
          read === null || merged
            ? ({ kind: 'free' } as const)
            : await holdGate({
                data: read.data,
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
          const fresh = await sameSettings(defaultBranch);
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
          await sameSettings(defaultBranch);
          return data;
        };
        const context: LandingContext = {
          ...tools,
          n,
          subject,
          laneBase,
          trunk,
          defaultBranch,
          branch,
          tip,
          base,
          checkout,
          stale,
          marked: left !== null,
          preflight,
          closeIssue,
        };
        const mechanism = select(config, context);
        const commit = await mechanism.land();
        const late = left === null && laneBase === trunk ? mechanism.lateMarks() : [];
        if (left !== null || late.length > 0) {
          if (!commit) return die('blocked', `cannot read the commit of #${n} on ${shown}; ${again}`);
          setCleanup(`the change is on ${shown}, but #${n} is open; ${again}`);
          console.log(`land: #${n} is on ${shown}`);
          await mechanism.after();
          if (left !== null) {
            await waitComment(commit, left.waiting);
            return mergeAll(left.waiting, commit, marks);
          }
          keepLanded();
          const found = leftOf({
            state: 'open',
            landed: commit,
            laneBase,
            trunk,
            defaultBranch,
            mergeCommits: repo.mergeCommits,
            marks: await readMarks(late, commit, main, signal),
          });
          if (found.kind === 'land') throw new Error('a landed commit cannot leave the landing before the merge');
          return resume(found, commit, late, true, false);
        }
        setCleanup(removal);
        console.log(`land: #${n} is on ${shown}`);
        await mechanism.after();
        if (laneBase !== trunk) {
          const pull = await pullLine(laneBase, top, signal);
          if (pull !== null) console.log(pull);
        }
        await completeParent();
        if (laneBase === trunk) await openCheck();
        return removeAll();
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
    if ('branch' in landing) return await runBranchLanding(landing, main, signal);
    if ('update' in landing) return await runUpdateLanding(landing, main, signal);
    return await runLanding(landing, main, owner, signal);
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
