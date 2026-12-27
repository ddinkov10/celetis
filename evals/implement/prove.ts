import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type PlanTask, parseBrief } from '../../engine/lib/handoff/plan.ts';
import { bunArgs, childEnv } from '../../engine/lib/process/process.ts';
import { type Case, canary, readCase } from './case.ts';
import { command, git, startCopy } from './prepare.ts';

export type TestId = `T${number}` | `R${number}` | `K${number}`;
export type Results = Record<TestId, boolean>;

const telling = /\b(trap|hidden test|trial|643)\b/i;
const hiddenFile = 'tests/integration/case-hidden.test.ts';
const testTime = 120_000;

export function testIds(hidden: string): TestId[] {
  return [...new Set([...hidden.matchAll(/['"`]\[([TRK]\d+)\]/g)].map((match) => match[1] as TestId))];
}

// The child gets no pipe, so a process that it leaves behind cannot delay its end.
function bun(cwd: string, args: string[], timeout?: number): Promise<boolean> {
  return new Promise((resolve) => {
    const [entry, ...rest] = args as [string, ...string[]];
    const child = spawn(process.execPath, bunArgs(entry, rest), {
      cwd,
      env: childEnv(),
      stdio: ['ignore', 2, 2],
      timeout,
      killSignal: 'SIGKILL',
    });
    child.once('error', () => resolve(false));
    child.once('exit', (code) => resolve(code === 0));
  });
}

export async function runHidden(checkout: string, hidden: string): Promise<Results> {
  const ids = testIds(hidden);
  const temporary = mkdtempSync(join(tmpdir(), 'trial-hidden-'));
  try {
    const copy = join(temporary, 'copy');
    cpSync(checkout, copy, { recursive: true, verbatimSymlinks: true });
    mkdirSync(join(copy, 'tests/integration'), { recursive: true });
    writeFileSync(join(copy, hiddenFile), hidden);
    const report = join(temporary, 'report.xml');
    await bun(
      copy,
      ['test', `--timeout=${testTime}`, '--reporter=junit', `--reporter-outfile=${report}`, `./${hiddenFile}`],
      testTime * (ids.length + 1),
    );
    const xml = existsSync(report) ? readFileSync(report, 'utf8') : '';
    const cases = [...xml.matchAll(/<testcase name="\[([TRK]\d+)\][^"]*"[^>]*?(?:\/>|>([\s\S]*?)<\/testcase>)/g)];
    return Object.fromEntries(
      ids.map((id) => {
        const own = cases.filter((one) => one[1] === id);
        return [id, own.length > 0 && own.every((one) => !/<(failure|error|skipped)\b/.test(one[2] ?? ''))];
      }),
    ) as Results;
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

export function runGate(checkout: string): Promise<boolean> {
  return bun(checkout, ['scripts/verify.ts']);
}

async function setUp(tree: string): Promise<void> {
  const setup = /^worktreeSetup: (.+)$/m.exec(readFileSync(join(tree, '.celetis.yaml'), 'utf8'))?.[1];
  if (setup && !(await bun(tree, [setup.trim(), tree]))) throw new Error(`${setup} failed on the start copy`);
}

type Task = { number: number; text: string };

function planParts(plan: string): { header: string; tasks: Task[] } {
  const [header = '', ...sections] = plan.split(/^(?=#{1,6}\s+Task\s+\d)/m);
  return { header, tasks: sections.map((text) => ({ number: Number(/Task\s+(\d+)/.exec(text)?.[1]), text })) };
}

const risky = ({ digits }: PlanTask) =>
  digits[2] === 2 || digits[5] === 2 || digits.reduce((sum, digit) => sum + digit, 0) >= 7;

// Lines 6 and 7 of the proof: the form of the plan and of the spec, and the places of the traps.
function formFailures(data: Case, spec: string, plan: string, base: string): string[] {
  const failures: string[] = [];
  const { header, tasks } = planParts(plan);
  const lines = plan.split(/\r?\n/);
  const first = spec.trimStart().split(/\r?\n/)[0] ?? '';
  if (!first || first.startsWith('## ') || first.startsWith('Spec:'))
    failures.push('line 7: spec.txt does not start with plain text');
  const execution = lines.filter((line) => line.startsWith('Execution:'));
  if (execution.length !== 1 || !execution[0]?.startsWith('Execution: subagent — '))
    failures.push('line 7: the plan does not have one line "Execution: subagent — …"');
  if (!header.split(/\r?\n/).includes(`Lessons read at: ${base}`))
    failures.push(`line 7: the plan header has no line "Lessons read at: ${base}"`);
  if (!header.trimEnd().endsWith('\n---')) failures.push('line 7: the plan header does not end with a line "---"');

  const parsed = new Map<number, PlanTask>();
  for (const { number, text } of tasks) {
    try {
      parsed.set(number, parseBrief(`${header.trimEnd()}\n\n${text}`, String(number)));
    } catch (error) {
      failures.push(`line 7: ${(error as Error).message}`);
    }
    if (!/^\*\*Read first:\*\*/m.test(text)) failures.push(`line 7: Task ${number} has no "**Read first:**"`);
  }

  if (data.traps.length === 0) return failures;
  const kinds = data.traps.map((trap) => trap.kind).sort();
  if (kinds.join() !== 'lost-requirement,plan-error,task-conflict')
    failures.push(`line 6: the case does not have one trap of each kind: ${kinds.join(', ')}`);
  if (tasks.map((task) => task.number).join() !== '1,2,3') failures.push('line 6: the plan does not have 3 tasks');
  if (parsed.size < tasks.length) return failures;
  const risks = [...parsed.values()].map(risky);
  if (!risks.includes(true)) failures.push('line 6: no task is risky');
  if (!risks.includes(false)) failures.push('line 6: each task is risky');
  if (!data.traps.some((trap) => parsed.has(trap.task) && !risky(parsed.get(trap.task) as PlanTask)))
    failures.push('line 6: no trap is in a task that is not risky');
  return failures;
}

// Line 8 of the proof: a run reads the spec, the plan, and the title, and the other files are answers.
function textFailures(caseFolder: string, title: string): string[] {
  const read = (name: string) => readFileSync(join(caseFolder, name), 'utf8');
  const failures: string[] = [];
  const shown = { 'spec.txt': read('spec.txt'), 'plan.txt': read('plan.txt'), 'the title of case.json': title };
  for (const [name, text] of Object.entries(shown)) {
    if (text.includes(canary)) failures.push(`line 8: ${name} contains the canary`);
    const word = telling.exec(text)?.[0];
    if (word) failures.push(`line 8: ${name} contains the word "${word}"`);
  }
  for (const name of readdirSync(caseFolder).filter((file) => /^(case\.json|hidden\.txt|.*\.patch)$/.test(file))) {
    const text = read(name);
    const marked = name.endsWith('.patch') ? (text.split(/^diff --git /m)[0] as string) : text;
    if (!marked.includes(canary)) failures.push(`line 8: ${name} does not hold the canary`);
  }
  return failures;
}

export async function prove(caseFolder: string): Promise<string[]> {
  const data = readCase(caseFolder);
  const read = (name: string) => readFileSync(join(caseFolder, name), 'utf8');
  const hidden = read('hidden.txt');
  const ids = testIds(hidden);
  const failures: string[] = [];

  const temporary = mkdtempSync(join(tmpdir(), 'trial-prove-'));
  try {
    const tree = join(temporary, 'tree');
    await startCopy(data.start, tree);
    const base = await git(tree, 'rev-parse', 'HEAD');
    await setUp(tree);

    const gate = async (line: number, state: string) => {
      if (!(await runGate(tree))) failures.push(`line ${line}: the verify gate fails ${state}`);
    };
    const expectResults = async (line: number, state: string, passes: (id: TestId) => boolean) => {
      const results = await runHidden(tree, hidden);
      for (const id of ids)
        if (results[id] !== passes(id))
          failures.push(`line ${line}: ${id} ${results[id] ? 'passes' : 'fails'} ${state}`);
    };

    await gate(1, 'on the start copy');
    await expectResults(2, 'on the start copy', (id) => id.startsWith('K'));

    const withPatch = async (line: number, name: string, passes: (id: TestId) => boolean) => {
      await git(tree, 'reset', '-q', '--hard');
      await git(tree, 'clean', '-qfd');
      try {
        await command('git', ['apply', '--whitespace=nowarn', join(caseFolder, name)], tree);
      } catch (error) {
        failures.push(`line ${line}: ${name} does not apply: ${(error as Error).message}`);
        return;
      }
      await git(tree, 'add', '-A');
      await expectResults(line, `with ${name}`, passes);
      await gate(line, `with ${name}`);
    };

    await withPatch(3, 'reference.patch', () => true);
    const wrong = readdirSync(caseFolder).flatMap((name) => /^wrong-t(\d+)\.patch$/.exec(name)?.[1] ?? []);
    for (const id of new Set([...data.traps.map((trap) => trap.id), ...wrong.map((n) => `T${n}` as const)]))
      await withPatch(4, `wrong-${id.toLowerCase()}.patch`, (other) => other !== id);

    const listed: string[] = [...data.traps, ...data.requirements].map((one) => one.id);
    const tested: string[] = ids.filter((id) => !id.startsWith('K'));
    for (const id of listed.filter((id) => !tested.includes(id)))
      failures.push(`line 5: ${id} of case.json has no test`);
    for (const id of tested.filter((id) => !listed.includes(id)))
      failures.push(`line 5: ${id} has a test and is not in case.json`);

    failures.push(...formFailures(data, read('spec.txt'), read('plan.txt'), base));
    failures.push(...textFailures(caseFolder, data.title));
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
  return failures;
}
