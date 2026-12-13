import { z } from 'zod';
import { printable } from '../config/core.ts';
import { coversFlag, unmarkedRemovals } from './removed.ts';

export type Shape = Readonly<Record<string, unknown>>;
export type Part = Readonly<{ shape: Shape; forms?: readonly string[] }>;
export type Baseline = Readonly<{
  major: number;
  schema: number;
  steps: readonly number[];
  deprecated: readonly string[];
  parts: Readonly<Record<string, Part>>;
}>;

export const baselineFile = 'scripts/baseline.json';
export const exceptionsFile = 'scripts/baseline-exceptions.json';
export const hasBaseline = (major: number): boolean => major >= 4;

type Node = Record<string, unknown>;

const baselineParser = z.strictObject({
  major: z.int().min(0),
  schema: z.int().min(0),
  steps: z.array(z.int().min(0)),
  deprecated: z.array(z.string()),
  parts: z.record(
    z.string(),
    z.strictObject({ shape: z.record(z.string(), z.unknown()), forms: z.array(z.string()).optional() }),
  ),
});

const entry = z.strictObject({
  part: z.string().min(1),
  reason: z.enum(['security', 'bug', 'unreleased']),
  issue: z.int().positive(),
  text: z.string().min(1),
});
const exceptionList = z.array(entry);
type Entry = z.infer<typeof entry>;

const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null && !Array.isArray(value);

const same = (a: unknown, b: unknown): boolean => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (!isNode(value)) return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort(order)
      .map((key) => [key, canonical(value[key])]),
  );
}

function order(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function clean(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(clean);
  if (!isNode(value)) return value;
  const caught = new Set<string>();
  const out: Node = {};
  for (const [key, child] of Object.entries(value)) {
    if (key === '$schema' || key === 'default') continue;
    if (key === 'properties' && isNode(child)) {
      out[key] = Object.fromEntries(
        Object.entries(child).map(([name, property]) => {
          if (isNode(property) && 'default' in property) caught.add(name);
          return [name, clean(property)];
        }),
      );
    } else out[key] = clean(child);
  }
  if (Array.isArray(out.required)) out.required = out.required.filter((name) => !caught.has(name as string));
  if (Array.isArray(out.required) && out.required.length === 0) delete out.required;
  return out;
}

export function shapeOf(schema: z.ZodType): Shape {
  const first = (schema as unknown as { _zod: { def: { type: string; in?: { _zod: { def: { type: string } } } } } })
    ._zod.def;
  const io = first.type === 'pipe' && first.in?._zod.def.type === 'custom' ? 'output' : 'input';
  return clean(z.toJSONSchema(schema, { unrepresentable: 'any', io })) as Shape;
}

export function baselineText(baseline: Baseline): string {
  const lines = Object.keys(baseline.parts)
    .sort(order)
    .map((name) => `${JSON.stringify(name)}:${JSON.stringify(canonical(baseline.parts[name]))}`);
  return `{"major":${baseline.major},"schema":${baseline.schema},"steps":${JSON.stringify(baseline.steps)},"deprecated":${JSON.stringify([...baseline.deprecated].sort(order))},"parts":{\n${lines.join(',\n')}\n}}\n`;
}

export function parseBaseline(text: string | null): Baseline | null {
  if (text === null) return null;
  try {
    return baselineParser.safeParse(JSON.parse(text)).data ?? null;
  } catch {
    return null;
  }
}

const handled = new Set([
  'type',
  'const',
  'enum',
  'anyOf',
  'oneOf',
  'properties',
  'required',
  'additionalProperties',
  'items',
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'minLength',
  'maxLength',
  'minItems',
  'maxItems',
]);

function branches(node: Node): Node[] {
  const { anyOf, oneOf, enum: values, type, ...rest } = node;
  const union = (anyOf ?? oneOf) as unknown;
  if (Array.isArray(union)) return union.flatMap((item) => branches(isNode(item) ? { ...rest, ...item } : rest));
  if (Array.isArray(values))
    return values.flatMap((value) => branches({ ...rest, ...(type === undefined ? {} : { type }), const: value }));
  if (Array.isArray(type)) return type.flatMap((one) => branches({ ...rest, type: one }));
  return [node];
}

const openness = (value: unknown): 'open' | 'closed' | Node => {
  if (value === undefined || value === true) return 'open';
  if (value === false) return 'closed';
  return isNode(value) && Object.keys(value).length === 0 ? 'open' : isNode(value) ? value : 'closed';
};

const typeHolds = (type: unknown, value: unknown): boolean => {
  if (type === undefined) return true;
  const kind = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
  return type === kind || (type === 'number' && kind === 'number') || (type === 'integer' && Number.isInteger(value));
};

function bound(node: Node, side: 'lower' | 'upper'): { value: number; exclusive: boolean } | null {
  const [inclusive, exclusive] = side === 'lower' ? ['minimum', 'exclusiveMinimum'] : ['maximum', 'exclusiveMaximum'];
  const sign = side === 'lower' ? 1 : -1;
  const found: { value: number; exclusive: boolean }[] = [];
  if (typeof node[inclusive] === 'number') found.push({ value: node[inclusive], exclusive: false });
  const strict = node[exclusive];
  if (typeof strict === 'number')
    found.push(
      node.type === 'integer' ? { value: strict + sign, exclusive: false } : { value: strict, exclusive: true },
    );
  return found.sort((a, b) => sign * (b.value - a.value) || Number(b.exclusive) - Number(a.exclusive))[0] ?? null;
}

function widerBound(base: Node, tree: Node, side: 'lower' | 'upper'): boolean {
  const old = bound(base, side);
  const next = bound(tree, side);
  if (next === null) return true;
  if (old === null) return false;
  const gap = side === 'lower' ? old.value - next.value : next.value - old.value;
  return gap > 0 || (gap === 0 && (!next.exclusive || old.exclusive));
}

function limit(base: Node, tree: Node, key: string, side: 'lower' | 'upper'): boolean {
  const old = base[key];
  const next = tree[key];
  if (next === undefined) return true;
  if (typeof old !== 'number' || typeof next !== 'number') return false;
  return side === 'lower' ? next <= old : next >= old;
}

type Path = readonly string[];

function widens(base: unknown, tree: unknown, path: Path): Path[] {
  if (!isNode(base) || !isNode(tree)) return same(base, tree) ? [] : [path];
  const treeBranches = branches(tree);
  const baseBranches = branches(base);
  const objects = baseBranches.filter((branch) => branch.type === 'object').length;
  return baseBranches.flatMap((branch) => {
    if (treeBranches.some((candidate) => branchWidens(branch, candidate, path).length === 0)) return [];
    if (branch.type !== 'object' && branch.type !== 'array') return [path];
    const near = treeBranches.filter((candidate) => candidate.type === branch.type && !constClash(branch, candidate));
    if (near.length !== 1) return [path];
    const tag = objects > 1 ? discriminator(branch) : null;
    const found = branchWidens(branch, near[0] as Node, tag === null ? path : [...path, tag]);
    return found.length > 0 ? found : [path];
  });
}

function constants(branch: Node): [string, unknown][] {
  const properties = isNode(branch.properties) ? branch.properties : {};
  return Object.entries(properties).flatMap(([name, schema]) =>
    isNode(schema) && 'const' in schema ? [[name, schema.const] as [string, unknown]] : [],
  );
}

function constClash(a: Node, b: Node): boolean {
  const other = new Map(constants(b));
  return constants(a).some(([name, value]) => other.has(name) && !same(other.get(name), value));
}

function discriminator(branch: Node): string | null {
  const first = constants(branch)[0];
  return first === undefined ? null : `<${first[0]}=${String(first[1])}>`;
}

function shapeOfConstant(value: unknown): Node | null {
  switch (typeof value) {
    case 'string': {
      const length = [...value].length;
      return { type: 'string', minLength: length, maxLength: length };
    }
    case 'number':
      return { type: Number.isInteger(value) ? 'integer' : 'number', minimum: value, maximum: value };
    case 'boolean':
      return { type: 'boolean' };
    default:
      return value === null ? { type: 'null' } : null;
  }
}

function branchWidens(base: Node, tree: Node, path: Path): Path[] {
  if (Object.keys(tree).length === 0) return [];
  if ('const' in base) {
    if (!('const' in tree)) {
      const only = shapeOfConstant(base.const);
      return only === null ? [path] : branchWidens(only, tree, path);
    }
    if (!same(base.const, tree.const)) return [path];
  }
  if ('const' in tree && !('const' in base)) return [path];
  if ('const' in base) {
    if (!typeHolds(tree.type, base.const)) return [path];
  } else if (tree.type !== undefined && base.type !== tree.type && !(base.type === 'integer' && tree.type === 'number'))
    return [path];
  const refused: Path[] = [];
  if (!widerBound(base, tree, 'lower') || !widerBound(base, tree, 'upper')) refused.push(path);
  for (const [key, side] of [
    ['minLength', 'lower'],
    ['minItems', 'lower'],
    ['maxLength', 'upper'],
    ['maxItems', 'upper'],
  ] as const)
    if (!limit(base, tree, key, side)) refused.push(path);
  for (const key of Object.keys(tree)) if (!handled.has(key) && !same(base[key], tree[key])) refused.push(path);
  if (base.type === 'array' || 'items' in base || 'items' in tree) refused.push(...itemsWiden(base, tree, path));
  if (base.type === 'object' || 'properties' in base || 'properties' in tree)
    refused.push(...objectWidens(base, tree, path));
  return refused;
}

function itemsWiden(base: Node, tree: Node, path: Path): Path[] {
  if (tree.items === undefined) return [];
  if (isNode(base.items) && isNode(tree.items)) return widens(base.items, tree.items, path);
  if (base.items === undefined) return isNode(tree.items) && Object.keys(tree.items).length === 0 ? [] : [path];
  return same(base.items, tree.items) ? [] : [path];
}

function objectWidens(base: Node, tree: Node, path: Path): Path[] {
  const baseProperties = isNode(base.properties) ? base.properties : {};
  const treeProperties = isNode(tree.properties) ? tree.properties : {};
  const baseRequired = new Set((base.required as string[] | undefined) ?? []);
  const refused: Path[] = [];
  for (const [name, schema] of Object.entries(baseProperties))
    if (!(name in treeProperties)) refused.push([...path, name]);
    else refused.push(...widens(schema, treeProperties[name], [...path, name]));
  for (const name of (tree.required as string[] | undefined) ?? [])
    if (!baseRequired.has(name)) refused.push([...path, name]);
  const old = openness(base.additionalProperties);
  const next = openness(tree.additionalProperties);
  if (next === 'closed' && old !== 'closed') refused.push(path);
  else if (isNode(next) && old === 'open') refused.push(path);
  else if (isNode(next) && isNode(old)) refused.push(...widens(old, next, [...path, '*']));
  if (isNode(old))
    for (const [name, schema] of Object.entries(treeProperties))
      if (!(name in baseProperties)) refused.push(...widens(old, schema, [...path, name]));
  return refused;
}

const nameOf = (part: string, path: Path): string =>
  (part.startsWith('config') || part.startsWith('record')) && path.length > 0 ? `${part} ${path.join('.')}` : part;

function refusedParts(base: Baseline, tree: Baseline): { name: string; line: string }[] {
  const lead = `verify: major ${base.major}: `;
  const refused = new Map<string, string>();
  const parts = Object.entries(base.parts).sort(([a], [b]) => order(a, b));
  const lost = new Set<string>();
  for (const [part, old] of parts) {
    const next = tree.parts[part];
    const paths = next === undefined ? [[]] : widens(old.shape, next.shape, []);
    if (paths.length === 0) continue;
    lost.add(part);
    for (const path of paths) refused.set(nameOf(part, path), part);
  }
  for (const [part, { forms = [] }] of parts) {
    const kept = tree.parts[part]?.forms ?? [];
    const losesKeptForm = forms.some((form) => tree.parts[form] !== undefined && !kept.includes(form));
    if (!losesKeptForm && forms.some((form) => lost.has(form))) refused.delete(part);
  }
  const lines = [...refused.keys()].map((name) => ({
    name,
    line: `${lead}"${name}" is gone or narrower; keep it, add an entry to ${exceptionsFile}, or raise declaredMajor`,
  }));
  for (const step of [...tree.steps].sort((a, b) => a - b))
    if (step >= base.schema || !base.steps.includes(step)) {
      const name = `config step ${step}`;
      lines.push({
        name,
        line: `${lead}"${name}" converts the file; remove the step, add an entry to ${exceptionsFile}, or raise declaredMajor`,
      });
    }
  return lines;
}

function readList(text: string | null): { list: Entry[]; error: string | null } {
  if (text === null) return { list: [], error: 'file: the file is absent or not a regular file' };
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    return { list: [], error: `file: ${(error as Error).message}` };
  }
  const parsed = exceptionList.safeParse(json);
  if (parsed.success) return { list: parsed.data, error: null };
  const issue = parsed.error.issues[0];
  return { list: [], error: `${issue?.path.join('.') || 'file'}: ${issue?.message}` };
}

export function checkBaseline(
  input: Readonly<{
    base: string | null;
    baseExceptions: string | null;
    exceptions: string | null;
    tree: Baseline;
    tracked: boolean;
  }>,
): string[] {
  const errors: string[] = [];
  if (hasBaseline(input.tree.major) && !input.tracked)
    errors.push(`verify: baseline: ${baselineFile} is not a tracked file; run scripts/build.ts, then stage the file`);
  const before = input.baseExceptions === null ? { list: [] as Entry[], error: null } : readList(input.baseExceptions);
  if (before.error !== null) errors.push(`verify: baseline: ${exceptionsFile} of the merge base is not valid`);
  const now = readList(input.exceptions);
  if (now.error !== null) errors.push(`verify: baseline: ${exceptionsFile} is not valid: ${now.error}`);

  let found: { name: string; line: string }[] = [];
  if (input.base !== null) {
    const old = parseBaseline(input.base);
    if (old === null)
      errors.push(
        `verify: baseline: ${baselineFile} of the merge base is not valid; a change of its form must read the old form`,
      );
    else if (input.tree.major < old.major)
      errors.push(
        `verify: baseline: declaredMajor ${input.tree.major} is below major ${old.major} of the merge base; the declared major never goes down`,
      );
    else if (input.tree.major === old.major) found = refusedParts(old, input.tree);
    else
      found = unmarkedRemovals(old, input.tree).map((name) => ({
        name,
        line: `verify: major ${input.tree.major}: "${name}" is removed, and main has no deprecated mark for it; keep it and mark it in a release of major ${old.major}, or add an entry to ${exceptionsFile}`,
      }));
  }

  const fresh = now.list.filter((item) => !before.list.some((older) => same(older, item)));
  const permitted = new Set(fresh.map((item) => item.part));
  const names = new Set(found.map((item) => item.name));
  for (const item of fresh)
    if (!names.has(item.part))
      errors.push(
        `verify: baseline: the new entry for "${item.part}" of ${exceptionsFile} names no refused part; remove it`,
      );
  for (const item of found) if (!permitted.has(item.name)) errors.push(item.line);
  return errors.map(printable);
}

export function removalRefusal(
  input: Readonly<{
    tag: string;
    newest: string;
    base: string | null;
    tree: string | null;
    exceptions: string | null;
  }>,
): string | null {
  const base = parseBaseline(input.base);
  if (base === null)
    return `${input.newest} has no valid ${baselineFile}, so the removed parts of ${input.tag} are unknown`;
  const tree = parseBaseline(input.tree);
  if (tree === null) return `main has no valid ${baselineFile}`;
  const { list, error } = readList(input.exceptions);
  if (error !== null) return printable(`${exceptionsFile} of main is not valid: ${error}`);
  const permitted = list.filter(({ reason }) => reason !== 'unreleased');
  const removed = unmarkedRemovals(base, tree).filter(
    (name) => !permitted.some(({ part }) => part === name || coversFlag(part, name)),
  );
  if (removed.length === 0) return null;
  const names = removed.map((name) => `"${name}"`).join(', ');
  return printable(`${input.tag} removes parts that ${input.newest} did not mark deprecated: ${names}`);
}
