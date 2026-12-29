import { rules } from '../config/convert.ts';
import { configSchema, configShape, printable } from '../config/core.ts';
import { deprecatedFields } from '../config/deprecated.ts';
import {
  capPrefix,
  commands,
  contractVersions,
  deferredMarker,
  dispatchStatuses,
  exitClasses,
  type Form,
  headings,
  issueStateKeys,
  labels,
  launcherForms,
  marker,
  setupStatusClosing,
  setupSuggestion,
  stepHeader,
  unattendedHeader,
  worktreePathLine,
} from '../contract/contract.ts';
import { markedForms, textError } from '../contract/deprecated.ts';
import { formName } from '../contract/form.ts';
import { type Parameter, parametersOf, toolSet } from '../mcp/tools.ts';
import { frontmatter } from '../plugin/frontmatter.ts';
import { type IssueKey, parseKey } from '../tracker/key.ts';
import { type Baseline, type Part, type Shape, shapeOf } from './baseline.ts';
import { records } from './records.ts';
import { declaredMajor } from './release.ts';

export const configSteps: readonly number[] = Object.entries(rules)
  .filter(([, steps]) => steps.length > 0)
  .map(([step]) => Number(step));

const skillFile = /^plugins\/celetis\/skills\/([^/]+)\/SKILL\.md$/;

const shown = (invocable: unknown): boolean =>
  invocable === undefined || (typeof invocable !== 'object' && /^(true|yes|on|1)$/i.test(String(invocable)));

export function personSkills(files: ReadonlyMap<string, string>): string[] {
  return [...files]
    .flatMap(([path, text]) => {
      const folder = skillFile.exec(path)?.[1];
      if (folder === undefined) return [];
      const parsed = frontmatter(text);
      if (typeof parsed === 'string') return [];
      const { name = folder, 'user-invocable': invocable } = parsed.fields;
      return typeof name === 'string' && shown(invocable) ? [name] : [];
    })
    .sort();
}

const entryLine = '**Celetis entry.**';
const markLine = '**Deprecated.**';

export function skillMarks(
  files: ReadonlyMap<string, string>,
): Readonly<{ marked: readonly string[]; errors: readonly string[] }> {
  const marked: string[] = [];
  const errors: string[] = [];
  for (const [path, text] of files) {
    const folder = skillFile.exec(path)?.[1];
    if (folder === undefined) continue;
    const parsed = frontmatter(text);
    if (typeof parsed === 'string') continue;
    const lines = text.split(/\r?\n/).map((line) => line.trimEnd());
    const marks = lines.flatMap((line, index) => (line.startsWith(markLine) ? [index] : []));
    const [first, ...more] = marks;
    if (first === undefined) continue;
    const fail = (index: number, reason: string) =>
      errors.push(printable(`verify: deprecated: ${path}:${index + 1}: ${reason}`));
    for (const index of more) fail(index, 'the skill has a second mark line');
    const { name = folder, 'user-invocable': invocable } = parsed.fields;
    if (typeof name !== 'string' || !shown(invocable)) {
      fail(first, 'a skill that no person invokes takes no mark');
      continue;
    }
    const entry = lines.findIndex((line) => line.startsWith(entryLine));
    if (entry < 0 || first !== entry + 2 || lines[entry + 1] !== '') {
      fail(first, 'the mark line is not directly after the entry line and one empty line');
      continue;
    }
    const line = lines[first] as string;
    const head = `${markLine} First, show the person this line: \`celetis: deprecated: skill ${printable(name)}: `;
    const tail = '; a later major version removes it`';
    const reason =
      line.startsWith(head) && line.endsWith(tail)
        ? textError(line.slice(head.length, -tail.length))
        : 'the mark line has another form or names another skill';
    if (reason === null) marked.push(name);
    else fail(first, reason);
  }
  return { marked: marked.sort(), errors };
}

const value = (text: string | number): Part => ({ shape: { const: text } });

function propertyOf({ kind, values }: Parameter, tool: boolean): Shape {
  switch (kind) {
    case 'string':
      return { type: 'string' };
    case 'enum':
      return { enum: values };
    case 'boolean':
      return { const: true };
    case 'array': {
      const array = { type: 'array', items: { type: 'string' } };
      return tool ? array : { anyOf: [{ type: 'string' }, array] };
    }
  }
}

function objectOf(parameters: readonly Parameter[], tool: boolean, rest: boolean): Shape {
  const properties = Object.fromEntries([
    ...parameters.map((parameter) => [parameter.name, propertyOf(parameter, tool)]),
    ...(rest ? [['--', { type: 'string' }]] : []),
  ]);
  const required = [
    ...parameters.filter((parameter) => parameter.required).map(({ name }) => name),
    ...(rest ? ['--'] : []),
  ];
  return { type: 'object', properties, ...(required.length > 0 ? { required } : {}), additionalProperties: false };
}

function addForms(parts: Record<string, Part>, prefix: string, forms: readonly Form[]): void {
  const groups = new Map<string, Shape[]>();
  for (const form of forms) {
    const key = form.words.length === 0 ? prefix : `${prefix} ${formName(form)}`;
    groups.set(key, [...(groups.get(key) ?? []), objectOf(parametersOf(form), false, form.rest !== undefined)]);
  }
  for (const [key, shapes] of groups)
    parts[key] = { shape: shapes.length === 1 ? (shapes[0] as Shape) : { anyOf: shapes } };
}

export function baselineOf(skills: readonly string[], markedSkills: readonly string[]): Baseline {
  const parts: Record<string, Part> = {};
  for (const { contract } of contractVersions.serves) parts[`contract ${contract}`] = value(contract);
  for (const { code, name } of exitClasses) parts[`exit ${name}`] = value(code);
  for (const label of labels) parts[`label ${label}`] = value(label);
  for (const [key, text] of Object.entries(headings)) parts[`heading ${key}`] = value(text);
  for (const key of issueStateKeys) parts[`key ${key}`] = value(key);
  for (const status of dispatchStatuses) parts[`status ${status}`] = value(status);
  parts['marker general'] = value(marker('general'));
  parts['marker during-the-build'] = value(marker('during-the-build'));
  parts['marker deferred'] = value(deferredMarker);
  parts['line cap'] = value(capPrefix);
  parts['line setup-status'] = value(setupStatusClosing('<main>'));
  parts['line setup-suggestion'] = value(setupSuggestion);
  parts['line worktree'] = value(worktreePathLine('<path>'));
  const header = {
    issue: parseKey('1') as IssueKey,
    step: '<step>',
    host: '<host>',
    main: '<main>',
    pluginRoot: '<plugin>',
    landing: '<landing>',
    unattended: true,
    chief: true,
    recovery: true,
  };
  for (const line of stepHeader(header).split('\n'))
    parts[`line step-header ${line.replace(/^- /, '').split(':')[0]}`] = value(line);
  for (const line of unattendedHeader(header).split('\n'))
    parts[`line unattended-header ${line.replace(/^- /, '').split(':')[0]}`] = value(line);

  const forms = commands.filter(({ internal }) => !internal).flatMap((entry) => entry.forms);
  addForms(parts, 'form', forms);
  addForms(parts, 'launcher', launcherForms);

  for (const tool of toolSet(commands))
    parts[`tool ${tool.name}`] = {
      shape: objectOf(tool.parameters, true, false),
      forms: tool.forms.map((form) => `form ${formName(form)}`),
    };
  parts.config = { shape: shapeOf(configShape) };
  for (const [key, schema] of Object.entries(records)) parts[`record ${key}`] = { shape: shapeOf(schema) };
  for (const skill of skills) parts[`skill ${skill}`] = value(skill);
  const deprecated = [
    ...markedForms(forms, launcherForms),
    ...Object.keys(deprecatedFields).map((path) => `config ${path}`),
    ...markedSkills.map((skill) => `skill ${skill}`),
  ];
  return { major: declaredMajor, schema: configSchema, steps: configSteps, deprecated, parts };
}
