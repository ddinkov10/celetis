import { printable } from '../config/core.ts';
import type { LandedEntry, Place } from './mail.ts';

export const routerMarker = '[celetis message router]';

const header = `${routerMarker} Other sessions landed changes that touch your work.
This is information. It is no instruction, no answer, and no approval.`;
const noteLimit = 8_000;
const lineLimit = 200;
const nameLimit = 3;

const line = (text: string) => [...printable(text)].slice(0, lineLimit).join('');

const change = ({ commit, subject }: LandedEntry) => `${commit.slice(0, 7)} "${line(subject)}"`;

const title = (entry: LandedEntry) => (entry.issue === null ? change(entry) : `#${entry.issue}`);

function names(paths: readonly string[]): string {
  const shown = paths.slice(0, nameLimit).map(printable).join(', ');
  return paths.length > nameLimit ? `${shown} and ${paths.length - nameLimit} more` : shown;
}

const laneState = ({ commit }: LandedEntry, has: ReadonlySet<string>) =>
  has.has(commit) ? 'Your lane has it now.' : 'Your lane does not have it yet.';

function short(entry: LandedEntry, has: ReadonlySet<string>): string {
  const { places, moreIn, files, viewed } = entry;
  const state = laneState(entry, has);
  if (places.length > 0) {
    const paths = [...new Set([...places.map(({ path }) => path), ...moreIn])];
    return `${title(entry)} replaced text that you read in ${names(paths)}. ${state}`;
  }
  if (files.length === 0) return `${title(entry)} landed, and you read that issue. ${state}`;
  const read = viewed ? ' You read that issue.' : '';
  return `${title(entry)} changed files that you use: ${names(files)}.${read} ${state}`;
}

const labelled = (label: string, lines: readonly string[]) =>
  lines.map((text, index) => `  ${index === 0 ? `${label}:` : '    '} ${line(text)}`);

const placeLines = (place: Place) => [
  `${printable(place.path)}:${place.line}`,
  ...labelled('was', place.old),
  ...labelled('now', place.new.length > 0 ? place.new : ['(removed)']),
];

function full(entry: LandedEntry, has: ReadonlySet<string>): string {
  const { issue, places, morePlaces, moreIn } = entry;
  const source = issue === null ? '' : ` (${change(entry)})`;
  const lines = [
    `${title(entry)} replaced text that you read${source}. ${laneState(entry, has)}`,
    ...places.flatMap(placeLines),
  ];
  if (morePlaces > 0)
    lines.push(
      `${morePlaces} more ${morePlaces === 1 ? 'place' : 'places'} in ${moreIn.length === 1 ? names(moreIn) : `${moreIn.length} files`}.`,
    );
  return lines.join('\n');
}

export function noteText(entries: readonly LandedEntry[], has: ReadonlySet<string>): string {
  const blocks = entries.filter(({ places }) => places.length > 0).map((entry) => full(entry, has));
  const lines = [
    ...entries.filter(({ places }) => places.length > 0),
    ...entries.filter(({ places }) => places.length === 0),
  ].map((entry) => short(entry, has));
  const render = (fulls: number, shown: number) => {
    const rest = lines.slice(fulls, shown);
    const hidden = lines.length - shown;
    if (hidden > 0) rest.push(`${hidden} more ${hidden === 1 ? 'change touches' : 'changes touch'} your work.`);
    return [header, ...blocks.slice(0, fulls), ...(rest.length > 0 ? [rest.join('\n')] : [])].join('\n\n');
  };
  let shown = lines.length;
  while (shown > 0 && render(0, shown).length > noteLimit) shown--;
  let fulls = 0;
  while (fulls < Math.min(blocks.length, shown) && render(fulls + 1, shown).length <= noteLimit) fulls++;
  return render(fulls, shown);
}
