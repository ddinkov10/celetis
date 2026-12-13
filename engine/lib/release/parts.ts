import { rules } from '../config/convert.ts';
import { configSchema, configShape } from '../config/core.ts';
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
  stepHeader,
  worktreePathLine,
} from '../contract/contract.ts';
import { literal, nameOf, type Parameter, parametersOf, toolSet } from '../mcp/tools.ts';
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

const keyOf = (form: Form) =>
  form.words
    .map((word) =>
      literal(word) || word.startsWith('--')
        ? word
        : nameOf(form, word) === undefined
          ? word
          : `<${nameOf(form, word)}>`,
    )
    .join(' ');

function addForms(parts: Record<string, Part>, prefix: string, forms: readonly Form[]): void {
  const groups = new Map<string, Shape[]>();
  for (const form of forms) {
    const key = form.words.length === 0 ? prefix : `${prefix} ${keyOf(form)}`;
    groups.set(key, [...(groups.get(key) ?? []), objectOf(parametersOf(form), false, form.rest !== undefined)]);
  }
  for (const [key, shapes] of groups)
    parts[key] = { shape: shapes.length === 1 ? (shapes[0] as Shape) : { anyOf: shapes } };
}

export function baselineOf(skills: readonly string[]): Baseline {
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
  parts['line worktree'] = value(worktreePathLine('<path>'));
  const header = {
    issue: parseKey('1') as IssueKey,
    step: '<step>',
    host: '<host>',
    main: '<main>',
    pluginRoot: '<plugin>',
    landing: '<landing>',
    recovery: true,
  };
  for (const line of stepHeader(header).split('\n'))
    parts[`line step-header ${line.replace(/^- /, '').split(':')[0]}`] = value(line);

  const entries = commands.filter(({ internal }) => !internal);
  addForms(
    parts,
    'form',
    entries.flatMap(({ forms }) => forms),
  );
  addForms(parts, 'launcher', launcherForms);

  for (const tool of toolSet(commands))
    parts[`tool ${tool.name}`] = {
      shape: objectOf(tool.parameters, true, false),
      forms: tool.forms.map((form) => `form ${keyOf(form)}`),
    };
  parts.config = { shape: shapeOf(configShape) };
  for (const [key, schema] of Object.entries(records)) parts[`record ${key}`] = { shape: shapeOf(schema) };
  for (const skill of skills) parts[`skill ${skill}`] = value(skill);
  return { major: declaredMajor, schema: configSchema, steps: configSteps, parts };
}
