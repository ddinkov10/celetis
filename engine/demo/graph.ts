import type { AnyStateNode } from 'xstate';
import type { LoadedFlow, StateMeta, Transition } from './types.ts';

export type GraphNode = {
  id: string;
  key: string;
  type: AnyStateNode['type'];
  children: GraphNode[];
  initial: Record<string, string | null>;
  flows: string[];
  meta: Record<string, StateMeta>;
};
export type GraphEdge = Transition & { flows: string[]; labels: Record<string, string> };
export type Graph = {
  root: GraphNode;
  edges: GraphEdge[];
  guardText: Record<string, Record<string, string>>;
  stateId(flowKey: string, id: string): string;
  edgeId(flowKey: string, id: string): string;
};

const nodesOf = (n: AnyStateNode): AnyStateNode[] => [n, ...Object.values(n.states).flatMap(nodesOf)];

// A compare demo matches the states of its two machines by key path, so both views share one layout.
export function graphOf(flows: readonly LoadedFlow[]): Graph {
  const byPath = flows.length > 1;
  const idOf = (n: AnyStateNode) => (byPath ? n.path.join('.') : n.id);
  const states = new Map<string, Map<string, string>>();
  const edgeIds = new Map<string, Map<string, string>>();
  const nodes = new Map<string, GraphNode>();
  const edges = new Map<string, GraphEdge>();
  const node = (n: AnyStateNode, flow: LoadedFlow): GraphNode => {
    const id = idOf(n);
    const found = nodes.get(id);
    const meta = flow.meta.get(n.id);
    const first = n.type === 'compound' ? n.initial.target[0] : undefined;
    const initial = first ? idOf(first) : null;
    if (found) {
      found.flows.push(flow.key);
      found.initial[flow.key] = initial;
      if (meta) found.meta[flow.key] = meta;
      return found;
    }
    const made: GraphNode = {
      id,
      key: n.key,
      type: n.type,
      children: [],
      initial: { [flow.key]: initial },
      flows: [flow.key],
      meta: meta ? { [flow.key]: meta } : {},
    };
    nodes.set(id, made);
    return made;
  };
  const merge = (into: GraphNode, n: AnyStateNode, flow: LoadedFlow) => {
    let at = 0;
    for (const c of Object.values(n.states)) {
      const child = node(c, flow);
      const i = into.children.indexOf(child);
      if (i < 0) into.children.splice(at++, 0, child);
      else at = i + 1;
      merge(child, c, flow);
    }
  };
  const ordered = [...flows].reverse();
  const [head] = ordered;
  if (!head) throw new Error('the graph needs a flow');
  const root = node(head.module.machine.root, head);
  for (const flow of ordered) {
    if (flow !== head) node(flow.module.machine.root, flow);
    merge(root, flow.module.machine.root, flow);
    const paths = new Map(nodesOf(flow.module.machine.root).map((n) => [n.id, idOf(n)]));
    const pathOf = (id: string) => paths.get(id) ?? id;
    states.set(flow.key, paths);
    const ids = new Map<string, string>();
    for (const t of flow.transitions) {
      const source = pathOf(t.source);
      const target = pathOf(t.target);
      const id = byPath ? `${source} ${t.event}${t.guard ? ` [${t.guard}]` : ''} -> ${target}` : t.id;
      ids.set(t.id, id);
      const found = edges.get(id);
      if (found) {
        found.flows.push(flow.key);
        found.labels[flow.key] = t.label;
      } else edges.set(id, { ...t, id, source, target, flows: [flow.key], labels: { [flow.key]: t.label } });
    }
    edgeIds.set(flow.key, ids);
  }
  return {
    root,
    edges: [...edges.values()],
    guardText: Object.fromEntries(flows.map((f) => [f.key, f.module.guardText])),
    stateId: (flowKey, id) => states.get(flowKey)?.get(id) ?? id,
    edgeId: (flowKey, id) => edgeIds.get(flowKey)?.get(id) ?? id,
  };
}
