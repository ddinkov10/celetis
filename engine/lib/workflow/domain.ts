import type { Config } from '../config/core.ts';

export type DomainLabel = `domain:${string}`;

export const domainLabel = (name: string): DomainLabel => `domain:${name}`;

export const domainNames = (config: Pick<Config, 'domains'> | null): string[] => Object.keys(config?.domains ?? {});

const folded = (text: string, ignoresCase: boolean) => (ignoresCase ? text.toLowerCase() : text);

export const domainsOf = (labels: readonly string[], names: readonly string[], ignoresCase: boolean): string[] => {
  const held = new Set(labels.map((label) => folded(label, ignoresCase)));
  return names.filter((name) => held.has(folded(domainLabel(name), ignoresCase)));
};

export const chosenDomains = (
  argument: string,
  names: readonly string[],
): { names: string[] } | { unknown: string } => {
  if (argument === 'none') return { names: [] };
  const chosen = argument.split(',');
  const unknown = chosen.find((name) => !names.includes(name));
  return unknown === undefined ? { names: [...new Set(chosen)] } : { unknown };
};

export const domainChange = (
  labels: readonly string[],
  wanted: readonly string[],
  ignoresCase: boolean,
): { add: DomainLabel[]; remove: string[] } => {
  const wantedLabels = wanted.map((name) => folded(domainLabel(name), ignoresCase));
  const held = labels.filter((label) => folded(label, ignoresCase).startsWith('domain:'));
  const heldFolded = held.map((label) => folded(label, ignoresCase));
  return {
    add: wanted.filter((_, at) => !heldFolded.includes(wantedLabels[at] as string)).map(domainLabel),
    remove: held.filter((_, at) => !wantedLabels.includes(heldFolded[at] as string)),
  };
};
