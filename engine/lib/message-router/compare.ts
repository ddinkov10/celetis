import type { Change, Hunk } from './change.ts';
import type { LandedEntry } from './mail.ts';

export type RecordRow = Readonly<{ kind: 'input'; tool: string; input: unknown } | { kind: 'result'; text: string }>;
export type Facts = { unseen: Set<string>; seen: Set<string>; named: Set<string>; used: Set<string>; viewed: boolean };

const countedLength = 30;
const lineLimit = 200;
const shownLimit = 3;
const loadedAtStart = ['AGENTS.md', 'CLAUDE.md'];
const entities: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&amp;': '&' };

export function normalized(text: string): string {
  return text
    .replace(/&(?:lt|gt|amp);/g, (entity) => entities[entity] ?? entity)
    .replace(/["'\\`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const counted = (line: string) => [...line.replace(/\s+/g, ' ')].length >= countedLength;

export function newFacts(change: Change): Facts {
  const loaded = change.files.filter((file) => loadedAtStart.includes(file));
  const lines = (hunks: readonly Hunk[]) =>
    new Set(hunks.flatMap((hunk) => hunk.old.filter(counted).map(normalized)).filter(Boolean));
  const seen = lines(change.hunks.filter(({ path }) => loaded.includes(path)));
  return {
    unseen: lines(change.hunks).difference(seen),
    seen,
    named: new Set(loaded),
    used: new Set(loaded),
    viewed: false,
  };
}

function holds(text: string, path: string, diff: boolean): boolean {
  if (!text.includes(path)) return false;
  const literal = path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(
    `(?<![A-Za-z0-9_./-])(?:\\./${diff ? '|[ab]/' : ''})?${literal}(?![A-Za-z0-9_/-]|\\.[A-Za-z0-9_/-])`,
  ).test(text);
}

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  return typeof value === 'object' && value !== null ? Object.values(value).flatMap(strings) : [];
}

function relative(text: string, roots: readonly string[]): string {
  // A drive letter marks Windows, where a host can write a path with backslashes.
  const windows = roots.some((root) => /^[A-Za-z]:/.test(root));
  const slashed = (value: string) => (windows ? value.replaceAll('\\', '/') : value);
  // The lane root is inside the main root, so the longest root goes first.
  return [...roots]
    .sort((a, b) => b.length - a.length)
    .reduce((rest, root) => rest.replaceAll(`${slashed(root)}/`, ' '), slashed(text));
}

function views(issue: string, tool: string, input: unknown): boolean {
  if (tool.endsWith('issue_view') && String((input as { n?: unknown } | null)?.n) === issue) return true;
  const key = `#?${issue}(?![A-Za-z0-9-])`;
  const forms = new RegExp(
    `\\bissue\\s+(?:${key}\\s+view\\b|view\\s+${key})|\\bissue_view\\s*\\(\\s*\\{[^}]*\\bn\\s*:\\s*${key}`,
  );
  return strings(input).some((text) => forms.test(normalized(text)));
}

export function observe(change: Change, facts: Facts, row: RecordRow, roots: readonly string[]): void {
  const raw = row.kind === 'result' ? [row.text] : strings(row.input);
  const texts = raw.map((text) => relative(text, roots));
  for (const file of change.files)
    if (texts.some((text) => holds(text, file, row.kind === 'result'))) {
      facts.named.add(file);
      if (row.kind === 'input') facts.used.add(file);
    }
  if (row.kind === 'input') {
    if (change.issue !== null && views(change.issue, row.tool, row.input)) facts.viewed = true;
    return;
  }
  const result = normalized(row.text);
  for (const line of facts.unseen)
    if (result.includes(line)) {
      facts.unseen.delete(line);
      facts.seen.add(line);
    }
}

const cut = (lines: readonly string[]) =>
  lines.slice(0, shownLimit).map((line) => [...line].slice(0, lineLimit).join(''));

export function entryOf(change: Change, facts: Facts): LandedEntry | null {
  const added = new Set(change.hunks.flatMap((hunk) => hunk.new.map(normalized)));
  const replaced = (hunk: Hunk) => {
    if (!facts.named.has(hunk.path) && !(hunk.from !== undefined && facts.named.has(hunk.from))) return [];
    const first = hunk.old.findIndex((text) => {
      const line = normalized(text);
      return facts.seen.has(line) && !added.has(line);
    });
    if (first < 0) return [];
    const start = first < hunk.new.length ? first : Math.max(hunk.new.length - shownLimit, 0);
    return [
      { path: hunk.path, line: hunk.line + first, old: cut(hunk.old.slice(first)), new: cut(hunk.new.slice(start)) },
    ];
  };
  const places = change.hunks.flatMap(replaced);
  const hidden = places.slice(shownLimit);
  const files = change.files.filter((file) => facts.used.has(file));
  if (places.length === 0 && files.length === 0 && !facts.viewed) return null;
  return {
    kind: 'landed',
    commit: change.commit,
    issue: change.issue,
    subject: change.subject,
    places: places.slice(0, shownLimit),
    morePlaces: hidden.length,
    moreIn: [...new Set(hidden.map(({ path }) => path))],
    files,
    viewed: facts.viewed,
  };
}
