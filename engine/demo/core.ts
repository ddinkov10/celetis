import type { AnyMachineSnapshot, AnyStateNode, AnyTransitionDefinition } from 'xstate';
import { spec, summaryText, walk } from './spec.ts';
import type {
  Demo,
  FactValue,
  Flow,
  Kind,
  Loaded,
  LoadedFlow,
  Module,
  Run,
  RunStep,
  Scenario,
  ScenarioKind,
  StateMeta,
  Step,
  Transition,
} from './types.ts';

declare const XState: typeof import('xstate');

const KINDS: readonly Kind[] = ['idle', 'wait', 'run', 'you', 'ok', 'fail'];
const SCENARIO_KINDS: readonly ScenarioKind[] = [
  'happy',
  'edge',
  'illegal',
  'lifecycle',
  'staleness',
  'repeat',
  'concurrency',
];
const KIND_LABEL: Record<ScenarioKind, string> = {
  happy: 'Happy path',
  edge: 'Edge case',
  illegal: 'Illegal attempt',
  lifecycle: 'Lifecycle',
  staleness: 'Staleness',
  repeat: 'Repeat',
  concurrency: 'Concurrency',
};
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EVENT_TYPE = /^[A-Z0-9]+(?:_[A-Z0-9]+)*$/;

const actionId = (type: string) => type.toLowerCase().replaceAll('_', '-');
const nodesOf = (node: AnyStateNode): AnyStateNode[] => [node, ...Object.values(node.states).flatMap(nodesOf)];
const isLeaf = (node: AnyStateNode) => node.type === 'atomic' || node.type === 'final';

function guardName(t: AnyTransitionDefinition): string | null | undefined {
  const g: unknown = t.guard;
  if (g === undefined) return undefined;
  if (typeof g === 'string') return g;
  if (typeof g === 'object' && g !== null && 'type' in g && typeof g.type === 'string') return g.type;
  return null;
}

function actionType(a: unknown): string {
  if (typeof a === 'string') return a;
  if ((typeof a === 'function' || (typeof a === 'object' && a !== null)) && 'type' in a) return String(a.type);
  return '';
}

function transitionId(t: AnyTransitionDefinition): string {
  const g = guardName(t);
  return `${t.source.id} ${t.eventType}${g ? ` [${g}]` : ''} -> ${(t.target?.[0] ?? t.source).id}`;
}

function metaOf(node: AnyStateNode): StateMeta | null {
  const m: unknown = node.meta;
  if (typeof m !== 'object' || m === null || !('stage' in m) || !('kind' in m)) return null;
  const { stage, kind } = m;
  const found = KINDS.find((k) => k === kind);
  if (typeof stage !== 'string' || !found) return null;
  const meaning = 'meaning' in m && typeof m.meaning === 'string' ? m.meaning : undefined;
  return meaning === undefined ? { stage, kind: found } : { stage, kind: found, meaning };
}

function machineNotices(name: string, module: Module): string[] {
  const notices: string[] = [];
  const say = (text: string) => notices.push(`${name}: ${text}`);
  const labels = new Map<string, string>();
  for (const [type, label] of module.events) {
    if (labels.has(type)) say(`the event ${type} is in events twice.`);
    if (!EVENT_TYPE.test(type))
      say(`the event ${type} is not in upper case with underscores, so it gives no action id.`);
    labels.set(type, label);
  }
  for (const list of [module.rules, module.fields]) {
    const ids = new Set<string>();
    for (const { id } of list) {
      if (ids.has(id) || !KEBAB.test(id)) say(`the id "${id}" of a rule or a field is repeated or not in kebab-case.`);
      ids.add(id);
    }
  }
  for (const node of nodesOf(module.machine.root)) {
    const unsupported = (part: string) => say(`the state ${node.id} uses ${part}, which the shell does not support.`);
    if (node.type === 'parallel') unsupported('a parallel state');
    if (node.type === 'history') unsupported('a history state');
    if (node.always?.length) unsupported('always');
    if (node.after.length) unsupported('after');
    if (node.invoke.length) unsupported('invoke');
    const transitions = [...node.transitions.values()].flat();
    const actions = [...node.entry, ...node.exit, ...transitions.flatMap((t) => [...t.actions])];
    const builtIn = (a: unknown) => actionType(module.machine.implementations.actions[actionType(a)] ?? a);
    for (const type of new Set(actions.map(builtIn)))
      if (type === 'xstate.spawnChild') unsupported('a spawned actor');
      else if (!node.after.length && type.startsWith('xstate.') && type !== 'xstate.assign')
        unsupported(`the action ${type.slice(7)}`);
    if (isLeaf(node) && !metaOf(node))
      say(`the state ${node.id} has no meta with a stage and a kind of ${KINDS.join(', ')}.`);
    for (const [event, list] of node.transitions) {
      if (event.startsWith('xstate.done.state.')) unsupported('onDone');
      if (event.startsWith('xstate.')) continue;
      if (!labels.has(event)) say(`the event ${event} of the state ${node.id} is not in events.`);
      for (const t of list) {
        const g = guardName(t);
        if (g === null) say(`the event ${event} of the state ${node.id} has a guard with no name.`);
        else if (g !== undefined && (!(g in module.guardText) || !(g in module.guardReasons)))
          say(`the guard ${g} has no text in guardText or guardReasons.`);
      }
    }
  }
  return notices;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isList = (v: unknown, keys: Record<string, 'string' | 'function'>) =>
  Array.isArray(v) && v.every((x) => isRecord(x) && Object.entries(keys).every(([k, type]) => typeof x[k] === type));

function isModule(m: unknown, say: (text: string) => void): m is Module {
  if (!isRecord(m)) {
    say('the module function returns no module.');
    return false;
  }
  const parts: [string, boolean][] = [
    ['machine, a machine of createMachine', m.machine instanceof XState.StateMachine],
    [
      'events, a list of [TYPE, label] pairs',
      Array.isArray(m.events) &&
        m.events.every((e) => Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'string'),
    ],
    ['guardText, an object', isRecord(m.guardText)],
    ['guardReasons, an object', isRecord(m.guardReasons)],
    ['rules, a list of { id, text, check }', isList(m.rules, { id: 'string', text: 'string', check: 'function' })],
    ['fields, a list of { id, label, value }', isList(m.fields, { id: 'string', label: 'string', value: 'function' })],
    ['pathKey, a function', m.pathKey === undefined || typeof m.pathKey === 'function'],
  ];
  for (const [part, ok] of parts) if (!ok) say(`the module does not return ${part}.`);
  return parts.every(([, ok]) => ok);
}

function demoNotices(flows: readonly Flow[], demo: Demo, known: ReadonlySet<string> | null): string[] {
  const notices: string[] = [];
  const keys = flows.map((f) => f.key);
  if (keys.length === 0) notices.push('FLOWS names no flow.');
  if (keys.length > 2)
    notices.push(`FLOWS names ${keys.length} flows; a demo has one flow, or two as today and proposed.`);
  if (keys.length === 2 && (keys[0] !== 'today' || keys[1] !== 'proposed'))
    notices.push(`FLOWS names ${keys.join(' and ')}; two flows are today and proposed, in that order.`);
  if (keys.length === 1 && !KEBAB.test(keys[0] ?? '')) notices.push(`the flow key "${keys[0]}" is not in kebab-case.`);
  const seen = new Set<string>();
  for (const sc of demo.scenarios) {
    if (seen.has(sc.key)) notices.push(`the scenario key "${sc.key}" is repeated.`);
    seen.add(sc.key);
    if (!KEBAB.test(sc.key)) notices.push(`the scenario key "${sc.key}" is not in kebab-case.`);
    if (!SCENARIO_KINDS.includes(sc.kind))
      notices.push(`the scenario "${sc.key}" has the kind "${sc.kind}", not one of ${SCENARIO_KINDS.join(', ')}.`);
    for (const a of sc.actions) {
      if (!KEBAB.test(a)) notices.push(`the action id "${a}" of the scenario "${sc.key}" is not in kebab-case.`);
      else if (known && !known.has(a)) notices.push(`the action id "${a}" of the scenario "${sc.key}" is in no flow.`);
    }
  }
  return notices;
}

function leafOf(s: AnyMachineSnapshot): AnyStateNode {
  const leaf = s._nodes.find(isLeaf);
  if (!leaf) throw new Error('the snapshot has no atomic state');
  return leaf;
}

function loadFlow(flow: Flow, module: Module): LoadedFlow {
  const { machine } = module;
  const nodes = nodesOf(machine.root);
  const meta = new Map<string, StateMeta>();
  for (const node of nodes) {
    const m = metaOf(node);
    if (m) meta.set(node.id, m);
  }
  const labels = new Map(module.events);
  const transitions: Transition[] = [];
  for (const node of nodes)
    for (const [event, list] of node.transitions)
      for (const t of list) {
        if (event.startsWith('xstate.')) continue;
        const guard = guardName(t) ?? undefined;
        transitions.push({
          id: transitionId(t),
          source: node.id,
          event,
          ...(guard ? { guard } : {}),
          target: (t.target?.[0] ?? node).id,
          label: labels.get(event) ?? event,
        });
      }
  const stageOf = (s: AnyMachineSnapshot) => {
    const leaf = leafOf(s);
    return meta.get(leaf.id)?.stage ?? leaf.key;
  };
  const step = (s: AnyMachineSnapshot, type: string): Step => {
    if (s.status === 'done') return { outcome: 'refused', snapshot: s, reason: 'the flow has ended' };
    const event = { type };
    const taken = machine.getTransitionData(s, event);
    const first = taken[0];
    if (first) return { outcome: 'taken', snapshot: XState.transition(machine, s, event)[0], via: transitionId(first) };
    for (let node: AnyStateNode | undefined = leafOf(s); node; node = node.parent)
      for (const t of node.transitions.get(type) ?? []) {
        const g = guardName(t);
        if (g)
          return {
            outcome: 'refused',
            snapshot: s,
            reason: module.guardReasons[g] ?? `the flow is at “${stageOf(s)}”`,
          };
      }
    return { outcome: 'refused', snapshot: s, reason: `the flow is at “${stageOf(s)}”` };
  };
  return {
    key: flow.key,
    name: flow.name,
    module,
    transitions,
    actions: new Map(module.events.map(([type, label]) => [actionId(type), { type, label }])),
    meta,
    initial: () => XState.initialTransition(machine)[0],
    step,
  };
}

function load(flows: readonly Flow[], demo: Demo): Loaded | { notices: string[] } {
  const notices: string[] = [];
  const modules: [Flow, Module][] = [];
  for (const flow of flows) {
    try {
      const made: unknown = flow.module();
      if (isModule(made, (text) => notices.push(`${flow.name}: ${text}`))) modules.push([flow, made]);
    } catch (error) {
      notices.push(
        `${flow.name}: the module function failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  for (const [flow, module] of modules) notices.push(...machineNotices(flow.name, module));
  const known =
    modules.length === flows.length
      ? new Set(modules.flatMap(([, m]) => m.events.map(([type]) => actionId(type))))
      : null;
  notices.push(...demoNotices(flows, demo, known));
  if (notices.length) return { notices };
  const loaded = modules.map(([flow, module]) => loadFlow(flow, module));
  for (const flow of loaded) {
    const attempt = (part: string, act: () => void) => {
      try {
        act();
      } catch (error) {
        notices.push(`${flow.name}: ${part} failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    };
    const reached: AnyMachineSnapshot[] = [];
    attempt('the machine', () => {
      reached.push(flow.initial(), ...walk(flow).edges.flatMap((e) => [e.state, e.nextState]));
      if (reached.some((s) => Object.keys(s.children).length > 0))
        notices.push(`${flow.name}: the machine uses a spawned actor, which the shell does not support.`);
    });
    for (const r of flow.module.rules) attempt(`the rule "${r.id}"`, () => reached.forEach((s) => void r.check(s)));
    for (const f of flow.module.fields) attempt(`the field "${f.id}"`, () => reached.forEach((s) => void f.value(s)));
  }
  return notices.length ? { notices } : { flows: loaded, demo };
}

function view(
  flow: LoadedFlow,
  s: AnyMachineSnapshot,
  part: Pick<RunStep, 'action' | 'outcome' | 'reason' | 'via'>,
): RunStep {
  const leaf = leafOf(s);
  const meta = flow.meta.get(leaf.id);
  if (!meta) throw new Error(`the state ${leaf.id} has no meta`);
  const broken = flow.module.rules.flatMap((r) => {
    const reason = r.check(s);
    return reason === null ? [] : [{ id: r.id, text: r.text, reason }];
  });
  const facts = flow.module.fields.map((f) => ({ id: f.id, label: f.label, value: f.value(s) }));
  return { ...part, stateId: leaf.id, stage: meta.stage, kind: meta.kind, facts, broken, snapshot: s };
}

function stepsOf(flow: LoadedFlow, actions: readonly string[]): RunStep[] {
  let s = flow.initial();
  const steps = [view(flow, s, { action: null, outcome: 'start', reason: null, via: null })];
  for (const action of actions) {
    const known = flow.actions.get(action);
    if (!known) {
      steps.push(view(flow, s, { action, outcome: 'unknown', reason: null, via: null }));
      continue;
    }
    const r = flow.step(s, known.type);
    s = r.snapshot;
    steps.push(
      view(
        flow,
        s,
        r.outcome === 'taken'
          ? { action, outcome: 'taken', reason: null, via: r.via }
          : { action, outcome: 'refused', reason: r.reason, via: null },
      ),
    );
  }
  return steps;
}

function sameFacts(a: RunStep['facts'], b: RunStep['facts']): boolean {
  const ids = new Set([...a, ...b].map((f) => f.id));
  return [...ids].every((id) => {
    const x = a.find((f) => f.id === id);
    const y = b.find((f) => f.id === id);
    return x !== undefined && y !== undefined && x.value === y.value;
  });
}

function marksOf(flows: readonly LoadedFlow[], rows: readonly RunStep[][]): string[][] {
  const [today, proposed] = rows;
  if (!today) return [];
  if (!proposed)
    return today.map((s) => [
      ...(s.outcome === 'refused' ? ['Refused'] : []),
      ...(s.broken.length ? ['Rule broken'] : []),
    ]);
  return today.map((t, k) => {
    const p = proposed[k];
    if (!p) return [];
    const differs = t.outcome === 'unknown' || p.outcome === 'unknown' || !sameFacts(t.facts, p.facts);
    return [
      differs ? 'Differs from today' : 'Same as today',
      ...(t.outcome === 'unknown' ? ["Not in today's flow"] : []),
      ...(p.outcome === 'unknown' ? ['Not in the proposed flow'] : []),
      ...(t.outcome === 'refused' ? [`Refused: ${flows[0]?.name}`] : []),
      ...(p.outcome === 'refused' ? [`Refused: ${flows[1]?.name}`] : []),
      ...(t.broken.length ? ['Rule broken today'] : []),
      ...(p.broken.length ? ['Rule broken in the proposed flow'] : []),
    ];
  });
}

function run(loaded: Loaded, actions: readonly string[]): Run {
  const rows = loaded.flows.map((flow) => stepsOf(flow, actions));
  return {
    flows: loaded.flows.map((flow, i) => ({ key: flow.key, steps: rows[i] ?? [] })),
    marks: marksOf(loaded.flows, rows),
  };
}

function flowOf(loaded: Loaded, flowKey: string): LoadedFlow {
  const flow = loaded.flows.find((f) => f.key === flowKey);
  if (!flow) throw new Error(`no flow has the key "${flowKey}"`);
  return flow;
}

function legalNow(loaded: Loaded, flowKey: string, step: RunStep): string[] {
  const flow = flowOf(loaded, flowKey);
  return [...flow.actions].filter(([, a]) => flow.step(step.snapshot, a.type).outcome === 'taken').map(([id]) => id);
}

function stepLines(steps: readonly RunStep[]): string {
  return steps
    .map((s, k) => {
      const outcome =
        s.outcome === 'refused' ? `refused: ${s.reason}` : s.outcome === 'unknown' ? 'not in this flow' : 'not refused';
      const facts = s.facts.length ? s.facts.map((f) => `${f.id} = ${f.value}`).join(', ') : 'none';
      const broken = s.broken.length ? s.broken.map((b) => `${b.id}: ${b.reason}`).join(', ') : 'none';
      return `Step ${k}: action ${s.action ?? 'none'}; ${outcome}; stage: ${s.stage}; facts: ${facts}; rules broken: ${broken}`;
    })
    .join('\n');
}

function scenarioOf(loaded: Loaded, scenarioKey: string): Scenario {
  const scenario = loaded.demo.scenarios.find((s) => s.key === scenarioKey);
  if (!scenario) throw new Error(`no scenario has the key "${scenarioKey}"`);
  return scenario;
}

function replayText(loaded: Loaded, flowKey: string, scenarioKey: string): string {
  return stepLines(stepsOf(flowOf(loaded, flowKey), scenarioOf(loaded, scenarioKey).actions));
}

const shown = (v: FactValue | undefined) =>
  v === undefined ? 'none' : v === true ? 'yes' : v === false ? 'no' : String(v);

function brokenText(steps: readonly RunStep[]): string {
  const texts = [...new Set(steps.flatMap((s) => s.broken.map((b) => b.text)))];
  return texts.length ? texts.join('; ') : 'none';
}

function factDiffs(t: RunStep, p: RunStep): string {
  return [...new Set([...t.facts, ...p.facts].map((f) => f.id))]
    .map((id) => {
      const x = t.facts.find((f) => f.id === id);
      const y = p.facts.find((f) => f.id === id);
      if (x && y && x.value === y.value) return '';
      return ` (${(x ?? y)?.label}: today ${shown(x?.value)}, new ${shown(y?.value)})`;
    })
    .join('');
}

function storyText(loaded: Loaded, scenarioKey: string): string {
  const scenario = scenarioOf(loaded, scenarioKey);
  const { flows, marks } = run(loaded, scenario.actions);
  const [today = [], proposed] = flows.map((f) => f.steps);
  const event = (s: RunStep) =>
    loaded.flows.map((f) => f.actions.get(s.action ?? '')?.label).find((l) => l !== undefined);
  const part = (s: RunStep, missing: string) =>
    s.outcome === 'unknown' ? missing : s.outcome === 'refused' ? `refused, ${s.reason}` : s.stage;
  const lines = [`Case: ${scenario.tab} (${KIND_LABEL[scenario.kind]})`, scenario.story];
  if (!proposed) {
    lines.push(
      ...today.slice(1).map((s, i) => `${i + 1}. ${event(s)}. Then: ${part(s, 'not in the flow')}.`),
      `End: ${today.at(-1)?.stage}.`,
      `Rule broken: ${brokenText(today)}`,
    );
    return lines.join('\n');
  }
  for (const [k, t] of today.entries()) {
    const p = proposed[k];
    if (k === 0 || !p) continue;
    lines.push(
      `${k}. ${event(t)}. Today: ${part(t, "not in today's flow")}. New: ${part(p, 'not in the new flow')}.${factDiffs(t, p)}`,
    );
  }
  const differs = marks.some((m) => m.includes('Differs from today')) ? 'yes' : 'no';
  lines.push(`End: Today: ${today.at(-1)?.stage}. New: ${proposed.at(-1)?.stage}.`, `Differs from today: ${differs}`);
  lines.push(`Rule broken today: ${brokenText(today)}`, `Rule broken in the new flow: ${brokenText(proposed)}`);
  return lines.join('\n');
}

function pathText(loaded: Loaded, flowKey: string, transitionId: string): string {
  const flow = flowOf(loaded, flowKey);
  const found = spec(loaded, loaded.demo)
    .flows.find((f) => f.key === flowKey)
    ?.transitions.find((t) => t.id === transitionId);
  if (!found?.path.length) throw new Error(`the flow "${flowKey}" has no test path for "${transitionId}"`);
  return stepLines(stepsOf(flow, found.path));
}

Object.assign(globalThis, { LogicDemo: { load, run, legalNow, spec, summaryText, replayText, pathText, storyText } });
