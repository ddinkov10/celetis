import { constants } from 'node:fs';
import { access, readFile, stat } from 'node:fs/promises';
import { z } from 'zod';
import { type Config, type Host, modelSlots, reviewerShape } from '../config/core.ts';
import { hostAdapter } from '../host/hosts.ts';
import { registry } from '../host/names.ts';
import { levels, models } from '../workflow/effort.ts';
import {
  type Binding,
  type ProfileRule,
  printable,
  profileRules,
  type Runtime,
  runtimeAllowlist,
  ScoreError,
} from './capability.ts';

const profileRecord = z.looseObject({
  schema: z.literal(1),
  runtime: printable,
  slots: modelSlots,
  reviewer: z.looseObject(reviewerShape),
});
type Profile = z.output<typeof profileRecord>;

async function readable(file: string): Promise<boolean> {
  try {
    if (!file || !(await stat(file)).isFile()) return false;
    await access(file, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}
async function jsonFile(file: string, name: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    throw new ScoreError(`invalid ${name}: need one JSON object`);
  }
}
function runtimeValue(value: unknown): Runtime {
  if (!runtimeAllowlist.safeParse(value).success)
    throw new ScoreError('invalid runtime allowlist: schema 1 needs unique model IDs and supported efforts');
  return value as Runtime;
}
function profileValue(value: unknown, name: string): Profile {
  const found = profileRecord.safeParse(value);
  if (found.success) return found.data;
  if (found.error.issues.some((issue) => issue.path[0] !== 'reviewer'))
    throw new ScoreError(`invalid ${name} profile: schema 1 needs runtime and four ordered model slots`);
  throw new ScoreError(
    `invalid ${name} profile: reviewer needs rank 0-3 and effort low, medium, high or xhigh (max is reserved for sum 12)`,
  );
}
async function binding(
  host: Host,
  rule: ProfileRule,
  profileFile: string | undefined,
  runtimeFile: string,
  checkout: string | null,
  config: Config | null,
): Promise<{ profile: Profile; runtime: Runtime } | null> {
  const name = registry[host].name;
  let explicit: unknown;
  if (profileFile !== undefined) {
    if (!(await readable(profileFile)))
      throw new ScoreError(
        `${name} needs a readable --profile FILE (or CAP_MODEL_PROFILE); configure four ordered slots and a reviewer minimum`,
      );
    explicit = await jsonFile(profileFile, `${name} profile`);
  } else {
    if (checkout === null)
      throw new ScoreError(`${name} needs a main checkout with .celetis.yaml or an explicit --profile FILE`);
    const configured = config?.[rule.field];
    if (!configured || Object.keys(configured).length === 0) return null;
  }
  if (!(await readable(runtimeFile)))
    throw new ScoreError(
      `${name} needs a readable --runtime-models FILE (or CAP_RUNTIME_MODELS) from the active dispatch surface`,
    );
  try {
    const runtime = runtimeValue(await jsonFile(runtimeFile, 'runtime allowlist'));
    const configured = config?.[rule.field]?.[runtime.runtime];
    if (profileFile === undefined && !configured)
      throw new ScoreError(
        `${checkout}/.celetis.yaml: ${rule.field}.${runtime.runtime}: missing profile; configure it or pass --profile`,
      );
    const profile = profileValue(
      profileFile === undefined ? { schema: 1, runtime: runtime.runtime, ...configured } : explicit,
      name,
    );
    if (profile.runtime !== runtime.runtime)
      throw new ScoreError('profile runtime does not match the active dispatch runtime');
    for (const id of profile.slots)
      if (!runtime.models.some((model) => model.id === id))
        throw new ScoreError(`profile model unavailable in active runtime: ${id}`);
    if (rule.effort === 'nearest')
      for (const id of profile.slots) {
        const efforts = runtime.models.find((model) => model.id === id)?.efforts ?? [];
        if (!levels.some((level) => efforts.includes(level)))
          throw new ScoreError(`profile model has no effort variant: ${id} (variants: ${efforts.join(', ')})`);
      }
    const reviewer = profile.slots[profile.reviewer.rank];
    if (!runtime.models.some((model) => model.id === reviewer && model.efforts.includes(profile.reviewer.effort)))
      throw new ScoreError(`reviewer minimum effort unavailable: ${reviewer}/${profile.reviewer.effort}`);
    return { profile, runtime };
  } catch (error) {
    if (!(error instanceof ScoreError)) throw error;
    throw new ScoreError(
      `${error.message}; repair the ${name} profile (--profile) and runtime allowlist (--runtime-models) for this dispatch surface`,
    );
  }
}

export async function readBinding(
  host: Host,
  input: { profile?: string; runtimeFile: string },
  checkout: string | null,
  config: Config | null,
): Promise<Binding> {
  const rule = profileRules[host];
  if (rule === null) return { host, rule, slots: [...models], reviewerRank: 1, reviewerEffort: 1, runtime: null };
  await hostAdapter(host).checkHome();
  const selected = await binding(host, rule, input.profile, input.runtimeFile, checkout, config);
  if (selected === null && rule.required)
    throw new ScoreError(
      `${registry[host].name} needs an ${rule.field} entry in ${checkout}/.celetis.yaml or an explicit --profile FILE`,
    );
  return {
    host,
    rule,
    slots: selected?.profile.slots ?? [null],
    reviewerRank: selected?.profile.reviewer.rank ?? 1,
    reviewerEffort: selected ? levels.indexOf(selected.profile.reviewer.effort) : 1,
    runtime: selected?.runtime ?? null,
  };
}
