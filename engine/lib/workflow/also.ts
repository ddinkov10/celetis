export type AlsoLabel = `also:${string}`;

export const alsoLabel = (branch: string): AlsoLabel => `also:${branch}`;

export const branchOfMark = (label: string): string | null => /^also:(.+)$/i.exec(label)?.[1] ?? null;

export const markedBranches = (labels: readonly string[]): readonly string[] =>
  [...new Set(labels.flatMap((label) => branchOfMark(label) ?? []))].sort();
