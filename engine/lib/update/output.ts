import { plainTitle, printable } from '../release/changelog.ts';
import { type Changes, type PartName, refLabel } from './changes.ts';
import type { Part } from './offer.ts';
import { partDiffers } from './pending.ts';

export type Paint = (style: 'bold' | 'green' | 'red' | 'yellow', text: string) => string;

type Offered = Extract<Part, { installed: string }>;

const names: Record<PartName, string> = { engine: 'engine', claude: 'Claude Code plugin', codex: 'Codex plugin' };
const shown = 5;
const github =
  /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+)\/([\w.-]+?)(?:\.git)?$/;

export const safeText = (text: string): string => text.split('\n').map(printable).join('\n');

export const partName = (part: PartName): string => names[part];

const offered = (parts: readonly Part[]): Offered[] =>
  parts.filter((part): part is Offered => 'installed' in part && partDiffers(part));

const first = (text: string) => printable(text.split('\n')[0] ?? '');
const plural = (count: number, noun: string) => (count === 1 ? `1 ${noun}` : `${count} ${noun}s`);
const row = (part: PartName, state: string) => `  ${partName(part).padEnd(20)}${state}`;
const repoOf = (source: string) => {
  const match = github.exec(source);
  return match ? `https://github.com/${match[1]}/${match[2]}` : null;
};
const more = (count: number, link: string | null) => `  and ${count - shown} more${link === null ? '.' : `: ${link}`}`;
const listed = (changes: Changes): changes is Exclude<Changes, { kind: 'older' }> => changes.kind !== 'older';

function state(part: Part, changes: readonly Changes[]): string {
  if ('error' in part) return `error: ${first(part.error)}`;
  if ('skipped' in part) return `skipped: ${printable(part.skipped)}`;
  const from = refLabel(part.ref);
  const to = refLabel(part.to);
  if (!partDiffers(part)) return `up to date: ${to}`;
  const move = part.ref === part.to ? to : `${from} → ${to}`;
  if (part.installed === part.target && part.ref === part.to) return `${to}, the marketplace copy is refreshed`;
  const change = changes.find((each) => each.parts.includes(part.part));
  if (change?.kind === 'older') return `${move}, an older version`;
  if (part.ref !== part.to) return move;
  return change?.kind === 'commits' ? `${to}, ${plural(change.count, 'new change')}` : `${to}, another commit`;
}

export const partRow = (part: Part, changes: readonly Changes[]): string => row(part.part, state(part, changes));

function block(changes: Exclude<Changes, { kind: 'older' }>, lead: string): string[] {
  const head = (text: string) => (lead === '' ? text : `${lead}${text.charAt(0).toLowerCase()}${text.slice(1)}`);
  if (changes.kind === 'unavailable') {
    const what =
      changes.what === 'commits'
        ? 'The list of changes is not available'
        : `The changelog of ${changes.to} is not available`;
    return [head(`${what}: ${printable(changes.cause)}.`)];
  }
  const repo = repoOf(changes.source);
  if (changes.kind === 'commits') {
    const link = repo !== null && changes.from !== null ? `${repo}/compare/${changes.from}...${changes.to}` : null;
    return [
      head(changes.count === 1 ? '1 change:' : `${changes.count} changes, the newest first:`),
      ...changes.titles.map((title) => `  • ${plainTitle(title)}`),
      ...(changes.count > shown ? [more(changes.count, link)] : []),
    ];
  }
  const newest = changes.releases[0];
  const oldest = changes.releases[changes.releases.length - 1];
  const heading =
    newest === oldest
      ? `Changelog of ${newest}, ${plural(changes.count, 'change')}:`
      : `Changelog of ${oldest} to ${newest}, ${plural(changes.count, 'change')}, the newest first:`;
  const link = repo === null ? null : `${repo}/blob/${changes.to}/plugins/celetis/CHANGELOG.md`;
  return [
    head(heading),
    ...changes.titles.map((title) => `  • ${printable(title)}`),
    ...(changes.count > shown ? [more(changes.count, link)] : []),
  ];
}

export function offerLines(parts: readonly Part[], changes: readonly Changes[], paint: Paint): string[] {
  const blocks = changes.filter(listed);
  return [
    paint('bold', 'An update of Celetis is available:'),
    ...offered(parts).map((part) => partRow(part, changes)),
    '',
    ...blocks.flatMap((each) => [
      ...block(each, blocks.length > 1 ? `${each.parts.map(partName).join(' and ')}, ` : ''),
      '',
    ]),
  ];
}

function target(parts: readonly Part[], changes: readonly Changes[]): string | null {
  const labels = [...new Set(offered(parts).map((part) => refLabel(part.to)))];
  const label = labels[0];
  if (labels.length !== 1 || label === undefined) return null;
  if (offered(parts).some((part) => part.to.startsWith('refs/tags/'))) return label;
  const count = Math.max(0, ...changes.map((each) => (each.kind === 'commits' ? each.count : 0)));
  if (count === 0) return `the checked commit of ${label}`;
  return `${label} with ${count === 1 ? 'this change' : `these ${count} changes`}`;
}

export function question(parts: readonly Part[], changes: readonly Changes[], paint: Paint): string {
  const to = target(parts, changes);
  return `${to === null ? 'Update the parts above' : `Update Celetis to ${paint('bold', to)}`}? Sessions keep running. [Y/n] `;
}

export function updated(parts: readonly Part[], changes: readonly Changes[], paint: Paint): string {
  const to = target(parts, changes);
  return `${paint('green', to === null ? 'Updated the parts above.' : `Updated to ${to}.`)} Open a fresh session to use the new skills.`;
}

export function upToDate(parts: readonly Part[], paint: Paint): string {
  const installed = parts.filter((part): part is Offered => 'installed' in part);
  const labels = new Set(installed.map((part) => refLabel(part.to)));
  const label =
    labels.size === 1
      ? [...labels].join('')
      : installed.map((part) => `${partName(part.part)} ${refLabel(part.to)}`).join(', ');
  return `${paint('green', '✓')} Celetis is up to date: ${label}.`;
}

export function failureLines(
  failure: {
    parts: readonly Part[];
    error: string;
    open: PartName | null;
    now: Part | undefined;
    completed: readonly PartName[];
    incomplete: readonly PartName[];
  },
  paint: Paint,
): string[] {
  const [head = '', ...rest] = failure.error.split('\n');
  const cause = printable(head.replace(/^(update|celetis): /, ''));
  const lead =
    failure.open === null ? 'update: the update stopped:' : `update: the ${partName(failure.open)} did not update:`;
  const find = (name: PartName) => failure.parts.find((part) => part.part === name);
  return [
    `${paint('red', lead)} ${cause}`,
    ...rest.map(printable),
    ...failure.completed.flatMap((name) => {
      const part = find(name);
      return part && 'to' in part ? [row(name, `${refLabel(part.to)} ${paint('green', 'updated')}`)] : [];
    }),
    ...failure.incomplete.flatMap((name) => {
      const part = find(name);
      if (!part || !('ref' in part)) return [];
      if (failure.now?.part === name && 'error' in failure.now)
        return [row(name, `error: ${first(failure.now.error)}`)];
      return [row(name, `${refLabel(part.ref)} ${paint('yellow', 'not updated')}`)];
    }),
    `Run ${paint('bold', 'celetis update')} again. A part that is already updated is skipped.`,
  ];
}
