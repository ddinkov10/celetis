import { z } from 'zod';
import { type Host, modelId } from '../config/core.ts';
import { capPrefix } from '../contract/contract.ts';
import { clampEffort, type Level, levels } from '../workflow/effort.ts';

type Score = { rank: number; effort: number };
export const printable = z
  .string()
  .min(1)
  .refine((value) => [...value].every((character) => character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127));
const unique = (values: readonly unknown[]) => new Set(values).size === values.length;
export const runtimeAllowlist = z.looseObject({
  schema: z.literal(1),
  runtime: printable,
  models: z
    .array(z.looseObject({ id: modelId, efforts: z.array(printable).min(1).refine(unique) }))
    .min(1)
    .refine((models) => unique(models.map((model) => model.id))),
});
export type Runtime = z.output<typeof runtimeAllowlist>;
export class ScoreError extends Error {}

export type ProfileRule = Readonly<{
  field: 'codexProfiles' | 'opencodeProfiles';
  required: boolean;
  effort: 'exact' | 'nearest';
}>;
export const profileRules: Readonly<Record<Host, ProfileRule | null>> = {
  claude: null,
  codex: { field: 'codexProfiles', required: false, effort: 'exact' },
  opencode: { field: 'opencodeProfiles', required: true, effort: 'nearest' },
};

export interface Binding {
  host: Host;
  rule: ProfileRule | null;
  slots: (string | null)[];
  reviewerRank: number;
  reviewerEffort: number;
  runtime: Runtime | null;
}

export interface Pair {
  rank: number;
  model: string | null;
  effort: Level;
  runtime: string | null;
  reviewer: boolean;
}

export function resolveScore(digits: readonly number[], bias: number, attempt: number, host: Host): Score | null {
  if (attempt >= 4) return null;
  const sum = digits.reduce((a, b) => a + b, 0);
  const claude = host === 'claude';
  const above = (limits: number[]) => limits.filter((limit) => sum > limit).length;
  let rank = above(claude ? [3, 6, 9] : [3, 6, 11]);
  let effort = claude ? (sum === 12 ? 2 : 1) : above([3, 6, 9, 11]);
  if (digits[5] === 2) {
    rank = Math.max(rank, 2);
    effort = Math.max(effort, 2);
  }
  if (digits[1] === 2) effort = Math.max(effort, 2);
  effort += bias;
  if (attempt === 3) {
    if (claude && rank === 3) effort += 2;
    else {
      rank++;
      effort = Math.max(effort, 2);
    }
  } else if (attempt === 2) effort++;
  rank = Math.min(rank, 3);
  effort = Math.min(effort, 4);
  if (rank === 3 && sum < 12) effort = Math.min(effort, 3);
  return { rank, effort };
}

export function scoreLabel(values: readonly string[], biasText: string): string {
  const sum = values.reduce((sum, value) => sum + Number(value), 0);
  return `${capPrefix} J${values[0]} V${values[1]} B${values[2]} N${values[3]} S${values[4]} X${values[5]} = ${sum}${Number(biasText) === 0 ? '' : ` +b${biasText}`}`;
}

export function bindingMode(host: Host, profile: string | undefined, checkout: string | null): 'main' | 'host' {
  return profileRules[host] !== null && profile === undefined && checkout !== null ? 'main' : 'host';
}

export function resolvePair(
  digits: readonly number[],
  bias: number,
  attempt: number,
  reviewer: boolean,
  binding: Binding,
): Pair | null {
  const score = resolveScore(digits, bias, attempt, binding.host);
  if (!score) return null;
  const sum = digits.reduce((a, b) => a + b, 0);
  const { host, rule, slots, reviewerRank, reviewerEffort, runtime } = binding;
  let applied = score;
  let previousModel: string | null = null;
  let previousEffort = 0;
  for (let retry = rule !== null ? 1 : attempt; retry <= attempt; retry++) {
    const portable = resolveScore(digits, bias, retry, host) as Score;
    applied = { ...portable };
    if (reviewer) {
      applied.rank = Math.max(applied.rank, reviewerRank);
      applied.effort = Math.max(applied.effort, reviewerEffort);
      if (applied.rank === 3 && sum < 12) applied.effort = Math.min(applied.effort, 3);
    }
    const model = slots[slots.length === 1 ? 0 : applied.rank] as string | null;
    if (rule !== null && model === previousModel) applied.effort = Math.max(applied.effort, previousEffort);
    previousModel = model;
    previousEffort = applied.effort;
  }
  const wanted = levels[applied.effort] as Level;
  const model = slots[slots.length === 1 ? 0 : applied.rank] as string | null;
  let effort = wanted;
  if (runtime) {
    const supported = runtime.models.find((item) => item.id === model)?.efforts ?? [];
    const chosen = rule?.effort === 'nearest' ? clampEffort(wanted, supported) : wanted;
    if (chosen === null || !supported.includes(chosen))
      throw new ScoreError(
        `effort unavailable in active runtime: ${model}/${wanted}; repair --profile or select a runtime that supports this effort`,
      );
    effort = chosen;
  }
  return { rank: applied.rank, model, effort, runtime: runtime?.runtime ?? null, reviewer };
}

export function pairText(pair: Pair): string {
  return `${pair.model ?? 'inherit'}/${pair.effort}`;
}
