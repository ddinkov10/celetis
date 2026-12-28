import { closesByOutput, headingForm, lineForms } from './findings.ts';
import type { Cause } from './state.ts';

export type SheetKind = 'implementer' | 'reviewer' | 're-review';

export const templates: Readonly<Record<SheetKind, { file: string; placeholders: readonly string[] }>> = {
  implementer: {
    file: 'implementer-prompt.md',
    placeholders: ['[task name]', '[BRIEF_FILE]', '[directory]', '[REPORT_FILE]', '[Scene-setting'],
  },
  reviewer: {
    file: 'task-reviewer-prompt.md',
    placeholders: ['[BRIEF_FILE]', '[GLOBAL_CONSTRAINTS]', '[REPORT_FILE]', '[BASE_SHA]', '[HEAD_SHA]', '[DIFF_FILE]'],
  },
  're-review': {
    file: 're-review-prompt.md',
    placeholders: ['[BRIEF_FILE]', '[FINDINGS]', '[REPORT_FILE]', '[FIX_BASE_SHA]', '[HEAD_SHA]', '[DIFF_FILE]'],
  },
};

export function missingPlaceholder(kind: SheetKind, template: string): string | null {
  return templates[kind].placeholders.find((name) => !template.includes(name)) ?? null;
}

export function decisionsOf(ledger: string, task: string): string[] {
  const own = new RegExp(`^(?:[-*+]\\s+)?For Task ${task}: \\S`);
  return ledger
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => own.test(line));
}

export type Lesson = Readonly<{ path: string; digest: string; title: string; rule: string }>;

type Shared = Readonly<{
  task: string;
  title: string;
  plugin: string;
  host: string;
  sdd: string;
  checkout: string;
  brief: string;
  report: string;
  custom: string | null;
  lessons: readonly Lesson[];
  changed: readonly Lesson[];
  decisions: readonly string[];
}>;

export type SheetInput = Shared &
  (
    | { kind: 'implementer' }
    | { kind: 'reviewer'; base: string; head: string; diff: string }
    | { kind: 're-review'; findings: string; fixBase: string; head: string; diff: string }
  );

const buildRules = {
  implementer: '## The implementer of a plan task',
  reviewer: '## The reviewer of a plan task',
  're-review': '## The reviewer of a plan task',
} as const;

const roleName = { implementer: 'implementer', reviewer: 'reviewer', 're-review': 're-reviewer' } as const;

function valuesOf(input: SheetInput): Record<string, string> {
  const shared = { '[BRIEF_FILE]': input.brief, '[REPORT_FILE]': input.report };
  switch (input.kind) {
    case 'implementer':
      return {
        ...shared,
        '[task name]': input.title,
        '[directory]': input.checkout,
        '[Scene-setting': `The decisions below, and the plan header and the task of ${input.brief}.`,
      };
    case 'reviewer':
      return {
        ...shared,
        '[GLOBAL_CONSTRAINTS]': `The section "Global Constraints" of the plan header, above the line of dashes in ${input.brief}. Read it there.`,
        '[BASE_SHA]': input.base,
        '[HEAD_SHA]': input.head,
        '[DIFF_FILE]': input.diff,
      };
    case 're-review':
      return {
        ...shared,
        '[FINDINGS]': input.findings,
        '[FIX_BASE_SHA]': input.fixBase,
        '[HEAD_SHA]': input.head,
        '[DIFF_FILE]': input.diff,
      };
  }
}

const shown = (name: string) => (name.endsWith(']') ? name : `${name}: ...]`);

const ruleText = (lesson: Lesson) =>
  `### ${lesson.path} (digest ${lesson.digest})\n${lesson.title}\n\n${lesson.rule}\n`;

const lessonPart = (lessons: readonly Lesson[]) => (lessons.length ? lessons.map(ruleText).join('\n') : 'None.\n');

export function sheetText(input: SheetInput): string {
  const { file, placeholders } = templates[input.kind];
  const values = valuesOf(input);
  const fills = placeholders.map((name) => `- \`${shown(name)}\`: ${values[name]}`);
  return [
    `# The sheet of Task ${input.task}: the ${roleName[input.kind]}`,
    '',
    '## The template',
    '',
    `The template is ${input.sdd}/${file}.`,
    'Its `prompt` part holds your instructions. Follow that part only.',
    'Fill its placeholders with these values:',
    '',
    ...fills,
    '',
    'Report NEEDS_CONTEXT for an input placeholder of the template that has no value here. Do not guess a value.',
    'A bracket that you fill with your own words is not an input placeholder.',
    '',
    '## The checkout',
    '',
    `Work in ${input.checkout}. Work only there, except for a path outside it that the brief names.`,
    `\`<plugin>\` is ${input.plugin}.`,
    `\`<host>\` is ${input.host}.`,
    '',
    '## The build rules',
    '',
    `Read ${input.plugin}/references/procedures/build-briefs.md, the section \`${buildRules[input.kind]}\`. Apply it.`,
    '',
    '## The project text',
    '',
    input.custom?.trim() || 'None.',
    '',
    '## The lesson rules',
    '',
    lessonPart(input.lessons),
    '## The changed lessons',
    '',
    'These lessons changed after the plan, or replace a lesson that the plan named.',
    'Apply a rule when its "Applies when" part holds for this task.',
    '',
    lessonPart(input.changed),
    '## The decisions',
    '',
    input.decisions.length ? input.decisions.join('\n') : 'None.',
    '',
  ].join('\n');
}

export function lessonPathsOf(sheet: string): string[] {
  return [...sheet.matchAll(/^### (\.celetis\/lessons\/\S+\.md) \(digest \S+\)$/gm)].map((match) => match[1] as string);
}

export type PromptInput = Readonly<{
  issued: string;
  reason: string;
  sheet: string;
  action: 'spawn' | 'resume' | 'replace';
  cause: Cause;
  report: string | null;
  withdrawn: readonly string[];
  fix: Readonly<{ findings: string; report: string; start: string }> | null;
}>;

function repairLines(cause: Cause): string[] {
  switch (cause.kind) {
    case 'start':
      return [];
    case 'gate':
      return [`GATE FAIL: ${cause.name}`, `The gate of the project failed. The full output is in ${cause.log}.`];
    case 'findings':
      return [`The reviewer found problems. The accepted findings are in ${cause.file}. Fix each one.`];
    case 'lost-findings':
      return [
        'The last review had findings, and their file is lost. Fix each finding.',
        'When your context does not hold the findings, report NEEDS_CONTEXT and ask the controller for them.',
      ];
    case 'blocked':
      return ['The earlier implementer reported BLOCKED.'];
  }
}

function fixLines({ findings, report, start }: NonNullable<PromptInput['fix']>): string[] {
  return [
    `The report ${report} needs one line for each heading \`${headingForm}\` of ${findings}. The gate refuses the task without them.`,
    'Write the lines after your last commit, each in one of these two forms:',
    ...lineForms,
    `A finding with \`${closesByOutput}\` below its heading takes only the second form, also when the act changed files.`,
    'Run the act, and put its output into the report, or quote its stop.',
    'The reason says which of the two the report holds, and whether the finding is closed or stays open.',
    `Take each place from \`git diff ${start}..HEAD\`. The line is a line of the file at HEAD, inside a hunk.`,
    'The path starts at the Git top level, with no `a/` or `b/`.',
    'For a removed text, take a line next to the removal. For a deleted file, take a line of the old file.',
    'Use the second form only for a finding that the diff cannot show. The re-reviewer reads the reason.',
    'A later commit can move the lines, so check each line again after a repair.',
  ];
}

export function promptText(input: PromptInput): string {
  const resumed = input.action === 'resume';
  const lines = [
    input.issued,
    `CAP reason: ${input.reason}`,
    '',
    `Read the sheet whole before any other step: ${input.sheet}`,
    'Then read each file that the sheet names.',
    ...repairLines(input.cause),
    ...(input.fix ? fixLines(input.fix) : []),
  ];
  if (input.report !== null && !resumed)
    lines.push(`An earlier implementer wrote ${input.report}. Read it to learn what it tried.`);
  if (resumed) {
    lines.push('The sheet is written again. Its lesson rules replace every earlier lesson rule that you have.');
    if (input.withdrawn.length)
      lines.push('The sheet no longer names these lessons. They are withdrawn. Do not apply them:', ...input.withdrawn);
  }
  return `${lines.join('\n')}\n`;
}
