import { isDeepStrictEqual } from 'node:util';
import { printable } from '../config/core.ts';
import { type ExitCode, exits, setupStatusClosing, setupSuggestion } from '../contract/contract.ts';
import type { SetupEntry, SetupRecord } from './record.ts';
import { claimedSuperpowers, codexRules, opencodeConfig, opencodePlugin, settings } from './wiring.ts';

export type Target =
  | Readonly<{ kind: 'fixed' }>
  | Readonly<{ kind: 'label' }>
  | Readonly<{ kind: 'block' }>
  | Readonly<{ kind: 'file'; path: string }>
  | Readonly<{ kind: 'part'; path: string; entry: SetupEntry }>;
export type Finding = Readonly<{ subject: string; cause: string }> &
  (
    | Readonly<{ kind: 'blocked' }>
    | Readonly<{ kind: 'different' }>
    | Readonly<{ kind: 'optional' }>
    | Readonly<{ kind: 'missing' | 'invalid'; target: Target }>
  );

export const importTarget = (folder: string, path: string, entry: string): Target =>
  folder && path === 'CLAUDE.md' ? { kind: 'fixed' } : { kind: 'part', path, entry };

const isBlock = (entry: SetupEntry) => typeof entry !== 'string' && 'start' in entry;

function hostUnwired(path: string, { files, entries }: SetupRecord, rulesThere: boolean): boolean {
  if (path === settings) return !entries[settings]?.length;
  if (path === codexRules) return !rulesThere && !files.includes(codexRules);
  if (path === opencodeConfig || path === opencodePlugin)
    return !entries[opencodeConfig]?.length && !files.includes(opencodePlugin);
  return false;
}

export function isStop(finding: Finding, record: SetupRecord | null, rulesThere: boolean): boolean {
  if (finding.kind === 'blocked') return true;
  if (finding.kind === 'different' || finding.kind === 'optional') return false;
  const { kind, target } = finding;
  if (target.kind === 'label') return kind === 'invalid';
  if (target.kind === 'fixed' || record === null) return true;
  if (target.kind === 'block') return Object.values(record.entries).some((entries) => entries.some(isBlock));
  if (hostUnwired(target.path, record, rulesThere)) return true;
  const listed = record.entries[target.path] ?? [];
  if (target.kind === 'file') return record.files.includes(target.path) || listed.length > 0;
  if (claimedSuperpowers([target.entry]).length) return claimedSuperpowers(listed).length > 0;
  return listed.some((entry) => isDeepStrictEqual(entry, target.entry));
}

const shown = (text: string) => printable(text.replace(/[\t\r\n]+/g, ' '));

export const checkoutLine = (path: string) => `setup: checkout ${printable(path)}`;

export const findingLine = ({ kind, subject, cause }: Finding) => `setup: ${kind}: ${shown(subject)}: ${shown(cause)}`;

export function statusReport(
  findings: readonly Finding[],
  stops: (finding: Finding) => boolean,
  main: string,
  deprecated: readonly string[],
): Readonly<{ lines: readonly string[]; code: ExitCode }> {
  const stopping = findings.filter(stops);
  const suggestions = findings.filter((finding) => !stops(finding));
  const lines = [
    ...(stopping.length ? stopping.map(findingLine) : ['setup: the required wiring is complete']),
    ...deprecated.map((notice) => `setup: deprecated: ${notice}`),
    ...suggestions.map(({ subject, cause }) => `${setupSuggestion}${shown(subject)}: ${shown(cause)}`),
    ...(findings.length ? [setupStatusClosing(printable(main))] : []),
  ];
  if (!stopping.length) return { lines, code: exits.done };
  return { lines, code: stopping.some(({ kind }) => kind === 'blocked') ? exits.blocked : exits.prerequisite };
}
