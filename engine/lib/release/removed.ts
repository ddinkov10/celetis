import { literal } from '../contract/form.ts';
import type { Baseline, Part, Shape } from './baseline.ts';

export function configPaths(shape: Shape): string[] {
  const paths = new Set<string>();
  const walk = (node: unknown, prefix: string): void => {
    if (typeof node !== 'object' || node === null) return;
    const { properties, anyOf, oneOf } = node as {
      properties?: Record<string, unknown>;
      anyOf?: unknown[];
      oneOf?: unknown[];
    };
    for (const [key, child] of Object.entries(properties ?? {})) {
      const path = prefix === '' ? key : `${prefix}.${key}`;
      paths.add(path);
      walk(child, path);
    }
    for (const branch of [...(anyOf ?? []), ...(oneOf ?? [])]) walk(branch, prefix);
  };
  walk(shape, '');
  return [...paths].sort();
}

const isForm = (part: string) => /^(?:form|launcher)(?: |$)/.test(part);

const flagsName = (form: string) => `flag ${form.replace(/^form /, '')}`;

export const coversFlag = (form: string, name: string): boolean =>
  isForm(form) && name.slice(0, name.lastIndexOf(' --')) === flagsName(form);

function flagsOf(name: string, { shape }: Part): string[] {
  const words = name
    .split(' ')
    .slice(1)
    .filter((word) => !literal(word))
    .flatMap((word) => [word, word.replace(/^--|^<(.+)>$/, '$1')]);
  const shapes = (shape.anyOf ?? [shape]) as readonly Shape[];
  const flags = new Set(shapes.flatMap(({ properties }) => Object.keys(properties ?? {})));
  for (const word of ['--', ...words]) flags.delete(word);
  return [...flags].map((flag) => `${flagsName(name)} --${flag}`);
}

function removedFields(base: Baseline, tree: Baseline): string[] {
  const kept = new Set(configPaths(tree.parts.config?.shape ?? {}));
  return configPaths(base.parts.config?.shape ?? {})
    .filter((path) => {
      const end = path.lastIndexOf('.');
      return !kept.has(path) && (end < 0 || kept.has(path.slice(0, end)));
    })
    .map((path) => `config ${path}`);
}

export function removedParts(base: Baseline, tree: Baseline): string[] {
  const removed = removedFields(base, tree);
  for (const [name, old] of Object.entries(base.parts)) {
    if (!isForm(name) && !name.startsWith('skill ')) continue;
    const next = tree.parts[name];
    if (next === undefined) removed.push(name);
    else if (isForm(name)) {
      const kept = new Set(flagsOf(name, next));
      removed.push(...flagsOf(name, old).filter((flag) => !kept.has(flag)));
    }
  }
  return removed.sort();
}

export function unmarkedRemovals(base: Baseline, tree: Baseline): string[] {
  const marked = new Set(base.deprecated);
  return removedParts(base, tree).filter((name) => !marked.has(name));
}
