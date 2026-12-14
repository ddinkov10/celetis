import { constants } from 'node:os';
import { CodeHostError } from '../code-host/code-host.ts';
import { HostError } from '../command/errors.ts';
import { createOperation, type HostSelection, locateCheckouts } from '../command/operation.ts';
import { type Config, printable } from '../config/core.ts';
import { type ExitClass, type ExitCode, exits, signalExit } from '../contract/contract.ts';
import { completeEpic } from '../epic/epic.ts';
import { hostAdapter, requireCan } from '../host/hosts.ts';
import { LessonError } from '../lesson/record.ts';
import { readLessons } from '../lesson/store.ts';
import { runGit } from '../process/git.ts';
import { lineOf } from '../resolver/lines.ts';
import { type Services, services } from '../services/services.ts';
import { type LockOwner, landLock } from '../state/locks.ts';
import type { IssueKey } from '../tracker/key.ts';
import { writeRefreshHint } from '../tracker/refresh-hints.ts';
import { type Issue, TrackerError } from '../tracker/tracker.ts';
import { baseRefspec, differsLine, landingBase, missingLine, namedBase, onOrigin } from '../workflow/base.ts';
import { holdApplies, holdOf } from '../workflow/hold.ts';
import { branchGlobs, decide, landable, laneOf } from '../workflow/workflow.ts';
import { checkoutOf, deleteRemoteBranches, pullLine, refusedDeletion, removeLane } from '../workflow/worktree.ts';
import { carriesRelease, holdGate, patchId } from './hold.ts';
import { mergeMechanism } from './merge.ts';
import { mergedPull, prMechanism } from './pr.ts';

export type Landing = Readonly<{ number: IssueKey; subject: string; selection: HostSelection; from: string }>;
export const described = (error: unknown) => (error instanceof Error ? error.message : String(error));
export type Landed = Readonly<{ trunk: string }>;
export type LandingEnd = Readonly<{
  status: ExitCode;
  defect: Readonly<{ error: unknown }> | null;
  landed: Landed | null;
}>;

export type Mechanism = Readonly<{ check(): Promise<void>; land(): Promise<void>; after(): Promise<void> }>;
export type LandingContext = Readonly<{
  n: IssueKey;
  subject: string;
  main: string;
  laneBase: string;
  defaultBranch: string;
  branch: string;
  tip: string;
  base: string;
  checkout: string;
  stale: string;
  signal: AbortSignal;
  git(args: string[], refusal?: readonly [ExitClass, string], at?: string): Promise<string>;
  gitRaw(args: string[], at?: string): Promise<{ code: number; stdout: string; stderr: string }>;
  tracked<T>(call: (services: Services) => Promise<T>, quiet?: boolean): Promise<T>;
  checked<T>(call: (services: Services) => Promise<T>, message: string): Promise<T>;
  die(outcome: ExitClass, message: string): never;
  interrupted(): void;
  stopped(): ExitCode;
  emitError(error: unknown): void;
  preflight(): Promise<void>;
  closeIssue(text: string): Promise<void>;
  setCleanup(text: string): void;
}>;
class Classified extends HostError {}
const suiteOf = (config: Config | undefined) => (config?.landing === 'merge' ? config.suite : undefined);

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

export async function runLanding(landing: Landing, main: string, signal: AbortSignal): Promise<LandingEnd> {
  const n = landing.number;
  const subject = landing.subject;
  let branch = '',
    cleanup = '';
  let landed: Landed | null = null;
  const stopped = () =>
    signal.reason instanceof HostError ? signal.reason.code : signalExit(constants.signals.SIGTERM);
  const die = (outcome: ExitClass, message: string): never => {
    throw new Classified(`land: ${outcome}: ${message}`, exits[outcome]);
  };
  const interrupted = () => {
    if (signal.aborted) throw new HostError('', stopped());
  };
  const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));
  const emitError = (error: unknown) => {
    const text = errorText(error);
    if (text) process.stderr.write(text.endsWith('\n') ? text : `${text}\n`);
  };
  try {
    const operation = await createOperation(await locateCheckouts(main), landing.selection, 'main');
    try {
      requireCan(operation.host, { kind: 'landing', command: 'land' }, 'celetis');
    } catch (error) {
      throw new Classified((error as HostError).message, exits.prerequisite);
    }
    const common = operation.checkout.common as string;
    const config = operation.mainConfig as Config;
    await hostAdapter(operation.host).checkHome();
    let started = false;
    return await services(config, main, signal)
      .tracker.synced('land', async (): Promise<LandingEnd> => {
        started = true;
        const gitRaw = async (args: string[], at = main) => {
          interrupted();
          return runGit(args, { cwd: at, signal });
        };
        const git = async (args: string[], refusal?: readonly [ExitClass, string], at = main) => {
          const result = await gitRaw(args, at);
          if (result.code !== 0) {
            if (refusal) {
              emitError(result.stderr);
              die(...refusal);
            }
            throw new HostError(result.stderr.trimEnd(), exits.blocked);
          }
          process.stderr.write(result.stderr);
          return result.stdout.trimEnd();
        };
        const tracked = async <T>(call: (services: Services) => Promise<T>, quiet = false): Promise<T> => {
          interrupted();
          const gh = services(config, main, signal);
          let result: T;
          try {
            result = await call(gh);
          } catch (error) {
            interrupted();
            if (!(error instanceof TrackerError || error instanceof CodeHostError)) throw error;
            if (!quiet && error.stderr === null) process.stderr.write(gh.tracker.stderr());
            throw new HostError(error.text, exits.blocked);
          }
          if (!quiet) process.stderr.write(gh.tracker.stderr());
          return result;
        };
        const checked = async <T>(call: (services: Services) => Promise<T>, message: string): Promise<T> => {
          try {
            return await tracked(call);
          } catch (error) {
            interrupted();
            emitError(error);
            return die('blocked', message);
          }
        };
        const codeHostName = services(config, main, signal).codeHost.name;
        const repo = await checked(
          ({ codeHost }) => codeHost.repository(),
          `cannot read the default branch from ${codeHostName}`,
        );
        const { defaultBranch } = repo;
        branch = await git(['branch', '--list', '--format=%(refname:lstrip=2)', ...branchGlobs(n)]);
        if (!branch) die('usage', `no lane branch matches #${n}; nothing to land`);
        if (branch.includes('\n'))
          die('blocked', `several branches match #${n}: ${branch.replaceAll('\n', ' ')}; keep one`);
        const found = await landingBase(n, branch, defaultBranch, main, signal);
        if (found.kind === 'refused') return die('prerequisite', found.reason);
        const laneBase = found.branch;
        const shown = printable(laneBase);
        if (laneBase === defaultBranch) landed = { trunk: defaultBranch };
        const checkout = await checkoutOf(branch, main, signal);
        if (checkout === main) die('blocked', `switch the main checkout off ${branch} first`);
        if (checkout) {
          if (landing.from === checkout)
            die('usage', `leave ${checkout} first: run celetis --agent <host> land from the main checkout`);
          try {
            await readLessons(checkout, 'active');
          } catch (error) {
            if (!(error instanceof LessonError)) throw error;
            if (error.code === exits.usage)
              die('repair', `the lessons of ${branch} do not validate: ${error.message}; repair them, then land again`);
            die(error.code === exits.prerequisite ? 'prerequisite' : 'blocked', error.message);
          }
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
          const fresh = await createOperation(await locateCheckouts(main), operation.selection, 'main');
          if (fresh.mainConfig?.landing !== config.landing || suiteOf(fresh.mainConfig) !== suiteOf(config))
            die('blocked', 'the landing mechanism changed; invoke landing again');
          if (fresh.checkout.main !== operation.checkout.main || fresh.checkout.common !== common)
            die('blocked', 'the checkout changed; invoke landing again');
          const gh = services(config, main, signal).tracker;
          const read = await gh.read(n).catch(() => null);
          process.stderr.write(gh.stderr());
          interrupted();
          const { issue, data } = read ?? die('blocked', `cannot read #${n} from ${gh.name}`);
          const decision = decide(data);
          if (!landable(decision)) die('prerequisite', `#${n} is not ready to land: ${lineOf(n, decision)}`);
          await checkName(issue);
          const lane = laneOf(data.labels);
          if (lane.kind === 'lane' && holdApplies(data, lane.lane, fresh.mainConfig?.holdLanding === true)) {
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
          const currentPolicy = await createOperation(fresh.checkout, operation.selection, 'main');
          if (
            currentPolicy.mainConfig?.landing !== config.landing ||
            suiteOf(currentPolicy.mainConfig) !== suiteOf(config)
          )
            die('blocked', 'the landing mechanism changed; invoke landing again');
        };
        const context: LandingContext = {
          n,
          subject,
          main,
          laneBase,
          defaultBranch,
          branch,
          tip,
          base,
          checkout,
          stale,
          signal,
          git,
          gitRaw,
          tracked,
          checked,
          die,
          interrupted,
          stopped,
          emitError,
          preflight,
          closeIssue: async (text) => {
            if ((await tracked(({ tracker }) => tracker.issue(n))).state === 'closed') return;
            const gh = services(config, main, signal).tracker;
            await gh.comment(n, text);
            await gh.edit(n, { state: 'closed', state_reason: 'completed' });
            process.stderr.write(gh.stderr());
          },
          setCleanup: (text) => {
            cleanup = text;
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
                `land: warning: cannot read the parent of #${n}: ${error instanceof TrackerError ? error.text : errorText(error)}`,
              );
            return;
          }
          try {
            const result = await completeEpic(config, main, common, parent, undefined, signal);
            if (result.kind === 'pending')
              console.log(`land: parent #${parent} remains open: ${result.reason}; run ${result.nextAction}`);
          } catch (error) {
            console.log(
              `land: warning: cannot complete parent #${parent}; run /celetis:accept-epic #${parent}: ${errorText(error)}`,
            );
          }
        };
        await mechanism.land();
        cleanup = `the change is on ${shown}, but the removal of ${branch} stopped; run celetis --agent <host> land again`;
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
  } catch (error) {
    const defect = error instanceof HostError || signal.aborted ? null : { error };
    if (cleanup) {
      if (!signal.aborted) emitError(error);
      console.error(`land: cleanup: ${cleanup}`);
      return { status: exits.cleanup, defect, landed };
    }
    if (signal.aborted) return { status: stopped(), defect, landed: null };
    if (error instanceof Classified || !(error instanceof HostError)) {
      emitError(error);
      return { status: error instanceof HostError ? error.code : exits.internal, defect, landed: null };
    }
    const outcome: ExitClass = error.code === exits.usage ? 'usage' : 'blocked';
    emitError(`land: ${outcome}: ${error.message}`);
    return { status: exits[outcome], defect, landed: null };
  }
}

export async function lockedLanding(
  landing: Landing,
  main: string,
  owner: LockOwner,
  signal: AbortSignal,
): Promise<LandingEnd> {
  const { number } = landing;
  const name = landLock(number);
  try {
    const holder = await owner.take(name);
    if (holder !== null) {
      console.error(
        `land: prerequisite: the lock ${name} has the owner PID ${holder}; wait until that landing ends, then run celetis --agent <host> land ${number} again`,
      );
      return { status: exits.prerequisite, defect: null, landed: null };
    }
    return await runLanding(landing, main, signal);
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
