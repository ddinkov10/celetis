import { openLines } from './plan.ts';

export const headingForm = '## Finding <id>: <title>';
export const lineForms = ['Finding <id>: fixed at <path>:<line>', 'Finding <id>: no hunk, because <reason>'] as const;
export const closesByOutput = 'Closes by: output';
export type Finding = Readonly<{ id: string; byOutput: boolean }>;

const id = '[A-Za-z0-9][A-Za-z0-9._-]*';
const findingHeading = new RegExp(`^ {0,3}#{1,6}\\s+Finding\\s+(${id}):\\s+\\S`);
// Wider than the accepted form, so that a near miss is refused by name and does not escape the check.
const likeHeading = /^ {0,3}#{1,6}\s+[*_`[]*finding(?![a-z])/i;
const reportLine = new RegExp(`^Finding\\s+(${id}):(.*)$`);
const mark = /^closes by: output$/i;
const likeMark = /^closes\s+by(?![a-z])/i;
const heldMark = /\bcloses\s*by\s*:\s*output/i;

const linesOf = (text: string) => text.split(/\r?\n/).map((line) => line.trimEnd());
const bare = (line: string) =>
  line
    .replaceAll('`', '')
    .trim()
    .replace(/^(?:[-*+]|\d+[.)])\s+/, '');
const plain = (line: string) => bare(line).replace(/[*_]/g, '').trim();
// The line is tested also with no removal, because the removal of a comment can delete the mark.
const nearMark = (line: string) =>
  likeMark.test(plain(line)) ||
  [line, line.replace(/<!--.*?-->|<\/?[a-z]+\s*\/?>/gi, '')].some((text) => heldMark.test(plain(text)));

function parse(findings: string) {
  const lines = linesOf(findings);
  const open = openLines(lines);
  const unfenced = new Set(open.map(({ index }) => index));
  const marks = new Set<number>();
  const found = open.flatMap(({ line, index }): Finding[] => {
    const name = findingHeading.exec(line)?.[1];
    if (!name) return [];
    const at = lines.findIndex((next, i) => i > index && next !== '');
    const byOutput = unfenced.has(at) && mark.test(plain(lines[at] as string));
    if (byOutput) marks.add(at);
    return [{ id: name, byOutput }];
  });
  return {
    found,
    headings: open.map(({ line }) => line).filter((line) => likeHeading.test(line)),
    strays: open.filter(({ line, index }) => !marks.has(index) && nearMark(line)),
  };
}

export const findingsOf = (findings: string): Finding[] => parse(findings).found;

export function reportLines(report: string, form: RegExp): Map<string, string> {
  const lines = new Map<string, string>();
  for (const line of linesOf(report)) {
    const match = form.exec(bare(line));
    if (match) lines.set(match[1] as string, (match[2] as string).trim());
  }
  return lines;
}

export function roundFaults(findings: string, report: string): string[] {
  const { found, headings, strays } = parse(findings);
  const ids = found.map((finding) => finding.id);
  const used = reportLines(report, reportLine);
  const faults = headings
    .filter((line) => !findingHeading.test(line))
    .map((line) => `the heading "${line}" has another form`);
  faults.push(
    ...strays.map(
      ({ line }) =>
        `the line "${line}" is not a correct mark: put \`${closesByOutput}\` alone on the first line with text below a finding heading. Put a quote of the mark into a fenced block`,
    ),
  );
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

export function lineFaults(findings: readonly Finding[], report: string, diff: string): string[] {
  const lines = reportLines(report, reportLine);
  const ranges = hunkRanges(diff);
  return findings.flatMap(({ id: name, byOutput }) => {
    const text = lines.get(name);
    if (text !== undefined && /^no hunk, because\s+\S/.test(text)) return [];
    if (byOutput) return [`${name} closes by output and needs the line \`Finding ${name}: no hunk, because <reason>\``];
    if (text === undefined) return [`${name} has no line`];
    const place = /^fixed at\s+(.+?):(\d+)/.exec(text);
    if (!place) return [`${name} has a line of another form: "${text}"`];
    const [, path = '', number = ''] = place;
    const at = Number(number);
    if (ranges.get(path)?.some(({ first, last }) => first <= at && at <= last)) return [];
    return [`${name} names ${path}:${number}, which is in no hunk of the fix diff`];
  });
}
