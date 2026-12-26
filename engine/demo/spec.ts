import type { AnyMachineSnapshot, AnyStateNode } from 'xstate';
import type { Demo, FlowSpec, Loaded, LoadedFlow } from './types.ts';

declare const XStateGraph: typeof import('xstate/graph');

const LIMIT = 500;

const childrenOf = (node: AnyStateNode) => Object.values(node.states);
const leavesOf = (node: AnyStateNode): AnyStateNode[] =>
  node.type === 'atomic' || node.type === 'final' ? [node] : childrenOf(node).flatMap(leavesOf);
const named = (s: string) => (/^\p{Nd}/u.test(s) ? `_${s}` : s);
const title = (words: string[]) => words.map((w) => (w[0] ?? '').toUpperCase() + w.slice(1)).join('');
const pascal = (s: string) => title(s.toLowerCase().split(/[^\p{L}\p{Nd}]+/u));
const camel = (s: string) => (s[0] ?? '').toLowerCase() + s.slice(1);

function mermaid(flow: LoadedFlow): string {
  const root = flow.module.machine.root;
  const ids = new Map<string, string>();
  const used = new Set<string>();
  const name = (n: AnyStateNode) => {
    const base = n.path.length ? n.path.join('_') : n.key;
    let id = base;
    for (let k = 2; used.has(id); k++) id = `${base}_${k}`;
    used.add(id);
    ids.set(n.id, id);
    childrenOf(n).forEach(name);
  };
  name(root);
  const idOf = (id: string) => ids.get(id) ?? id;
  const entered = (n: AnyStateNode) => flow.transitions.some((t) => t.target === n.id && t.source !== n.id);
  const lines = ['stateDiagram-v2'];
  const emit = (n: AnyStateNode, ind: string) => {
    const id = idOf(n.id);
    if (n.type === 'compound') {
      if (id !== n.key) lines.push(`${ind}state "${n.key}" as ${id}`);
      lines.push(`${ind}state ${id} {`);
      const first = n.initial.target[0];
      if (first && (n === root || entered(n))) lines.push(`${ind}  [*] --> ${idOf(first.id)}`);
      for (const c of childrenOf(n)) emit(c, `${ind}  `);
      lines.push(`${ind}}`);
    } else {
      const stage = flow.meta.get(n.id)?.stage;
      if (stage) lines.push(`${ind}${id} : ${stage}`);
    }
    if (n.type === 'final') lines.push(`${ind}${id} --> [*]`);
  };
  if (flow.transitions.some((t) => t.source === root.id || t.target === root.id)) emit(root, '  ');
  else {
    const first = root.initial.target[0];
    if (first) lines.push(`  [*] --> ${idOf(first.id)}`);
    for (const c of childrenOf(root)) emit(c, '  ');
  }
  // Mermaid puts a state into the block that names it first, so each transition is at the root level.
  for (const t of flow.transitions) {
    const guard = t.guard ? ` [${flow.module.guardText[t.guard] ?? t.guard}]` : '';
    lines.push(`  ${idOf(t.source)} --> ${idOf(t.target)} : ${t.event}${guard}`);
  }
  return lines.join('\n');
}

function names(flow: LoadedFlow, demo: Demo): Pick<FlowSpec, 'kotlin' | 'swift'> {
  const root = flow.module.machine.root;
  const leaves = leavesOf(root);
  const types = flow.module.events.map(([type]) => type);
  const name = named(pascal(root.id));
  const path = (n: AnyStateNode) => n.path.join('.');
  const constant = (n: AnyStateNode) =>
    named(
      n.path
        .map((p) =>
          p
            .replace(/([a-z])([A-Z])/g, '$1_$2')
            .replace(/[^\p{L}\p{Nd}_]+/gu, '_')
            .toUpperCase(),
        )
        .join('_'),
    );
  const member = (n: AnyStateNode) => named(camel(title(n.path.flatMap((p) => p.split(/[^\p{L}\p{Nd}_]+/u)))));
  const out: Pick<FlowSpec, 'kotlin' | 'swift'> = {};
  if (demo.names?.includes('kotlin'))
    out.kotlin = [
      `enum class ${name}State(val path: String) {`,
      ...leaves.map((n, i) => `    ${constant(n)}("${path(n)}")${i === leaves.length - 1 ? ';' : ','}`),
      '}',
      '',
      `enum class ${name}Event {`,
      ...types.map((t, i) => `    ${named(t)}${i === types.length - 1 ? ';' : ','}`),
      '}',
    ].join('\n');
  if (demo.names?.includes('swift'))
    out.swift = [
      `enum ${name}State: String {`,
      ...leaves.map((n) => `    case ${member(n)} = "${path(n)}"`),
      '}',
      '',
      `enum ${name}Event: String {`,
      ...types.map((t) => `    case ${named(camel(pascal(t)))} = "${t}"`),
      '}',
    ].join('\n');
  return out;
}

export function walk(flow: LoadedFlow) {
  const key = flow.module.pathKey ?? ((s: AnyMachineSnapshot) => JSON.stringify([s.value, s.context]));
  let states = 0;
  const adj = XStateGraph.getAdjacencyMap(flow.module.machine, {
    events: flow.module.events.map(([type]) => ({ type })),
    serializeState: (s) => key(s),
    stopWhen: () => ++states > LIMIT,
  });
  return { key, edges: XStateGraph.adjacencyMapToArray(adj), cut: states > LIMIT };
}

function testPaths(flow: LoadedFlow): { paths: Map<string, string[]>; cut: boolean } {
  const { key, edges, cut } = walk(flow);
  const idOf = new Map([...flow.actions].map(([id, a]) => [a.type, id]));
  const graph = new Map<string, { state: AnyMachineSnapshot; steps: { action: string; next: string }[] }>();
  for (const { state, event, nextState } of edges) {
    const k = key(state);
    const node = graph.get(k) ?? { state, steps: [] };
    node.steps.push({ action: idOf.get(event.type) ?? event.type, next: key(nextState) });
    graph.set(k, node);
  }
  const start = key(flow.initial());
  const prev = new Map<string, { from: string; action: string } | null>([[start, null]]);
  const queue = [start];
  for (let k = queue.shift(); k !== undefined; k = queue.shift())
    for (const { action, next } of graph.get(k)?.steps ?? [])
      if (!prev.has(next)) {
        prev.set(next, { from: k, action });
        queue.push(next);
      }
  const pathTo = (k: string) => {
    const path: string[] = [];
    for (let p = prev.get(k); p; p = prev.get(p.from)) path.unshift(p.action);
    return path;
  };
  const paths = new Map<string, string[]>();
  for (const k of prev.keys()) {
    const node = graph.get(k);
    if (!node) continue;
    for (const { action } of node.steps) {
      const type = flow.actions.get(action)?.type ?? action;
      const r = flow.step(node.state, type);
      if (r.outcome !== 'taken') continue;
      const path = [...pathTo(k), action];
      const best = paths.get(r.via);
      if (!best || best.length > path.length) paths.set(r.via, path);
    }
  }
  return { paths, cut };
}

function walks(flow: LoadedFlow, actions: readonly string[]): Set<string> {
  const vias = new Set<string>();
  let s = flow.initial();
  for (const action of actions) {
    const known = flow.actions.get(action);
    if (!known) continue;
    const r = flow.step(s, known.type);
    s = r.snapshot;
    if (r.outcome === 'taken') vias.add(r.via);
  }
  return vias;
}

export function spec(loaded: Loaded, demo: Demo): { flows: FlowSpec[] } {
  return {
    flows: loaded.flows.map((flow) => {
      const { paths, cut } = testPaths(flow);
      const walked = demo.scenarios.map((sc) => ({ key: sc.key, vias: walks(flow, sc.actions) }));
      return {
        key: flow.key,
        mermaid: mermaid(flow),
        states: leavesOf(flow.module.machine.root).map((n) => n.path.join('.')),
        events: flow.module.events.map(([type]) => type),
        ...names(flow, demo),
        transitions: flow.transitions.map((t) => ({
          id: t.id,
          path: paths.get(t.id) ?? [],
          walkedBy: walked.filter((w) => w.vias.has(t.id)).map((w) => w.key),
        })),
        cut,
        limit: LIMIT,
      };
    }),
  };
}

export function summaryText(loaded: Loaded, demo: Demo): string {
  return spec(loaded, demo)
    .flows.map((f) =>
      [
        `Flow: ${f.key}`,
        f.mermaid,
        `Transitions that no scenario walks: ${f.transitions.filter((t) => !t.walkedBy.length).length}`,
      ].join('\n'),
    )
    .join('\n\n');
}
