import { markText, textError } from '../contract/deprecated.ts';
import { type Config, printable } from './core.ts';

export type FieldMarks = Readonly<Record<string, string>>;

export const deprecatedFields: FieldMarks = {};

const prefix = 'deprecated: ';

function present(node: unknown, path: readonly string[]): boolean {
  let at = node;
  for (const key of path) {
    if (typeof at !== 'object' || at === null || !Object.hasOwn(at, key)) return false;
    at = (at as Record<string, unknown>)[key];
  }
  return true;
}

export const fieldNotices = (config: Config, marks: FieldMarks): string[] =>
  Object.keys(marks)
    .sort()
    .filter((path) => present(config, path.split('.')))
    .map((path) => markText(`.celetis.yaml: ${path}`, marks[path] as string).slice(prefix.length));

export function checkFieldMarks(marks: FieldMarks, paths: readonly string[]): string[] {
  return Object.entries(marks).flatMap(([path, text]) => {
    if (!paths.includes(path)) return [printable(`verify: deprecated: "config ${path}" is no field of .celetis.yaml`)];
    const reason = textError(text);
    return reason === null ? [] : [`verify: deprecated: "config ${path}": ${reason}`];
  });
}
