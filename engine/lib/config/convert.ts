import type { Host } from '../host/names.ts';
import { type Lane, lanes, personOnly } from '../workflow/workflow.ts';
import { configSchema, parseConfigText, readSchema, sourceValue } from './core.ts';
import { type ConfigEdit, type ConfigPath, editConfig, type GateValue, nestConfig, plain } from './edit.ts';

export type Conversion = Readonly<{ from: number; text: string; changes: readonly string[]; added: readonly string[] }>;

type Root = Record<string, unknown>;
type Rule = (
  root: Root,
  hosts: readonly Host[] | null,
) => Readonly<
  { path: ConfigPath; edit: ConfigEdit; change: string } | { path: [string]; nest: string; change: string }
> | null;

const isMapping = (value: unknown): value is Root =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const gatedLanes = Object.entries(lanes).filter(([lane]) => !personOnly(lane as Lane));
const stepKeys = new Set<string>(['triage', ...gatedLanes.flatMap(([, lane]) => lane.steps)]);
const featureSteps = new Set<string>(lanes.feature.steps);

function laneGates(gates: Root): Record<string, GateValue> {
  const gate = (step: string) => (gates[step] === 'me' ? 'manual' : String(gates[step]));
  const result: Record<string, GateValue> = {};
  if (Object.hasOwn(gates, 'triage')) result.triage = gate('triage');
  for (const [lane, { steps: laneSteps }] of gatedLanes) {
    // The step form predates the step verify, so its lanes end at implement.
    const steps = laneSteps.filter((step) => step !== 'verify');
    const present = steps.filter((step) => Object.hasOwn(gates, step));
    const values = new Set(present.map(gate));
    if (present.length === steps.length && values.size === 1) result[lane] = gate(present[0] as string);
    else if (present.length) result[lane] = Object.fromEntries(present.map((step) => [step, gate(step)]));
  }
  return result;
}

const removes =
  (field: string): Rule =>
  (root) => {
    if (!Object.hasOwn(root, field)) return null;
    const value = root[field];
    return {
      path: [field],
      edit: undefined,
      change: `removes ${field}: ${typeof value === 'string' ? plain(value) : JSON.stringify(value)}`,
    };
  };

export const rules: Readonly<Record<number, readonly Rule[]>> = {
  0: [
    removes('host'),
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
      return { path: ['gates'], edit: laneGates(gates), change: 'converts gates to the lane form' };
    },
    (root) =>
      Object.hasOwn(root, 'tracker') ? null : { path: ['tracker'], edit: 'github', change: 'adds tracker: github' },
  ],
  1: [],
  3: [],
  4: [
    ({ agents }) =>
      isMapping(agents) && Object.keys(agents).length && !Object.hasOwn(agents, 'order')
        ? { path: ['agents'], nest: 'steps', change: 'moves agents.<step> to agents.steps.<step>' }
        : null,
    (root, hosts) =>
      hosts && (!Object.hasOwn(root, 'agents') || (isMapping(root.agents) && !Object.hasOwn(root.agents, 'order')))
        ? { path: ['agents', 'order'], edit: hosts, change: `sets agents.order: [${hosts.map(plain).join(', ')}]` }
        : null,
  ],
  5: [],
  6: [],
  7: [],
  8: [],
  9: [],
  10: [],
  11: [],
  12: [removes('unattended')],
  13: [],
};

export function convertConfig(text: string, hosts: readonly Host[] | null): Conversion | null {
  const source = parseConfigText(text);
  const from = readSchema(source);
  if (from >= configSchema) return null;
  const root: Root = { ...(sourceValue(source) as Root) };
  let nested = text;
  const updates: (readonly [ConfigPath, ConfigEdit])[] = [];
  const changes: string[] = [];
  const added: string[] = [];
  for (let schema = from; schema < configSchema; schema++)
    for (const rule of rules[schema] ?? []) {
      const found = rule(root, hosts);
      if (!found) continue;
      const [key, child] = found.path;
      if (!Object.hasOwn(root, key)) added.push(key);
      if ('nest' in found) {
        nested = nestConfig(nested, key, found.nest);
        root[key] = { [found.nest]: root[key] };
      } else {
        updates.push([found.path, found.edit]);
        const value = child === undefined ? found.edit : { ...(root[key] as Root), [child]: found.edit };
        if (value === undefined) delete root[key];
        else root[key] = value;
      }
      changes.push(found.change);
    }
  updates.push([['schema'], configSchema]);
  changes.push(`sets schema: ${configSchema}`);
  return { from, text: editConfig(nested, updates), changes, added };
}
