import type { Graph, GraphEdge, GraphNode } from './graph.ts';

export type Size = 'wide' | 'narrow';
export type Point = readonly [number, number];
export type Rect = { x: number; y: number; w: number; h: number };
export type Params = {
  narrow: boolean;
  F: number;
  NW: number;
  EW: number;
  PAD: number;
  HEAD: number;
  VGAP: number;
  TRACK: number;
  LANE: number;
  ZL: number;
  ZG: number;
  ZR: number;
  PORT: number;
  M: number;
};
export type LayoutBox = Rect & { id: string; group: boolean; head: number };
export type LayoutEdge = { id: string; points: readonly Point[]; label?: Rect & { wrap: number }; tag?: Rect };
export type Layout = {
  width: number;
  height: number;
  boxes: LayoutBox[];
  edges: LayoutEdge[];
  start: Record<string, Point>;
  P: Params;
  unplaced: string[];
};

const PARAMS: Record<Size, Params> = {
  wide: {
    narrow: false,
    F: 1,
    NW: 200,
    EW: 200,
    PAD: 12,
    HEAD: 26,
    VGAP: 34,
    TRACK: 14,
    LANE: 12,
    ZL: 20,
    ZG: 20,
    ZR: 20,
    PORT: 12,
    M: 6,
  },
  narrow: {
    narrow: true,
    F: 1,
    NW: 180,
    EW: 180,
    PAD: 6,
    HEAD: 24,
    VGAP: 26,
    TRACK: 12,
    LANE: 8,
    ZL: 12,
    ZG: 14,
    ZR: 14,
    PORT: 10,
    M: 4,
  },
};

export const fonts = (P: Params) => ({
  box: 13 * P.F,
  row: 16 * P.F,
  extra: 10.5 * P.F,
  head: 10.5 * P.F,
  name: 12 * P.F,
  nameRow: 15 * P.F,
  guard: 9.5 * P.F,
  guardRow: 12 * P.F,
  tag: 10.5 * P.F,
});

const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Bopomofo}]/u;
const isWide = (c: string) => {
  const cp = c.codePointAt(0) ?? 0;
  return (cp >= 0x3000 && cp <= 0x303f) || (cp >= 0xff00 && cp <= 0xffef) || WIDE.test(c);
};
const VS16 = '\u{fe0f}';
const emWidth = (c: string): number => {
  if (/[MW@%]/.test(c)) return 0.92;
  if (/[A-Z]/.test(c)) return 0.7;
  if (/[mw]/.test(c)) return 0.82;
  if (/[ijlft.,:;'!| ()[\]-]/.test(c)) return 0.34;
  if (/[0-9]/.test(c)) return 0.6;
  if (/(?=\p{Emoji_Presentation})\p{Extended_Pictographic}/u.test(c)) return 1.3;
  if (/\p{Extended_Pictographic}/u.test(c)) return 1;
  if (c === VS16) return 0;
  if (isWide(c)) return 1;
  if (/\p{Ll}/u.test(c) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(c)) return /[жшщюфыωψφ]/.test(c) ? 0.95 : 0.65;
  if (/\p{L}/u.test(c) && !/\p{Script=Latin}/u.test(c)) return /\p{Lu}/u.test(c) ? 0.92 : 0.82;
  return 0.56;
};
export function textWidth(s: string, fs: number): number {
  const cps = [...s];
  let w = 0;
  for (const [i, c] of cps.entries()) w += cps[i + 1] === VS16 ? 1.3 : emWidth(c);
  return w * fs;
}

export function wrap(s: string, max: number, fs: number): string[] {
  const rows: string[] = [];
  for (const word of s.split(' ')) {
    const last = rows.at(-1);
    if (last !== undefined && textWidth(`${last} ${word}`, fs) <= max) rows[rows.length - 1] = `${last} ${word}`;
    else rows.push(word);
  }
  return rows;
}

const graphemes = new Intl.Segmenter();
const RTL_END = /[\p{Script=Arabic}\p{Script=Hebrew}]\P{L}*$/u;
export function fit(s: string, max: number, fs: number): string {
  if (textWidth(s, fs) <= max) return s;
  const parts = Array.from(graphemes.segment(s), (g) => g.segment);
  let n = parts.length;
  while (n && textWidth(`${parts.slice(0, n).join('')}…`, fs) > max) n--;
  const cut = parts.slice(0, n).join('');
  // A right-to-left mark keeps the ellipsis after right-to-left text, not at its start.
  return `${cut}…${RTL_END.test(cut) ? '\u{200f}' : ''}`;
}

export const toggleRect = (width: number, P: Params): Rect => {
  const w = 128 * P.F;
  const h = 24 * P.F;
  return { x: width - w - 10, y: 10, w, h };
};

export const tagSize = (text: string, P: Params) => ({ w: textWidth(text, fonts(P).tag) + 14, h: 17 * P.F });

export function boxText(stage: string, w: number, P: Params): string[] {
  return wrap(stage, w - 24, fonts(P).box);
}

export function labelRows(name: string, guard: string | null, max: number, P: Params) {
  const f = fonts(P);
  return { names: wrap(name, max, f.name), guards: guard ? wrap(guard, max, f.guard) : [] };
}

type Side = 'left' | 'right';
type Edge = 'top' | 'bottom';
type SidePort = { line: Line | null; key: number; at: number };
type EdgePort = { line: Line; side: 'L' | 'R'; key: number; at: number; track: number; off: number };
type Item = {
  node: GraphNode;
  col: 0 | 1;
  group: boolean;
  parent: Item | null;
  children: Item[];
  x: number;
  y: number;
  w: number;
  h: number;
  head: number;
  ports: Record<Side, SidePort[]>;
  edge: Record<Edge, EdgePort[]>;
};
type Kind = 'straight' | 'left' | 'right' | 'gutter' | 'back' | 'top' | 'end' | 'self' | 'inner' | 'frame';
type Line = { id: string; s: Item; t: Item; edges: GraphEdge[]; kind: Kind; points: Point[] };
type Box = { x0: number; y0: number; x1: number; y1: number };
type Gap = { above: EdgePort[]; below: EdgePort[]; straight: Line | null; min: number; y: number; h: number };

const leaves = (n: GraphNode): GraphNode[] => (n.children.length ? n.children.flatMap(leaves) : [n]);
const isEnd = (n: GraphNode) =>
  leaves(n).every((l) => {
    const metas = Object.values(l.meta);
    return metas.length > 0 && metas.every((m) => m.kind === 'ok' || m.kind === 'fail');
  });
const holds = (a: Item, b: Item): boolean => a === b || (b.parent !== null && holds(a, b.parent));
const hit = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const grow = (b: Box, m: number): Box => ({ x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m });
const ofRect = (r: Rect): Box => ({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h });
const segBox = (a: Point, b: Point): Box => ({
  x0: Math.min(a[0], b[0]),
  y0: Math.min(a[1], b[1]),
  x1: Math.max(a[0], b[0]),
  y1: Math.max(a[1], b[1]),
});
const segments = (pts: readonly Point[]) => pts.slice(1).map((p, i) => [pts[i] as Point, p] as const);

function crossings(lines: readonly Line[]): number {
  let n = 0;
  for (const [i, a] of lines.entries())
    for (const b of lines.slice(i + 1))
      for (const [p, q] of segments(a.points))
        for (const [r, s] of segments(b.points)) {
          const A = segBox(p, q);
          const B = segBox(r, s);
          const aH = A.y0 === A.y1;
          const bH = B.y0 === B.y1;
          if (aH === bH) {
            const same = aH ? A.y0 === B.y0 : A.x0 === B.x0;
            if (same && Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0) + Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0) > 0)
              n += 100;
          } else if (hit(grow(A, 0.01), grow(B, 0.01))) n++;
        }
  return n;
}

export function layout(graph: Graph, size: Size): Layout {
  const base = PARAMS[size];
  let P = base;
  const room = new Map<string, number>();
  let last: Layout | null = null;
  for (let step = 0; step < 24; step++) {
    const { result, failed } = attempt(graph, P, room);
    last = result;
    const kinds = new Set([...failed.values()]);
    if (!failed.size || (kinds.size === 1 && kinds.has('inner'))) return result;
    const any = (...k: Kind[]) => k.some((x) => kinds.has(x));
    for (const id of failed.keys()) room.set(id, (room.get(id) ?? 0) + 8);
    P = {
      ...P,
      ZL: P.ZL + (any('left', 'back', 'frame') ? 6 : 0),
      ZG: P.ZG + (any('right', 'gutter', 'self') ? 6 : 0),
      ZR: P.ZR + (any('top', 'back', 'end', 'frame') ? 10 : 0),
      PORT: P.PORT + (any('top', 'back', 'end', 'gutter') ? 3 : 0),
    };
  }
  if (!last) throw new Error('the layout made no attempt');
  return last;
}

function attempt(
  graph: Graph,
  P: Params,
  room: ReadonlyMap<string, number>,
): { result: Layout; failed: Map<string, Kind> } {
  const f = fonts(P);
  const flowKeys = Object.keys(graph.guardText);
  const compare = flowKeys.length > 1;
  const items = new Map<string, Item>();
  const seq: Item[] = [];
  const blank = (n: GraphNode, col: 0 | 1, parent: Item | null): Item => ({
    node: n,
    col,
    group: n.children.length > 0,
    parent,
    children: [],
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    head: P.HEAD,
    ports: { left: [], right: [] },
    edge: { top: [], bottom: [] },
  });
  const rootId = graph.root.id;
  const frame = graph.edges.some((e) => e.source === rootId || e.target === rootId) ? blank(graph.root, 0, null) : null;
  if (frame) items.set(rootId, frame);
  const make = (n: GraphNode, col: 0 | 1, parent: Item | null): Item => {
    const it = blank(n, col, parent);
    items.set(n.id, it);
    if (col === 0) seq.push(it);
    it.children = n.children.map((c) => make(c, col, it));
    return it;
  };
  const top0 = graph.root.children.filter((n) => !isEnd(n)).map((n) => make(n, 0, null));
  const endCol: 0 | 1 = P.narrow ? 0 : 1;
  const ends = graph.root.children.filter(isEnd);
  const item = (id: string) => {
    const it = items.get(id);
    if (!it) throw new Error(`the layout has no state ${id}`);
    return it;
  };
  const lines0 = new Map<string, { s: string; t: string; edges: GraphEdge[] }>();
  const roomOf = (l: Line) => room.get(l.id) ?? 0;
  for (const e of graph.edges) {
    const key = e.source === e.target ? e.id : `${e.source}>${e.target}>${e.flows.join(',')}`;
    const found = lines0.get(key);
    if (found) found.edges.push(e);
    else lines0.set(key, { s: e.source, t: e.target, edges: [e] });
  }
  const meanY = (n: GraphNode) => {
    const ids = new Set(
      leaves(n)
        .map((l) => l.id)
        .concat(n.id),
    );
    const from = graph.edges
      .filter((e) => ids.has(e.target) && e.source !== rootId && items.has(e.source))
      .map((e) => seq.indexOf(item(e.source)));
    return from.length ? from.reduce((a, b) => a + b, 0) / from.length : 0;
  };
  const order1 = [...ends].sort((a, b) => meanY(a) - meanY(b));
  const top1 = order1.map((n) => make(n, endCol, null));
  const sortKids = (it: Item) => {
    if (it.col === 1 || P.narrow) it.children.sort((a, b) => meanY(a.node) - meanY(b.node));
    it.children.forEach(sortKids);
  };
  if (P.narrow) {
    seq.length = 0;
    const visit = (it: Item) => {
      seq.push(it);
      it.children.forEach(visit);
    };
    top1.forEach(sortKids);
    [...top0, ...top1].forEach(visit);
  } else top1.forEach(sortKids);
  const col0 = P.narrow ? [...top0, ...top1] : top0;
  const col1 = P.narrow ? [] : top1;

  const all: Line[] = [...lines0].map(([id, l]) => ({
    id,
    s: item(l.s),
    t: item(l.t),
    edges: l.edges,
    kind: 'left',
    points: [],
  }));
  const straightFrom = new Set<Item>();
  const firstOf = (t: Item) => seq.slice(0, seq.indexOf(t)).every((o) => holds(o, t));
  for (const l of all) {
    const { s, t } = l;
    if (s === t) l.kind = s.group ? 'inner' : 'self';
    else if (s === frame || t === frame) l.kind = 'frame';
    else if (s.col === 0 && t.col === 0) {
      const next = seq[seq.indexOf(s) + 1];
      if (!s.group && next === t && !straightFrom.has(s)) {
        l.kind = 'straight';
        straightFrom.add(s);
      } else l.kind = seq.indexOf(t) > seq.indexOf(s) ? 'right' : 'left';
    } else if (s.col === 0) l.kind = 'gutter';
    else if (t.col === 0) l.kind = firstOf(t) ? 'top' : 'back';
    else l.kind = 'end';
  }
  const leftLanes = all.filter((l) => l.kind === 'left' || l.kind === 'back');
  const gutterLanes = all.filter((l) => l.kind === 'right' || l.kind === 'gutter');
  const rightLanes = all.filter((l) => l.kind === 'top' || l.kind === 'back' || l.kind === 'end');
  const topLanes = () => rightLanes.filter((l) => l.kind === 'top' || l.kind === 'back');
  const span = (l: Line) => Math.abs(seq.indexOf(l.s) - seq.indexOf(l.t)) + (l.t.col === 1 ? 100 : 0);
  leftLanes.sort((a, b) => span(a) - span(b));
  gutterLanes.sort((a, b) => span(a) - span(b));
  rightLanes.sort((a, b) => seq.indexOf(a.t) - seq.indexOf(b.t));

  const starts = new Map<string, Item>();
  for (const key of flowKeys) {
    let n: GraphNode | undefined = graph.root;
    while (n?.children.length) {
      const id: string | null | undefined = n.initial[key] ?? Object.values(n.initial)[0];
      n = n.children.find((c) => c.id === id);
    }
    if (n) starts.set(key, item(n.id));
  }
  const stages = (n: GraphNode) => Object.values(n.meta).map((m) => m.stage);
  const textH = (it: Item, w: number) =>
    Math.max(1, ...stages(it.node).map((s) => boxText(s, w, P).length)) * f.row + 15 * P.F + 16 * P.F;
  const toggle = toggleRect(1000, P);
  const everyItem = [...items.values()];
  const lineOf = new Map<Line, Point[]>();

  type Shape = { w: number; h: number; wrap: number };
  const textOf = (e: GraphEdge) => {
    const names = Object.values(e.labels);
    const guards = e.guard ? flowKeys.map((k) => graph.guardText[k]?.[e.guard ?? ''] ?? '').filter(Boolean) : [];
    return { names: names.length ? names : [e.label], guards };
  };
  const shapesOf = (e: GraphEdge): Shape[] => {
    const { names, guards } = textOf(e);
    const pad = P.narrow ? 8 : 22;
    const widest = Math.max(...names.map((n) => textWidth(n, f.name)), ...guards.map((g) => textWidth(g, f.guard)));
    return [widest, widest * 0.62, widest * 0.42].map((max) => {
      const rows =
        Math.max(...names.map((n) => wrap(n, max, f.name).length * f.nameRow)) +
        Math.max(0, ...guards.map((g) => wrap(g, max, f.guard).length * f.guardRow));
      const used = Math.max(
        ...names.flatMap((n) => wrap(n, max, f.name).map((r) => textWidth(r, f.name))),
        ...guards.flatMap((g) => wrap(g, max, f.guard).map((r) => textWidth(r, f.guard))),
      );
      return { w: used + pad, h: rows + 8 * P.F, wrap: max };
    });
  };
  const other = (l: Line) => (l.s === frame ? l.t : l.s);
  const loopsOf = (it: Item) => all.filter((l) => l.kind === 'inner' && l.s === it);
  const loopRow = (it: Item) =>
    Math.max(0, ...loopsOf(it).flatMap((l) => l.edges.map((e) => shapesOf(e)[0]?.h ?? 0))) + 4;
  const TITLE = P.HEAD - 4;
  const frameSide = (col: 0 | 1) => all.some((l) => l.kind === 'frame' && other(l).col === col);

  const build = () => {
    for (const it of everyItem) {
      it.ports = { left: [], right: [] };
      it.edge = { top: [], bottom: [] };
    }
    const startPorts = new Map<Item, SidePort>();
    for (const s of new Set(starts.values())) {
      const p: SidePort = { line: null, key: seq.indexOf(s), at: 0 };
      s.ports.left.push(p);
      startPorts.set(s, p);
    }
    const sidePort = (it: Item, side: Side, l: Line, key: number) => it.ports[side].push({ line: l, key, at: 0 });
    const edgePort = (it: Item, e: Edge, l: Line, side: 'L' | 'R', key: number) =>
      it.edge[e].push({ line: l, side, key, at: 0, track: 0, off: 0 });
    for (const l of all) {
      const li = leftLanes.indexOf(l);
      const gi = gutterLanes.indexOf(l);
      const ri = rightLanes.indexOf(l);
      if (l.kind === 'right') {
        edgePort(l.s, 'bottom', l, 'R', gi);
        edgePort(l.t, 'top', l, 'R', gi);
      } else if (l.kind === 'left') {
        edgePort(l.s, 'top', l, 'L', li);
        edgePort(l.t, 'bottom', l, 'L', li);
      } else if (l.kind === 'gutter') {
        edgePort(l.s, 'bottom', l, 'R', gi);
        sidePort(l.t, 'left', l, seq.indexOf(l.s));
      } else if (l.kind === 'back') {
        sidePort(l.s, 'right', l, ri);
        edgePort(l.t, 'top', l, 'L', li);
      } else if (l.kind === 'top') {
        sidePort(l.s, 'right', l, ri);
        edgePort(l.t, 'top', l, 'R', ri);
      } else if (l.kind === 'end') {
        sidePort(l.s, 'right', l, ri);
        sidePort(l.t, 'right', l, ri);
      } else if (l.kind === 'self') {
        sidePort(l.s, 'right', l, -1);
        sidePort(l.s, 'right', l, -1);
      } else if (l.kind === 'frame') sidePort(other(l), other(l).col === 0 ? 'left' : 'right', l, -2);
    }
    const portsH = (it: Item) => (Math.max(it.ports.left.length, it.ports.right.length) + 1) * P.PORT;
    const headOf = (it: Item) => {
      const n = loopsOf(it).length;
      return Math.max(P.HEAD, portsH(it) - P.PAD, n ? TITLE + n * loopRow(it) + 4 : 0);
    };

    type Ev = { it: Item; kind: 'open' | 'box' | 'close' };
    const events: Ev[] = [];
    const walk = (it: Item) => {
      if (it.group) {
        events.push({ it, kind: 'open' });
        it.children.forEach(walk);
        events.push({ it, kind: 'close' });
      } else events.push({ it, kind: 'box' });
    };
    col0.forEach(walk);
    const gaps: Gap[] = [...events, null].map((e, i) => {
      const prev = events[i - 1];
      const siblings =
        prev && e && (prev.kind === 'box' || prev.kind === 'close') && (e.kind === 'box' || e.kind === 'open');
      return { above: [], below: [], straight: null, min: !prev || !e ? 0 : siblings ? P.VGAP : P.PAD, y: 0, h: 0 };
    });
    const gapAt = (i: number) => {
      const g = gaps[i];
      if (!g) throw new Error('the layout lost a gap');
      return g;
    };
    const gapAfter = (it: Item) => gapAt(events.findIndex((e) => e.it === it && e.kind !== 'open') + 1);
    const gapBefore = (it: Item) => gapAt(events.findIndex((e) => e.it === it && e.kind !== 'close'));
    for (const l of all) if (l.kind === 'straight') gapAfter(l.s).straight = l;
    for (const it of everyItem.filter((i) => i.col === 0)) {
      for (const p of it.edge.bottom) gapAfter(it).above.push(p);
      for (const p of it.edge.top) gapBefore(it).below.push(p);
    }
    const order = (list: EdgePort[]) => {
      for (const s of ['R', 'L'] as const) {
        let off = 0;
        list
          .filter((p) => p.side === s)
          .sort((a, b) => b.key - a.key)
          .forEach((p, i) => {
            const space = P.TRACK + roomOf(p.line);
            p.track = i;
            p.off = off + space / 2;
            off += space;
          });
      }
    };
    for (const it of everyItem) for (const e of ['top', 'bottom'] as const) order(it.edge[e]);
    for (const g of gaps) {
      const a = Math.max(0, ...g.above.map((p) => p.off + (P.TRACK + roomOf(p.line)) / 2));
      const b = Math.max(0, ...g.below.map((p) => p.off + (P.TRACK + roomOf(p.line)) / 2));
      const mid = g.straight ? P.VGAP + roomOf(g.straight) : a && b ? P.TRACK : 0;
      g.h = Math.max(g.min + (g.straight ? roomOf(g.straight) : 0), a + mid + b);
    }

    const nTop = topLanes().length;
    const frameY = toggle.y + toggle.h + 10;
    const lane0 = frame ? frameY + headOf(frame) + P.PAD : frameY;
    const topLane = (i: number) => lane0 + i * P.LANE;
    const top = lane0 + (nTop ? nTop * P.LANE + P.ZR : 0);
    let y = top + gapAt(0).h;
    events.forEach((e, i) => {
      const it = e.it;
      if (e.kind === 'open') {
        it.y = y;
        it.head = headOf(it);
        y += it.head;
      } else if (e.kind === 'box') {
        it.y = y;
        it.h = Math.max(textH(it, it.col === 0 ? P.NW : P.EW), portsH(it));
        y += it.h;
      } else it.h = y - it.y;
      const g = gapAt(i + 1);
      g.y = y;
      y += g.h;
    });
    const depthOf = (it: Item): number => (it.group ? 1 + Math.max(0, ...it.children.map(depthOf)) : 0);
    const d0 = Math.max(0, ...col0.map(depthOf));
    const d1 = Math.max(0, ...col1.map(depthOf));
    const FR = frame ? P.PAD : 0;
    const colLeft = P.M + FR + (leftLanes.length || frameSide(0) ? leftLanes.length * P.LANE + P.ZL : 0);
    const X0 = colLeft + d0 * P.PAD;
    const setX = (it: Item, x: number, w: number) => {
      for (const k of it.children) setX(k, x, w);
      if (it.group) {
        it.x = Math.min(...it.children.map((k) => k.x)) - P.PAD;
        it.w = Math.max(...it.children.map((k) => k.x + k.w)) + P.PAD - it.x;
      } else {
        it.x = x;
        it.w = w;
      }
    };
    for (const it of col0) setX(it, X0, P.NW);
    const colRight = X0 + P.NW + d0 * P.PAD;
    const gutter0 = colRight + P.ZG;
    const X1 = gutter0 + Math.max(0, gutterLanes.length - 1) * P.LANE + P.ZG + d1 * P.PAD;

    const mid = (it: Item) => (it.group ? it.y + it.head / 2 : it.y + it.h / 2);
    const want = (it: Item) => {
      const from = all.filter((l) => l.s !== frame && l.s.col === 0 && holds(it, l.t)).map((l) => mid(l.s));
      return from.length ? from.reduce((a, b) => a + b, 0) / from.length : top;
    };
    const sizeEnd = (it: Item) => {
      if (it.group) {
        it.head = headOf(it);
        for (const k of it.children) sizeEnd(k);
      } else it.h = Math.max(textH(it, P.EW), portsH(it));
    };
    const height = (it: Item): number =>
      it.group ? it.head + P.PAD * 2 + it.children.reduce((a, k, i) => a + height(k) + (i ? P.VGAP : 0), 0) : it.h;
    const stack = (it: Item, y0: number) => {
      it.y = y0;
      if (!it.group) return;
      let yy = y0 + it.head + P.PAD;
      it.children.forEach((k, i) => {
        if (i) yy += P.VGAP;
        stack(k, yy);
        yy += height(k);
      });
      it.h = yy + P.PAD - y0;
    };
    for (const it of col1) sizeEnd(it);
    let floor = top;
    for (const it of col1) {
      const hh = height(it);
      const y0 = Math.max(want(it) - hh / 2, floor);
      stack(it, y0);
      floor = y0 + hh + P.VGAP;
    }
    for (const it of col1) setX(it, X1, P.EW);
    const col1Right = Math.max(colRight, ...col1.map((it) => it.x + it.w));
    const right0 = col1Right + P.ZR;

    for (const it of everyItem) {
      if (it === frame) continue;
      for (const side of ['left', 'right'] as const) {
        const list = it.ports[side].sort((a, b) => a.key - b.key);
        const [a, b] = it.group ? [it.y + 4, it.y + it.head - 4] : [it.y, it.y + it.h];
        list.forEach((p, i) => {
          p.at = a + ((i + 1) * (b - a)) / (list.length + 1);
        });
      }
      for (const e of ['top', 'bottom'] as const) {
        const cx = it.x + it.w / 2;
        const half = it.w / 2 - 12;
        for (const s of ['R', 'L'] as const) {
          const list = it.edge[e].filter((p) => p.side === s);
          const n = Math.max(...list.map((p) => p.track + 1), 0);
          for (const p of list) {
            const k = n - p.track;
            const dx = 10 + ((half - 10) * k) / (n + 1);
            p.at = s === 'R' ? cx + dx : cx - dx;
          }
        }
      }
    }
    const trackY = (g: Gap, p: EdgePort, isAbove: boolean) => (isAbove ? g.y + p.off : g.y + g.h - p.off);
    const find = (it: Item, e: Edge, l: Line) => {
      const p = it.edge[e].find((q) => q.line === l);
      if (!p) throw new Error('the layout lost a port');
      return p;
    };
    const side = (it: Item, s: Side, l: Line, nth = 0) => {
      const p = it.ports[s].filter((q) => q.line === l)[nth];
      if (!p) throw new Error('the layout lost a port');
      return p.at;
    };
    const loop = (l: Line): Point[] => {
      const row = loopRow(l.s);
      const mid = l.s.y + TITLE + loopsOf(l.s).indexOf(l) * row + row / 2;
      const x = l.s.x + l.s.w;
      return [
        [x, mid - 5],
        [x - 16, mid - 5],
        [x - 16, mid + 5],
        [x, mid + 5],
      ];
    };
    const framed = all.filter((l) => l.s === frame || l.t === frame);
    for (const l of all) {
      if (framed.includes(l)) continue;
      const { s, t } = l;
      const lx = colLeft - P.ZL - leftLanes.indexOf(l) * P.LANE;
      const gx = gutter0 + gutterLanes.indexOf(l) * P.LANE;
      const rx = right0 + rightLanes.indexOf(l) * P.LANE;
      const ty = topLane(nTop - 1 - topLanes().indexOf(l));
      let pts: Point[];
      if (l.kind === 'straight')
        pts = [
          [s.x + s.w / 2, s.y + s.h],
          [s.x + s.w / 2, t.y],
        ];
      else if (l.kind === 'right') {
        const a = find(s, 'bottom', l);
        const b = find(t, 'top', l);
        const ya = trackY(gapAfter(s), a, true);
        const yb = trackY(gapBefore(t), b, false);
        pts = [
          [a.at, s.y + s.h],
          [a.at, ya],
          [gx, ya],
          [gx, yb],
          [b.at, yb],
          [b.at, t.y],
        ];
      } else if (l.kind === 'left') {
        const a = find(s, 'top', l);
        const b = find(t, 'bottom', l);
        const ya = trackY(gapBefore(s), a, false);
        const yb = trackY(gapAfter(t), b, true);
        pts = [
          [a.at, s.y],
          [a.at, ya],
          [lx, ya],
          [lx, yb],
          [b.at, yb],
          [b.at, t.y + t.h],
        ];
      } else if (l.kind === 'gutter') {
        const a = find(s, 'bottom', l);
        const ya = trackY(gapAfter(s), a, true);
        const ey = side(t, 'left', l);
        pts = [
          [a.at, s.y + s.h],
          [a.at, ya],
          [gx, ya],
          [gx, ey],
          [t.x, ey],
        ];
      } else if (l.kind === 'back') {
        const sy = side(s, 'right', l);
        const b = find(t, 'top', l);
        const yb = trackY(gapBefore(t), b, false);
        pts = [
          [s.x + s.w, sy],
          [rx, sy],
          [rx, ty],
          [lx, ty],
          [lx, yb],
          [b.at, yb],
          [b.at, t.y],
        ];
      } else if (l.kind === 'top') {
        const sy = side(s, 'right', l);
        const b = find(t, 'top', l);
        pts = [
          [s.x + s.w, sy],
          [rx, sy],
          [rx, ty],
          [b.at, ty],
          [b.at, t.y],
        ];
      } else if (l.kind === 'end') {
        const sy = side(s, 'right', l);
        const ey = side(t, 'right', l);
        pts = [
          [s.x + s.w, sy],
          [rx, sy],
          [rx, ey],
          [t.x + t.w, ey],
        ];
      } else if (l.kind === 'inner') pts = loop(l);
      else {
        const y1 = side(s, 'right', l, 0);
        const y2 = side(s, 'right', l, 1);
        const x = s.x + s.w + 10;
        pts = [
          [s.x + s.w, y1],
          [x, y1],
          [x, y2],
          [s.x + s.w, y2],
        ];
      }
      l.points = pts;
      lineOf.set(l, pts);
    }
    const plain = all.filter((l) => !framed.includes(l));
    const right = Math.max(
      col1Right + (rightLanes.length || frameSide(1) ? P.ZR + rightLanes.length * P.LANE : 0),
      gutter0 + gutterLanes.length * P.LANE + (col1.length ? 0 : P.ZG),
      ...plain.flatMap((l) => l.points.map((p) => p[0] + 10)),
    );
    if (frame) {
      frame.x = P.M;
      frame.y = frameY;
      frame.w = right + FR - P.M;
      frame.head = headOf(frame);
      const low = Math.max(
        ...everyItem.filter((it) => it !== frame).map((it) => it.y + it.h),
        ...plain.flatMap((l) => l.points.map((p) => p[1])),
      );
      frame.h = low + P.PAD - frame.y;
      for (const l of framed) {
        if (l.kind === 'inner') l.points = loop(l);
        else {
          const o = other(l);
          const y = side(o, o.col === 0 ? 'left' : 'right', l);
          const a: Point = [o.col === 0 ? frame.x : frame.x + frame.w, y];
          const b: Point = [o.col === 0 ? o.x : o.x + o.w, y];
          l.points = l.s === frame ? [a, b] : [b, a];
        }
        lineOf.set(l, l.points);
      }
    }
    return { width: right + FR + P.M, top, startPorts };
  };

  build();
  let best = crossings(all);
  for (let pass = 0; pass < 3; pass++)
    for (const list of [leftLanes, gutterLanes, rightLanes])
      for (let i = 0; i + 1 < list.length; i++) {
        const a = list[i] as Line;
        list[i] = list[i + 1] as Line;
        list[i + 1] = a;
        build();
        const n = crossings(all);
        if (n < best) best = n;
        else {
          list[i + 1] = list[i] as Line;
          list[i] = a;
        }
      }
  const { width, startPorts } = build();

  const boxes = everyItem.map((it) => ({
    id: it.node.id,
    x: it.x,
    y: it.y,
    w: it.w,
    h: it.h,
    group: it.group,
    head: it.head,
  }));
  const bottom = Math.max(...boxes.map((b) => b.y + b.h));
  const startAt: Record<string, Point> = {};
  for (const [key, s] of starts) startAt[key] = [s.x, startPorts.get(s)?.at ?? s.y + s.h / 2];

  const tg = toggleRect(width, P);
  const solid: Box[] = [
    ...everyItem.filter((it) => !it.group).map((it) => grow(ofRect(it), 3)),
    ...everyItem
      .filter((it) => it.group)
      .map((it) => ({ x0: it.x, y0: it.y, x1: it.x + it.w, y1: it.y + (loopsOf(it).length ? TITLE : it.head) })),
    grow(ofRect(tg), 3),
    ...[...startPorts].map(([s, p]) => ({ x0: s.x - 34, y0: p.at - 7, x1: s.x, y1: p.at + 7 })),
  ];
  const lineBoxes = all.map((l) => ({ l, boxes: segments(l.points).map(([a, b]) => grow(segBox(a, b), 3)) }));
  const H = bottom + P.ZG + P.M;
  const freeAt = (b: Box, own: Line, placed: readonly Box[]) =>
    b.x0 >= P.M &&
    b.y0 >= P.M &&
    b.x1 <= width - P.M &&
    b.y1 <= H - P.M &&
    !solid.some((o) => hit(b, o)) &&
    !placed.some((o) => hit(b, grow(o, 3))) &&
    !lineBoxes.some((x) => x.l !== own && x.boxes.some((o) => hit(b, o)));
  const search = (l: Line, shapes: readonly Shape[], placed: readonly Box[]): (Rect & { wrap: number }) | null => {
    const segs = segments(l.points);
    const lens = segs.map(([a, b]) => Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]));
    const total = lens.reduce((a, b) => a + b, 0);
    const cands: { at: number; x: number; y: number; shape: Shape }[] = [];
    const apart = (b: Box) => {
      const hits = segs.flatMap(([p, q], i) => (hit(grow(b, 4), segBox(p, q)) ? [i] : []));
      return hits.length > 1;
    };
    let run = 0;
    segs.forEach(([a, b], i) => {
      const len = lens[i] ?? 0;
      const horizontal = a[1] === b[1];
      for (let s = 0; s <= len; s += 3) {
        const t = len ? s / len : 0;
        const px = a[0] + (b[0] - a[0]) * t;
        const py = a[1] + (b[1] - a[1]) * t;
        const at = Math.abs(run + s - total / 2) + (horizontal ? 0 : 30);
        shapes.forEach((shape, k) => {
          const { w, h } = shape;
          const spots = horizontal
            ? [
                [px - w / 2, py - h / 2],
                [px - w / 2, py - h - 4],
                [px - w / 2, py + 4],
              ]
            : [
                [px - w / 2, py - h / 2],
                [px - w - 6, py - h / 2],
                [px + 6, py - h / 2],
              ];
          spots.forEach(([x, yy], j) => {
            cands.push({ at: at + j * 8 + k * 60, x: x as number, y: yy as number, shape });
          });
        });
      }
      run += len;
    });
    cands.sort((a, b) => a.at - b.at);
    for (const c of cands) {
      const b = { x0: c.x, y0: c.y, x1: c.x + c.shape.w, y1: c.y + c.shape.h };
      if (freeAt(b, l, placed) && !apart(b)) return { x: c.x, y: c.y, w: c.shape.w, h: c.shape.h, wrap: c.shape.wrap };
    }
    return null;
  };
  const rank = (l: Line) =>
    ['inner', 'straight', 'left', 'right', 'gutter', 'self', 'frame', 'end', 'top', 'back'].indexOf(l.kind);
  const tagText = (e: GraphEdge) =>
    compare && e.flows.length === 1 ? (e.flows[0] === 'proposed' ? 'New' : 'Removed') : null;
  const placed: Box[] = [];
  const labels = new Map<GraphEdge, Rect & { wrap: number }>();
  const tags = new Map<GraphEdge, Rect>();
  const failed = new Map<string, Kind>();
  const sorted = [...all].sort((a, b) => rank(a) - rank(b));
  const put = (l: Line, e: GraphEdge, others: readonly Box[]) => {
    const text = tagText(e);
    const tag = text ? tagSize(text, P) : null;
    const lead = tag ? tag.w + 4 : 0;
    const shapes = shapesOf(e).map((s) => ({ ...s, w: s.w + lead, h: Math.max(s.h, tag?.h ?? 0) }));
    const r = search(l, shapes, others);
    if (!r) {
      failed.set(l.id, l.kind);
      unplaced.push(e.id);
      return null;
    }
    if (tag) tags.set(e, { x: r.x, y: r.y + (r.h - tag.h) / 2, w: tag.w, h: tag.h });
    labels.set(e, { x: r.x + lead, y: r.y, w: r.w - lead, h: r.h, wrap: r.wrap });
    return ofRect(r);
  };
  const unplaced: string[] = [];
  for (const l of sorted)
    for (const e of l.edges) {
      const box = put(l, e, placed);
      if (box) placed.push(box);
    }
  const edges: LayoutEdge[] = sorted.flatMap((l) =>
    l.edges.map((e) => {
      const tag = tags.get(e);
      const label = labels.get(e);
      return { id: e.id, points: l.points, ...(label ? { label } : {}), ...(tag ? { tag } : {}) };
    }),
  );
  return { result: { width, height: H, boxes, edges, start: startAt, P, unplaced }, failed };
}
