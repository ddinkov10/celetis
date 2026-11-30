import { z } from 'zod';
import { HostError } from '../../command/errors.ts';
import { exits } from '../../contract/contract.ts';
import { clampEffort, type Level } from '../../workflow/effort.ts';
import type { OpenCodeCall } from './server.ts';

export type OpenCodeModel = Readonly<{ providerID: string; id: string; variants: readonly string[] }>;

const source = z.object({ info: z.record(z.string(), z.unknown()) });
const agentModel = z.object({ providerID: z.string(), model: z.string(), variant: z.string().optional() });
const entry = z.object({
  providerID: z.string(),
  id: z.string(),
  variants: z.array(z.object({ id: z.string() })).optional(),
});

type Configured = z.infer<typeof agentModel>;
export type ConfiguredOpenCodeModel = OpenCodeModel & Readonly<{ configuredVariant: string | null }>;

function configured(data: unknown): Configured | undefined {
  const list = z
    .array(z.unknown())
    .parse(data)
    .flatMap((item) => {
      const parsed = source.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    });
  let agent = 'build';
  for (const { info } of list) if (typeof info.default_agent === 'string') agent = info.default_agent;
  let ofAgent: Configured | undefined;
  let root: Configured | undefined;
  for (const { info } of list) {
    const rootModel = agentModel.safeParse(info.model);
    if (rootModel.success) root = rootModel.data;
    const agents = z.record(z.string(), z.unknown()).safeParse(info.agents);
    if (!agents.success || !Object.hasOwn(agents.data, agent)) continue;
    const model = z.object({ model: agentModel }).safeParse(agents.data[agent]);
    if (model.success) ofAgent = model.data.model;
  }
  return ofAgent ?? root;
}

const modelOf = (value: z.infer<typeof entry>): OpenCodeModel => ({
  providerID: value.providerID,
  id: value.id,
  variants: (value.variants ?? []).map((variant) => variant.id),
});

export async function readOpenCodeModel(call: OpenCodeCall): Promise<ConfiguredOpenCodeModel> {
  const wanted = configured(await call('config.get'));
  if (wanted) {
    const models = z.array(z.unknown()).parse(await call('model.list'));
    for (const item of models) {
      const parsed = entry.safeParse(item);
      if (parsed.success && parsed.data.providerID === wanted.providerID && parsed.data.id === wanted.model)
        return { ...modelOf(parsed.data), configuredVariant: wanted.variant ?? null };
    }
    return { providerID: wanted.providerID, id: wanted.model, variants: [], configuredVariant: wanted.variant ?? null };
  }
  const fallback = await call('model.default');
  if (fallback === null) throw new Error('opencode has no default model');
  return { ...modelOf(entry.parse(fallback)), configuredVariant: null };
}

export type OpenCodeRef = Readonly<{ providerID: string; id: string; variant: Level }>;

export function selectOpenCodeEffort(model: OpenCodeModel, chosen: Level): { applied: Level; ref: OpenCodeRef } {
  const applied = clampEffort(chosen, model.variants);
  if (applied === null)
    throw new HostError(
      `daemon: the OpenCode model ${model.providerID}/${model.id} supports no effort level of Celetis; set model in the OpenCode config to another model, then start the run again`,
      exits.prerequisite,
    );
  return { applied, ref: { providerID: model.providerID, id: model.id, variant: applied } };
}
