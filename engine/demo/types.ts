import type { AnyMachineSnapshot, AnyStateMachine } from 'xstate';

export type Kind = 'idle' | 'wait' | 'run' | 'you' | 'ok' | 'fail';

export type StateMeta = { stage: string; kind: Kind; meaning?: string };

export type FactValue = string | number | boolean;

export type Module = {
  machine: AnyStateMachine;
  events: readonly (readonly [type: string, label: string])[];
  guardText: Record<string, string>;
  guardReasons: Record<string, string>;
  rules: readonly { id: string; text: string; check(s: AnyMachineSnapshot): string | null }[];
  fields: readonly { id: string; label: string; value(s: AnyMachineSnapshot): FactValue; check?: boolean }[];
  pathKey?(s: AnyMachineSnapshot): string;
};

export type Flow = { key: string; name: string; module: () => Module };

export type ScenarioKind = 'happy' | 'edge' | 'illegal' | 'lifecycle' | 'staleness' | 'repeat' | 'concurrency';

export type Scenario = { key: string; tab: string; kind: ScenarioKind; story: string; actions: readonly string[] };

export type Demo = {
  title: string;
  subtitle: string;
  freeStory: string;
  groups: Record<string, readonly [wide: string, narrow: string]>;
  scenarios: readonly Scenario[];
  about: string;
  names?: readonly ('kotlin' | 'swift')[];
};

export type Transition = { id: string; source: string; event: string; guard?: string; target: string; label: string };

export type Step =
  | { outcome: 'taken'; snapshot: AnyMachineSnapshot; via: string }
  | { outcome: 'refused'; snapshot: AnyMachineSnapshot; reason: string };

export type LoadedFlow = {
  key: string;
  name: string;
  module: Module;
  transitions: Transition[];
  actions: ReadonlyMap<string, { type: string; label: string }>;
  meta: ReadonlyMap<string, StateMeta>;
  initial(): AnyMachineSnapshot;
  step(s: AnyMachineSnapshot, type: string): Step;
};

export type Loaded = { flows: LoadedFlow[]; demo: Demo };

export type RunStep = {
  action: string | null;
  outcome: 'start' | 'taken' | 'refused' | 'unknown';
  reason: string | null;
  via: string | null;
  stateId: string;
  stage: string;
  kind: Kind;
  facts: { id: string; label: string; value: FactValue }[];
  broken: { id: string; text: string; reason: string }[];
  snapshot: AnyMachineSnapshot;
};

export type Run = { flows: { key: string; steps: RunStep[] }[]; marks: string[][] };

export type FlowSpec = {
  key: string;
  mermaid: string;
  states: string[];
  events: string[];
  kotlin?: string;
  swift?: string;
  transitions: { id: string; path: string[]; walkedBy: string[] }[];
  cut: boolean;
  limit: number;
};
