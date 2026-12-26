import { forbidden } from '../state/schemas.ts';
import { releaseParts } from './release.ts';

export const changelogFile = 'plugins/celetis/CHANGELOG.md';

const header = '# Changelog\n\n';
const conventional = /^(\w+)(?:\(([^)]*)\))?!?: (.*)$/;

export type ReleaseNotes = { tag: string; entries: string[] };

export function printable(text: string): string {
  return text.replace(forbidden, '');
}

export function plainTitle(subject: string): string {
  const clean = printable(subject);
  const match = conventional.exec(clean);
  if (match === null) return clean;
  return match[2] ? `${match[2]}: ${match[3]}` : (match[3] as string);
}

export function addRelease(previous: string | null, tag: string, subjects: readonly string[]): string {
  const entries = subjects.map((subject) => `\n- ${plainTitle(subject)}`).join('');
  const section = `## ${tag}\n${entries === '' ? '' : `${entries}\n`}`;
  const rest = previous?.startsWith(header) ? previous.slice(header.length) : '';
  return `${header}${section}${rest === '' ? '' : `\n${rest}`}`;
}

export function releaseNotes(text: string): ReleaseNotes[] {
  const sections: ReleaseNotes[] = [];
  let current: ReleaseNotes | null = null;
  for (const line of text.split('\n')) {
    if (line.startsWith('## ')) {
      const tag = line.slice(3);
      current = releaseParts(tag) === null ? null : { tag, entries: [] };
      if (current !== null) sections.push(current);
    } else if (current !== null && line.startsWith('- ')) current.entries.push(line.slice(2));
  }
  return sections;
}
