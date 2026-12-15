import type { PluginHost } from '../host/names.ts';
import { printable, releaseNotes } from '../release/changelog.ts';
import { releaseParts } from '../release/release.ts';
import type { Part } from './offer.ts';

export type PartName = 'engine' | PluginHost;

export const refLabel = (ref: string): string => printable(ref.replace(/^refs\/(tags|heads)\//, ''));

export const releaseOf = (ref: string) => (ref.startsWith('refs/tags/') ? releaseParts(ref.slice(10)) : null);

export type Range = { parts: PartName[]; source: string; installed: string; target: string; ref: string; to: string };

export type Changes =
  | {
      kind: 'commits';
      parts: PartName[];
      source: string;
      from: string | null;
      to: string;
      count: number;
      titles: string[];
    }
  | {
      kind: 'changelog';
      parts: PartName[];
      source: string;
      to: string;
      releases: string[];
      count: number;
      titles: string[];
    }
  | { kind: 'older'; parts: PartName[] }
  | { kind: 'unavailable'; parts: PartName[]; what: 'commits' | 'changelog'; to: string; cause: string };

const shown = 5;

export function ranges(parts: readonly Part[]): Range[] {
  const found = new Map<string, Range>();
  for (const part of parts) {
    if (!('installed' in part) || part.installed === part.target) continue;
    const { source, installed, target, ref, to } = part;
    const key = JSON.stringify([source, installed, target, ref, to]);
    const range = found.get(key);
    if (range) range.parts.push(part.part);
    else found.set(key, { parts: [part.part], source, installed, target, ref, to });
  }
  return [...found.values()];
}

type Version = readonly [number, number, number];
const compare = (a: Version, b: Version) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

export function releaseChanges(range: Range, text: string | null): Changes {
  const { parts, source } = range;
  const to = refLabel(range.to);
  const unavailable = (cause: string): Changes => ({ kind: 'unavailable', parts, what: 'changelog', to, cause });
  if (text === null) return unavailable('the release has no changelog');
  const target = releaseOf(range.to);
  const from = releaseOf(range.ref);
  const missing = unavailable(`the changelog has no section for ${to}`);
  if (target === null) return missing;
  if (from && compare(from, target) > 0) return { kind: 'older', parts };
  const sections = releaseNotes(text)
    .map((notes) => ({ ...notes, version: releaseParts(notes.tag) as Version }))
    .filter(
      ({ version }) =>
        compare(version, target) <= 0 && (from ? compare(version, from) > 0 : compare(version, target) === 0),
    )
    .sort((a, b) => compare(b.version, a.version));
  if (!sections.some(({ version }) => compare(version, target) === 0)) return missing;
  const entries = sections.flatMap(({ entries }) => entries);
  return {
    kind: 'changelog',
    parts,
    source,
    to,
    releases: sections.map(({ tag }) => tag),
    count: entries.length,
    titles: entries.slice(0, shown),
  };
}
