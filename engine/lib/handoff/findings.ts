import { openLines } from './plan.ts';

export const headingForm = '## Finding <id>: <title>';
export const lineForms = ['Finding <id>: fixed at <path>:<line>', 'Finding <id>: no hunk, because <reason>'] as const;

const id = '[A-Za-z0-9][A-Za-z0-9._-]*';
const findingHeading = new RegExp(`^ {0,3}#{1,6}\\s+Finding\\s+(${id}):\\s+\\S`);
// Wider than the accepted form, so that a near miss is refused by name and does not escape the check.
const likeHeading = /^ {0,3}#{1,6}\s+[*_`[]*finding(?![a-z])/i;
const reportLine = new RegExp(`^Finding\\s+(${id}):(.*)$`);

const linesOf = (text: string) => text.split(/\r?\n/).map((line) => line.trimEnd());
const headingLines = (findings: string) =>
  openLines(linesOf(findings))
    .map(({ line }) => line)
    .filter((line) => likeHeading.test(line));

export function findingIds(findings: string): string[] {
  return headingLines(findings).flatMap((line) => findingHeading.exec(line)?.[1] ?? []);
}

export function reportLines(report: string, form: RegExp): Map<string, string> {
  const lines = new Map<string, string>();
  for (const line of linesOf(report)) {
    const bare = line
      .replaceAll('`', '')
      .trim()
      .replace(/^(?:[-*+]|\d+[.)])\s+/, '');
    const match = form.exec(bare);
    if (match) lines.set(match[1] as string, (match[2] as string).trim());
  }
  return lines;
}

export function roundFaults(findings: string, report: string): string[] {
  const ids = findingIds(findings);
  const used = reportLines(report, reportLine);
  const faults = headingLines(findings)
    .filter((line) => !findingHeading.test(line))
    .map((line) => `the heading "${line}" has another form`);
  if (!ids.length) faults.push('it has no finding heading');
  for (const name of new Set(ids)) {
    if (ids.indexOf(name) !== ids.lastIndexOf(name)) faults.push(`two headings have the ID ${name}`);
    if (used.has(name)) faults.push(`the report has a line for the ID ${name} already`);
  }
  return faults;
}

type Range = Readonly<{ first: number; last: number }>;

const pathOf = (header: string) => {
  const path = header.slice(4).replace(/\t$/, '');
  return path === '/dev/null' ? null : path.slice(2);
};

function hunkRanges(diff: string): Map<string, Range[]> {
  const ranges = new Map<string, Range[]>();
  let inHeader = false;
  let before: string | null = null;
  let after: string | null = null;
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) {
      inHeader = true;
      before = after = null;
    } else if (inHeader && line.startsWith('--- ')) before = pathOf(line);
    else if (inHeader && line.startsWith('+++ ')) after = pathOf(line);
    const hunk = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (!hunk) continue;
    inHeader = false;
    const path = after ?? before;
    if (path === null) continue;
    const [start, count = '1'] = after === null ? [hunk[1], hunk[2]] : [hunk[3], hunk[4]];
    const list = ranges.get(path) ?? [];
    list.push({ first: Number(start), last: Number(start) + Number(count) - 1 });
    ranges.set(path, list);
  }
  return ranges;
}

export function lineFaults(ids: readonly string[], report: string, diff: string): string[] {
  const lines = reportLines(report, reportLine);
  const ranges = hunkRanges(diff);
  return ids.flatMap((name) => {
    const text = lines.get(name);
    if (text === undefined) return [`${name} has no line`];
    if (/^no hunk, because\s+\S/.test(text)) return [];
    const place = /^fixed at\s+(.+?):(\d+)/.exec(text);
    if (!place) return [`${name} has a line of another form: "${text}"`];
    const [, path = '', number = ''] = place;
    const at = Number(number);
    if (ranges.get(path)?.some(({ first, last }) => first <= at && at <= last)) return [];
    return [`${name} names ${path}:${number}, which is in no hunk of the fix diff`];
  });
}
