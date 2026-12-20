import type { Card, Columns } from './types.ts';

export const NO_DOMAIN = 'none';

const OPEN = ['needs', 'waiting', 'running', 'idle'] as const;

export function parseFilter(stored: string | null, names: readonly string[]): string[] {
  let kept: unknown;
  try {
    kept = JSON.parse(stored ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(kept)) return [];
  const picked = names.filter((name) => kept.includes(name));
  return names.length > 0 && kept.includes(NO_DOMAIN) ? [...picked, NO_DOMAIN] : picked;
}

export function keepPicked(prev: readonly string[], next: readonly string[]): readonly string[] {
  return prev.length === next.length && prev.every((name, index) => name === next[index]) ? prev : next;
}

export function isShown(domains: readonly string[] | null | undefined, picked: readonly string[]): boolean {
  if (picked.length === 0 || !domains) return true;
  return domains.length === 0 ? picked.includes(NO_DOMAIN) : domains.some((name) => picked.includes(name));
}

export function filterColumns(columns: Columns, picked: readonly string[]): Columns {
  if (picked.length === 0) return columns;
  const keep = (cards: Card[]) => cards.filter((card) => isShown(card.domains, picked));
  return {
    ...columns,
    needs: keep(columns.needs),
    waiting: keep(columns.waiting),
    running: keep(columns.running),
    idle: keep(columns.idle),
  };
}

function open(columns: Columns): Map<string, readonly string[]> {
  const issues = new Map<string, readonly string[]>();
  for (const column of OPEN)
    for (const { number, domains } of columns[column]) if (number !== null && domains) issues.set(number, domains);
  return issues;
}

export function openCounts(columns: Columns, names: readonly string[]): ReadonlyMap<string, number> {
  const counts = new Map([...names, NO_DOMAIN].map((name) => [name, 0]));
  for (const domains of open(columns).values())
    for (const name of domains.length === 0 ? [NO_DOMAIN] : domains)
      if (counts.has(name)) counts.set(name, (counts.get(name) ?? 0) + 1);
  return counts;
}

export function openMatches(columns: Columns, picked: readonly string[]): number {
  return [...open(columns).values()].filter((domains) => isShown(domains, picked)).length;
}

export function hiddenNeeds(columns: Columns, picked: readonly string[]): number {
  return columns.needs.filter((card) => !isShown(card.domains, picked)).length;
}
