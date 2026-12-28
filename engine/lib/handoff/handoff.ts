import { lstat, mkdir, readFile, stat } from 'node:fs/promises';
import { basename, resolve, sep } from 'node:path';
import type { Dispatch } from '../capability/dispatch-record.ts';
import { HostError } from '../command/errors.ts';
import type { Host } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { lessonRules, type RuleEntry } from '../lesson/lookup.ts';
import { LessonError, type LessonSnapshot } from '../lesson/record.ts';
import { readBlobs, resolveCommit } from '../lesson/revision.ts';
import { readLessonIndex } from '../lesson/store.ts';
import { git, runGit } from '../process/git.ts';
import { childEnv, run } from '../process/process.ts';
import { writeAtomic } from '../state/state.ts';
import type { IssueKey } from '../tracker/key.ts';
import { changedItems, decisionForms, mergeParents, openDecisions } from './decisions.ts';
import { findingsOf, headingForm, lineFaults, lineForms, roundFaults } from './findings.ts';
import { type ChildGap, lessonCure, PlanError, type PlanTask, parseBrief } from './plan.ts';
import {
  decisionsOf,
  type Lesson,
  lessonPathsOf,
  missingPlaceholder,
  promptText,
  type SheetInput,
  type SheetKind,
  sheetText,
  templates,
} from './sheet.ts';
import { type Cause, type TaskState, taskState } from './state.ts';

export class HandoffError extends HostError {}

type HandoffInput = Readonly<{
  checkout: string;
  issue: IssueKey;
  task: string;
  sdd: string;
  plugin: string;
  host: Host;
  custom: string;
}>;

type Rules = Readonly<{ lessons: Lesson[]; changed: Lesson[] }>;

export type Handoff = HandoffInput &
  Rules &
  Readonly<{ bash: string; folder: string; brief: string; report: string; plan: PlanTask }>;

const refuse = (reason: string) => new HandoffError(reason, exits.prerequisite);
const setup = (reason: string) => new HandoffError(reason, exits.blocked);
const slashed = (path: string) => path.split(sep).join('/');
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
export const planOf = (issue: IssueKey): string => `.celetis/scratch/plans/${issue}.md`;
export const workspaceOf = (checkout: string, issue: IssueKey): string =>
  `${slashed(checkout)}/.celetis/scratch/build/${issue}`;

async function isFile(path: string): Promise<boolean> {
  return (await stat(path).catch(() => null))?.isFile() ?? false;
}

async function textOf(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw setup(`cannot read ${path}: ${message(error)}`);
  }
}

async function save(path: string, text: string): Promise<void> {
  try {
    await writeAtomic(path, text);
  } catch (error) {
    throw setup(`cannot write ${path}: ${message(error)}`);
  }
}

async function checkParts(sdd: string, plugin: string): Promise<void> {
  for (const path of [
    `${sdd}/scripts/task-brief`,
    `${sdd}/scripts/review-package`,
    `${plugin}/references/procedures/build-briefs.md`,
  ])
    if (!(await isFile(path))) throw setup(`a part of the build is missing: ${path}`);
  for (const kind of Object.keys(templates) as SheetKind[]) {
    const path = `${sdd}/${templates[kind].file}`;
    const template = await textOf(path);
    if (template === null) throw setup(`a part of the build is missing: ${path}`);
    const name = missingPlaceholder(kind, template);
    if (name) throw setup(`the template ${path} has no placeholder ${name}`);
  }
}

// The bash that Windows finds first on PATH can be the one of WSL, which cannot read a Windows path.
export async function findBash(): Promise<string> {
  if (process.platform !== 'win32') {
    const found = Bun.which('bash', { PATH: childEnv().PATH });
    if (found) return found;
    throw setup('bash is not on PATH');
  }
  const core = (await runGit(['--exec-path'])).stdout.trim();
  const path = resolve(core, '../../../bin/bash.exe');
  if (core && (await isFile(path))) return path;
  throw setup(`Git for Windows has no bash: ${path}`);
}

async function script(
  handoff: { checkout: string; sdd: string; bash: string },
  name: string,
  args: string[],
): Promise<string> {
  const result = await run(handoff.bash, [`${handoff.sdd}/scripts/${name}`, ...args], { cwd: handoff.checkout });
  if (result.code !== 0) throw refuse(result.stderr.trim() || `${name} failed (exit ${result.code})`);
  return result.stdout;
}

export function rulesOf(
  snapshot: LessonSnapshot,
  names: readonly string[],
  changedPaths: ReadonlySet<string> | undefined,
): Rules {
  const lessons: Lesson[] = [];
  const changed = new Map<string, Lesson>();
  const read = (name: string) => lessonRules(snapshot, [name]).lessons[0] as RuleEntry;
  for (const name of names) {
    const seen = new Set([name]);
    let entry = read(name);
    while (entry.state === 'superseded' && entry.replacement && !seen.has(entry.replacement)) {
      seen.add(entry.replacement);
      entry = read(entry.replacement);
    }
    if (entry.state === 'missing')
      throw refuse(`the lesson store of the checkout has no lesson ${entry.name}. ${lessonCure}`);
    if (entry.state === 'active' && entry.name === name) lessons.push(entry);
    else if (entry.state === 'active') changed.set(entry.path, entry);
  }
  for (const { name, path } of snapshot.active) {
    const entry = changedPaths?.has(path) ? read(name) : null;
    if (entry?.state === 'active') changed.set(path, entry);
  }
  for (const { path } of lessons) changed.delete(path);
  return { lessons, changed: [...changed.values()].sort((a, b) => (a.path < b.path ? -1 : 1)) };
}

async function readRules(checkout: string, plan: PlanTask): Promise<Rules> {
  const since = await resolveCommit(checkout, plan.readAt);
  if (since === null)
    throw refuse(`the line "Lessons read at:" names the unknown revision ${plan.readAt}. ${lessonCure}`);
  try {
    const index = await readLessonIndex(checkout, since);
    return rulesOf(index.snapshot, plan.lessons, index.changed);
  } catch (error) {
    if (error instanceof LessonError)
      throw new HandoffError(error.message, error.code === exits.usage ? exits.prerequisite : error.code);
    throw error;
  }
}

// With no plan file, task-brief and review-package use the default workspace of Superpowers.
async function requirePlan(checkout: string, issue: IssueKey): Promise<string> {
  const plan = planOf(issue);
  if (!(await isFile(`${checkout}/${plan}`))) throw refuse(`the checkout has no plan ${plan}`);
  return plan;
}

export async function prepare(input: HandoffInput): Promise<Handoff> {
  const { issue, task } = input;
  const checkout = slashed(input.checkout);
  const sdd = slashed(input.sdd);
  const plugin = slashed(input.plugin);
  await checkParts(sdd, plugin);
  const bash = await findBash();

  const planFile = await requirePlan(checkout, issue);
  const folder = workspaceOf(checkout, issue);
  try {
    await mkdir(folder, { recursive: true });
  } catch (error) {
    throw setup(`cannot write ${folder}: ${message(error)}`);
  }
  const brief = `${folder}/task-${task}-brief.md`;
  const written = await script({ checkout, sdd, bash }, 'task-brief', [planFile, task, brief]);
  const text = await textOf(brief);
  if (text === null) throw setup(`task-brief did not write ${brief}: ${written.trim()}`);

  let plan: PlanTask;
  try {
    plan = parseBrief(text, task);
  } catch (error) {
    if (error instanceof PlanError) throw refuse(`${planFile}: ${error.message}`);
    throw error;
  }
  const rules = await readRules(checkout, plan);
  return {
    ...input,
    ...rules,
    checkout,
    sdd,
    plugin,
    bash,
    folder,
    brief,
    plan,
    report: `${folder}/task-${task}-report.md`,
  };
}

const stateFile = (handoff: Handoff) => `${handoff.folder}/task-${handoff.task}.json`;

export async function readState(handoff: Handoff): Promise<TaskState | null> {
  try {
    return taskState.parse(JSON.parse(await readFile(stateFile(handoff), 'utf8')));
  } catch {
    return null;
  }
}

export async function writeState(handoff: Handoff, state: TaskState): Promise<void> {
  await save(stateFile(handoff), `${JSON.stringify(state)}\n`);
}

export async function hasEarlierWork(handoff: Handoff): Promise<boolean> {
  return (await isFile(handoff.report)) || (await lstat(stateFile(handoff)).catch(() => null)) !== null;
}

export const lostState = (handoff: Handoff): HandoffError =>
  refuse(
    `${stateFile(handoff)} is lost, unreadable, or invalid, and Task ${handoff.task} has earlier work. Run \`dispatch next ${handoff.issue} ${handoff.task} implementer\` with \`--base <commit>\`, the commit before the first commit of the task.`,
  );

export function reviewedOf(handoff: Handoff, state: TaskState): string {
  if (state.reviewed === null)
    throw refuse(
      `Task ${handoff.task} has no reviewed commit. Pass the gate of the task again, then start its reviewer.`,
    );
  return state.reviewed;
}

export function checkAnswers(lessons: readonly Lesson[], ledger: string, task: string, ledgerPath: string): void {
  const answers = decisionsOf(ledger, task).map((line) => line.replace(/^[-*+]\s+/, ''));
  const missing = lessons.flatMap(({ path, rule }) => {
    if (!rule.replace(/\s+/g, ' ').includes('For Task <N>: ')) return [];
    const start = `For Task ${task}: ${basename(path, '.md')}: `;
    return answers.some((line) => line.startsWith(start)) ? [] : [`${path} needs a line that starts \`${start}\``];
  });
  if (missing.length)
    throw refuse(
      `Task ${task} has no answer for a lesson that asks for one: ${missing.join('; ')}. Add each line to ${ledgerPath}, then run the act again. When the task needs nothing from the rule, the line ends with \`none, because <reason>\`.`,
    );
}

export async function requireAnswers({ lessons, folder, task }: Handoff): Promise<void> {
  const ledger = `${folder}/progress.md`;
  checkAnswers(lessons, (await textOf(ledger)) ?? '', task, ledger);
}

export function checkChildren(gap: ChildGap | null, task: string, planFile: string): void {
  if (gap === null) return;
  throw refuse(
    `Task ${task} does not name the child agents of ${gap.procedures.join(' and ')}: ${gap.missing.join(', ')}. Give the task in ${planFile} the line \`**Child agents:** ${gap.required.join(', ')}\`, or \`**Child agents:** none, because <reason>\`. The task has one such line, because the first one counts. Then run the act again.`,
  );
}

export async function findingsFile(handoff: Handoff, path: string): Promise<string> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (error) {
    throw refuse(`cannot read the findings file ${path}: ${message(error)}`);
  }
  if (!text.trim()) throw refuse(`the findings file ${path} is empty`);
  const faults = roundFaults(text, (await textOf(handoff.report)) ?? '');
  if (faults.length)
    throw refuse(
      `the findings file ${path} is not usable: ${faults.join('; ')}. Give each finding the heading \`${headingForm}\`, with an ID that no earlier finding has.`,
    );
  return slashed(path);
}

export async function requireFindingLines(handoff: Handoff, state: TaskState): Promise<void> {
  const { findings } = state;
  if (findings === null) return;
  const text = await readFile(findings, 'utf8').catch(() => '');
  if (!text.trim())
    throw refuse(
      `the findings file ${findings} is lost, empty, or not readable. Write it again at the same path with the same IDs and the same marks, then run the gate again.`,
    );
  const found = findingsOf(text);
  if (!found.length) return;
  const range = `${state.start}..HEAD`;
  // The flags keep the hunks and the paths the same whatever the Git config of the person or the project says.
  const diff = await runGit(
    [
      '-c',
      'core.quotePath=false',
      'diff',
      '-U3',
      '--inter-hunk-context=0',
      '--find-renames',
      '--src-prefix=a/',
      '--dst-prefix=b/',
      '--no-relative',
      '--no-ext-diff',
      '--no-textconv',
      '--no-color',
      range,
    ],
    { cwd: handoff.checkout },
  );
  if (diff.code !== 0) throw refuse(`git diff ${range} failed: ${diff.stderr.trim()}`);
  const faults = lineFaults(found, (await textOf(handoff.report)) ?? '', diff.stdout);
  const marked = found.filter((finding) => finding.byOutput).length;
  const whom = marked ? 'For each finding with no mark' : 'For each';
  const offer =
    marked === found.length ? '' : `${whom}, the report needs the line \`${lineForms[0]}\` or \`${lineForms[1]}\`. `;
  if (faults.length)
    throw refuse(
      `the report ${handoff.report} does not cover the findings of the fix diff ${range}: ${faults.join('; ')}. ${offer}Run \`dispatch next ${handoff.issue} ${handoff.task} implementer\`, then the gate again.`,
    );
}

const records = 'docs/adr/';

async function recordsAt(checkout: string, commit: string): Promise<Map<string, string>> {
  const listed = await git(['ls-tree', '-z', commit, '--', records], checkout);
  const blobs = new Map<string, string>();
  for (const line of listed.split('\0')) {
    const [entry = '', path = ''] = line.split('\t');
    const [mode = '', , id = ''] = entry.split(' ');
    const name = path.slice(records.length);
    if (mode.startsWith('100') && name.endsWith('.md') && name !== 'README.md' && name !== 'template.md')
      blobs.set(name.slice(0, -3), id);
  }
  return blobs;
}

async function changedDecisions(checkout: string, issued: string) {
  const head = await resolveCommit(checkout, 'HEAD');
  if (head === null) return null;
  const merges = await git(['rev-list', '--first-parent', '--merges', '--timestamp', '--parents', head], checkout);
  const parents = mergeParents(merges, issued);
  if (parents === null) return null;
  const base = await runGit(['merge-base', ...parents], { cwd: checkout });
  if (base.code === 1 && !base.stdout) return null;
  if (base.code !== 0) throw refuse(`git merge-base failed (exit ${base.code}): ${base.stderr.trim()}`);
  const old = base.stdout.trim();
  const [then, now] = [await recordsAt(checkout, old), await recordsAt(checkout, head)];
  const before = [...then].filter(([name, id]) => now.get(name) !== id).map(([, id]) => id);
  const after = [...now].filter(([name, id]) => then.get(name) !== id);
  const ids = [...before, ...after.map(([, id]) => id)];
  const texts = (await readBlobs(checkout, ids)).map((blob) => blob.toString('utf8'));
  const changed = changedItems(
    texts.slice(0, before.length),
    new Map(after.map(([name], index) => [name, texts[before.length + index] as string])),
  );
  return { changed, old };
}

export async function requireDecisionLines(
  checkout: string,
  issue: IssueKey,
  task: string,
  issued: string,
): Promise<void> {
  const found = await changedDecisions(checkout, issued).catch((error) => {
    throw error instanceof HostError ? refuse(error.message) : error;
  });
  if (!found?.changed.size) return;
  const report = `${workspaceOf(checkout, issue)}/task-${task}-report.md`;
  const open = openDecisions(found.changed, (await textOf(report)) ?? '');
  if (open.length)
    throw refuse(
      `the report ${report} leaves out changed decisions of ${found.old.slice(0, 12)}..HEAD: ${open.join('; ')}. The number of an item counts each top-level list item and paragraph of the decision section, from 1. Each item needs the line \`${decisionForms[0]}\` or \`${decisionForms[1]}\`. Run \`dispatch next ${issue} ${task} implementer\`, then the gate again.`,
    );
}

// Short names keep the path below the length limit of Windows.
const packageFile = (handoff: Handoff, start: string, head: string) =>
  `${handoff.folder}/review-${start.slice(0, 12)}..${head.slice(0, 12)}.diff`;

export async function reviewPackage(handoff: Handoff, start: string, head: string): Promise<string> {
  const plan = await requirePlan(handoff.checkout, handoff.issue);
  const path = packageFile(handoff, start, head);
  await script(handoff, 'review-package', [plan, start, head, path]);
  return path;
}

function roleInput(handoff: Handoff, dispatch: Dispatch, state: TaskState) {
  if (dispatch.role === 'implementer') return { kind: 'implementer' } as const;
  const head = reviewedOf(handoff, state);
  const diff = packageFile(handoff, state.start, head);
  return state.findings === null
    ? ({ kind: 'reviewer', base: state.start, head, diff } as const)
    : ({ kind: 're-review', findings: state.findings, fixBase: state.start, head, diff } as const);
}

export async function childPrompt(
  handoff: Handoff,
  dispatch: Dispatch,
  state: TaskState,
  cause: Cause,
): Promise<string> {
  const { folder, task, plan, lessons, changed, report } = handoff;
  const sheet = `${folder}/task-${task}-${dispatch.role}.md`;
  const earlier = lessonPathsOf((await textOf(sheet)) ?? '');
  const current = new Set([...lessons, ...changed].map(({ path }) => path));
  const input: SheetInput = {
    ...handoff,
    ...roleInput(handoff, dispatch, state),
    title: plan.title,
    decisions: decisionsOf((await textOf(`${folder}/progress.md`)) ?? '', task),
  };
  await save(sheet, sheetText(input));
  return promptText({
    issued: dispatch.line,
    reason: plan.reason,
    sheet,
    action: dispatch.action,
    cause,
    report: dispatch.role === 'implementer' && (await isFile(report)) ? report : null,
    withdrawn: earlier.filter((path) => !current.has(path)),
    fix:
      dispatch.role === 'implementer' && state.findings !== null
        ? { findings: state.findings, report, start: state.start }
        : null,
  });
}
