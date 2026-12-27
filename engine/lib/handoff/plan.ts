import { capPrefix } from '../contract/contract.ts';

export class PlanError extends Error {}

export type PlanTask = Readonly<{
  title: string;
  digits: number[];
  bias: number;
  reason: string;
  lessons: string[];
  readAt: string;
  unnamed: ChildGap | null;
}>;

export type ChildGap = Readonly<{ procedures: string[]; missing: string[]; required: string[] }>;

export const lessonCure =
  'Run "The finding" of task-lessons.md one time, correct the lines in the local plan, and run the act again.';
const capLine = new RegExp(
  `^${capPrefix} J(\\d+) V(\\d+) B(\\d+) N(\\d+) S(\\d+) X(\\d+) = \\d+(?: \\+b(-?\\d+))?(?: →.*)?$`,
);
const reasonLine = /^CAP reason: (\S.*)$/;
const readAtLine = /^Lessons read at: (.*)$/;
const lessonLine = /^\s*(?:(?:[-*+]|\d+[.)])\s+)?`\.celetis\/lessons\/([A-Za-z0-9][\w.-]*)\.md`/;
const childrenLine = /^\s*(?:(?:[-*+]|\d+[.)])\s+)?(?:\*\*Child agents:\*\*|Child agents:)(.*)$/;
const childProcedures: Readonly<Record<string, readonly string[]>> = {
  '<plugin>/references/procedures/design/review.md': ['Assessment A', 'Assessment B'],
  '<plugin>/references/procedures/design/motion-pass.md': ['impeccable-motion-reviewer'],
};
const fence = /^\s*(`{3,}(?=[^`]*$)|~{3,})(.*)$/;

export function openLines(lines: readonly string[]): { line: string; index: number }[] {
  const kept: { line: string; index: number }[] = [];
  let open: string | null = null;
  lines.forEach((line, index) => {
    const mark = fence.exec(line);
    if (open === null) {
      if (mark) open = mark[1] as string;
      else kept.push({ line, index });
    } else if (mark && mark[1]?.[0] === open[0] && (mark[1] as string).length >= open.length && !mark[2]?.trim()) {
      open = null;
    }
  });
  return kept;
}

function taskStart(lines: readonly string[], task: string): number {
  const heading = new RegExp(`^#{1,6}\\s+Task\\s+${task}(?!\\d)`);
  const kept = openLines(lines).filter(({ line }) => line !== '');
  const at = kept.findLastIndex(({ line }, i) => heading.test(line) && kept[i - 1]?.line === '---');
  return kept[at]?.index ?? -1;
}

function childGap(own: readonly string[]): ChildGap | null {
  const run = Object.entries(childProcedures).filter(([procedure]) => own.some((line) => line.includes(procedure)));
  const value =
    own
      .map((line) => childrenLine.exec(line))
      .find((match) => match !== null)?.[1]
      ?.trim() ?? '';
  if (/^none, because \s*\S/.test(value)) return null;
  const named = (name: string) => new RegExp(`(?<![\\p{L}\\p{N}_-])${name}(?![\\p{L}\\p{N}_-])`, 'u').test(value);
  const open = run.filter(([, names]) => !names.every(named));
  if (!open.length) return null;
  return {
    procedures: open.map(([procedure]) => procedure),
    missing: open.flatMap(([, names]) => names.filter((name) => !named(name))),
    required: run.flatMap(([, names]) => names),
  };
}

export function parseBrief(brief: string, task: string): PlanTask {
  const lines = brief.split(/\r?\n/).map((line) => line.trimEnd());
  const start = taskStart(lines, task);
  if (start < 0) throw new PlanError(`the brief has no heading of Task ${task} after its line of dashes`);
  const heading = lines[start] as string;
  const title = heading.replace(new RegExp(`^#{1,6}\\s+Task\\s+${task}\\s*[:.]?\\s*`), '');
  const before = openLines(lines.slice(0, start)).map(({ line }) => line);
  const own = openLines(lines.slice(start + 1)).map(({ line }) => line);

  const cap = own.map((line) => capLine.exec(line)).find((match) => match !== null);
  if (!cap) throw new PlanError(`Task ${task} has no line "CAP: J.. V.. B.. N.. S.. X.. = <sum>"`);
  const digits = cap.slice(1, 7).map(Number);
  const high = digits.findIndex((digit) => digit > 2);
  if (high >= 0)
    throw new PlanError(`Task ${task}: the CAP line has the digit ${'JVBNSX'[high]}${digits[high]}, above 2`);

  const bias = Number(cap[7] ?? 0);
  if (bias < 0) throw new PlanError(`Task ${task}: the CAP line has the bias ${bias}, below 0`);

  const reason = own.map((line) => reasonLine.exec(line)).find((match) => match !== null)?.[1];
  if (!reason) throw new PlanError(`Task ${task} has no line "CAP reason: <words>"`);

  const found = before
    .map((line) => readAtLine.exec(line))
    .findLast((match) => match !== null)?.[1]
    ?.trim();
  if (found === undefined || found === '')
    throw new PlanError(`the plan has no line "Lessons read at: <revision>". ${lessonCure}`);
  if (found.toLowerCase() === 'none')
    throw new PlanError(`the plan has the line "Lessons read at: none". ${lessonCure}`);
  if (/^-|\s/.test(found)) throw new PlanError(`the line "Lessons read at:" has no revision: ${found}`);

  const lessons = [...new Set(own.map((line) => lessonLine.exec(line)?.[1]).filter((name) => name !== undefined))];
  return { title, digits, bias, reason, lessons, readAt: found, unnamed: childGap(own) };
}
