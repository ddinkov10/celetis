import { printable } from '../config/core.ts';
import type { Entry, Form } from './contract.ts';
import { formName, usedFlags } from './form.ts';

const nameOf = (form: Form) => formName(form) || 'celetis';

export const markText = (part: string, text: string) =>
  `deprecated: ${part}: ${text}; a later major version removes it`;

export function textError(text: string): string | null {
  if (text.trim() === '') return 'the text is empty';
  if (text.includes('\n')) return 'the text has more than one line';
  if (printable(text) !== text) return 'the text has a control character';
  if (text.includes('`')) return 'the text has a backtick';
  if (text.endsWith('.')) return 'the text ends with a period';
  return null;
}

export function noticesOf(argv: readonly string[], forms: readonly Form[]): string[] {
  const hits = forms.flatMap((form) => {
    const used = usedFlags(argv, form);
    return used === null ? [] : [{ form, used }];
  });
  const [first] = hits;
  if (first === undefined) return [];
  const notices: string[] = [];
  if (hits.every(({ form }) => form.deprecated !== undefined))
    notices.push(markText(nameOf(first.form), first.form.deprecated as string));
  for (const flag of first.form.flags) {
    const marks = hits.map(({ form, used }) =>
      used.has(flag.name) ? form.flags.find(({ name }) => name === flag.name)?.deprecated : undefined,
    );
    if (first.used.has(flag.name) && marks.every((mark) => mark !== undefined))
      notices.push(markText(`${nameOf(first.form)} ${flag.name}`, marks[0] as string));
  }
  return notices;
}

export const marksOf = (forms: readonly Form[]): string[] => [
  ...new Set(
    forms.flatMap((form) => [
      ...(form.deprecated === undefined ? [] : [markText(nameOf(form), form.deprecated)]),
      ...form.flags.flatMap((flag) =>
        flag.deprecated === undefined ? [] : [markText(`${nameOf(form)} ${flag.name}`, flag.deprecated)],
      ),
    ]),
  ),
];

function parts(prefix: string, forms: readonly Form[]): string[] {
  const groups = new Map<string, Form[]>();
  for (const form of forms) {
    const name = form.words.length === 0 ? prefix : `${prefix} ${formName(form)}`;
    groups.set(name, [...(groups.get(name) ?? []), form]);
  }
  return [...groups].flatMap(([name, group]) => {
    const marked = group.every(({ deprecated }) => deprecated !== undefined) ? [name] : [];
    const names = new Set(group.flatMap(({ flags }) => flags.map(({ name }) => name)));
    const flags = [...names].filter((flag) =>
      group.every(({ flags: own }) => {
        const found = own.find(({ name }) => name === flag);
        return found === undefined || found.deprecated !== undefined;
      }),
    );
    return [...marked, ...flags.map((flag) => `flag ${name.replace(/^form /, '')} ${flag}`)];
  });
}

export const markedForms = (commands: readonly Form[], launcher: readonly Form[]): string[] =>
  [...parts('form', commands), ...parts('launcher', launcher)].sort();

export function checkFormMarks(entries: readonly Entry[], launcher: readonly Form[]): string[] {
  const errors: string[] = [];
  const check = (part: string, text: string | undefined, internal: boolean) => {
    if (text === undefined) return;
    const reason = internal ? 'an internal form takes no mark' : textError(text);
    if (reason !== null) errors.push(printable(`verify: deprecated: "${part}": ${reason}`));
  };
  const each = (form: Form, internal: boolean) => {
    check(nameOf(form), form.deprecated, internal);
    for (const flag of form.flags) check(`${nameOf(form)} ${flag.name}`, flag.deprecated, internal);
  };
  for (const entry of entries) for (const form of entry.forms) each(form, entry.internal === true);
  for (const form of launcher) each(form, false);
  return errors;
}
