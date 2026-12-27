import { stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { type CodeHost, CodeHostError, type Pull } from './lib/code-host/code-host.ts';
import { HostError } from './lib/command/errors.ts';
import { commandInput, createOperation, locateCheckouts } from './lib/command/operation.ts';
import { type Config, printable } from './lib/config/core.ts';
import { type ExitCode, exits, usage, worktreePathLine } from './lib/contract/contract.ts';
import { hostAdapter } from './lib/host/hosts.ts';
import { runGit } from './lib/process/git.ts';
import { RecoveryError, validateRecovery } from './lib/run/quota-recovery.ts';
import { services } from './lib/services/services.ts';
import { installRecorder, markDefect } from './lib/state/events.ts';
import { laneFolder } from './lib/state/state.ts';
import { plane } from './lib/tracker/grammar.ts';
import { type IssueKey, parseHandle } from './lib/tracker/key.ts';
import { type Issue, TrackerError } from './lib/tracker/tracker.ts';
import { laneStart, trunkOf } from './lib/trunk/trunk.ts';
import { markedBranches } from './lib/workflow/also.ts';
import {
  baseRefspec,
  differsLine,
  missingLine,
  moving,
  namedBase,
  onOrigin,
  readBase,
  verdictOf,
  writeBase,
} from './lib/workflow/base.ts';
import { landedCommit, readMarks } from './lib/workflow/landed.ts';
import { compareLane, fetchBranches, type LaneTip, laneTips, ownWork } from './lib/workflow/origin.ts';
import { branchGlobs, branchPattern, laneBranch, laneOf, prototypeGlob } from './lib/workflow/workflow.ts';
import {
  checkoutOf,
  forwardLane,
  markerOf,
  moveLane,
  printableLines,
  prototypeInMain,
  removeCheckout,
  removeLane,
  runSetup,
  updateLane,
} from './lib/workflow/worktree.ts';

const recoveryLine =
  'the quota recovery keeps the dirty lane; trunk integration waits until the lane is clean. Inspect the existing changes and the issue before you edit.';

async function fromGitHub<T>(call: Promise<T>, message: string): Promise<T> {
  return call.catch((error: unknown) => {
    if (!(error instanceof TrackerError || error instanceof CodeHostError)) throw error;
    throw new HostError(
      [(error.stderr ?? error.text).trimEnd(), printable(message)].filter(Boolean).join('\n'),
      exits.blocked,
    );
  });
}

async function landedOnTrunk(
  config: Config,
  codeHost: CodeHost,
  issue: Issue,
  branch: string,
  trunk: string,
  cwd: string,
): Promise<string | null> {
  if (issue.state === 'closed' || markedBranches(issue.labels).length === 0) return null;
  return landedCommit({ branch, trunk, landing: config.landing, cwd, codeHost });
}

async function recovered(main: string, n: IssueKey, path: string): Promise<boolean> {
  const key = process.env.CELETIS_RECOVERY;
  if (!key) return false;
  const permit = await validateRecovery(main, n, key).catch((error: unknown) => {
    if (error instanceof RecoveryError) {
      console.error(`worktree: ${error.message}; the normal entry applies`);
      return null;
    }
    throw error;
  });
  return permit?.lane === path;
}

async function joinOrigin(
  lane: Readonly<{ n: IssueKey; branch: string; base: string; checkout: string }>,
  codeHost: CodeHost,
  cloud: boolean,
  cwd: string,
): Promise<void> {
  const { n, branch, checkout } = lane;
  const local = await runGit(['rev-parse', `refs/heads/${branch}`], { cwd });
  if (local.code !== 0) throw new HostError(local.stderr.trimEnd(), exits.blocked);
  const from = local.stdout.trimEnd();
  const found = await fromGitHub(
    compareLane(lane, codeHost, cwd),
    `cannot list the PRs of ${branch} on ${codeHost.name}`,
  );
  if (found.kind === 'current') return;
  if (found.kind === 'ahead') {
    await forwardLane({ branch, checkout, from, to: found.tip }, cwd);
    console.error(printable(`worktree: #${n}: ${branch} moves forward to ${found.tip} of origin`));
    return;
  }
  const line = `${branch} is at ${from}, and origin has it at ${found.tip} with work that the lane lacks`;
  if (!cloud) {
    console.error(printable(`worktree: #${n}: warning: ${line}`));
    return;
  }
  throw new HostError(
    printable(
      `${line}; in ${checkout || `a worktree of ${branch}`}, run git merge -m 'Merge the lane of origin (#${n})' ${found.tip}`,
    ),
    exits.prerequisite,
  );
}

async function execute(argv: string[], explicit: string | undefined): Promise<ExitCode> {
  const remove = argv[0] === '--remove';
  const args = remove ? argv.slice(1) : argv;
  const n = args.length === 1 ? parseHandle(args[0] as string) : null;
  if (n === null) throw new HostError(usage('worktree'), exits.usage);
  const cwd = process.cwd();
  const operation = await createOperation(
    await locateCheckouts(cwd),
    { explicit, environment: process.env.CELETIS_AGENT },
    'main',
  );
  const main = operation.checkout.main as string;
  const top = operation.checkout.mainTop as string;
  const adapter = hostAdapter(operation.host);
  await adapter.checkHome();
  const git = async (args: string[], output = false) => {
    const result = await runGit(args, { cwd });
    if (result.code !== 0) throw new HostError(result.stderr.trimEnd(), exits.blocked);
    if (output) process.stderr.write(result.stdout + result.stderr);
    return result.stdout.trimEnd();
  };
  const { tracker, codeHost } = services(operation.mainConfig as Config, cwd);
  await tracker.pull('worktree');
  process.stderr.write(tracker.stderr());
  await git(['worktree', 'prune']);
  let branch = await git(['branch', '--list', '--format=%(refname:lstrip=2)', ...branchGlobs(n)]);
  if (branch.includes('\n'))
    throw new HostError(`several branches match #${n}: ${branch.replaceAll('\n', ' ')}; keep one`, exits.prerequisite);
  let fromPr: Pull | null = null;
  let issue: Issue | null = null;
  let tips: readonly LaneTip[] = [];
  const readIssue = () => fromGitHub(tracker.issue(n), `cannot read #${n} on ${tracker.name}`);
  if (!branch) {
    if (remove) return exits.done;
    const pulls = await fromGitHub(codeHost.pulls({ state: 'open' }), `cannot list the open PRs on ${codeHost.name}`);
    const matches = pulls.filter((pull) => branchPattern(n).test(pull.head.ref));
    if (matches.length > 1)
      throw new HostError(
        `several open PRs match #${n}: ${matches.map((pull) => pull.head.ref).join(' ')}`,
        exits.prerequisite,
      );
    fromPr = matches[0] ?? null;
    if (fromPr) branch = fromPr.head.ref;
    else {
      issue = await readIssue();
      const found = laneOf(issue.labels);
      if (found.kind === 'epic')
        throw new HostError(`#${n} is an epic: an epic has no branch; run each child's own lane`, exits.prerequisite);
      if (found.kind === 'none')
        throw new HostError(`#${n} has no lane label; run /celetis:triage #${n} first`, exits.prerequisite);
      if (found.kind === 'several')
        throw new HostError(`#${n} has several lane labels (${found.labels.join(' ')}); keep one`, exits.prerequisite);
      let slug = (issue.title.split('\n')[0] as string)
        .replace(/[A-Z]/g, (letter) => letter.toLowerCase())
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      if (slug.length > 30) {
        slug = slug.slice(0, 31);
        slug = slug.includes('-') ? slug.slice(0, slug.lastIndexOf('-')) : slug.slice(0, 30);
      }
      branch = laneBranch(found.lane, n, slug || 'issue');
      tips = await laneTips(n, cwd);
    }
  }
  const current = await checkoutOf(branch, cwd);
  const pathOf = (lane: string) => join(laneFolder(top), lane.slice(lane.indexOf('/') + 1));
  let path = current || pathOf(branch);
  const hasBranch = (await runGit(['show-ref', '--verify', '--quiet', `refs/heads/${branch}`], { cwd })).code === 0;
  if (current === top) throw new HostError(`switch the main checkout off ${branch} first`, exits.prerequisite);
  if (remove) {
    const prototype = await prototypeInMain(n, top);
    if (prototype) throw new HostError(`switch the main checkout off ${prototype} first`, exits.prerequisite);
    issue = await readIssue();
    const marks = markedBranches(issue.labels);
    if (issue.state === 'open' && marks.length > 0) {
      const trunk = trunkOf(
        operation.mainConfig,
        (await fromGitHub(codeHost.repository(), `cannot read the default branch from ${codeHost.name}`)).defaultBranch,
      );
      const landedAt = await landedOnTrunk(operation.mainConfig as Config, codeHost, issue, branch, trunk, main);
      const lacking =
        landedAt === null ? [] : (await readMarks(marks, landedAt, main)).filter((mark) => !mark.hasChange);
      if (lacking.length > 0)
        throw new HostError(
          printable(
            `#${n} is on ${trunk} but ${lacking.map((mark) => mark.branch).join(' ')} lacks the change; run celetis land ${n}, or remove its mark, before you remove the lane`,
          ),
          exits.prerequisite,
        );
    }
    const pulls = await fromGitHub(
      codeHost.pulls({ head: branch, state: 'all' }),
      `cannot list the PRs of ${branch} on ${codeHost.name}`,
    );
    const tip = await git(['rev-parse', `refs/heads/${branch}`]);
    if (pulls.some((pull) => !pull.mergedAt && pull.state === 'open'))
      throw new HostError(`the PR for ${branch} is OPEN; remove its worktree only after the merge`, exits.prerequisite);
    const merged = pulls.filter((pull) => pull.mergedAt).map((pull) => pull.head.sha);
    if (merged.length) {
      if (!merged.includes(tip))
        throw new HostError(
          `local ${branch} is at ${tip}, its merged PR at ${merged.join('\n')}: the local branch has commits the merged PR does not contain`,
          exits.prerequisite,
        );
    } else {
      if (issue.state !== 'closed' && laneOf(issue.labels).kind !== 'epic')
        throw new HostError(
          `#${n} is open and ${branch} has no merged PR; remove its worktree after the merge, or after the issue closes`,
          exits.prerequisite,
        );
      if (
        await git([
          'rev-list',
          '-n',
          '1',
          `refs/heads/${branch}`,
          '--not',
          `--exclude=origin/${prototypeGlob(n)}`,
          '--remotes=origin',
        ])
      )
        throw new HostError(
          `${branch} has commits that no origin branch contains; run git push origin ${branch}, then remove its worktree`,
          exits.prerequisite,
        );
    }
    if (current && resolve(await git(['rev-parse', '--show-toplevel'])) === current)
      throw new HostError(`leave ${current} before removing it`, exits.prerequisite);
    await removeLane(n, branch, current, cwd);
    return exits.done;
  }
  issue ??= await readIssue();
  const defaultBranch = (
    await fromGitHub(codeHost.repository(), `cannot read the default branch from ${codeHost.name}`)
  ).defaultBranch;
  const trunk = trunkOf(operation.mainConfig, defaultBranch);
  const named = await fromGitHub(namedBase(tracker, issue, trunk), `cannot read #${issue.parent} on ${tracker.name}`);
  if (named.kind === 'refused') throw new HostError(named.reason, exits.prerequisite);
  const recovery = await recovered(main, n, path);
  const available = recovery || named.branch === defaultBranch || (await onOrigin(named.branch, cwd));
  let adopted: LaneTip | null = null;
  if (tips.length > 0 && available) {
    await fetchBranches([...tips.map((lane) => lane.branch), named.branch], cwd);
    const lanes: LaneTip[] = [];
    for (const lane of tips) {
      const own = ownWork({ ...lane, base: named.branch }, codeHost, cwd);
      if (await fromGitHub(own, `cannot list the PRs of ${lane.branch} on ${codeHost.name}`)) lanes.push(lane);
    }
    if (lanes.length > 1)
      throw new HostError(
        printable(`several branches of origin match #${n}: ${lanes.map((lane) => lane.branch).join(' ')}; keep one`),
        exits.prerequisite,
      );
    adopted = lanes[0] ?? null;
    if (adopted) {
      branch = adopted.branch;
      path = pathOf(branch);
    }
  }
  const root = join(path, operation.checkout.folder as string);
  if (hasBranch && available && !recovery)
    await joinOrigin(
      { n, branch, base: named.branch, checkout: current },
      codeHost,
      adapter.cloudSession(process.env),
      cwd,
    );
  if (fromPr) await git(['fetch', '-q', 'origin', baseRefspec(branch)], true);
  const lane = fromPr ? fromPr.base.ref : hasBranch ? ((await readBase(branch, cwd)) ?? defaultBranch) : null;
  const ownCommits = async () => {
    if (lane === null || lane === named.branch) return false;
    const upstream = `refs/remotes/origin/${lane}`;
    if (lane !== moving && (await runGit(['show-ref', '--verify', '--quiet', upstream], { cwd })).code !== 0)
      return true;
    const tip = fromPr ? `refs/remotes/origin/${branch}` : `refs/heads/${branch}`;
    const without = lane === moving ? [`--exclude=origin/${branch}`, '--remotes=origin'] : [upstream];
    return (await git(['rev-list', '-n', '1', tip, '--not', ...without])) !== '';
  };
  const verdict = recovery
    ? 'same'
    : verdictOf({
        named: named.branch,
        lane,
        onOrigin: available,
        ownCommits: await ownCommits(),
      });
  if (verdict === 'missing') throw new HostError(missingLine(n, named.branch), exits.prerequisite);
  if (verdict === 'differs')
    throw new HostError(differsLine(n, named.branch, lane as string, branch, current), exits.prerequisite);
  const base = recovery && lane !== null && lane !== moving ? lane : named.branch;
  if (base !== defaultBranch) console.error(printable(`worktree: #${n}: the base is ${base}`));
  await git(['fetch', '-q', 'origin', baseRefspec(base)], true);
  const landedAt = hasBranch
    ? await landedOnTrunk(operation.mainConfig as Config, codeHost, issue, branch, trunk, main)
    : null;
  let start = false;
  if (hasBranch) {
    if (!current) await git(['worktree', 'add', '-q', path, branch], true);
  } else if (fromPr) {
    await writeBase(branch, fromPr.base.ref, cwd);
    // A single-branch clone maps no ref of the lane branch, and `--track` needs the mapping.
    const mapped = ['-c', `remote.origin.fetch=${baseRefspec(branch)}`];
    await git([...mapped, 'worktree', 'add', '-q', '--track', '-b', branch, path, `origin/${branch}`], true);
  } else if (adopted) {
    await writeBase(branch, base, cwd);
    await git(['worktree', 'add', '-q', '--no-track', '-b', branch, path, adopted.tip], true);
    console.error(printable(`worktree: #${n}: ${branch} continues from origin at ${adopted.tip}`));
  } else {
    const field = operation.mainConfig?.trunk ?? null;
    if (base !== trunk) {
      const fetched = await runGit(['fetch', '-q', 'origin', baseRefspec(trunk)], { cwd });
      if (fetched.code !== 0 && field !== null) throw new HostError(missingLine(n, trunk), exits.prerequisite);
      if (fetched.code !== 0) throw new HostError(fetched.stderr.trimEnd(), exits.blocked);
    }
    const wired =
      (await runGit(['cat-file', '-e', `refs/remotes/origin/${trunk}:./.celetis.yaml`], { cwd: main })).code === 0;
    const checkout = (await runGit(['branch', '--show-current'], { cwd: main })).stdout.trim();
    const started = laneStart({ field, trunk, checkout, wired });
    if (started.kind === 'refused') throw new HostError(printable(started.line), exits.prerequisite);
    start = tracker.name === plane.tracker && tips.length === 0;
    await writeBase(branch, base, cwd);
    await git(['worktree', 'add', '--no-track', '-b', branch, path, `origin/${base}`], true);
  }
  const discard = async () => {
    if (current) return;
    await removeCheckout(path, main, true).catch((failure: Error) => console.error(failure.message));
    if (!hasBranch) {
      const result = await runGit(['branch', '-D', branch], { cwd: main });
      process.stderr.write(printableLines(result.stdout + result.stderr));
    }
  };
  try {
    if (recovery) console.error(`worktree: #${n}: ${recoveryLine}`);
    else if (landedAt !== null)
      console.error(
        printable(
          `worktree: #${n}: the change is on ${trunk} in ${landedAt}; only the back-merge of the marked branches is left`,
        ),
      );
    else await (verdict === 'move' ? moveLane : updateLane)(path, branch, base, n);
  } catch (error) {
    if (error instanceof HostError && error.code === exits.repair) process.stdout.write(`${worktreePathLine(root)}\n`);
    else await discard();
    throw error;
  }
  let setupRan = false;
  let validatingConfig = false;
  try {
    const checkout = await locateCheckouts(root);
    validatingConfig = true;
    const target = await createOperation(checkout, operation.selection, 'active');
    validatingConfig = false;
    const config = target.activeConfig as Config;
    if (!(await stat(await markerOf(path)).catch(() => null))?.isFile()) {
      setupRan = (config.worktreeSetup ?? '') !== '';
      const status = await runSetup(root, config, main);
      if (status !== 0) throw new HostError('.celetis.yaml worktreeSetup', exits.blocked);
    }
  } catch (error) {
    let detail = '.celetis.yaml worktreeSetup';
    if (error instanceof Error && error.message !== '.celetis.yaml worktreeSetup') {
      console.error(error.message);
      if (validatingConfig && error instanceof HostError && error.code === exits.usage) detail = '.celetis.yaml';
    }
    await discard();
    throw new HostError(`worktree setup failed: ${detail}`, error instanceof HostError ? error.code : exits.internal);
  }
  if (start) {
    const cause = await tracker.start(n).then(
      () => null,
      (error: unknown) => (error instanceof Error ? error.message : String(error)),
    );
    if (cause !== null)
      console.error(
        `worktree: #${n}: cannot move the item to a started state in Plane: ${cause.trim()}; move it there by hand`,
      );
  }
  process.stdout.write(`${setupRan ? '\n' : ''}${worktreePathLine(root)}\n`);
  return exits.done;
}

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    const { args, explicit } = commandInput(argv);
    return await execute(args, explicit);
  } catch (error) {
    markDefect(error);
    console.error(error instanceof Error ? error.message : String(error));
    return error instanceof HostError ? error.code : exits.internal;
  }
}

if (import.meta.main) {
  installRecorder('worktree');
  process.exitCode = await main(process.argv.slice(2));
}
