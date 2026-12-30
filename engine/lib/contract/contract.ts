import { z } from 'zod';
import { count, digestText } from '../state/schemas.ts';
import type { IssueKey } from '../tracker/key.ts';

export { default as contractVersions } from './versions.json' with { type: 'json' };

declare const exitBrand: unique symbol;

export type ExitCode = number & { readonly [exitBrand]: true };

export const exitClasses = [
  { code: 0, name: 'done', meaning: 'The act completed, or it had no change to make.' },
  {
    code: 1,
    name: 'internal',
    meaning: 'An unexpected failure, for example an uncaught error; the message names it.',
  },
  { code: 2, name: 'usage', meaning: 'Bad arguments, or an input file or value that the command refuses.' },
  {
    code: 3,
    name: 'prerequisite',
    meaning:
      'The current state does not permit the act: an unmet prerequisite, a busy lock, stale input, no daemon, or missing wiring.',
  },
  {
    code: 4,
    name: 'repair',
    meaning:
      'The session repairs the lane, then runs the command again: a conflict with the lane base, or a branch or a checkout that moved.',
  },
  { code: 5, name: 'checks', meaning: 'A check of the change is not green.' },
  {
    code: 6,
    name: 'blocked',
    meaning:
      'A system outside the command failed or did not answer (GitHub, Plane, git, the host, the file system, access); a write can be partial.',
  },
  { code: 7, name: 'cleanup', meaning: 'The change landed, and its cleanup stopped.' },
  { code: 8, name: 'stop', meaning: 'The engine stops the task; the session escalates.' },
  { code: 9, name: 'held', meaning: 'The change is held for the maintainer, and nothing landed.' },
  { code: '128+n', name: 'signal', meaning: 'The signal n ended the command.' },
] as const satisfies readonly { code: number | '128+n'; name: string; meaning: string }[];

type ExitRow = (typeof exitClasses)[number];
export type DeclaredClass = ExitRow['name'];
export type ExitClass = Extract<ExitRow, { code: number }>['name'];

const brand = (code: number) => code as ExitCode;

export const exits = Object.fromEntries(
  exitClasses.flatMap(({ code, name }) => (typeof code === 'number' ? [[name, brand(code)]] : [])),
) as Readonly<Record<ExitClass, ExitCode>>;

const signalFloor = 128;
const signalCeiling = 192;

export const signalExit = (signal: number): ExitCode => brand(signalFloor + signal);

export const passThrough = (code: number): ExitCode => brand(code);

export function classOf(code: number): DeclaredClass | null {
  if (!Number.isInteger(code)) return null;
  if (code > signalFloor && code <= signalCeiling) return 'signal';
  return exitClasses.find((row) => row.code === code)?.name ?? null;
}

export const exitCodeOf = (value: unknown): ExitCode | null =>
  typeof value === 'number' && classOf(value) !== null ? brand(value) : null;

export const updateHint = 'celetis: when a skill or a document gave this command, run celetis update';

export const labels = [
  'needs-triage',
  'bug',
  'enhancement',
  'hotfix',
  'chore',
  'quick-lane',
  'epic',
  'needs-info',
  'ready-for-agent',
  'ready-for-human',
  'deferred',
  'wontfix',
  'hold-landing',
  'lesson-check',
] as const;

export type Label = (typeof labels)[number];

export const headings = {
  plan: '## Plan',
  built: '## Built',
  rootCause: '## Root cause',
  beforeLanding: '## Before landing',
  landingRefused: '## Landing refused',
  humanStepsDone: '## Human steps done',
  stopped: '## Stopped',
  held: '## Held',
  released: '## Released',
} as const;

export type Kind = 'general' | 'during-the-build';

export const marker = (kind: Kind) => `<!-- celetis-before-landing ${kind} -->`;
export const deferredMarker = '<!-- celetis-deferred -->';

export type CommandName =
  | 'accept-epic'
  | 'agents'
  | 'assist'
  | 'attempts'
  | 'base'
  | 'capscore'
  | 'chief'
  | 'config'
  | 'coordinator'
  | 'daemon'
  | 'dispatch'
  | 'entry'
  | 'events'
  | 'install'
  | 'intake'
  | 'issue'
  | 'land'
  | 'lesson-store'
  | 'mcp'
  | 'message-router'
  | 'next-step'
  | 'queue'
  | 'root'
  | 'run'
  | 'sauron'
  | 'setup'
  | 'update'
  | 'visual'
  | 'worktree';

export type Flag = Readonly<{
  name: `--${string}`;
  value?: string;
  optional: boolean;
  repeats?: true;
  deprecated?: string;
}>;
export type Form = Readonly<{
  words: readonly string[];
  flags: readonly Flag[];
  rest?: string;
  help?: Readonly<{ order: number; summary: string }>;
  purpose?: string;
  passThrough?: string;
  read?: boolean;
  names?: Readonly<Record<string, string>>;
  deprecated?: string;
  person?: true;
}>;
export type Entry = Readonly<{
  command: CommandName;
  forms: readonly Form[];
  description: string;
  exits: readonly DeclaredClass[];
  agent: boolean;
  internal?: true;
  sessionBound?: true;
}>;

const required = (name: `--${string}`, value?: string): Flag => ({
  name,
  ...(value ? { value } : {}),
  optional: false,
});
const optional = (name: `--${string}`, value?: string): Flag => ({ name, ...(value ? { value } : {}), optional: true });
const form = (
  words: string | readonly string[],
  flags: readonly Flag[] = [],
  extra: Pick<Form, 'rest' | 'help' | 'purpose' | 'passThrough' | 'read' | 'names' | 'deprecated' | 'person'> = {},
): Form => ({ words: typeof words === 'string' ? words.split(' ') : words, flags, ...extra });
const helped = (order: number, summary: string) => ({ help: { order, summary } });
export const sessionCode = 'the exit code of the host session';
const repeated = (flag: Flag): Flag => ({ ...flag, repeats: true });
const personal = { person: true } as const;
const reads = { read: true } as const;
const changes = { read: false } as const;
const digitNames = {
  J: 'judgment',
  V: 'verification',
  B: 'consequence',
  N: 'novelty',
  S: 'scope',
  X: 'security',
} as const;

const profileFlags = [optional('--profile', 'FILE'), optional('--runtime-models', 'FILE')];
const setupOptions = [
  required('--tracker', 'github|local|plane'),
  optional('--plane-url', '<url>'),
  optional('--plane-workspace', '<workspace>'),
  optional('--plane-project', '<project>'),
  required('--hosts', '<host>[,<host>...]'),
  required('--landing', 'pr|merge'),
  optional('--suite', '<file>'),
  optional('--setup-file', '<file>'),
  repeated(optional('--ignore', '<line>')),
  optional('--baseline-file', '<file>'),
  optional('--domains-file', '<file>'),
  optional('--trunk', '<branch>'),
];

export const issueStateKeys = ['lane', 'line', 'build', 'plan', 'open', 'refusal'] as const;
export type IssueStateKey = (typeof issueStateKeys)[number];
export const dispatchStatuses = ['ready', 'reported', 'closed', 'refused', 'stop', 'setup'] as const;
export type DispatchStatus = (typeof dispatchStatuses)[number];
export const capPrefix = 'CAP:';
export const setupStatusClosing = (main: string) => `Run /celetis:setup in the main checkout: ${main}`;
export const setupSuggestion = 'setup: suggestion: ';
export const worktreePathLine = (path: string) => path;

export type IssueArgument =
  | 'none'
  | 'lane'
  | 'effort'
  | 'file'
  | 'optional-file'
  | 'key'
  | 'branch'
  | 'domains'
  | 'level'
  | 'link';
type ActDeclaration = Readonly<{
  words: readonly string[];
  flags: readonly Flag[];
  read: boolean;
  names?: Readonly<Record<string, string>>;
  deprecated?: string;
  argument: IssueArgument;
  numbered?: false;
  purpose: string;
  prerequisite: string;
  writes: string;
}>;

export const issueActs = {
  route: {
    words: ['route', 'feature|bug|chore|hotfix|quick'],
    flags: [],
    read: false,
    names: { 'feature|bug|chore|hotfix|quick': 'lane' },
    argument: 'lane',
    purpose: 'Sets the lane of an issue to feature, bug, chore, hotfix, or quick.',
    prerequisite:
      'open; not an epic. A route to `chore`, `hotfix`, or `quick` exits 3 while a hold is active. It also exits 3 for a built `feature` or `bug` when `holdLanding` is on',
    writes: 'the label of the lane; it removes the other lane labels and `needs-triage`',
  },
  base: {
    words: ['base', '<branch>'],
    flags: [],
    read: false,
    argument: 'branch',
    purpose:
      'Names the base branch of an issue. On an epic, it names the base only of each child that has no base label of its own. The lane starts from it, follows it, and lands on it. The act does not check that the branch is on origin.',
    prerequisite: 'open; an epic too',
    writes:
      'the label `base:<branch>`, made when missing. It removes each other `base:` label. It refuses a branch that clashes with another label.',
  },
  also: {
    words: ['also', '<branch>'],
    flags: [],
    read: false,
    argument: 'branch',
    purpose:
      'Marks a branch that also gets the change of an issue. After the landing, the landing merges the trunk into that branch. Run it only when the maintainer asks for that branch.',
    prerequisite: 'open; not an epic',
    writes:
      'the label `also:<branch>`, made when missing. It removes no label. A mark that is there writes nothing. It refuses a branch that clashes with another label. The act does not check that the branch is on origin.',
  },
  domain: {
    words: ['domain', '<name>[,<name>...]'],
    flags: [],
    read: false,
    names: { '<name>[,<name>...]': 'domains' },
    argument: 'domains',
    purpose:
      'Sets the domains of an issue. The names are the full set of the issue: it gets the labels of these names and loses each other domain label. The name `none` removes each domain. An epic can have one.',
    prerequisite: 'open; the project names domains',
    writes:
      'the label `domain:<name>` for each name, made when missing. It removes each other `domain:` label. A label that is there writes nothing. It refuses a name that is not in the list `domains` of `.celetis.yaml`, and a name that clashes with another label.',
  },
  effort: {
    words: ['effort', '<step>', '<model>', '<level>', '<file>'],
    flags: [],
    read: false,
    argument: 'effort',
    purpose: 'Records the model and the effort level that a step of an issue uses, from a file.',
    prerequisite: 'open',
    writes: 'an `Effort: <step> <model> <level>` comment ("What lives on the issue", "Effort"); no label change',
  },
  channel: {
    words: ['channel', '<url>|none'],
    flags: [],
    read: false,
    names: { '<url>|none': 'link' },
    argument: 'link',
    purpose:
      'Links an issue to a work item of a channel, or with `none` ends the link. The maintainer gives the URL, never an agent.',
    prerequisite: 'open; `.celetis.yaml` names a channel',
    writes: 'a `Channel: <url>` or `Channel: none` comment; no label change',
  },
  create: {
    words: ['create', '<file>'],
    flags: [],
    read: false,
    argument: 'file',
    numbered: false,
    purpose:
      'Creates an issue from a file that starts with `# Intent: <title>`, and prints its URL before any other write. A URL on stdout means that the issue exists, also on a nonzero exit.',
    prerequisite: 'none; it takes no issue key',
    writes:
      'a new issue with the title from the first line `# Intent: <title>`, the whole file as its body, and `needs-triage`; it prints the URL of the new issue first',
  },
  comment: {
    words: ['comment', '<file>'],
    flags: [repeated(optional('--attach', '<file>#<alt>'))],
    read: false,
    argument: 'file',
    purpose:
      'Posts a file as a comment on an issue, with the files of `attach` uploaded. It refuses a file whose first line is a lifecycle heading or a mark that an act writes, and names that act.',
    prerequisite: 'an issue, open or closed; not a pull request',
    writes:
      'the file as a comment, with each `--attach` file uploaded (the flag repeats, at most 50 times). It refuses a first line that is a lifecycle heading, `## Held`, or `## Released`. It refuses the effort marker and the channel line',
  },
  view: {
    words: ['view'],
    flags: [optional('--latest', '<heading>')],
    read: true,
    argument: 'none',
    purpose:
      'Reads one issue as JSON, with its parent, its children, and its history, or the newest comment under a heading. The option `--latest` prints the body of the newest comment whose first line is the heading. It writes nothing.',
    prerequisite: 'an issue, open or closed; not a pull request',
    writes:
      'nothing; the JSON of the issue, or with `--latest` the body of the newest comment whose first line is the heading',
  },
  list: {
    words: ['list'],
    flags: [optional('--state', 'open|closed'), optional('--label', '<label>')],
    read: true,
    argument: 'none',
    numbered: false,
    purpose:
      'Reads the open or the closed issues as JSON, optionally only those with one label. It prints the open issues, and with `--state closed` the closed issues; `--label` keeps only the issues with that label. It writes nothing.',
    prerequisite: 'none; it takes no issue key',
    writes:
      'nothing; the JSON list of the issues in the state (`open` when no `--state`), not pull requests, with `--label` only those with that label',
  },
  sync: {
    words: ['sync'],
    flags: [],
    read: false,
    argument: 'none',
    numbered: false,
    purpose: `Pulls the local issues from origin, merges them, and pushes them, on request; needs the local tracker. It exits ${exits.blocked} when origin cannot be reached, and ${exits.prerequisite} with the GitHub tracker or the Plane tracker.`,
    prerequisite: 'the local tracker',
    writes: 'the local issues: it pulls them from origin, merges them, and pushes them',
  },
  link: {
    words: ['link', '<child>'],
    flags: [],
    read: false,
    argument: 'key',
    purpose:
      'Makes the child issue a sub-issue of the epic, under the epic lock, and writes nothing when the link exists.',
    prerequisite: 'two open issues, not pull requests; the child has no other parent',
    writes: 'the sub-issue link, then the refresh hint of each issue; no write when the link exists',
  },
  'blocked-by': {
    words: ['blocked-by', '<blocker>'],
    flags: [optional('--remove')],
    read: false,
    argument: 'key',
    purpose:
      'Records that the issue is blocked by another issue, or with `--remove` that it is not, in the tracker under the epic lock. It writes nothing when the relation already matches; a closed issue is valid on either side.',
    prerequisite: 'two issues, not pull requests; the blocker is another issue',
    writes:
      'the native blocked-by relation, then the refresh hint of the issue; no write when the relation already matches',
  },
  priority: {
    words: ['priority', 'urgent|high|medium|low|none'],
    flags: [],
    read: false,
    names: { 'urgent|high|medium|low|none': 'level' },
    argument: 'level',
    purpose:
      'Sets the priority of an open issue in the tracker, or clears it with `none`. It changes no label and no hold, and it writes nothing when the issue already has the level.',
    prerequisite:
      'open; not a pull request; with the GitHub tracker, the issue field `Priority` with the option of the level ("The priority")',
    writes: 'the priority in the tracker, then the refresh hint of the issue; no write when the level is equal',
  },
  epic: {
    words: ['epic', '<file>'],
    flags: [],
    read: false,
    argument: 'file',
    purpose:
      'Writes the declaration of an epic and its child references into the body of the parent issue, from a file. The write preserves the complete parent body.',
    prerequisite: 'open feature or epic; valid declaration and current child references',
    writes: 'the complete parent body, then adds `epic` and removes `enhancement` as needed; clears no hold',
  },
  'epic-state': {
    words: ['epic-state'],
    flags: [],
    read: true,
    argument: 'none',
    purpose: 'Reads the declaration, the child snapshot, the history, and the holds of an epic. It writes nothing.',
    prerequisite: 'readable parent and complete children',
    writes: 'nothing; the JSON snapshot of "Epic acceptance submission"',
  },
  'complete-epic': {
    words: ['complete-epic', '[file]'],
    flags: [],
    read: false,
    argument: 'optional-file',
    purpose:
      'Closes an epic as completed after its accepted record; the optional file holds the repair of a refused completion. It publishes its accepted record before closing and leaves readiness labels unchanged.',
    prerequisite: '"Epic completion and repair"',
    writes: 'an accepted record, then closes as completed; an already closed parent has no write',
  },
  'needs-info': {
    words: ['needs-info', '<file>'],
    flags: [],
    read: false,
    argument: 'file',
    purpose: 'Asks the human for missing information: posts a file as a comment and holds the issue.',
    prerequisite: 'open',
    writes: 'the file as a comment, then `needs-info`',
  },
  wontfix: {
    words: ['wontfix', '<file>'],
    flags: [],
    read: false,
    argument: 'file',
    purpose: 'Closes an issue as not planned, with a file as the reason.',
    prerequisite: 'open',
    writes: 'the file as a comment, then `wontfix`, then the close as not planned',
  },
  spec: {
    words: ['spec', '<file>'],
    flags: [],
    read: false,
    argument: 'file',
    purpose: 'Writes the spec of a feature into the body of its issue, from a file.',
    prerequisite: 'open; lane `feature`',
    writes: 'the body: `Spec: YYYY-MM-DD` (the local date), a blank line, then the file',
  },
  'root-cause': {
    words: ['root-cause', '<file>'],
    flags: [],
    read: false,
    argument: 'file',
    purpose: 'Records the root cause of a bug or a hotfix as a comment, from a file.',
    prerequisite: 'open; lane `bug` or `hotfix`',
    writes: 'a `## Root cause` comment',
  },
  plan: {
    words: ['plan', '<file>'],
    flags: [],
    read: false,
    argument: 'file',
    purpose:
      'Records the plan of a feature or a bug as a comment, from a file. It makes the issue ready for an agent when it has no human hold.',
    prerequisite: 'open; a `feature` with a spec, or a `bug` with a `## Root cause` comment',
    writes:
      'a `## Plan` comment; then `ready-for-agent` with no human hold, else keeps `ready-for-human` and removes `ready-for-agent`',
  },
  built: {
    words: ['built'],
    flags: [],
    read: false,
    argument: 'none',
    purpose: 'Records that the build of a planned change is done.',
    prerequisite: 'the resolver line is `implement` of a planned change',
    writes: 'a `## Built` comment, then removes `ready-for-agent` when present',
  },
  'before-landing': {
    words: ['before-landing', '<file>'],
    flags: [optional('--during-the-build')],
    read: false,
    argument: 'file',
    purpose: 'Records a human step that must happen before the landing, from a file, and hands the issue to the human.',
    prerequisite: 'the resolver line is the step that lands the lane (`verify`, `chore`, `hotfix`, `quick`)',
    writes:
      'a `## Before landing` comment with the marker of its kind ("Completing a human precondition"), then it adds `ready-for-human`, and removes `ready-for-agent` when it is on',
  },
  'landing-refused': {
    words: ['landing-refused', '<file>'],
    flags: [],
    read: false,
    argument: 'file',
    purpose: 'Records, from a file, why a landing was refused.',
    prerequisite: 'as `before-landing`',
    writes: 'a `## Landing refused` comment',
  },
  stopped: {
    words: ['stopped', '<file>'],
    flags: [],
    read: false,
    argument: 'file',
    purpose: 'Records, from a file, why the agent stopped, and hands the issue to the human.',
    prerequisite: 'open',
    writes: 'a `## Stopped` comment, then adds `ready-for-human` and removes `ready-for-agent` when present',
  },
  'ready-for-human': {
    words: ['ready-for-human'],
    flags: [],
    read: false,
    argument: 'none',
    purpose: 'Hands an issue to the human with no comment.',
    prerequisite: 'open',
    writes: 'adds or retains `ready-for-human`, then removes `ready-for-agent` when present',
  },
  defer: {
    words: ['defer', '<file>'],
    flags: [],
    read: false,
    argument: 'file',
    purpose: 'Records, from a file, why the maintainer put the issue off, and stops its work until undefer.',
    prerequisite: 'open; not an epic',
    writes: 'a `## Stopped` comment with the deferral marker, then `deferred`; no write when the label is on',
  },
  undefer: {
    words: ['undefer'],
    flags: [],
    read: false,
    argument: 'none',
    purpose: 'Brings a deferred issue back to its former state.',
    prerequisite: 'open',
    writes: 'removes `deferred` when present',
  },
  hold: {
    words: ['hold'],
    flags: [],
    read: false,
    argument: 'none',
    purpose: 'Holds the landing of an issue until the maintainer lands or discards it on the board.',
    prerequisite: 'open; in the lane `feature` or `bug`; the landing `merge`',
    writes: 'adds or retains `hold-landing`',
  },
  assisted: {
    words: ['assisted', '<file>'],
    flags: [],
    read: false,
    argument: 'file',
    purpose:
      'Records the human steps that an assist session completed, from a file, as an attributed `## Human steps done` report. It does so before it removes present blocking labels, the holds that they cleared. It adds no label and preserves build state.',
    prerequisite: 'open; has `needs-info`, `ready-for-human`, or a current open human precondition',
    writes:
      'a `## Human steps done` comment with assistance-agent attribution, then removes present `needs-info` and `ready-for-human`; adds no label',
  },
  state: {
    words: ['state'],
    flags: [],
    read: true,
    argument: 'none',
    purpose:
      'Reads the lifecycle facts of an issue: its lane, its line, its build, its plan, and its refusal. It writes nothing.',
    prerequisite: 'none',
    writes: 'nothing',
  },
} as const satisfies Readonly<Record<string, ActDeclaration>>;

export type IssueAct = keyof typeof issueActs;

const flagText = ({ name, value, optional }: Flag) => {
  const text = value ? `${name} ${value}` : name;
  return optional ? `[${text}]` : text;
};
export const formText = ({ words, flags, rest }: Form) =>
  [...words, ...flags.map(flagText), ...(rest ? ['--', rest] : [])].join(' ');

const planTaskFlags = [required('--sdd', 'DIR'), required('--plugin', 'DIR')];
const otherTask = 'final|verify-<k>|land-<k>';
const dispatchForms = [
  form(
    'dispatch next <n> <N> implementer|reviewer',
    [...planTaskFlags, optional('--base', 'COMMIT'), ...profileFlags],
    { ...changes, names: { '<N>': 'task', 'implementer|reviewer': 'role' } },
  ),
  form(`dispatch next <n> ${otherTask} implementer|reviewer J V B N S X`, [required('--bias', 'N'), ...profileFlags], {
    ...changes,
    names: { [otherTask]: 'task', 'implementer|reviewer': 'role', ...digitNames },
  }),
  form('dispatch report <dispatch-id> <report-file>', [], changes),
  form('dispatch gate <n> <N>', [...planTaskFlags, ...profileFlags], {
    ...changes,
    rest: '<gate command>',
    names: { '<N>': 'task' },
  }),
  form(`dispatch gate <n> ${otherTask}`, profileFlags, {
    ...changes,
    rest: '<gate command>',
    names: { [otherTask]: 'task' },
  }),
  form('dispatch review <n> <N> findings <findings-file>', [...planTaskFlags, ...profileFlags], {
    ...changes,
    names: { '<N>': 'task' },
  }),
  form('dispatch review <n> <N> blocked', [...planTaskFlags, ...profileFlags], {
    ...changes,
    names: { '<N>': 'task' },
  }),
  form(`dispatch review <n> ${otherTask} findings|blocked`, profileFlags, {
    ...changes,
    names: { [otherTask]: 'task', 'findings|blocked': 'outcome' },
  }),
  form('dispatch close <n> <task>', [], changes),
  form('dispatch show', [], changes),
  form('dispatch hook before|after', [], { ...changes, names: { 'before|after': 'event' } }),
];

const launcherClasses = ['internal', 'usage', 'prerequisite', 'blocked'] as const;
type OwnClass = Exclude<DeclaredClass, (typeof launcherClasses)[number]>;

const entry = (
  command: CommandName,
  agent: boolean,
  forms: readonly Form[],
  description: string,
  own: readonly OwnClass[] = ['done'],
  internal?: true,
  sessionBound?: true,
): Entry => ({
  command,
  forms,
  description,
  exits: exitClasses.map(({ name }) => name).filter((name) => [...own, ...launcherClasses].includes(name)),
  agent,
  ...(internal ? { internal } : {}),
  ...(sessionBound ? { sessionBound } : {}),
});

export const commands: readonly Entry[] = [
  entry(
    'lesson-store',
    true,
    [
      form('lesson-store read main|active', [], {
        ...helped(20, 'Reads validated lessons; requires explicit --agent.'),
        ...reads,
        names: { 'main|active': 'store' },
      }),
    ],
    'Returns validated lesson records, exact file contents, digests, and the resolved checkout as JSON. `main` returns the live files of the checkout that runs it with the pending and rejected data of the main checkout, and `root` names the main checkout. Rejected records appear in `history` with `status: pending-review`; they are not past guidance. `active` reads the live files of the task checkout and ignores its pending folder. A leftover `.celetis/lessons/INDEX.md` fails both reads',
  ),
  entry(
    'lesson-store',
    true,
    [
      form('lesson-store index PAGE', [optional('--since', '<revision>')], {
        ...helped(
          20,
          'Prints one page of the index of the active lessons: the name, the title, and the rule of each; requires explicit --agent.',
        ),
        ...reads,
        names: { PAGE: 'page' },
      }),
    ],
    'Prints one page of the index of the active lessons as text, page 1 first: a header line `lesson-store index: page <k> of <n>, revision <rev>`, then a `### <name>` line, the title, and the `## Rule` body of each lesson, unchanged and sorted by name. The revision is the full commit ID of `HEAD` when each live lesson file of the checkout is committed there with the same bytes and `HEAD` holds no other live lesson file, else `none`. With `--since <revision>` (before or after the page), the header is `lesson-store index --since <full id>: page <k> of <n>, revision <rev>` and the entries are only the active lessons that are absent at that commit or whose bytes differ from the committed ones, so an uncommitted edit is listed; no changed lesson gives one page with no entry. A revision that is not a commit of the checkout (a name that does not resolve, an object that is not a commit, an empty or option-like value) is refused before any read or lock with exit 2 and `lesson-store: index: revision <value> is not a commit of this checkout`, and writes no file. A page holds whole entries and is at most 25,000 characters; a longer entry alone fills a page. A store with no active lesson gives one page with no entry. A page past the last page is a usage error. It reads the live files of the checkout that runs it under the lesson lock, like `read active`, and a store that fails `read active` fails it with the same exit and line',
  ),
  entry(
    'lesson-store',
    true,
    [
      form('lesson-store rule', [repeated(required('--name', '<name>'))], {
        ...helped(20, 'Prints the current rule of each named lesson; requires explicit --agent.'),
        ...reads,
      }),
    ],
    'Prints JSON with one entry for each `--name`, in the input order: `active` with the path, the digest, the title, and the `## Rule` body of the lesson; `superseded` with its `replacement` when it has one; or `missing`. A value that is not a lesson name fails the whole call with a usage error before the store is read. It reads the live files of the checkout that runs it under the lesson lock, like `read active`, and a store that fails `read active` fails it with the same exit and line',
  ),
  entry(
    'lesson-store',
    true,
    [
      form('lesson-store capture FILE', [], {
        ...helped(21, 'Saves a pending proposal; requires explicit --agent.'),
        ...changes,
        names: { FILE: 'file' },
      }),
    ],
    'Reads typed `{schema:1,candidate,expected,name,description,tags,date,source,incidents,body}` JSON and builds the pending record; `expected` is the pending SHA-256 or null for creation. An extension keeps the stored incidents and reviews. Validates the store of `read main` and saves pending evidence in the main checkout only. Equal incident replays are unchanged; stale updates are refused',
  ),
  entry(
    'lesson-store',
    true,
    [
      form('lesson-store preview FILE', [], {
        ...helped(22, 'Prepares an exact lesson review; requires explicit --agent.'),
        ...reads,
        names: { FILE: 'file' },
      }),
    ],
    'Reads a review request and returns its exact before/after contents of the store of `read main`, watched digests, and snapshot digest without lesson writes. Select pending UUIDs and complete resulting documents as defined in [the lesson format](../references/procedures/lesson-format.md)',
  ),
  entry(
    'lesson-store',
    true,
    [
      form('lesson-store apply SNAPSHOT DIGEST', [], {
        ...helped(23, 'Applies a reviewed snapshot and commits it in a linked checkout; requires explicit --agent.'),
        ...changes,
        names: { SNAPSHOT: 'snapshot', DIGEST: 'digest' },
      }),
    ],
    `Recomputes the review and applies exactly the approved snapshot under the lock. Changed input or snapshot bytes are stale. Replaying the same review is unchanged; conflicting reuse of its ID is invalid. The digest identifies a version, not its reviewer. In a linked checkout, a live change needs a clean checkout on a branch and becomes one local commit \`docs(lessons): <decision> <names>\` with a \`Lesson-Transaction\` trailer, made with the project's hooks; the proposals leave the queue only after that commit. When Git fails but the lesson commit exists, the apply completes. When the lane is still at its old HEAD, the apply restores the before bytes of the live paths, also a hook rewrite, and their index entries, and exits ${exits.blocked}. When HEAD moved without the commit, the journal stays (exit ${exits.blocked}), and the line names the repair: \`git -C <lane> reset --soft <recorded HEAD>\`, then \`recover\``,
  ),
  entry(
    'lesson-store',
    true,
    [
      form('lesson-store recover', [], {
        ...helped(24, 'Completes or rolls back an interrupted lesson write; requires explicit --agent.'),
        ...changes,
      }),
    ],
    `Completes or rolls back the one journal under the lesson lock, from any checkout of the repository. A lane journal completes when its lesson commit exists and rolls back when the lane is still at the recorded HEAD; a lane HEAD that moved without the commit blocks it until \`git -C <lane> reset --soft <recorded HEAD>\`. These commands require Git and an explicit host, but no issue, run, or configuration file. Only a lane apply and its recovery change the Git index. It exits ${exits.usage} for invalid input or store, ${exits.prerequisite} when the input is stale or a lock is busy, and ${exits.blocked} for an access, I/O, or recovery block`,
  ),
  entry(
    'run',
    true,
    [
      form('run <n>', [], {
        ...helped(9, 'Asks the daemon to start the next step of one issue and follow its auto gates; returns at once.'),
        ...changes,
        purpose: `Asks the daemon to start the next step of one issue and follow its auto gates; returns at once. It exits ${exits.done} for an end of \`run <n>\` at its first decision, such as a finished issue. An accepted start prints \`run: #<n>: accepted as run <run id> of the daemon PID <pid>; read its progress: celetis daemon status\` and exits ${exits.done}. When the agents that work fill the maximum of agents, it prints \`waits for a free slot (<working> of <max> work); \` before \`accepted\`.`,
      }),
      form('run resume <n>', [], {
        ...helped(11, 'Asks the daemon to open the session of a step with no progress again.'),
        ...changes,
        purpose: `Asks the daemon to open the saved session of a step with no progress again. An accepted start prints \`run: #<n>: accepted as run <run id> of the daemon PID <pid>; read its progress: celetis daemon status\` and exits ${exits.done}. When the agents that work fill the maximum of agents, it prints \`waits for a free slot (<working> of <max> work); \` before \`accepted\`.`,
      }),
      form('run assist <n>', [], {
        ...helped(11, 'Asks the daemon to open an assist session for an issue with a hold.'),
        ...changes,
        purpose: `Asks the daemon to open an assist session for an issue with \`needs-info\`, \`ready-for-human\`, or \`deferred\`. It runs in the main checkout, as a run with no step-end watch. It exits ${exits.prerequisite} for an issue with no hold or a closed issue. It also exits ${exits.prerequisite} when each default agent is blocked or the host is not available. It also exits ${exits.prerequisite} when the plugin needs a contract version that the engine does not serve. It exits ${exits.prerequisite} when the skill \`assist\` of the plugin cannot be read. An accepted start prints \`run: #<n>: accepted as run <run id> of the daemon PID <pid>; read its progress: celetis daemon status\` and exits ${exits.done}. When the agents that work fill the maximum of agents, it prints \`waits for a free slot (<working> of <max> work); \` before \`accepted\`.`,
      }),
      form('run accept <n>', [], {
        ...helped(11, 'Asks the daemon to start the acceptance of a finished epic.'),
        ...changes,
        purpose: `Asks the daemon to start the acceptance of an epic whose children are all closed. The session runs in the main checkout. It exits ${exits.prerequisite} for an epic that the maintainer set aside; only the maintainer starts it, with \`celetis accept-epic <n>\`. It exits ${exits.prerequisite} when an earlier acceptance changed nothing and the epic is still in that state; for a second attempt, run \`celetis accept-epic <n>\`. It exits ${exits.blocked} when it cannot read the set-aside record; repair the file that the line names. It exits ${exits.prerequisite} with \`run: #<n> is no epic that waits for its acceptance\` for each other issue; \`celetis next-step --open\` names each epic that waits. It exits ${exits.prerequisite} when a run holds the epic; read \`celetis daemon status\` for that run. It exits ${exits.prerequisite} when the epic changed during the start; read \`celetis next-step <n>\` again. An accepted start prints \`run: #<n>: accepted as run <run id> of the daemon PID <pid>; read its progress: celetis daemon status\` and exits ${exits.done}. When the agents that work fill the maximum of agents, it prints \`waits for a free slot (<working> of <max> work); \` before \`accepted\`.`,
      }),
      form('run retry <n> <wait-id>', [], {
        ...helped(12, 'Asks the daemon to wake the quota waiter of an issue for one attempt cycle.'),
        ...changes,
        purpose: `Asks the daemon to wake the quota waiter of an issue for one attempt cycle. An accepted Retry prints \`run: #<n>: Retry requested; the waiting run starts one bounded attempt cycle\` and exits ${exits.done}.`,
      }),
    ],
    `Each form sends one request to the master daemon of the repository of the current folder and returns at its answer. Each session tab of a run opens in the background: the focus of the Herdr app does not move. A refusal prints the line of the daemon and exits with its code. The line goes to stdout for code ${exits.done} and to stderr otherwise. For example, a busy issue lock exits ${exits.prerequisite}, and a failed read of the issue from GitHub or Plane exits ${exits.blocked}. With no daemon, it exits ${exits.prerequisite} and starts nothing. It exits ${exits.prerequisite} when the daemon runs another revision of the engine or an update removed this engine version, and ${exits.blocked} when the daemon does not answer or the outcome is unknown. Any other form exits ${exits.usage} with the usage line`,
  ),
  entry(
    'run',
    true,
    [
      form('run <n>', [required('--effort', '<level>'), optional('--model', '<model>')], {
        ...helped(
          10,
          'Asks the daemon to start the next step of one issue at another effort level, for its first session only.',
        ),
        ...changes,
        purpose: 'Starts the next step at another effort level.',
      }),
      form('run <n>', [required('--model', '<model>'), optional('--effort', '<level>')], {
        ...helped(
          10,
          'Asks the daemon to start the next step of one issue on another model, for its first session only.',
        ),
        ...changes,
        purpose: 'Starts the next step on another model.',
      }),
    ],
    `Asks the daemon to start the next step of the issue at another effort level or on another model. The option \`--effort\` takes \`low\`, \`medium\`, \`high\`, \`xhigh\`, or \`max\`. The option \`--model\` takes \`haiku\`, \`sonnet\`, \`opus\`, or \`fable\`. Give one or both flags, in either order. Each flag replaces the decided, pinned, or default value of the first session of this start only. Each later step uses its own pair, and neither flag writes a decision. It needs exactly one issue key. Any other form exits ${exits.usage} with the usage line`,
  ),
  entry(
    'queue',
    true,
    [
      form(['queue', 'action', "'<QueueAction JSON>'"], [], {
        ...helped(13, 'Saves a queue action; wakes the daemon to start the queued issues.'),
        ...changes,
        names: { "'<QueueAction JSON>'": 'action' },
        purpose: `Saves one validated queue action and prints the view. When the action gives a wake, it sends that wake to the master daemon. The daemon starts one run for each queued issue as the slots allow. When a queue run then waits for a free slot, it prints \`queue: waits for a free slot (<working> of <max> work)\` and exits ${exits.done}. With no daemon, it prints \`queue: no daemon runs; the work starts when the daemon starts\` and exits ${exits.done}; the action stays saved. A refused action (for example a stale \`expected\`) exits ${exits.prerequisite}.`,
      }),
      form('queue status', [], {
        ...helped(14, 'Reads the current queue and its allowed actions.'),
        ...changes,
        purpose: `Reads the current queue and its allowed actions, and prints the view of the queue as one JSON document with the field \`slots\`. The field holds \`working\`, \`max\`, \`error\`, and \`line\` of \`daemon status\`. It is null when no daemon of this engine revision answers.`,
      }),
    ],
    `It exits ${exits.usage} for another form, an agent that differs from the agent choice of the queue, or a queue record that is not valid. It exits ${exits.blocked} when GitHub, Plane, or the queue record cannot be read`,
  ),
  entry(
    'daemon',
    true,
    [
      form('daemon start', [], {
        ...helped(
          15,
          'Starts the master daemon of this repository, detached, waits until it answers, and prints the board URL.',
        ),
        ...changes,
        purpose: `Starts the master daemon of this repository, detached, waits until it answers, and prints the board URL. It serves the board (\`engine/board/README.md\`). First, when no \`.celetis.yaml\` is on the way up to the Git top level, and another folder has one, it exits ${exits.prerequisite}. It then prints \`celetis: this folder is outside the project root <path>; start there\` and spawns no daemon. For each deprecated field that \`.celetis.yaml\` has, it prints \`celetis: deprecated: .celetis.yaml: <field>: <text>; a later major version removes it\` on stderr. Before its other checks, it reads \`.celetis.yaml\`. When the file is missing or not valid, it exits ${exits.prerequisite} with \`daemon: .celetis.yaml: <reader line>\` and spawns no daemon. It exits ${exits.done} when it answers, or when a daemon already runs. It then prints \`daemon: board http://127.0.0.1:<port>\`. For a daemon of another revision that already runs, it prints no board line. After a start on the remote trunk tip, it prints the line. That needs a status of schema 1 with the board URL. It exits ${exits.prerequisite} when \`hc\` or the Herdr app is missing. It exits ${exits.prerequisite} when \`gh\` is missing in a project with the GitHub tracker or the \`pr\` landing. It exits ${exits.prerequisite} when \`PLANE_API_KEY\` is not set in a project with the Plane tracker. It exits ${exits.blocked} when the hc server or the Herdr app does not answer. It exits ${exits.blocked} when the daemon ends or stays silent for 30 seconds, for example when its board port cannot open. On Windows, it first gives the socket folder an access list for only the current user, SYSTEM, and the administrators. It exits ${exits.prerequisite} when another user owns the folder or the folder is a reparse point. It exits ${exits.prerequisite} when the folder denies the current user access, or when another user can still reach it. It exits ${exits.blocked} when Windows refuses the change.`,
      }),
      form('daemon status', [], {
        ...helped(16, 'Shows the daemon, the board URL, its auto mode, and its runs.'),
        ...reads,
        purpose: `Shows the daemon, the board URL, its auto mode, and one line per run. It also prints \`daemon: agents <working> of <max> work\`. For an invalid \`.celetis.yaml\`, it prints \`daemon: the maximum of agents cannot be read: <error>\`. For each start in the line, in the order of the line, it prints \`daemon: waits for a free slot: #<n> <step> (<reason>) <time>\`. It exits ${exits.prerequisite} when no daemon runs or the daemon runs another revision of the engine.`,
      }),
      form('daemon stop', [], {
        ...helped(17, 'Stops the daemon and waits until its process ends.'),
        ...changes,
        purpose: `Stops the daemon and waits until its process ends. It exits ${exits.done} when the process ended or no daemon runs, and ${exits.blocked} when the process stays for 60 seconds.`,
      }),
      form('daemon auto on|off', [], {
        ...helped(18, 'Turns auto mode of the daemon on or off, and prints its state.'),
        ...changes,
        names: { 'on|off': 'state' },
        purpose: `Turns auto mode of the daemon on or off and prints \`daemon: auto mode <state>\`. With \`--agent\` it selects the host of the auto steps. It exits ${exits.done} with the state. It exits ${exits.prerequisite} when no daemon runs or the daemon runs another revision of the engine. It exits with the code of a refusal. It exits ${exits.blocked} when the outcome is unknown. While auto mode ends because of a failed run or an error, \`on\` changes nothing and exits ${exits.prerequisite}.`,
      }),
      form('daemon events', [optional('--after', '<id>')], {
        ...reads,
        purpose: `Reads the kept entries of the lifecycle log of this repository (\`engine/README.md\`, "The lifecycle log") as JSON lines, oldest first. With \`--after\`, it prints only the entries after the given entry. It works with no daemon, reads no daemon socket and no socket folder, starts nothing, and writes no entry; it makes \`events.lock\` only when a log file exists and the lock file does not; with no entry it prints nothing and exits ${exits.done}. It exits ${exits.usage} for a folder with no Git checkout, ${exits.prerequisite} when the lock of the log is busy after 2 seconds, and ${exits.blocked} for an unsafe folder, log file, or lock file, or when Git cannot be read.`,
      }),
    ],
    `Starts, reads, and stops the master daemon of the repository of the current folder (\`engine/README.md\`, "The master daemon"). The optional \`--agent\` selects nothing, except for \`auto\`. Each form other than \`events\` exits ${exits.blocked} when a daemon is known but its process or socket does not answer. Each form other than \`events\` exits ${exits.prerequisite} when a daemon runs and another user can reach the socket folder. Each of these forms exits ${exits.blocked} when the access list cannot be read. Any other form exits ${exits.usage}`,
  ),
  entry(
    'sauron',
    true,
    [form('sauron', [], personal)],
    `Only a person runs it. It is the alias of \`chief --auto\`, with the same exits and the same refusals. On success, it prints an eye and one empty line, then the lines of that form. On a refusal, it prints no eye. The eye has color only in a terminal, with \`NO_COLOR\` empty or not set, and with a \`TERM\` other than \`dumb\`. The option \`--agent\` selects the host of the auto steps and of each session that it opens. Any other argument exits ${exits.usage}`,
  ),
  entry(
    'coordinator',
    true,
    [
      form('coordinator', [], {
        ...helped(19, 'Opens the coordinator session of the daemon in a tab, or brings its tab to the front.'),
        ...changes,
        purpose: `Opens one interactive session with the skill \`coordinate\` in a tab \`Coordinator\`, or brings the tab of the live session to the front. The option \`--agent\` selects the host of a new session as \`assist\` does. An open prints \`coordinator: opened the coordinator session of the daemon PID <pid> in the tab Coordinator\`, and an open while the session runs prints \`coordinator: a coordinator session runs; its tab Coordinator is at the front\`; both exit ${exits.done}. A refusal prints the line of the daemon on stderr and exits with its code: ${exits.prerequisite} when the plugin of the host needs a contract version that this engine does not serve or has no coordinator skill, and ${exits.blocked} when the process of the session cannot be read, its tab cannot come to the front, or the start barrier of a new tab does not report.`,
      }),
      form('coordinator status', [], {
        ...reads,
        purpose:
          'Reads the status object of the daemon as one JSON line, with the runs that need a decision. Each run row holds `attention`, the state that needs a decision (`dialog`, `turn-ended`, or `quota-wait`) or null. The field `errand` lists the issues of a chief that the daemon opened for one item of a channel, else it is null.',
      }),
      form('coordinator read <n>', [], {
        ...reads,
        purpose: `Reads the screen and the history of the live session of the run of an issue. It prints the screen and 200 history lines of the live session of the run of issue <n> on stdout and exits ${exits.done}. When hc gave only the visible screen, it also prints \`coordinator: #<n>: hc gave only the visible screen\` on stderr. It adds \` (the session is <why>)\` after that line when hc gave a reason. It exits ${exits.prerequisite} with \`coordinator: #<n> has no live run session\` when the run has no live session, and ${exits.blocked} with \`coordinator: cannot read the screen of the tab <tab>\` when the read fails.`,
      }),
      form('coordinator send <n> <file>', [required('--as', 'maintainer|coordinator')], {
        ...changes,
        purpose: `Types the text of a file into the session of the live run of an issue, as the maintainer or as the coordinator. It types a header line with the authority and the time, then the text of the file with one final newline removed. It prints \`coordinator: sent to #<n> as <authority>\` and exits ${exits.done}. It sends only from the coordinator session (\`CELETIS_COORDINATOR\`). It exits ${exits.usage} when the file cannot be read or is not valid UTF-8. It also exits ${exits.usage} when the file holds an empty text or a text of more than 4096 characters. It exits ${exits.usage} when the file holds a control character other than a newline or a tab. It exits ${exits.prerequisite} when the caller is not the coordinator session, or the issue has no live run with a released session. It also exits ${exits.prerequisite} when the run starts, waits for a usage limit, ends, or gets its exit request. It exits ${exits.prerequisite} when the session shows a dialog. With \`--as coordinator\`, it also exits ${exits.prerequisite} while a question of the issue is open in the channel. It exits ${exits.blocked} when the hc status cannot be read or the outcome of the send is unknown. It also exits ${exits.blocked}, with each authority, when the daemon cannot read its record of the channel, and sends nothing.`,
      }),
      form('coordinator end <n>', [], {
        ...changes,
        purpose: `Asks the assist session of an issue at an ended turn to exit. The daemon sends the exit request of the host to the assist session of issue <n>. It prints \`coordinator: asked the assist session of #<n> to exit\` and exits ${exits.done}. It ends only an assist session at an ended turn, and only from the coordinator session (\`CELETIS_COORDINATOR\`). It exits ${exits.prerequisite} when the caller is not the coordinator session, the issue has no live run with a released session, the run is no assist run, the session shows a dialog or works, or the session has no live host; and ${exits.blocked} when the hc status cannot be read or the outcome of the exit request is unknown.`,
      }),
      form('coordinator pass <file>', [], {
        ...changes,
        purpose: `Types the text of a file into the chief session. It prints \`coordinator: passed the text to the chief session\` and exits ${exits.done}. It sends only from the coordinator session (\`CELETIS_COORDINATOR\`). It exits ${exits.prerequisite} when no chief session runs or it shows a dialog. It has the text rules and the exit classes of \`coordinator send\`.`,
      }),
      form('coordinator deliver <n>', [], {
        ...changes,
        purpose: `Types the saved answer of the chief session for issue <n> into the session of its run, one time. The header has the authority of the saved answer. It prints \`coordinator: delivered the answer for #<n>\` and exits ${exits.done}. It sends only from the coordinator session (\`CELETIS_COORDINATOR\`). It exits ${exits.prerequisite} with no saved answer, and when the run or its session changed after the answer. It also exits ${exits.prerequisite} when the question of the answer no longer waits, and then it drops the answer and its open entry. While a question of the issue is open in the channel, it exits ${exits.prerequisite} for a saved answer of the authority \`chief\` and sends nothing. That answer stays saved, and an answer of the maintainer replaces it. An answer of the maintainer stays saved until a definite send. Then a second call after an unknown outcome sends only at the same ended turn. It has the send checks and the exit classes of \`coordinator send\`. So it also exits ${exits.blocked}, with each authority, when the daemon cannot read its record of the channel, and sends nothing.`,
      }),
    ],
    `Each form sends one request to the master daemon of the repository of the current folder and returns at its answer. With no daemon, it exits ${exits.prerequisite} and starts nothing. It exits ${exits.prerequisite} when the daemon runs another revision of the engine, and ${exits.blocked} when the daemon does not answer or the outcome is unknown. Any other form exits ${exits.usage} with the usage line. \`engine/README.md\`, "The coordinator session", gives the rules`,
  ),
  entry(
    'chief',
    true,
    [
      form('chief', [optional('--auto')], {
        ...helped(19, 'Opens the chief session of the daemon, and the coordinator session when none lives.'),
        ...personal,
        purpose: `Opens one interactive session with the skill \`chief\` in a tab \`Chief\`, or brings the tab of the live session to the front. When no coordinator session lives, it opens that one first. The option \`--agent\` selects the host of each session that it opens. An open prints \`chief: opened the chief session of the daemon PID <pid> in the tab Chief\`, and an open while the session runs prints \`chief: a chief session runs; its tab Chief is at the front\`; both exit ${exits.done}. A failed start of the coordinator opens no chief and prints the cause. A refusal of the daemon prints its line on stderr and exits with its code, as \`coordinator\` does. From then on, the daemon keeps the chief at work. When its session ends, the daemon opens it again without the focus. This holds also for \`/exit\` and a closed window. After 3 such opens in 24 hours, it opens the chief no more and says so in its log and in \`daemon status\`. Only \`chief end\` sends the chief home. With \`--auto\`, it also turns auto mode on, for the time that you are away. Only a person runs \`--auto\`: in an agent session, it sends no request and exits ${exits.prerequisite}. It opens each session in the permission mode \`auto\`, and it opens no second session. It prints the line of each live session with another mode, then \`daemon: auto mode on\`. When auto mode is refused, the chief stays open, and the command prints that refusal and exits with its code. When auto mode goes off during the command, it says that the two are not together and exits ${exits.prerequisite}. Only Claude Code has a start mode: Codex and OpenCode start with the mode of the user. The daemon types a note into the chief session or the coordinator session that is at a usage limit, each 60 minutes. Only Claude Code has a usage capture for it. On Codex and OpenCode, the daemon reads the last turn from the host, and it types no note when that read gives no limit.`,
      }),
      form('chief end', [], {
        ...changes,
        purpose: `Sends the chief home. The daemon asks the chief session to exit at an ended turn, and opens it no more. One exception holds for an item of an issue with a link to a channel. The daemon opens the chief for that item at most 3 times. Auto mode and the coordinator session stay as they are. It prints \`chief: sent the chief home; the daemon opens it again only for an item of a channel\` and exits ${exits.done}, also for a second call. \`/exit\` is no \`chief end\`. With \`--agent\`, only the chief session runs it, and only when the maintainer sends it home.`,
      }),
      form('chief status', [], {
        ...reads,
        purpose:
          'Prints one JSON line with `chief` and `coordinator`, whether each session lives, and `entries`, each open entry of the record of the decisions. The field `stage` is the state of the chief. The field `opens` counts the opens of the daemon in 24 hours. The field `auto` is auto mode, and `together` says whether both started by `chief --auto`. The field `failures` holds the failed runs. The field `resume` says whether a resume is possible, and why not. The field `errand` lists the issues of a chief that the daemon opened for one item of a channel, else it is null.',
      }),
      form('chief answer <n> <file>', [required('--as', 'maintainer|chief')], {
        ...changes,
        purpose: `Saves the text of a file as the answer to the open question of the run of issue <n>. Then it tells the coordinator session that the answer is ready. It prints \`chief: saved the answer for #<n> as <authority>\` and exits ${exits.done}. It has the checks of \`coordinator send\`: the text rules, the live run, the dialog, and the exit classes. With \`--as chief\`, it also exits ${exits.prerequisite} when no ended turn of the run waits, and saves nothing. It does the same while a question of the issue is open in the channel. With each authority, it exits ${exits.blocked} when the daemon cannot read its record of the channel, and saves nothing. A newer answer for the issue replaces the saved one.`,
      }),
      form('chief order <file>', [required('--as', 'maintainer|chief')], {
        ...changes,
        purpose: `Types the text of a file into the coordinator session as an order with a header line. It prints \`chief: ordered the coordinator as <authority>\` and exits ${exits.done}. An order never becomes an answer for a run. It has the checks of \`coordinator send\`.`,
      }),
      form('chief told <id>', [], {
        ...changes,
        purpose: `Closes each entry of the record up to this ID. It prints \`chief: closed the entries up to <id>\` and exits ${exits.done}, also for an ID that is closed already. It exits ${exits.prerequisite} for an ID that no entry ever had.`,
      }),
      form('chief coordinator', [], {
        ...changes,
        purpose: `Opens a coordinator session when none lives. It prints \`chief: opened the coordinator session of the daemon PID <pid> in the tab Coordinator\` or \`chief: a coordinator session runs; its tab Coordinator is at the front\`; both exit ${exits.done}.`,
      }),
      form('chief comment <n> <file>', [optional('--question'), optional('--notice')], {
        ...changes,
        purpose: `Posts the text of a file as a comment on the work item of the link of issue <n>. The daemon adds a mention of the maintainer and a footer. It accepts the comment, then posts it, and tells the result with a note in the chief session. It prints \`chief: accepted the <form> for #<n>; its reference is <reference>\` and exits ${exits.done}. With \`--question\`, the comment is the question of the ended turn that waits. With \`--notice\`, it tells that the run waits or ended with a hold, and it takes no reply. With no option, it is a reply under the newest question of the issue. It exits ${exits.usage} for a text that breaks the text rules of \`coordinator send\`, holds a mention, or ends with the form of the footer. It exits ${exits.prerequisite} when the issue has no link to an entry of \`channels\`, or when the daemon has no key in \`AZURE_DEVOPS_EXT_PAT\`. With \`--question\`, it also exits ${exits.prerequisite} when no ended turn waits or that turn has a question. The same holds when the work item has an open question. With \`--notice\`, it also exits ${exits.prerequisite} when the run does not wait and has no hold, or when that wait has a notice. With no option, it also exits ${exits.prerequisite} when the issue has no posted question in the record. In each form, it exits ${exits.blocked} when the daemon cannot read its record of the channel, and accepts nothing.`,
      }),
      form('chief comments <n>', [], {
        ...reads,
        purpose: `Reads the comments of the work item again. Then it prints one JSON line. Its \`question\` is the newest question of issue <n> in the channel, and its \`comments\` are the comments of the maintainer after it. The question has its \`reference\`, \`text\`, and \`state\`, and \`closed\` says why it closed. It exits ${exits.done}. It exits ${exits.prerequisite} when the record has no question of the issue, and ${exits.blocked} when the channel does not answer. It also exits ${exits.blocked} when the daemon cannot read its record of the channel.`,
      }),
      form('chief resume', [], {
        ...changes,
        purpose: `Turns auto mode on again after a failed run, with the hosts of the chief. It prints \`chief: turned auto mode on again\` and exits ${exits.done}. The daemon permits it only after \`chief --auto\`, and only when auto mode ended because a run failed. It exits ${exits.prerequisite} when the chief and auto mode were not started together. It also exits ${exits.prerequisite} while auto mode is on or still ends, after an internal error, and when the same failure came twice. The refusal names the reason. The permission ends when a person turns auto mode off or sends the chief home. It also ends at each start of the daemon that takes no work over. When auto mode is refused, it prints that refusal and exits with its code.`,
      }),
    ],
    `Each form sends one request to the master daemon of the repository of the current folder and returns at its answer. With no daemon, it exits ${exits.prerequisite} and starts nothing. The forms \`chief\`, \`chief --auto\`, \`chief status\`, and \`chief end\` in a terminal need no token. Each other form is for the chief session (\`CELETIS_CHIEF\`): with no valid token it exits ${exits.prerequisite} and changes nothing. It exits ${exits.prerequisite} when the daemon runs another revision of the engine, and ${exits.blocked} when the daemon does not answer or the outcome is unknown. Any other form exits ${exits.usage} with the usage line. \`engine/README.md\`, "The chief session", gives the rules`,
  ),
  entry(
    'intake',
    true,
    [
      form('intake', [], {
        ...helped(6, 'Starts a fresh session that asks for your request before intake.'),
        passThrough: sessionCode,
      }),
    ],
    `Starts a fresh interactive session in the main checkout. It asks “What would you like to work on?” and waits. After an answer, it enters \`celetis:intake\` with that request. It creates no issue before the answer and does not start a run. Before the start, it checks that this engine serves the contract version that the plugin of the selected host needs, and it exits ${exits.prerequisite} with the line of that check when it does not`,
    [],
  ),
  entry(
    'assist',
    true,
    [
      form('assist <n>', [], {
        ...helped(7, 'Starts fresh interactive assistance for an issue in the main checkout.'),
        passThrough: sessionCode,
      }),
    ],
    `Starts fresh interactive assistance for the issue in the main checkout. It completes permitted work for the current block and uses \`issue <n> assisted <file>\` for verified completion and hold removal. It asks for missing human contributions, then reports the actual next step. It does not start or resume a run or land. Before the start, it checks that this engine serves the contract version that the plugin of the selected host needs, and it exits ${exits.prerequisite} with the line of that check when it does not`,
    [],
  ),
  entry(
    'accept-epic',
    true,
    [
      form('accept-epic <n>', [], {
        ...helped(8, 'Starts a fresh session that runs the acceptance of an epic.'),
        passThrough: sessionCode,
      }),
    ],
    `Starts a fresh session that runs the acceptance of an epic in the main checkout. It runs the skill \`accept-epic\` with the issue number. It reads no issue state, does not start or resume a run, and does not land. Before the start, it checks that this engine serves the contract version that the plugin of the selected host needs, and it exits ${exits.prerequisite} with the line of that check when it does not`,
    [],
  ),
  entry(
    'visual',
    true,
    [
      form('visual <n> <sha>', [], {
        ...helped(8, 'Starts a fresh session that makes the visual of a landed commit.'),
        passThrough: sessionCode,
      }),
    ],
    "Starts a fresh interactive session in the main checkout that makes the `visual-explainer` diff review of the landed commit `<sha>` of the issue `<n>`. It fetches the trunk from `origin` and refuses a commit that is not on it, and a commit whose page exists. The host writes `.celetis/scratch/visuals/<sha>.html` and opens it, changes no other file, and makes no commit. A host with no `visual-explainer` skill says so in the tab and writes no file. The board's Make visual starts this command",
    [],
  ),
  entry(
    'worktree',
    true,
    [
      form('worktree <n>', [], {
        ...changes,
        purpose:
          'Makes the lane worktree and the branch of an issue, or enters the existing ones, and prints the project root of the worktree.',
      }),
    ],
    'Makes the lane worktree and the branch of the issue, or enters the one that is there. It brings an existing branch up to the lane base, and prints the path of the project root in the worktree',
    ['done', 'repair'],
  ),
  entry(
    'worktree',
    true,
    [
      form('worktree --remove <n>', [], {
        ...changes,
        purpose: 'Removes the lane worktree and the branch of an issue that ended with no landing.',
      }),
    ],
    'Removes the lane worktree and the branch of an issue that ended with no landing by the script. It refuses while the issue is open and its branch has no merged PR, so close the issue first',
    ['done', 'repair'],
  ),
  entry(
    'land',
    true,
    [
      form("land <n> '<subject>'", [], {
        ...changes,
        purpose:
          'Lands the change of an issue on its lane base with the subject of its commit, by the landing of the project.',
      }),
    ],
    `Lands the change of the issue on its lane base by the \`landing\` field of \`.celetis.yaml\`. It is the one landing path of an agent for an issue. The master daemon runs the landing when one runs, else the command runs it. The command prints the output and exits with its status. It exits ${exits.prerequisite} for a daemon of another revision, ${exits.blocked} for no answer, and the code of another daemon refusal. It refuses an issue that is not ready. It exits ${exits.cleanup} when the change landed and its close, removal, or pull stopped; run it again. It exits ${exits.held} when the change is held. A marked issue (label \`also:<branch>\`) also merges the trunk into each marked branch. Such a stop keeps its exit class; a conflict or failed checks keeps the repair worktree \`repair-<hash>\``,
    ['done', 'repair', 'checks', 'cleanup', 'held', 'signal'],
  ),
  entry(
    'land',
    true,
    [
      form('land', [required('--branch', '<branch>'), optional('--remove')], {
        ...changes,
        purpose:
          'Lands a long-lived branch on the trunk as one merge commit, after the checks of that commit. `--remove` then removes the branch on origin, its worktrees, and the local branch, and it only removes a branch that has nothing to land. Run it only when the maintainer asks for the landing of that branch by name. No step of a lane runs it.',
      }),
      form('land', [required('--update', '<branch>')], {
        ...changes,
        purpose:
          'Merges the trunk into a long-lived branch as one merge commit, after the checks of that commit. The trunk does not move. Run it only when the maintainer asks for the update of that branch by name. No step of a lane runs it.',
      }),
    ],
    `Lands the commits that the branch has on \`origin\`, by the \`landing\` field of \`.celetis.yaml\`. It writes no issue. It exits ${exits.usage} for the trunk, for the branch of an issue, and with nothing to land. It exits ${exits.prerequisite} when \`--remove\` names a branch that something still uses, and ${exits.repair} for a conflict or a head that moved. It exits ${exits.cleanup} when the work landed and the removal stopped; run it again. With \`--update\`, it exits ${exits.usage} for the default branch and for a branch that is not on \`origin\`. It exits ${exits.done} when the branch has all of the trunk. It exits ${exits.prerequisite} when a repair worktree is not ready, and ${exits.repair} or ${exits.checks} with a kept repair worktree`,
    ['done', 'repair', 'checks', 'cleanup', 'signal'],
  ),
  entry(
    'issue',
    true,
    Object.values<ActDeclaration>(issueActs).map((act) =>
      form('numbered' in act ? ['issue', ...act.words] : ['issue', '<n>', ...act.words], act.flags, {
        read: act.read,
        purpose: act.purpose,
        ...('names' in act ? { names: act.names } : {}),
        ...(act.deprecated === undefined ? {} : { deprecated: act.deprecated }),
      }),
    ),
    `Makes each issue write of a session in the repository of the checkout. The acts other than the reads (\`view\`, \`list\`, \`state\`, \`epic-state\`), \`create\`, \`comment\`, \`link\`, \`blocked-by\`, \`priority\`, \`domain\`, and \`sync\` are workflow writes that the engine reads. With the local tracker, each write act pulls the local issues from origin before it writes and pushes them after it writes. When origin cannot be reached, the write stays local. The act prints a warning and keeps its exit code. Lifecycle acts write the comment heading before label changes. Before an act adds a label, it makes that label in the repository when it is missing. Each act refuses unmet prerequisites. \`docs/issue-tracker.md\`, "Conventions", gives each act`,
  ),
  entry(
    'next-step',
    true,
    [
      form('next-step <n>', [], { ...reads, purpose: 'Reads the next step of one issue.' }),
      form('next-step', [required('--open')], { ...reads, purpose: 'Reads the next step of each open issue.' }),
    ],
    'The resolver: the next step of one issue, or of each open issue',
  ),
  entry(
    'base',
    true,
    [
      form('base', [], {
        ...reads,
        purpose: 'Reads the proposed base of a new issue from the checkout, the default branch, and the trunk.',
      }),
    ],
    'Prints one JSON document, {"base":"<branch>","default":"<branch>","trunk":"<branch>"}, with the base that the checkout proposes for a new issue, the default branch, and the trunk. The base falls back to the trunk. It writes nothing, asks nothing, and reads no issue',
  ),
  entry(
    'events',
    true,
    [
      form('events', [optional('--after', '<id>')], {
        ...reads,
        purpose:
          'Reads the kept entries of the event record as JSON lines, oldest first, optionally only those after an entry.',
      }),
    ],
    `Prints each kept entry of the event record of the user as one JSON line, oldest first; \`--after <id>\` prints only the entries after that entry. \`engine/README.md\`, "The event record", gives the record. It exits ${exits.usage} for a relative \`CELETIS_HOME\`, ${exits.prerequisite} when the record lock is busy, and ${exits.blocked} for an unsafe folder, record file, or lock file`,
  ),
  entry(
    'attempts',
    true,
    [
      form('attempts <n>', [], {
        ...reads,
        purpose: 'Reads the attempt record of one issue and prints a table, oldest first.',
      }),
    ],
    `Prints each recorded session attempt of one issue as a table row, oldest first, with its start, end, work, host, model, effort, outcome, and code; an attempt with no end shows \`open\`. It reads only local files of the repository. \`engine/README.md\`, "The attempt record", gives the record. It exits ${exits.usage} for another form, a bad key, or a folder with no Git checkout, and ${exits.blocked} for an unsafe or unreadable folder`,
  ),
  entry(
    'config',
    true,
    [
      form('config <checkout> <plugin>', [], {
        ...reads,
        names: { '<checkout>': 'project' },
        purpose: 'Reads and validates `.celetis.yaml` of a project, and prints its configuration as one JSON line.',
      }),
    ],
    `The reader of \`.celetis.yaml\` for the agent. It first checks that \`<plugin>\` is a Celetis plugin: a folder whose \`.claude-plugin/plugin.json\` has \`"name": "celetis"\`. It then validates the whole file of \`<checkout>\`, and checks each \`custom\` key against \`<plugin>/skills/<key>/SKILL.md\`, a regular file with no symbolic link. It prints the configuration as one compact JSON line. \`--agent codex\` selects the act of the line for a file with a newer \`schema\`; it selects nothing else. It exits ${exits.usage} for another form, a folder that is not a Celetis plugin, or a missing or invalid file; the line names the field or the plugin folder`,
  ),
  entry(
    'capscore',
    true,
    [
      form(
        'capscore J V B N S X',
        [
          optional('--json'),
          optional('--bias', 'N'),
          optional('--attempt', 'N'),
          optional('--reviewer'),
          optional('--profile', 'FILE'),
          optional('--runtime-models', 'FILE'),
        ],
        {
          ...reads,
          names: digitNames,
          purpose: 'Reads the score and the model choice that the six digits of a task give.',
        },
      ),
    ],
    'Resolves the six digits. `--json` gives the score of the selected host and the host pair. With a Codex or OpenCode profile, it selects the profile by live runtime identity and needs `--runtime-models`; with no Codex profile, `dispatch.model` is null. With an OpenCode profile, it applies the nearest level variant of the slot model; OpenCode needs a profile',
  ),
  entry(
    'dispatch',
    true,
    dispatchForms,
    `Acts: ${[...new Set(dispatchForms.map(({ words }) => `\`${words[1]}\``))].join(', ')}. The task loop applies each returned pair. For a plan task, the acts \`next\`, \`gate\`, and \`review\` write the sheet of the child and return its whole prompt as \`prompt\`. The act \`gate\` runs the words after \`--\` with no shell in the checkout, and records the result. It returns the file of the gate output as \`log\`. For a plan task with an empty commit range, it runs no command and records nothing (exit ${exits.prerequisite}). It records nothing when the command cannot start (exit ${exits.usage}) or when a signal ends the command (exit ${exits.blocked}). It also records nothing when the review package fails (exit ${exits.prerequisite}). On Windows, a signal end is a recorded fail. The sheet is in the folder \`.celetis/scratch/build/<n>/\` of the checkout. The flag \`--sdd\` names the folder of the skill \`superpowers:subagent-driven-development\`. The flag \`--plugin\` names the plugin root. The flag \`--base\` names the commit before the first commit of the task, for a lost state file or a whole-task review. On Claude Code and OpenCode, the host hook gives each \`Agent\`, \`SendMessage\`, or \`subagent\` call to \`hook before\`, and its result to \`hook after\`. The engine refuses a wrong task-loop call before it runs, and records each execution (\`host-observed\`). On Codex, \`report\` records it (\`agent-reported\`). Records: \`/tmp/celetis-<uid>/dispatch/<host>-<session>.json\` on macOS and Linux; \`<os.tmpdir()>/celetis/dispatch/<host>-<session>.json\` on Windows. It exits ${exits.done} for a ready, reported, or closed result (also \`show\`), ${exits.usage} for bad usage or an invalid \`.celetis.yaml\`, ${exits.prerequisite} for a refusal or a busy dispatch lock, ${exits.blocked} for a setup failure, and ${exits.stop} when the engine stops the task. The act \`hook\` reads one hook input as JSON from stdin. The form \`before\` exits ${exits.done} and prints one refusal line for a refused call. An engine error of a call that names a dispatch is also a refused call. The form \`after\` exits ${exits.done} when it records or ignores the result. It exits ${exits.blocked} for an invalid input of a call that names a dispatch. It also exits ${exits.blocked} for a failure of the record step, also an engine error in that step. Both exit ${exits.internal} for an internal error outside the record step and ${exits.usage} for bad usage. The plugin hook turns each nonzero exit into 1, because Claude Code reads ${exits.usage} as a refusal of the call`,
    ['done', 'stop'],
    undefined,
    true,
  ),
  entry(
    'install',
    false,
    [form('install')],
    'Installs the engine from the release package or the clean branch checkout that it runs from ("First install"); takes no arguments',
  ),
  entry(
    'setup',
    true,
    [
      form('setup check', [], {
        ...changes,
        purpose:
          'Reads the values of .celetis.yaml, and checks that they are valid. It converts an older file in memory. It prints each change of the conversion on stderr. Then it prints the validated values of `.celetis.yaml` as `config` of one JSON line on stdout. When an older file has no hosts to take `agents.order` from, `config` is null. The same line holds `trunk`: the branch of the main checkout (`branch`), the default branch (`default`), and the field `trunk` (`named`, or null). With no field, on a branch of `origin` that is not the default branch, it exits 0. The session then asks whether to wire that branch.',
      }),
      form('setup write', [...setupOptions, optional('--priority-field')], {
        ...changes,
        purpose:
          'Makes a bounded owned refresh and removal. It writes the files that setup owns from the answers, and removes the ones that it no longer owns. It writes `agents.order` of .celetis.yaml from `--hosts`. When that order changes, it removes `agents.order` of .celetis.local.yaml. `--trunk <branch>` names the current branch as the trunk, and it writes the owned field `trunk`. It prints `setup: trunk: <trunk>` when the field is written or kept. `--domains-file <file>` holds the approved domains as a YAML mapping of name to text. It writes them as `domains` of .celetis.yaml when the file has no such field, and it warns and leaves the field when it is there. An unreadable or invalid file exits 2 before any write. With the tracker `github`, `--priority-field` creates the issue field `Priority` when the repository shows none. A creation that fails is a warning and changes no exit.',
      }),
      form('setup try', setupOptions, {
        passThrough: 'the exit code of the worktree setup script',
        ...changes,
        purpose: 'Makes the test lane of setup and runs the worktree setup there.',
      }),
      form('setup try', [required('--remove')], {
        ...changes,
        purpose: 'Removes the test lane of setup.',
      }),
      form('setup lane <path>', [], {
        ...changes,
        purpose: 'Runs the worktree setup in a lane that exists.',
      }),
      form('setup push', [], {
        ...changes,
        purpose:
          'Commits the planned paths of setup, deletions too, and pushes them to the trunk that `.celetis.yaml` names, else to the default branch.',
      }),
    ],
    'The deterministic part of `/celetis:setup`. Every setup run calls the engine; no product launcher is written',
  ),
  entry(
    'setup',
    true,
    [
      form('setup status', [], {
        ...helped(3, 'Reports each part of the required wiring that this checkout lacks; writes nothing.'),
        ...reads,
      }),
    ],
    `Reports the required wiring at the project root of the active checkout for the selected host, also from a subfolder or a lane worktree. The shared parts are \`origin\`, \`.celetis.yaml\` and its configured files, the Celetis block, the ignore and attribute lines, the setup record, and the workflow labels. With \`tracker: plane\`, it also checks the key, the server, the project, the role of the account, the states, and the labels of Plane. It reports a Plane server before v1.5.0 as a stop. For that host, it also reads the Claude imports and settings, the Codex restriction, or the OpenCode items of \`opencode.json\` and the plugin file \`.opencode/plugins/celetis.ts\`. Each finding is a stop or a suggestion (\`docs/setup.md\`, "\`setup status\`"). A valid \`.celetis.yaml\` with no field \`domains\` is a suggestion. When \`.celetis.yaml\` has the field \`trunk\`, it prints \`setup: trunk: <trunk>\`, which is no finding. For each deprecated field that \`.celetis.yaml\` has, it also prints \`setup: deprecated: .celetis.yaml: <field>: <text>; a later major version removes it\`, which is no finding. It writes nothing, runs no product file, and fetches nothing. In a checkout, a report with a finding ends with \`Run /celetis:setup in the main checkout: <path>\`. It exits ${exits.done} with no stop, ${exits.prerequisite} when missing or invalid wiring stops the work, and ${exits.blocked} when an observation is blocked`,
  ),
  entry(
    'agents',
    false,
    [
      form('agents read', [], helped(4, 'Reads the effective agent order and its version.')),
      form(
        ['agents', 'replace', "'<JSON>'"],
        [],
        helped(5, 'Writes the local order of .celetis.local.yaml using order and expectedVersion.'),
      ),
    ],
    `Reads the effective order of the main checkout: \`agents.order\` of \`.celetis.local.yaml\` when that file has it, else of \`.celetis.yaml\`. The form \`replace\` takes exactly \`order\` and \`expectedVersion\`, and writes \`agents.order\` of \`.celetis.local.yaml\`. It exits ${exits.usage} for a replacement that is not JSON or not a valid order, and for a \`.celetis.yaml\` or \`.celetis.local.yaml\` that does not validate. It exits ${exits.prerequisite} for a stale-edit conflict, and returns the latest order; a busy write lock also exits ${exits.prerequisite}, with no JSON. It exits ${exits.blocked} for an unreadable \`.celetis.local.yaml\` or an unsafe write lock. Repeating the current order succeeds`,
  ),
  entry(
    'update',
    false,
    [
      form('update', [], helped(1, 'Updates the engine and the plugin of each host; asks once.')),
      form('update check', [], helped(2, 'Shows the installed and the available revision of each part.')),
      form(
        'update',
        [required('--to', '<ref>')],
        helped(2, 'Moves each part to a branch or a release tag; asks once.'),
      ),
    ],
    `Updates the engine and the plugin of each host, and asks once in an interactive terminal. \`check\` is read-only: it prints one JSON array of the parts. \`--to <ref>\` moves each part to the head of the branch \`<ref>\` or to the release tag \`<ref>\` (\`vX.Y.Z\`). After an update or an up-to-date result, it runs \`celetis setup status\` in the main checkout of a project with \`.celetis.yaml\`. It prints what the project needs. For exit ${exits.done} or ${exits.prerequisite} of that command, it also prints each setup suggestion. This changes no exit code. \`plugins/celetis/README.md\`, "Updates", gives the steps. Any other form, and a \`<ref>\` that is no release tag and no valid branch name, exits ${exits.usage} with the usage line`,
  ),
  entry(
    'root',
    false,
    [form('root', [], helped(25, 'Prints the version folder that holds the running engine.'))],
    'Prints the version folder that holds the running engine. It takes no argument and runs in each folder',
  ),
  entry(
    'mcp',
    false,
    [form('mcp')],
    'Serves the agent forms as MCP tools over stdio, until its stdin closes. It needs an explicit `--agent <host>`: each tool call runs its form for that host, in the folder that the call names. The host starts it from the plugin manifest, and no skill runs it',
    ['done', 'signal'],
  ),
  entry(
    'entry',
    false,
    [form('entry hook contract|project')],
    'Gives one part of the entry of a skill to the `PreToolUse` hook of the Claude Code plugin. The plugin starts it with the hook input on stdin. It needs `--agent claude`. `contract` prints the contract of the invoked skill, and `project` prints the facts and the custom text of its checkout. Each part prints a `deny` with the reason for an invalid project file, and nothing for a skill of another plugin. The hook turns each nonzero exit into 1, so a failure never blocks the call',
  ),
  entry(
    'daemon',
    false,
    [form(['daemon', '--daemon'])],
    'The detached master daemon process of `daemon start`.',
    ['done', 'signal'],
    true,
  ),
  entry(
    'daemon',
    false,
    [
      form(
        ['daemon', '--session-start', '<dir>', '<daemon-pid>', '<host>', '<attempt>', '<recovery>', '<host-args>'],
        [],
        {
          passThrough: sessionCode,
        },
      ),
    ],
    'The waiting session of a daemon run.',
    [],
    true,
  ),
  entry(
    'daemon',
    false,
    [form('daemon --prepare-state queue'), form('daemon --prepare-state session <n>')],
    'The state preparation of the daemon.',
    ['done'],
    true,
  ),
  entry(
    'message-router',
    false,
    [form('message-router check')],
    'Gives the waiting mail of the message router to the hooks of the Claude Code plugin or to the OpenCode project plugin. The caller writes its input on stdin.',
    ['done'],
    true,
  ),
];

export const launcherForms: readonly Form[] = [
  form([]),
  form('help', [], helped(27, 'Prints this list.')),
  form('--help'),
  form('-h'),
  form('--version', [], helped(26, 'Prints the revision of the engine.')),
];

const helpRows = [...commands.filter(({ internal }) => !internal).flatMap(({ forms }) => forms), ...launcherForms]
  .flatMap((each) =>
    each.help
      ? [
          {
            order: each.help.order,
            summary: each.help.summary,
            text: `celetis ${formText({ ...each, flags: each.flags.filter(({ optional }) => !optional) })}`,
          },
        ]
      : [],
  )
  .sort((a, b) => a.order - b.order);
const helpWidth = Math.max(...helpRows.map(({ text }) => text.length));

export const helpText = [
  'usage: celetis [--agent <host>] <command> [<argument>...]',
  '',
  ...helpRows.map(({ text, summary }) => `  ${text.padEnd(helpWidth)}  ${summary}`),
  '',
  'In a terminal, --agent claude|codex|opencode is optional. CELETIS_AGENT is an explicit choice too.',
  'With neither, the first host of agents.order applies: .celetis.local.yaml, else .celetis.yaml.',
  'The skills run the other commands. plugins/celetis/docs/commands.md, in the folder that celetis root',
  'prints, lists all of them.',
].join('\n');

const hinted: ReadonlySet<CommandName> = new Set([
  'accept-epic',
  'assist',
  'base',
  'capscore',
  'chief',
  'coordinator',
  'attempts',
  'events',
  'install',
  'intake',
  'issue',
  'land',
  'next-step',
  'run',
  'setup',
  'update',
  'visual',
  'worktree',
]);

export function usageLine(command: CommandName): string {
  const own = commands.filter((each) => each.command === command && !each.internal);
  return `celetis ${own[0]?.agent ? '--agent <host> ' : ''}${own.flatMap((each) => each.forms.map(formText)).join(' | ')}`;
}

export const usageText = (command: CommandName, ...detail: string[]): string =>
  [usageLine(command), ...detail, ...(hinted.has(command) ? [updateHint] : [])].join('\n');

export const usage = (command: CommandName, ...detail: string[]): string => `usage: ${usageText(command, ...detail)}`;

export const pluginContractFile = 'contract.json';
export const servedContractsFile = 'engine/lib/contract/versions.json';

const pluginRecord = z.strictObject({ contract: count });
const servedRecord = z.strictObject({
  serves: z
    .array(z.strictObject({ contract: count, digest: digestText }))
    .min(1)
    .refine((entries) => new Set(entries.map(({ contract }) => contract)).size === entries.length),
});

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function pluginContract(text: string): number | null {
  const record = pluginRecord.safeParse(parsed(text));
  return record.success ? record.data.contract : null;
}

export function servedContracts(text: string): ReadonlyMap<number, string> | null {
  const record = servedRecord.safeParse(parsed(text));
  return record.success ? new Map(record.data.serves.map(({ contract, digest }) => [contract, digest])) : null;
}

export type StepHeader = Readonly<{
  issue: IssueKey;
  step: string;
  host: string;
  main: string;
  pluginRoot: string;
  landing: string;
  chief?: boolean;
  recovery?: boolean;
}>;

export function stepHeader(facts: StepHeader): string {
  return [
    'Celetis step session',
    '- step session: yes',
    `- issue: #${facts.issue}`,
    `- step: ${facts.step}`,
    `- host: ${facts.host}`,
    `- main checkout: ${facts.main}`,
    `- plugin root: ${facts.pluginRoot}`,
    `- landing: ${facts.landing}`,
    ...(facts.chief ? ['- chief: yes'] : []),
    ...(facts.recovery ? ['- recovery: yes'] : []),
  ].join('\n');
}

export function acceptHeader(facts: Pick<StepHeader, 'issue' | 'host' | 'main' | 'pluginRoot'>): string {
  return [
    'Celetis acceptance session',
    `- issue: #${facts.issue}`,
    `- host: ${facts.host}`,
    `- main checkout: ${facts.main}`,
    `- plugin root: ${facts.pluginRoot}`,
    '- chief: yes',
  ].join('\n');
}
