import { isDeepStrictEqual } from 'node:util';
import { Document, parseAllDocuments } from 'yaml';
import { z } from 'zod';
import { validateAgentOrder } from '../agent/order.ts';
import { HostError } from '../command/errors.ts';
import { ConfigError, type Host, parseConfigText, printable, sourceValue } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { releaseParts } from '../release/release.ts';
import { laneIgnore } from '../state/state.ts';
import { type OpencodePolicy, object, oldRecord, opencodePolicy, topIgnore, topPath } from './wiring.ts';

type Scope = {
  file?: true;
  lines?: readonly string[];
  marker?: true;
  keys?: readonly (readonly string[])[];
  items?: readonly {
    path: readonly string[];
    values?: readonly (string | OpencodePolicy)[];
    entrypoint?: true;
    prefix?: string;
  }[];
};
const scopes: Record<string, Scope> = {
  '.codex/rules/celetis.rules': { file: true },
  '.opencode/plugins/celetis.ts': { file: true },
  '.celetis.yaml': {
    keys: [['schema'], ['tracker'], ['landing'], ['suite'], ['plane'], ['trunk'], ['host'], ['agents', 'order']],
  },
  '.claude/settings.json': {
    keys: [
      ['extraKnownMarketplaces', 'celetis'],
      ['enabledPlugins', 'superpowers@superpowers-marketplace'],
      ['enabledPlugins', 'celetis@celetis'],
    ],
    items: [
      { path: ['permissions', 'deny'], values: ['Bash(gh pr merge*)', 'PowerShell(gh pr merge*)'] },
      { path: ['permissions', 'allow'], entrypoint: true },
    ],
  },
  'opencode.json': {
    items: [
      { path: ['policies'], values: [opencodePolicy] },
      { path: ['plugins'], prefix: 'superpowers@' },
    ],
  },
  '.gitignore': {
    lines: [
      laneIgnore,
      '.claude/settings.local.json',
      'docs/superpowers/',
      '.superpowers/',
      '.celetis/scratch/',
      '.celetis/lessons/_pending/',
      'docs/lessons/_pending/',
      '.celetis.local.yaml',
      '..celetis.local.yaml.*',
    ],
  },
  [topIgnore]: { lines: [laneIgnore] },
  '.gitattributes': { lines: ['.celetis.yaml text eol=lf', '.celetis-lock.yaml text eol=lf'] },
  'AGENTS.md': { marker: true },
  'CLAUDE.md': { marker: true, lines: ['@AGENTS.md'] },
  '.claude/CLAUDE.md': { marker: true, lines: ['@../AGENTS.md', '@AGENTS.md'] },
};
const shape = 'need schema: 1, files and entries, with optional answers';
const safe = (value: string) => !value.includes('\\') && !/\p{Cc}/u.test(value);

const lineForm = z.string();
const markerForm = z.strictObject({
  start: z.literal('<!-- CELETIS:START -->'),
  end: z.literal('<!-- CELETIS:END -->'),
});
const pathForm = z.strictObject({
  path: z.array(z.string()),
  item: z
    .union([
      z.string(),
      z
        .strictObject({
          action: z.literal(opencodePolicy.action),
          resource: z.literal(opencodePolicy.resource),
          effect: z.literal(opencodePolicy.effect),
        })
        .readonly(),
    ])
    .optional(),
});
export type SetupEntry = z.output<typeof lineForm | typeof markerForm | typeof pathForm>;
export type SetupRecord = Readonly<{
  files: readonly string[];
  entries: Readonly<Record<string, readonly SetupEntry[]>>;
  release?: string;
}>;

function formsOf(scope: Scope): z.ZodType<SetupEntry>[] {
  const forms: z.ZodType<SetupEntry>[] = [];
  const { lines, keys, items } = scope;
  if (lines) forms.push(lineForm.refine((line) => safe(line) && lines.includes(line)));
  if (scope.marker) forms.push(markerForm);
  forms.push(
    pathForm.refine(({ path, item }) =>
      item === undefined
        ? !!keys?.some((allowed) => isDeepStrictEqual(path, allowed))
        : (typeof item !== 'string' || safe(item)) &&
          !!items?.some(
            (form) =>
              isDeepStrictEqual(path, form.path) &&
              (typeof item === 'string'
                ? form.values?.includes(item) ||
                  (form.entrypoint && /^(Bash|PowerShell)\((\.\/)?(scripts\/celetis|celetis)([ )])/.test(item)) ||
                  (form.prefix !== undefined && item.startsWith(form.prefix))
                : !!form.values?.some((value) => isDeepStrictEqual(value, item))),
          ),
    ),
  );
  return forms;
}

const noRepeat =
  <T>(describe: (item: T, key: string) => string) =>
  (items: T[], ctx: z.core.$RefinementCtx<T[]>) => {
    const seen = new Set<string>();
    for (const item of items) {
      const key = JSON.stringify(item);
      if (seen.has(key)) return void ctx.addIssue({ code: 'custom', message: describe(item, key) });
      seen.add(key);
    }
  };

function sortedKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortedKeys);
  return object(value)
    ? Object.fromEntries(
        Object.keys(value)
          .sort()
          .map((key) => [key, sortedKeys(value[key])]),
      )
    : value;
}

function compare(a: unknown, b: unknown): number {
  const rank = (value: unknown) =>
    value === null
      ? 0
      : typeof value === 'boolean'
        ? value
          ? 2
          : 1
        : typeof value === 'number'
          ? 3
          : typeof value === 'string'
            ? 4
            : Array.isArray(value)
              ? 5
              : 6;
  const delta = rank(a) - rank(b);
  if (delta) return delta;
  if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      const delta = compare(a[i], b[i]);
      if (delta) return delta;
    }
    return a.length - b.length;
  }
  if (object(a) && object(b)) {
    const keys = Object.keys(a).sort();
    return (
      compare(keys, Object.keys(b).sort()) ||
      compare(
        keys.map((key) => a[key]),
        keys.map((key) => b[key]),
      )
    );
  }
  return a === b ? 0 : (a as number | string) < (b as number | string) ? -1 : 1;
}

export function ownedOrder(entries: readonly SetupEntry[]): SetupEntry[] {
  return [...new Map(entries.map((entry) => [JSON.stringify(sortedKeys(entry)), entry])).values()].sort((a, b) =>
    compare(sortedKeys(a), sortedKeys(b)),
  );
}

const ordered = (entries: Record<string, SetupEntry[]>) =>
  Object.fromEntries(Object.entries(entries).map(([destination, items]) => [destination, ownedOrder(items)]));

const wholeFiles = Object.keys(scopes).filter((destination) => scopes[destination]?.file);
const fileClaim = z.custom<string>((value) => typeof value === 'string' && wholeFiles.includes(value));
const fileClaims = z.array(fileClaim).superRefine(noRepeat((file) => `duplicate whole-file claim ${file}`));
const entriesOf = z.strictObject(
  Object.fromEntries(
    Object.entries(scopes).map(([destination, scope]) => [
      destination,
      (scope.file
        ? z.never()
        : z.array(z.union(formsOf(scope))).superRefine(noRepeat((_, key) => `duplicate or overlapping entry ${key}`))
      ).optional(),
    ]),
  ),
) as z.ZodType<Record<string, SetupEntry[]>>;
const hostOrder = z.unknown().transform((value, ctx) => {
  try {
    return validateAgentOrder(value);
  } catch (error) {
    ctx.addIssue({
      code: 'custom',
      message: `answers.hosts: ${error instanceof Error ? error.message : String(error)}`,
    });
    return z.NEVER;
  }
});
const answers = z.strictObject({ tracker: z.enum(['github', 'local']).optional(), hosts: hostOrder.optional() });
const release = z.custom<string>(
  (value) =>
    typeof value === 'string' && !!(releaseParts(`v${value}`) || /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(value)),
);
const releaseReason = 'need a version X.Y.Z or a full revision';

const oldShape = z.strictObject({
  schema: z.literal(1),
  files: fileClaims,
  entries: entriesOf,
  answers: answers.optional(),
  release: release.optional(),
});

const at = (value: unknown, path: readonly PropertyKey[]) =>
  path.reduce<unknown>((node, key) => (node as Record<PropertyKey, unknown>)[key], value);

function reasonOf(issue: z.core.$ZodIssue, value: unknown): string {
  const [section, name, index] = issue.path;
  if (section === 'answers') {
    if (name === 'tracker') return 'answers.tracker: need github or local';
    return name === 'hosts' ? issue.message : 'invalid answers';
  }
  if (section === 'release') return `release: ${releaseReason}`;
  if (section === 'files') {
    if (name !== undefined) return `unsupported whole-file claim ${JSON.stringify(at(value, ['files', name]))}`;
    return issue.code === 'custom' ? issue.message : shape;
  }
  if (section === 'entries') {
    if (name === undefined)
      return issue.code === 'unrecognized_keys' ? `unsupported entry destination ${issue.keys[0]}` : shape;
    if (index !== undefined)
      return `${String(name)}: unsupported entry ${JSON.stringify(at(value, ['entries', name, index]))}`;
    if (issue.code === 'custom') return `${String(name)}: ${issue.message}`;
    return scopes[String(name)]?.file
      ? `overlapping or unsupported entries for ${String(name)}`
      : `${String(name)}: entries must be an array`;
  }
  return shape;
}

export function parseOldRecord(source: string, path: string): SetupRecord & { hosts: readonly Host[] | null } {
  const invalid = (reason: string): never => {
    throw new HostError(`setup: ${path}: ${printable(reason)}; fix or remove the setup record first`, exits.usage);
  };
  if (parseAllDocuments(source, { uniqueKeys: true, merge: false }).some((doc) => doc.errors.length))
    invalid('ambiguous JSON; fix duplicate object keys');
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    return invalid('need a JSON object');
  }
  if (object(value) && Array.isArray(value.files))
    value = { ...value, files: value.files.filter((file) => file !== oldRecord) };
  const found = oldShape.safeParse(value);
  if (!found.success) return invalid(found.error.issues[0] ? reasonOf(found.error.issues[0], value) : shape);
  const { files, entries, answers, release } = found.data;
  return { files, entries: ordered(entries), ...(release && { release }), hosts: answers?.hosts ?? null };
}

const pathList = z.array(z.string());
const lockShape = z.strictObject({
  schema: z.literal(2),
  release: release.optional(),
  files: fileClaims,
  owns: z.record(
    z.string(),
    z.strictObject({
      keys: z.array(pathList).optional(),
      items: z.array(z.strictObject({ path: pathList, values: z.array(z.unknown()) })).optional(),
      lines: z.array(z.string()).optional(),
      block: z.unknown().optional(),
    }),
  ),
});

function lockReason(issue: z.core.$ZodIssue, value: unknown): [string, string] {
  const path = issue.path.map(String);
  const field = path.join('.') || '<document>';
  if (issue.code === 'unrecognized_keys') return [[...path, issue.keys[0]].join('.'), 'unknown field'];
  if (path[0] === 'schema') return [field, 'need 2'];
  if (path[0] === 'release') return [field, releaseReason];
  if (path[0] === 'files' && path.length > 1)
    return [field, `unsupported whole-file claim ${JSON.stringify(at(value, issue.path))}`];
  if (issue.code === 'invalid_type') return [field, `need ${issue.expected}`];
  return [field, issue.message];
}

export function parseSetupLock(source: string, path: string): SetupRecord {
  const invalid = (field: string, reason: string): never => {
    throw new HostError(
      `setup: ${path}: ${printable(`${field}: ${reason}`)}; restore the file from Git or remove it first`,
      exits.usage,
    );
  };
  let value: unknown;
  try {
    value = sourceValue(parseConfigText(source));
  } catch (error) {
    if (error instanceof ConfigError) return invalid(error.field, error.message);
    throw error;
  }
  const found = lockShape.safeParse(value);
  if (!found.success) {
    const [issue] = found.error.issues;
    return issue ? invalid(...lockReason(issue, value)) : invalid('<document>', 'need a setup lock');
  }
  // A Zod record drops an own __proto__ key from its output.
  if (Object.hasOwn((value as { owns: object }).owns, '__proto__'))
    return invalid('owns.__proto__', 'unsupported destination');
  const entries: Record<string, SetupEntry[]> = {};
  const fields: Record<string, string[]> = {};
  for (const [destination, { keys, items, lines, block }] of Object.entries(found.data.owns)) {
    const list: unknown[] = [];
    const named: string[] = [];
    const add = (entry: unknown, field: string) => {
      list.push(entry);
      named.push(`owns.${destination}.${field}`);
    };
    for (const [index, key] of (keys ?? []).entries()) add({ path: key }, `keys.${index}`);
    for (const [index, { path: where, values }] of (items ?? []).entries())
      for (const [place, item] of values.entries()) add({ path: where, item }, `items.${index}.values.${place}`);
    for (const [index, line] of (lines ?? []).entries()) add(line, `lines.${index}`);
    if (block !== undefined) add(block, 'block');
    entries[destination] = list as SetupEntry[];
    fields[destination] = named;
  }
  const checked = entriesOf.safeParse(entries);
  if (!checked.success) {
    const [issue] = checked.error.issues;
    const [destination, index] = issue?.path ?? [];
    if (!issue || destination === undefined)
      return invalid(`owns.${issue?.code === 'unrecognized_keys' ? issue.keys[0] : ''}`, 'unsupported destination');
    if (index !== undefined)
      return invalid(
        fields[String(destination)]?.[Number(index)] ?? `owns.${String(destination)}`,
        `unsupported part ${JSON.stringify(at(entries, issue.path))}`,
      );
    return invalid(
      `owns.${String(destination)}`,
      issue.code === 'custom' ? issue.message : 'setup owns this file whole; it has no parts',
    );
  }
  const { files, release: version } = found.data;
  return { files, entries: ordered(checked.data), ...(version && { release: version }) };
}

export function movedEntries(record: SetupRecord, from: string, to: string): SetupRecord {
  const { [from]: moved, ...kept } = record.entries;
  return moved === undefined ? record : { ...record, entries: { ...kept, [to]: moved } };
}

export const placedRecord = (record: SetupRecord, folder: string): SetupRecord =>
  folder ? movedEntries(record, topIgnore, topPath(folder)) : record;

export function setupLockText(record: SetupRecord): string {
  const doc = new Document();
  const flow = (value: unknown) => doc.createNode(value, { flow: true, aliasDuplicateObjects: false });
  const owns: Record<string, Record<string, unknown>> = {};
  for (const destination of Object.keys(record.entries).sort()) {
    const keys: unknown[] = [];
    const lines: string[] = [];
    const items = new Map<string, { path: readonly string[]; values: unknown[] }>();
    const parts: Record<string, unknown> = {};
    for (const entry of record.entries[destination] ?? []) {
      if (typeof entry === 'string') lines.push(entry);
      else if ('start' in entry) parts.block = flow({ start: entry.start, end: entry.end });
      else if (entry.item === undefined) keys.push(flow(entry.path));
      else {
        const group = items.get(JSON.stringify(entry.path)) ?? { path: entry.path, values: [] };
        group.values.push(entry.item);
        items.set(JSON.stringify(entry.path), group);
      }
    }
    owns[destination] = {
      ...(keys.length ? { keys } : {}),
      ...(items.size
        ? { items: [...items.values()].map(({ path, values }) => ({ path: flow(path), values: flow(values) })) }
        : {}),
      ...(lines.length ? { lines: flow(lines) } : {}),
      ...parts,
    };
  }
  doc.contents = doc.createNode(
    { schema: 2, ...(record.release && { release: record.release }), files: [...record.files], owns },
    { aliasDuplicateObjects: false },
  );
  doc.contents.commentBefore = ' Written by /celetis:setup. Do not edit by hand.';
  return doc.toString({ lineWidth: 0, flowCollectionPadding: false });
}
