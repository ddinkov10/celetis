import { lanes } from '../workflow/workflow.ts';
import { configSchema, parseConfigText, readSchema, sourceValue } from './core.ts';
import { type ConfigEdit, editConfig, type GateValue, plain } from './edit.ts';

export type Conversion = Readonly<{ from: number; text: string; changes: readonly string[]; added: readonly string[] }>;

type Root = Record<string, unknown>;
type Rule = (root: Root) => Readonly<{ key: string; edit: ConfigEdit; change: string }> | null;

const isMapping = (value: unknown): value is Root =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const stepKeys = new Set(['triage', ...Object.values(lanes).flatMap((lane) => lane.steps)]);
const featureSteps = new Set<string>(lanes.feature.steps);

function laneGates(gates: Root): Record<string, GateValue> {
  const gate = (step: string) => (gates[step] === 'me' ? 'manual' : String(gates[step]));
  const result: Record<string, GateValue> = {};
  if (Object.hasOwn(gates, 'triage')) result.triage = gate('triage');
  for (const [lane, { steps: laneSteps }] of Object.entries(lanes)) {
    // The step form predates the step verify, so its lanes end at implement.
    const steps = laneSteps.filter((step) => step !== 'verify');
    const present = steps.filter((step) => Object.hasOwn(gates, step));
    const values = new Set(present.map(gate));
    if (present.length === steps.length && values.size === 1) result[lane] = gate(present[0] as string);
    else if (present.length) result[lane] = Object.fromEntries(present.map((step) => [step, gate(step)]));
  }
  return result;
}

const rules: Readonly<Record<number, readonly Rule[]>> = {
  0: [
    (root) => {
      if (!Object.hasOwn(root, 'host')) return null;
      const { host } = root;
      return {
        key: 'host',
        edit: undefined,
        change: `removes host: ${typeof host === 'string' ? plain(host) : JSON.stringify(host)}`,
      };
    },
    (root) => {
      const { gates } = root;
      if (
        !isMapping(gates) ||
        !Object.entries(gates).every(
          ([key, value]) => stepKeys.has(key) && (typeof value !== 'object' || value === null),
        ) ||
        !(Object.keys(gates).some((key) => featureSteps.has(key)) || !Object.hasOwn(root, 'tracker'))
      )
        return null;
      return { key: 'gates', edit: laneGates(gates), change: 'converts gates to the lane form' };
    },
    (root) =>
      Object.hasOwn(root, 'tracker') ? null : { key: 'tracker', edit: 'github', change: 'adds tracker: github' },
  ],
  1: [],
  3: [],
};

export function convertConfig(text: string): Conversion | null {
  const source = parseConfigText(text);
  const from = readSchema(source);
  if (from >= configSchema) return null;
  const root: Root = { ...(sourceValue(source) as Root) };
  const updates = new Map<string, ConfigEdit>();
  const changes: string[] = [];
  const added: string[] = [];
  for (let schema = from; schema < configSchema; schema++)
    for (const rule of rules[schema] ?? []) {
      const found = rule(root);
      if (!found) continue;
      if (!Object.hasOwn(root, found.key)) added.push(found.key);
      if (found.edit === undefined) delete root[found.key];
      else root[found.key] = found.edit;
      updates.set(found.key, found.edit);
      changes.push(found.change);
    }
  updates.set('schema', configSchema);
  changes.push(`sets schema: ${configSchema}`);
  return { from, text: editConfig(text, updates), changes, added };
}
