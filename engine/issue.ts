import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { entryOf } from './lib/channel/channel.ts';
import { HostError } from './lib/command/errors.ts';
import { commandInput, createOperation, locateCheckouts } from './lib/command/operation.ts';
import type { Config, Host } from './lib/config/core.ts';
import { printable } from './lib/config/core.ts';
import {
  deferredMarker,
  type ExitClass,
  type ExitCode,
  exits,
  headings,
  type IssueAct,
  type IssueStateKey,
  issueActs,
  issueStateKeys,
  type Label,
  marker,
  usageText,
} from './lib/contract/contract.ts';
import { parseEpicAcceptance, parseEpicSubmission } from './lib/epic/acceptance.ts';
import { completeEpic, readEpic, withEpicLock, writeEpicDefinition } from './lib/epic/epic.ts';
import type { EpicSubmission } from './lib/epic/schemas.ts';
import { type Capture, captureLine, capturePath, isImage, storeCaptures } from './lib/github/captures.ts';
import { hostAdapter } from './lib/host/hosts.ts';
import { attachment } from './lib/local/local.ts';
import { runGit } from './lib/process/git.ts';
import { lineOf } from './lib/resolver/lines.ts';
import { services } from './lib/services/services.ts';
import {
  clashRefusal,
  ensureLabels,
  ghSteps,
  ignoresLabelCase,
  sameLabel,
  withEarlyLabels,
} from './lib/setup/labels.ts';
import { installRecorder, markDefect } from './lib/state/events.ts';
import { github, plane } from './lib/tracker/grammar.ts';
import { type IssueKey, parseHandle } from './lib/tracker/key.ts';
import { priorityOf } from './lib/tracker/priority.ts';
import { writeRefreshHint } from './lib/tracker/refresh-hints.ts';
import { type Edit, type LeftSteps, type Tracker, TrackerError } from './lib/tracker/tracker.ts';
import { type AlsoLabel, alsoLabel, markedBranches } from './lib/workflow/also.ts';
import { type BaseLabel, baseLabel, branchOfLabel, moving, readBase, validBranch } from './lib/workflow/base.ts';
import { chosenDomains, type DomainLabel, domainChange, domainNames } from './lib/workflow/domain.ts';
import { decidable, effortMarker, isLevel, isModel } from './lib/workflow/effort.ts';
import { holdApplies, holdOf } from './lib/workflow/hold.ts';
import { computerLimit, sendLane, staysHere } from './lib/workflow/origin.ts';
import {
  branchGlobs,
  type Decision,
  decide,
  diagnosed,
  factsOf,
  type IssueData,
  type Lane,
  type LaneOf,
  lands,
  laneOf,
  lanes,
  specified,
} from './lib/workflow/workflow.ts';
import { checkoutOf, printableLines } from './lib/workflow/worktree.ts';

type Context = Readonly<{
  host: Host;
  gh: Tracker;
  data: IssueData;
  found: LaneOf;
  decision: Decision;
  argument: string;
  text: string;
  during: boolean;
  effort: string;
  domains: readonly string[];
}>;
type Writes = Readonly<{
  comment?: string;
  add?: readonly (Label | BaseLabel | AlsoLabel | DomainLabel)[];
  remove?: readonly string[];
}> &
  Edit;
type Write = Readonly<{ send(): Promise<void> } & Partial<LeftSteps>>;
type EngineAct = Exclude<
  IssueAct,
  | 'epic'
  | 'epic-state'
  | 'complete-epic'
  | 'create'
  | 'comment'
  | 'view'
  | 'list'
  | 'link'
  | 'blocked-by'
  | 'priority'
  | 'sync'
>;
type Act = Readonly<{ ready(context: Context): boolean }> &
  (
    | Readonly<{ addsLabel: true; writes(context: Context): Writes }>
    | Readonly<{ addsLabel?: never; writes(context: Context): Omit<Writes, 'add'> & Readonly<{ add?: never }> }>
  );

const open = ({ data }: Context) => data.state === 'open';
const inLane = (context: Context, ...names: Lane[]) =>
  open(context) && context.found.kind === 'lane' && names.includes(context.found.lane);
const landing = ({ decision }: Context) => decision.kind === 'run' && lands(decision.step);
const headed = (heading: string, text: string) => `${heading}\n\n${text}`;
const leavesHold = ({ data, found, argument }: Context, setting: boolean) =>
  ['chore', 'hotfix', 'quick'].includes(argument) &&
  (holdOf(data).active ||
    (found.kind === 'lane' && holdApplies(data, found.lane, setting) && factsOf(data, found.lane).build === 'built'));

const acts: Readonly<Record<EngineAct, Act>> = {
  route: {
    addsLabel: true,
    ready: (context) => open(context) && context.found.kind !== 'epic',
    writes: ({ argument }) => {
      const label = lanes[argument as Lane].label;
      const others = Object.values(lanes).flatMap((lane) => (lane.label === label ? [] : [lane.label]));
      return { add: [label], remove: [...others, 'needs-triage'] };
    },
  },
  base: {
    addsLabel: true,
    ready: open,
    writes: ({ gh, data, argument }) => {
      const label = baseLabel(argument);
      return {
        add: [label],
        remove: data.labels.filter((found) => branchOfLabel(found) !== null && !sameLabel(gh, found, label)),
      };
    },
  },
  also: {
    addsLabel: true,
    ready: (context) => open(context) && context.found.kind !== 'epic',
    writes: ({ data, argument }) => ({
      add: markedBranches(data.labels).includes(argument) ? [] : [alsoLabel(argument)],
    }),
  },
  domain: {
    addsLabel: true,
    ready: open,
    writes: ({ gh, data, domains }) => domainChange(data.labels, domains, ignoresLabelCase(gh)),
  },
  effort: { ready: open, writes: ({ effort, text }) => ({ comment: headed(effort, text.trim()) }) },
  channel: { ready: open, writes: ({ text }) => ({ comment: `Channel: ${text}` }) },
  'needs-info': {
    addsLabel: true,
    ready: open,
    writes: ({ text }) => ({ comment: text, add: ['needs-info'] }),
  },
  wontfix: {
    addsLabel: true,
    ready: open,
    writes: ({ text }) => ({ comment: text, add: ['wontfix'], state: 'closed', state_reason: 'not_planned' }),
  },
  spec: {
    ready: (context) => inLane(context, 'feature'),
    writes: ({ text }) => ({ body: `Spec: ${today()}\n\n${text}` }),
  },
  'root-cause': {
    ready: (context) => inLane(context, 'bug', 'hotfix'),
    writes: ({ text }) => ({ comment: headed(headings.rootCause, text) }),
  },
  plan: {
    addsLabel: true,
    ready: (context) =>
      (inLane(context, 'feature') && specified(context.data)) || (inLane(context, 'bug') && diagnosed(context.data)),
    writes: ({ data, text }) => ({
      comment: headed(headings.plan, text),
      ...(data.labels.includes('ready-for-human') ? { remove: ['ready-for-agent'] } : { add: ['ready-for-agent'] }),
    }),
  },
  built: {
    ready: ({ decision }) => decision.kind === 'run' && decision.step === 'implement' && decision.state === 'planned',
    writes: () => ({ comment: headings.built, remove: ['ready-for-agent'] }),
  },
  'before-landing': {
    addsLabel: true,
    ready: landing,
    writes: ({ text, during }) => ({
      comment: `${headings.beforeLanding}\n${marker(during ? 'during-the-build' : 'general')}\n\n${text}`,
      add: ['ready-for-human'],
      remove: ['ready-for-agent'],
    }),
  },
  'landing-refused': {
    ready: landing,
    writes: ({ text }) => ({ comment: headed(headings.landingRefused, text) }),
  },
  stopped: {
    addsLabel: true,
    ready: open,
    writes: ({ text }) => ({
      comment: headed(headings.stopped, text),
      add: ['ready-for-human'],
      remove: ['ready-for-agent'],
    }),
  },
  'ready-for-human': {
    addsLabel: true,
    ready: open,
    writes: () => ({ add: ['ready-for-human'], remove: ['ready-for-agent'] }),
  },
  defer: {
    addsLabel: true,
    ready: (context) => open(context) && context.found.kind !== 'epic',
    writes: ({ data, text }) =>
      data.labels.includes('deferred')
        ? {}
        : { comment: `${headings.stopped}\n${deferredMarker}\n\n${text}`, add: ['deferred'] },
  },
  undefer: { ready: open, writes: () => ({ remove: ['deferred'] }) },
  assisted: {
    ready: ({ data, found }) =>
      data.state === 'open' &&
      (data.labels.includes('needs-info') ||
        data.labels.includes('ready-for-human') ||
        factsOf(data, found.kind === 'lane' ? found.lane : null).open.length > 0),
    writes: ({ host, text }) => ({
      comment: headed(headings.humanStepsDone, `Reported by the assistance agent (\`${host}\`).\n\n${text}`),
      remove: ['needs-info', 'ready-for-human'],
    }),
  },
  hold: {
    addsLabel: true,
    ready: (context) => inLane(context, 'feature', 'bug'),
    writes: () => ({ add: ['hold-landing'] }),
  },
  state: { ready: () => true, writes: () => ({}) },
};

const lifecycleActs: Readonly<Record<Exclude<keyof typeof headings, 'held' | 'released'>, IssueAct>> = {
  plan: 'plan',
  built: 'built',
  rootCause: 'root-cause',
  beforeLanding: 'before-landing',
  landingRefused: 'landing-refused',
  humanStepsDone: 'assisted',
  stopped: 'stopped',
};
const recorded: readonly (readonly [string, IssueAct])[] = [
  ...Object.entries(lifecycleActs).map(([key, act]) => [headings[key as keyof typeof headings], act] as const),
  ['Effort:', 'effort'],
  ['Channel:', 'channel'],
];
const maxAttachments = 50;
const maxImageBytes = 10 * 1024 * 1024;

function die(outcome: ExitClass, message: string, ...details: string[]): never {
  throw new HostError(
    [`issue: ${outcome}: ${message}`, ...details.map((detail) => detail.trimEnd()).filter(Boolean)].join('\n'),
    exits[outcome],
  );
}

const onPlane = (gh: Tracker) => gh.name === plane.tracker;

function reasons(gh: Tracker, error: unknown): string[] {
  const stderr = gh.stderr();
  const message = error instanceof Error ? error.message : String(error);
  return onPlane(gh) && stderr.split('\n').includes(message) ? [stderr] : [stderr, message];
}

const unclearComment = (n: string, act: string) =>
  `#${n}: the comment write has no readable answer; it can exist, so read the issue before you run ${act} again`;

function today(): string {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

async function synced<T>(gh: Tracker, work: () => Promise<T>): Promise<T> {
  let started = false;
  try {
    return await gh.synced('issue', () => {
      started = true;
      return work();
    });
  } catch (error) {
    if (!started && error instanceof HostError) die('prerequisite', error.message);
    throw error;
  }
}

async function readText(file: string): Promise<string> {
  return readFile(file, 'utf8').catch((error: Error) => die('usage', `cannot read ${file}: ${error.message}`));
}

async function enter(explicit: string | undefined) {
  const operation = await createOperation(
    await locateCheckouts(process.cwd()),
    { explicit, environment: process.env.CELETIS_AGENT },
    'main',
  );
  const main = operation.checkout.main as string;
  const config = operation.mainConfig as Config;
  await hostAdapter(operation.host).checkHome();
  return { operation, main, config };
}

async function pushOwnLane(n: IssueKey, main: string, config: Config, cloud: boolean): Promise<void> {
  let shown = `the lane of #${n}`;
  const warn = (cause: string) => console.error(`issue: warning: ${staysHere(shown)}\n${printableLines(cause)}`);
  const stop = (outcome: ExitClass, cause: string, ending = '', detail = ''): never => {
    if (cloud) die(outcome, `${cause}${ending}`, detail);
    throw new HostError([cause, detail.trimEnd()].filter(Boolean).join('\n'), exits[outcome]);
  };
  const git = async (args: string[], cwd = main) => {
    const result = await runGit(args, { cwd });
    if (result.code !== 0)
      stop('blocked', `#${n}: cannot read the lane`, '; the issue did not change', printableLines(result.stderr));
    return result.stdout.trimEnd();
  };
  const readLane = async () => {
    const branch = await git(['branch', '--list', '--format=%(refname:lstrip=2)', ...branchGlobs(n)]);
    if (!branch) return null;
    shown = printable(branch.replaceAll('\n', ' '));
    if (branch.includes('\n')) stop('prerequisite', `several branches match #${n}: ${shown}; keep one`);
    const base = await readBase(branch, main);
    if (base === moving)
      stop('prerequisite', `the move of ${shown} to its base stopped; run celetis --agent <host> worktree ${n}`);
    const checkout = await checkoutOf(branch, main);
    if (checkout && existsSync(checkout) && (await git(['status', '--porcelain'], checkout)))
      console.error(
        `issue: warning: ${printable(checkout)} has uncommitted changes; they stay ${cloud ? 'in this container' : 'on this computer'}`,
      );
    return { branch, base };
  };
  const lane = await readLane().catch((error: unknown) => {
    if (cloud || !(error instanceof HostError)) throw error;
    warn(error.message);
    return null;
  });
  if (lane === null) return;
  const push = await sendLane(lane, (signal) => services(config, main, signal).codeHost, main, {
    limit: cloud ? null : computerLimit,
  });
  if (push.kind === 'behind')
    die(
      'blocked',
      `${shown} on origin has the commit ${push.tip}, which this lane lacks; nothing was written; run celetis --agent <host> worktree ${n}, then run the act again`,
    );
  if (push.kind === 'safe') return;
  if (cloud) die('blocked', `cannot push ${shown} to origin; nothing was written`, push.text);
  warn(push.text);
}

async function createIssue(argv: string[], explicit: string | undefined): Promise<ExitCode> {
  const [, file = ''] = argv;
  if (argv.length !== 2 || !file) die('usage', usageText('issue'));
  const body = await readText(file);
  const first =
    body
      .replace(/^\uFEFF/, '')
      .replace(/^(?:[ \t]*\r?\n)+/, '')
      .split('\n')[0]
      ?.trimEnd() ?? '';
  const intent = /^# Intent: (.*)$/.exec(first)?.[1]?.trim();
  if (!intent) die('usage', `${file}: the first line must be # Intent: <title>, with a title`);
  const title = `Intent: ${intent}`;
  const { main, config } = await enter(explicit);
  const gh = services(config, main).tracker;
  return synced(gh, async () => {
    await ensureLabels(gh, ['needs-triage']).catch((error: unknown) =>
      die('blocked', 'cannot make the label needs-triage; no issue was written', ...reasons(gh, error)),
    );
    const issue = await gh.createIssue({ title, body, labels: ['needs-triage'] }).catch((error: unknown) => {
      const details = reasons(gh, error);
      if (error instanceof TrackerError && error.refused)
        die('blocked', `${gh.name} refused the create; no issue was written`, ...details);
      die(
        'blocked',
        'the create has no readable answer; the issue can exist, so read the open issues before you create it again',
        ...details,
      );
    });
    console.log(issue.url);
    await writeRefreshHint(main, issue.key);
    if (!issue.labels.includes('needs-triage'))
      die(
        'blocked',
        `${issue.url} exists, but ${gh.name} did not set needs-triage; add the label with ${onPlane(gh) ? 'an account that is a member or an admin of the Plane project' : 'an account that has push access'}, and do not create the issue again`,
        gh.stderr(),
      );
    process.stderr.write(gh.stderr());
    return exits.done;
  });
}

async function readCapture(n: IssueKey, value: string, main: string): Promise<Capture> {
  const { file, alt } = attachment(value);
  const bytes = await readFile(resolve(file)).catch((error: Error) =>
    die('usage', `cannot read ${file}: ${error.message}`),
  );
  const name = basename(file);
  if (isImage(name) && bytes.length > maxImageBytes) die('usage', `${file} is an image of more than 10 MB`);
  return { alt, name, path: await capturePath(n, name, bytes, main), bytes };
}

async function postCaptures(
  gh: Tracker,
  n: IssueKey,
  text: string,
  captures: readonly Capture[],
  main: string,
  post: (body: string) => Promise<string>,
): Promise<string> {
  const repository = await gh
    .project()
    .catch((error: unknown) =>
      die('blocked', `#${n}: cannot read the repository; nothing was written`, ...reasons(gh, error)),
    );
  const commit = await storeCaptures(captures, main).catch((error: unknown) => {
    if (!(error instanceof HostError)) throw error;
    return die('blocked', `#${n}: cannot store the captures; nothing was written on the issue`, error.message);
  });
  const folder = await mkdtemp(join(tmpdir(), 'celetis-comment-'));
  try {
    const body = join(folder, 'body.md');
    const lines = captures.map((capture) => captureLine(repository, commit, capture));
    await writeFile(body, `${text.trimEnd()}\n\n${lines.join('\n')}\n`);
    return await post(body);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

async function commentIssue(argv: string[], explicit: string | undefined): Promise<ExitCode> {
  const [number = '', , file = '', ...pairs] = argv;
  const n = parseHandle(number);
  const attachments: string[] = [];
  for (let index = 0; index < pairs.length; index += 2) {
    const value = pairs[index + 1];
    if (pairs[index] !== '--attach' || !value) die('usage', usageText('issue'));
    attachments.push(value);
  }
  if (n === null || !file || attachments.length > maxAttachments) die('usage', usageText('issue'));
  const text = await readText(file);
  if (!text.trim()) die('usage', `${file} is empty; give the text of the comment`);
  const start = text.replace(/^\uFEFF/, '').trimStart();
  const heading = start.split(/\r?\n/, 1)[0]?.trim();
  if (heading === headings.held || heading === headings.released)
    die('usage', `${file} starts with ${heading}; only the engine writes that record`);
  const owner = recorded.find(([prefix]) => start.startsWith(prefix));
  if (owner)
    die(
      'usage',
      `${file} starts with ${owner[0]}; write that record with celetis --agent <host> issue <n> ${owner[1]}`,
    );
  const { operation, main, config } = await enter(explicit);
  const gh = services(config, main).tracker;
  const stored =
    attachments.length > 0 && gh.name === github.tracker && hostAdapter(operation.host).cloudSession(process.env);
  const captures: Capture[] = [];
  if (stored) for (const value of attachments) captures.push(await readCapture(n, value, main));
  return synced(gh, async () => {
    const issue = await gh.issue(n).catch(() => null);
    if (!issue) die('blocked', `cannot read #${n} from ${gh.name}`, gh.stderr());
    if (issue.pull) die('prerequisite', `#${n} is a pull request; comment takes an issue`);
    const post = (body: string, uploads: readonly string[]) =>
      gh
        .commentIssue(n, body, uploads)
        .catch((error: unknown) =>
          die(
            'blocked',
            error instanceof TrackerError && error.uncertain
              ? unclearComment(n, 'comment')
              : `#${n}: the comment write failed`,
            ...reasons(gh, error),
          ),
        );
    const url = await (stored
      ? postCaptures(gh, n, text, captures, main, (body) => post(body, []))
      : post(file, attachments));
    process.stdout.write(url);
    process.stderr.write(gh.stderr());
    return exits.done;
  });
}

async function syncIssues(argv: string[], explicit: string | undefined): Promise<ExitCode> {
  if (argv.length !== 1) die('usage', usageText('issue'));
  const { main, config } = await enter(explicit);
  const gh = services(config, main).tracker;
  const synced = await gh.sync().catch((error: unknown) => {
    if (error instanceof HostError) die('prerequisite', error.message);
    if (error instanceof TrackerError)
      die('blocked', `the local issues are not in sync with origin: ${error.text}`, gh.stderr());
    throw error;
  });
  if (!synced) die('prerequisite', `the tracker of the project is ${gh.name}; it has no local issues to sync`);
  process.stderr.write(gh.stderr());
  return exits.done;
}

const unreadable = (gh: Tracker, what: string) => () =>
  die('blocked', `cannot read ${what} from ${gh.name}`, gh.stderr());

function listFilter(argv: string[]): { state: 'open' | 'closed'; label?: string } {
  const options = new Map<string, string>();
  for (let index = 1; index < argv.length; index += 2) {
    const [name = '', value] = argv.slice(index, index + 2);
    if (!['--state', '--label'].includes(name) || value === undefined || options.has(name))
      die('usage', usageText('issue'));
    options.set(name, value);
  }
  const state = options.get('--state') ?? 'open';
  const label = options.get('--label');
  // A comma makes the REST filter match several labels.
  if (
    (state !== 'open' && state !== 'closed') ||
    (label !== undefined && (label === '' || label.startsWith('-') || label.includes(',')))
  )
    die('usage', usageText('issue'));
  return label === undefined ? { state } : { state, label };
}

async function listIssues(argv: string[], explicit: string | undefined): Promise<ExitCode> {
  const { state, label } = listFilter(argv);
  const { main, config } = await enter(explicit);
  const gh = services(config, main).tracker;
  const issues = await gh.issues(state, label).catch(unreadable(gh, `the ${state} issues`));
  const listed = issues
    .filter((issue) => !issue.pull)
    .map(({ key, title, url, labels }) => ({ key, title, url, labels }));
  console.log(JSON.stringify(listed, null, 2));
  process.stderr.write(gh.stderr());
  return exits.done;
}

async function viewIssue(argv: string[], explicit: string | undefined): Promise<ExitCode> {
  const [number = '', , flag, heading = ''] = argv;
  const n = parseHandle(number);
  const latest = argv.length === 4;
  if (n === null || !(argv.length === 2 || (latest && flag === '--latest' && heading.startsWith('## '))))
    die('usage', usageText('issue'));
  const { main, config } = await enter(explicit);
  const gh = services(config, main).tracker;
  const issue = await gh.issue(n).catch(unreadable(gh, `#${n}`));
  if (issue.pull) die('prerequisite', `#${n} is a pull request; view takes an issue`);
  const [history, children] = await Promise.all([gh.history(n), latest ? [] : gh.children(n)]).catch(
    unreadable(gh, `#${n}`),
  );
  if (latest) {
    const body = history
      .flatMap((entry) =>
        entry.kind === 'comment' && entry.body.split('\n')[0]?.trimEnd() === heading ? [entry.body] : [],
      )
      .at(-1);
    if (body === undefined) {
      process.stderr.write(gh.stderr());
      throw new HostError(`issue: #${n} has no comment whose first line is ${heading}`, exits.prerequisite);
    }
    process.stdout.write(body);
  } else {
    const { key, title, url, state, labels, body, parent, priority } = issue;
    console.log(JSON.stringify({ key, title, url, state, labels, body, parent, priority, children, history }, null, 2));
  }
  process.stderr.write(gh.stderr());
  return exits.done;
}

async function linkIssue(argv: string[], explicit: string | undefined): Promise<ExitCode> {
  const [number = '', , handle = ''] = argv;
  const epic = parseHandle(number);
  const child = parseHandle(handle);
  if (epic === null || child === null || argv.length !== 3) die('usage', usageText('issue'));
  if (epic === child) die('prerequisite', `#${epic} cannot be a sub-issue of itself`);
  const { operation, main, config } = await enter(explicit);
  const common = operation.checkout.common ?? die('usage', 'run the command inside a Git checkout');
  await synced(services(config, main).tracker, () =>
    withEpicLock(common, epic, undefined, async (signal) => {
      const gh = services(config, main, signal).tracker;
      const parent = await gh.issue(epic).catch(unreadable(gh, `#${epic}`));
      const sub = await gh.issue(child).catch(unreadable(gh, `#${child}`));
      for (const issue of [parent, sub]) {
        if (issue.pull) die('prerequisite', `#${issue.key} is a pull request; link takes an issue`);
        if (issue.state !== 'open') die('prerequisite', `#${issue.key} is closed; link takes open issues`);
      }
      if (sub.parent === epic) {
        process.stderr.write(gh.stderr());
        return;
      }
      if (sub.parent !== null) die('prerequisite', `#${child} is a sub-issue of #${sub.parent}`);
      await gh.link(epic, child).catch((error: unknown) => {
        const details = reasons(gh, error);
        if (error instanceof TrackerError && error.refused)
          die('blocked', `${gh.name} refused the link; nothing changed`, ...details);
        die(
          'blocked',
          `the link of #${child} to #${epic} has no readable answer; the link can exist, so run issue ${epic} link ${child} again (it writes nothing when the link exists) or read issue ${child} view before another write`,
          ...details,
        );
      });
      process.stderr.write(gh.stderr());
    }),
  );
  return exits.done;
}

async function blockedByIssue(argv: string[], explicit: string | undefined): Promise<ExitCode> {
  const [number = '', , handle = '', flag] = argv;
  const n = parseHandle(number);
  const blocker = parseHandle(handle);
  const remove = flag === '--remove';
  if (n === null || blocker === null || argv.length !== (flag === undefined ? 3 : 4) || (flag !== undefined && !remove))
    die('usage', usageText('issue'));
  if (n === blocker) die('prerequisite', `#${n} cannot be blocked by itself`);
  const { operation, main, config } = await enter(explicit);
  const common = operation.checkout.common ?? die('usage', 'run the command inside a Git checkout');
  await synced(services(config, main).tracker, () =>
    withEpicLock(common, n, undefined, async (signal) => {
      const gh = services(config, main, signal).tracker;
      const checked = remove ? [n] : [n, blocker];
      for (const key of checked) {
        const issue = await gh.issue(key).catch(unreadable(gh, `#${key}`));
        if (issue.pull) die('prerequisite', `#${key} is a pull request; blocked-by takes an issue`);
      }
      await (remove ? gh.removeBlocker(n, blocker) : gh.addBlocker(n, blocker)).catch((error: unknown) => {
        if (onPlane(gh) && error instanceof HostError) die('prerequisite', error.message);
        const details = reasons(gh, error);
        if (error instanceof TrackerError && error.refused)
          die('blocked', `${gh.name} refused the relation; nothing changed`, ...details);
        die(
          'blocked',
          `the blocked-by relation of #${n} and #${blocker} has no readable answer; the relation can exist, so run issue ${n} blocked-by ${blocker}${remove ? ' --remove' : ''} again (it writes nothing when the relation matches) or read issue ${n} view before another write`,
          ...details,
        );
      });
      process.stderr.write(gh.stderr());
    }),
  );
  return exits.done;
}

async function prioritizeIssue(argv: string[], explicit: string | undefined): Promise<ExitCode> {
  const [number = '', , choice = ''] = argv;
  const n = parseHandle(number);
  const level = priorityOf(choice);
  if (n === null || (level === null && choice !== 'none') || argv.length !== 3) die('usage', usageText('issue'));
  const { main, config } = await enter(explicit);
  const gh = services(config, main).tracker;
  await synced(gh, async () => {
    const issue = await gh.issue(n).catch(unreadable(gh, `#${n}`));
    if (issue.pull) die('prerequisite', `#${n} is a pull request; priority takes an issue`);
    if (issue.state !== 'open') die('prerequisite', `#${n} is closed; priority takes an open issue`);
    if (issue.priority === level) return;
    const missing = await gh.setPriority(n, level).catch((error: unknown) => {
      const details = reasons(gh, error);
      if (error instanceof TrackerError && error.refused)
        die('blocked', `${gh.name} refused the priority; nothing changed`, ...details);
      die(
        'blocked',
        `the priority of #${n} has no readable answer; the priority can be set, so run issue ${n} priority ${choice} again (it writes nothing when the priority matches)`,
        ...details,
      );
    });
    if (missing === 'field')
      die(
        'prerequisite',
        'the repository shows no issue field Priority; run /celetis:setup in the main checkout to create it',
      );
    if (missing === 'option')
      die(
        'prerequisite',
        `the issue field Priority has no option ${choice.charAt(0).toUpperCase()}${choice.slice(1)}; add it in the GitHub settings (/celetis:setup names each missing option)`,
      );
  });
  process.stderr.write(gh.stderr());
  return exits.done;
}

async function execute(argv: string[], explicit: string | undefined): Promise<ExitCode> {
  if (argv[0] === 'create') return createIssue(argv, explicit);
  if (argv[0] === 'sync') return syncIssues(argv, explicit);
  if (argv[0] === 'list') return listIssues(argv, explicit);
  if (argv[1] === 'comment') return commentIssue(argv, explicit);
  if (argv[1] === 'view') return viewIssue(argv, explicit);
  if (argv[1] === 'link') return linkIssue(argv, explicit);
  if (argv[1] === 'blocked-by') return blockedByIssue(argv, explicit);
  if (argv[1] === 'priority') return prioritizeIssue(argv, explicit);
  const [number = '', name = '', argument = '', flag] = argv;
  const n = parseHandle(number);
  const known = Object.hasOwn(acts, name) ? (name as EngineAct) : undefined;
  const act = known && acts[known];
  const kind = known && issueActs[known].argument;
  const epic = ['epic', 'epic-state', 'complete-epic'].includes(name);
  const during = name === 'before-landing' && flag === '--during-the-build';
  const step = decidable.find((each) => each === argument);
  const level = argv[4];
  const effort = step && isModel(flag) && isLevel(level) ? effortMarker(step, flag, level) : '';
  const file = kind === 'effort' ? (argv[5] ?? '') : argument;
  if (
    n === null ||
    (epic
      ? name === 'complete-epic'
        ? argv.length < 2 || argv.length > 3
        : argv.length !== (name === 'epic' ? 3 : 2)
      : !act ||
        argv.length !== (kind === 'none' ? 2 : kind === 'effort' ? 6 : during ? 4 : 3) ||
        (kind === 'lane' && !Object.hasOwn(lanes, argument)) ||
        (kind === 'effort' && !effort))
  )
    die('usage', usageText('issue'));
  let text = '';
  if (kind === 'file' || kind === 'effort' || name === 'epic' || (name === 'complete-epic' && argv.length === 3)) {
    text = await readText(file);
    const first = text.trimStart().split(/\r?\n/)[0] ?? '';
    if (!epic && first.startsWith('## ')) die('usage', `${file} starts with a ## line; give the text with no heading`);
    if (name === 'spec' && first.startsWith('Spec:'))
      die('usage', `${file} starts with Spec:; give the spec with no Spec: line`);
    if (!epic && !text.trim()) die('usage', `${file} is empty; give the text of ${name}`);
  }
  const { operation, main, config } = await enter(explicit);
  if (epic) {
    const tracker = services(config, main).tracker;
    const { forms } = tracker;
    let submission: EpicSubmission | undefined;
    if (name === 'complete-epic' && argv.length === 3) {
      try {
        submission = parseEpicSubmission(text, forms);
      } catch (error) {
        die('usage', error instanceof Error ? error.message : String(error));
      }
    }
    if (name === 'epic') {
      const declaration = parseEpicAcceptance(text, forms);
      if (declaration.kind === 'unresolved') die('usage', declaration.reason);
    }
    const common = operation.checkout.common ?? die('usage', 'run the command inside a Git checkout');
    if (name === 'epic-state') {
      const snapshot = await readEpic(config, main, n);
      console.log(JSON.stringify({ ...snapshot, open: factsOf(snapshot.data, null).open }, null, 2));
    } else if (name === 'epic') {
      await synced(tracker, () => writeEpicDefinition(config, main, common, n, text));
    } else {
      await synced(tracker, async () => {
        const result = await completeEpic(config, main, common, n, submission);
        if (result.kind === 'pending') die('prerequisite', `#${n}: ${result.reason}; next: ${result.nextAction}`);
        console.log(
          result.kind === 'closed'
            ? `epic: #${n} is already closed`
            : `epic: #${n} completed; record ${result.completionId}`,
        );
      });
    }
    return exits.done;
  }
  if (!act) die('usage', usageText('issue'));
  if ((name === 'base' || name === 'also') && !(await validBranch(argument)))
    die('usage', `${printable(argument)} is not a valid Git branch name`);
  if (name === 'hold' && config.landing !== 'merge')
    die('prerequisite', `#${n} cannot hold: the landing ${config.landing} has no hold`);
  if (name === 'channel') {
    const entries = config.channels ?? [];
    if (!entries.length) die('prerequisite', `#${n} cannot channel: .celetis.yaml names no channels`);
    const item = argument === 'none' ? argument : entryOf(entries, argument)?.item;
    if (!item) die('usage', `${printable(argument)} is not a work item of a channel of .celetis.yaml`);
    text = item;
  }
  let domains: string[] = [];
  if (name === 'domain') {
    const names = domainNames(config);
    if (!names.length) die('prerequisite', `#${n} cannot domain: .celetis.yaml names no domains`);
    const chosen = chosenDomains(argument, names);
    if ('unknown' in chosen)
      die(
        'usage',
        `${printable(chosen.unknown)} is not a domain of .celetis.yaml; use none, or one or more of ${names.join(', ')}`,
      );
    domains = chosen.names;
  }
  const { tracker } = services(config, main);
  const stop = new AbortController();
  const gh =
    act.addsLabel && tracker.name === github.tracker
      ? withEarlyLabels(tracker, services(config, main, stop.signal).tracker)
      : tracker;
  const work = async (): Promise<ExitCode> => {
    const read = await gh.read(n).catch(() => null);
    if (!read) die('blocked', `cannot read #${n} from ${gh.name}`, gh.stderr());
    const { data } = read;
    const found = laneOf(data.labels);
    const decision = decide(data);
    if (name === 'state') {
      const facts = factsOf(data, found.kind === 'lane' ? found.lane : null);
      const steps = facts.open.map((step) => `${step.kind} ${step.comment} ${step.missing}`);
      const values: Record<IssueStateKey, readonly string[]> = {
        lane: [found.kind === 'lane' ? found.lane : found.kind],
        line: [lineOf(n, decision)],
        build: [facts.build],
        plan: [String(facts.plan ?? 'none')],
        open: steps.length ? steps : ['none'],
        refusal: [facts.refusal ? 'current' : 'none'],
      };
      console.log(issueStateKeys.flatMap((key) => values[key].map((value) => `${key}: ${value}`)).join('\n'));
      process.stderr.write(gh.stderr());
      return exits.done;
    }
    const context: Context = {
      host: operation.host,
      gh,
      data,
      found,
      decision,
      argument,
      text,
      during,
      effort,
      domains,
    };
    if (!act.ready(context)) die('prerequisite', `#${n} cannot ${name}: ${lineOf(n, decision)}`);
    if (name === 'route' && leavesHold(context, config.holdLanding === true))
      die('prerequisite', `#${n} cannot route to ${argument}: only a landing or a discard ends its hold`);
    const wantedLabels =
      name === 'domain'
        ? (act.writes(context).add ?? [])
        : name === 'base' || name === 'also'
          ? [name === 'base' ? baseLabel(argument) : alsoLabel(argument)]
          : [];
    if (wantedLabels.length) {
      const present = await gh
        .labels()
        .catch((error: unknown) =>
          die(
            'blocked',
            `#${n}: cannot read the labels of ${gh.name}; the issue did not change`,
            ...reasons(gh, error),
          ),
        );
      for (const wanted of wantedLabels) {
        const refusal = clashRefusal(gh, present, wanted as BaseLabel | AlsoLabel | DomainLabel);
        if (refusal !== null) die('prerequisite', refusal);
      }
    }
    const cloud = hostAdapter(operation.host).cloudSession(process.env);
    if (cloud || config.pushLanes !== false) await pushOwnLane(n, main, config, cloud);
    const { comment, add = [], remove = [], body, ...close } = act.writes(context);
    const adding = add.filter((label) => !data.labels.includes(label));
    const removing = remove.filter((label) => data.labels.includes(label));
    if (adding.length)
      await ensureLabels(gh, adding).catch((error: unknown) =>
        die(
          'blocked',
          `#${n}: cannot make the label ${adding.map(printable).join(', ')}; the issue did not change`,
          ...reasons(gh, error),
        ),
      );
    const edit: Edit = { ...(body === undefined || body === data.body ? {} : { body }), ...close };
    const writes: Write[] = [
      ...(comment === undefined ? [] : [{ send: () => gh.comment(n, comment) }]),
      ...(adding.length ? [{ send: () => gh.addLabels(n, adding), add: adding }] : []),
      ...removing.map((label) => ({ send: () => gh.removeLabel(n, label), remove: [label] })),
      ...(Object.keys(edit).length ? [{ send: () => gh.edit(n, edit), close: edit.state === 'closed' }] : []),
    ];
    let done = 0;
    try {
      for (const write of writes) {
        await write.send();
        done++;
      }
    } catch (error) {
      const details = reasons(gh, error);
      if (done === 0 && error instanceof TrackerError && error.refused)
        die('blocked', `#${n}: the write failed; nothing changed`, ...details);
      if (done === 0 && comment !== undefined) die('blocked', unclearComment(n, name), ...details);
      if (done === 0)
        die(
          'blocked',
          `#${n}: the write has no readable answer; the change can be on the issue, so read the issue before you run ${name} again`,
          ...details,
        );
      const rest = writes.slice(done);
      const left: LeftSteps = {
        add: rest.flatMap((write) => write.add ?? []),
        remove: rest.flatMap((write) => write.remove ?? []),
        close: rest.some((write) => write.close),
      };
      const byHand = gh.byHand ? await gh.byHand(left) : ghSteps(n, left);
      const what =
        comment === undefined
          ? 'the label change failed partway'
          : 'the comment is on the issue, but the label change failed';
      die('blocked', `#${n}: ${what}; complete it by hand: ${byHand}`, ...details);
    }
    process.stderr.write(gh.stderr());
    return exits.done;
  };
  return name === 'state' ? work() : synced(gh, work).finally(() => stop.abort());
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
  installRecorder('issue');
  process.exitCode = await main(process.argv.slice(2));
}
