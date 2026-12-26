import type { Graph, GraphEdge, GraphNode } from './graph.ts';
import { boxText, fit, fonts, type Layout, labelRows, type Point, textWidth, toggleRect } from './layout.ts';
import type { Demo, Kind } from './types.ts';

type Attr = string | number | boolean | null | undefined | ((ev: Event) => void);
type Kid = Node | string | number | null | undefined | false | Kid[];

const SVGNS = 'http://www.w3.org/2000/svg';

export function h(tag: string, attrs: Record<string, Attr> = {}, ...kids: Kid[]): Element {
  const el = tag.startsWith('svg:') ? document.createElementNS(SVGNS, tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  const add = (k: Kid) => {
    if (Array.isArray(k)) k.forEach(add);
    else if (k !== null && k !== undefined && k !== false) el.append(k instanceof Node ? k : String(k));
  };
  kids.forEach(add);
  return el;
}

export const icon = (d: string, extra: Record<string, Attr> = {}) =>
  h(
    'svg:svg',
    {
      viewBox: '0 0 16 16',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.6,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      ...extra,
    },
    h('svg:path', { d }),
  );

export const KIND: Record<Kind, { color: string; pill: string }> = {
  idle: { color: 'var(--faint)', pill: 'Idle' },
  wait: { color: 'var(--blue)', pill: 'Waiting' },
  run: { color: 'var(--blue)', pill: 'Working' },
  you: { color: 'var(--orange)', pill: 'Waiting for the user' },
  ok: { color: 'var(--green)', pill: 'Done' },
  fail: { color: 'var(--red)', pill: 'Failed' },
};

export const ANY_STAGE = 'Any stage';
const HERE = 'You are here';

export const activate = (act: () => void) => (ev: Event) => {
  if (ev instanceof KeyboardEvent && (ev.key === 'Enter' || ev.key === ' ')) {
    ev.preventDefault();
    act();
  }
};

export type Draw = {
  graph: Graph;
  view: string;
  compare: boolean;
  L: Layout;
  canvasWidth: number;
  here: string;
  stage: string;
  trail: ReadonlySet<string>;
  last: string | null;
  refusedNow: boolean;
  available: ReadonlySet<string>;
  allLabels: boolean;
  groups: Demo['groups'];
  press(type: string): void;
  flip(): void;
};

function rounded(pts: readonly Point[]): string {
  const [first] = pts;
  if (!first) return '';
  let d = `M${first[0]},${first[1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i] as Point;
    const next = pts[i + 1];
    if (!next) {
      d += ` L${x},${y}`;
      break;
    }
    const [px, py] = pts[i - 1] as Point;
    const r = Math.min(6, Math.hypot(x - px, y - py) / 2, Math.hypot(next[0] - x, next[1] - y) / 2);
    const ax = x - Math.sign(x - px) * r;
    const ay = y - Math.sign(y - py) * r;
    const bx = x + Math.sign(next[0] - x) * r;
    const by = y + Math.sign(next[1] - y) * r;
    d += ` L${ax},${ay} Q${x},${y} ${bx},${by}`;
  }
  return d;
}

export function drawDiagram(d: Draw): Element {
  const { graph, view, L } = d;
  const { width, height, P } = L;
  const F = P.F;
  const fs = fonts(P);
  const shown = (flows: readonly string[]) => flows.includes(view) || (d.compare && view === 'proposed');
  const onlyOf = (flows: readonly string[]) =>
    d.compare && view === 'proposed' && flows.length === 1 ? flows[0] : undefined;
  const byId = new Map<string, GraphNode>();
  const index = (n: GraphNode) => {
    byId.set(n.id, n);
    n.children.forEach(index);
  };
  index(graph.root);
  const ownOf = (t: GraphEdge) => (t.flows.includes(view) ? view : (t.flows[0] ?? view));
  const nameOf = (t: GraphEdge) => t.labels[ownOf(t)] ?? t.label;
  const tagOf = (only: string) => (only === 'proposed' ? 'New' : 'Removed');
  const DASH = '5 4';
  const scale = Math.min(1, (d.canvasWidth || width) / width);
  const svg = h('svg:svg', {
    viewBox: `0 0 ${width} ${height}`,
    style: `max-width:${width}px`,
    role: 'group',
    'aria-label': `The flow. Now: ${d.stage}`,
  });
  const defs = h('svg:defs');
  for (const [id, color] of [
    ['a-faint', 'var(--quiet)'],
    ['a-ink', 'var(--ink)'],
    ['a-muted', 'var(--faint)'],
  ])
    defs.append(
      h(
        'svg:marker',
        { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' },
        h('svg:path', { d: 'M0,0 L10,5 L0,10 z', fill: color }),
      ),
    );
  svg.append(defs);

  for (const b of L.boxes.filter((b) => b.group)) {
    const node = byId.get(b.id);
    if (!node || !shown(node.flows)) continue;
    const on = b.id === d.here;
    const only = onlyOf(node.flows);
    const g = h('svg:g', { 'data-group': b.id, 'data-only': only, class: on && d.refusedNow ? 'shake' : null });
    g.append(
      h('svg:rect', {
        x: b.x,
        y: b.y,
        width: b.w,
        height: b.h,
        rx: 12,
        fill: node === graph.root ? 'none' : 'var(--veil)',
        stroke: on ? 'var(--ink)' : only ? 'var(--hair-strong)' : 'var(--hair)',
        'stroke-width': on ? 2 : 1,
        'stroke-dasharray': only === 'today' ? DASH : null,
      }),
    );
    const key = node.key.charAt(0).toUpperCase() + node.key.slice(1);
    const names = node === graph.root ? [ANY_STAGE, ANY_STAGE] : (d.groups[node.key] ?? [key, key]);
    const name = node.meta[view]?.stage ?? (P.narrow ? names[1] : names[0]);
    const tag = on ? HERE : only && tagOf(only);
    const room = b.w - 24 - (tag ? textWidth(tag, fs.head) + 12 : 0);
    const head = { y: b.y + 18 * F, 'font-size': fs.head, 'font-weight': 600 };
    const label = fit(name, room, fs.head);
    g.append(
      h('svg:text', { x: b.x + 12, fill: on ? 'var(--ink)' : 'var(--faint)', ...head }, label),
      ...(label === name ? [] : [h('svg:title', {}, name)]),
    );
    if (tag) g.append(h('svg:text', { x: b.x + b.w - 12, 'text-anchor': 'end', fill: 'var(--ink)', ...head }, tag));
    svg.append(g);
  }

  const edgeOf = new Map(graph.edges.map((e) => [e.id, e]));
  const labelLayer = h('svg:g');
  for (const le of L.edges) {
    const t = edgeOf.get(le.id);
    if (!t || !shown(t.flows)) continue;
    const live = d.available.has(t.id);
    const last = t.id === d.last;
    const onTrail = d.trail.has(t.id);
    const only = onlyOf(t.flows);
    const stroke = last ? 'var(--ink)' : onTrail || live ? 'var(--faint)' : 'var(--quiet)';
    const name = nameOf(t);
    const path = h(
      'svg:path',
      {
        'data-edge': t.id,
        d: rounded(le.points),
        fill: 'none',
        stroke: only === 'today' ? 'var(--faint)' : stroke,
        'stroke-width': last ? 2.6 : onTrail ? 1.8 : live ? 1.3 : 1,
        'stroke-dasharray': only === 'today' ? DASH : null,
        'marker-end': `url(#${last ? 'a-ink' : onTrail || live || only ? 'a-muted' : 'a-faint'})`,
      },
      h('svg:title', {}, name),
    );
    if (only && le.tag) {
      const r = le.tag;
      svg.append(
        h(
          'svg:g',
          { 'data-only': only },
          path,
          h(
            'svg:g',
            { class: 'tag' },
            h('svg:rect', {
              x: r.x,
              y: r.y,
              width: r.w,
              height: r.h,
              rx: r.h / 2,
              fill: 'var(--card)',
              stroke: 'var(--hair-strong)',
            }),
            h(
              'svg:text',
              {
                x: r.x + r.w / 2,
                y: r.y + r.h / 2 + 3.8 * F,
                'text-anchor': 'middle',
                'font-size': fs.tag,
                'font-weight': 600,
                fill: 'var(--ink)',
              },
              tagOf(only),
            ),
          ),
        ),
      );
    } else svg.append(path);

    const r = le.label;
    const pill = live && !P.narrow;
    if (!r || (!pill && !last && !d.allLabels)) continue;
    const guard = t.guard ? (graph.guardText[ownOf(t)]?.[t.guard] ?? null) : null;
    const rows = labelRows(name, guard, r.wrap, P);
    const lh = rows.names.length * fs.nameRow + rows.guards.length * fs.guardRow;
    const cx = r.x + r.w / 2;
    let yy = r.y + (r.h - lh) / 2;
    const texts: Element[] = [];
    const halo = pill ? {} : { 'paint-order': 'stroke', stroke: 'var(--column)', 'stroke-width': 5 };
    for (const row of rows.names) {
      texts.push(
        h(
          'svg:text',
          {
            x: cx,
            y: yy + fs.nameRow * 0.74,
            'text-anchor': 'middle',
            'font-size': fs.name,
            'font-weight': pill ? 500 : last ? 600 : 400,
            fill: pill || last ? 'var(--ink)' : 'var(--faint)',
            ...halo,
          },
          row,
        ),
      );
      yy += fs.nameRow;
    }
    for (const row of rows.guards) {
      texts.push(
        h(
          'svg:text',
          {
            x: cx,
            y: yy + fs.guardRow * 0.72,
            'text-anchor': 'middle',
            'font-size': fs.guard,
            fill: 'var(--faint)',
            ...halo,
          },
          row,
        ),
      );
      yy += fs.guardRow;
    }
    const g = h('svg:g', { 'data-label': t.id });
    if (pill) {
      const take = () => d.press(t.event);
      const btn = h('svg:g', {
        class: 'edge-btn',
        role: 'button',
        tabindex: 0,
        'data-key': `edge-${t.id}`,
        'aria-label': `Take this step: ${name}${guard ? `, ${guard}` : ''}`,
        onclick: take,
        onkeydown: activate(take),
      });
      const hitH = Math.max(r.h, 44 / scale);
      btn.append(h('svg:rect', { x: r.x, y: r.y + r.h / 2 - hitH / 2, width: r.w, height: hitH, fill: 'transparent' }));
      btn.append(h('svg:rect', { class: 'ring', x: r.x - 3, y: r.y - 3, width: r.w + 6, height: r.h + 6, rx: 11 }));
      btn.append(
        h('svg:rect', {
          class: 'face',
          x: r.x,
          y: r.y,
          width: r.w,
          height: r.h,
          rx: 9,
          fill: 'var(--card)',
          stroke: 'color-mix(in srgb, var(--ink) 55%, transparent)',
          'stroke-width': 1.2,
        }),
      );
      btn.append(...texts);
      g.append(btn);
    } else g.append(...texts);
    labelLayer.append(g);
  }

  for (const b of L.boxes.filter((b) => !b.group)) {
    const node = byId.get(b.id);
    if (!node || !shown(node.flows)) continue;
    const on = b.id === d.here;
    const only = onlyOf(node.flows);
    const meta = node.meta[view] ?? Object.values(node.meta)[0];
    const kind = meta?.kind ?? 'run';
    const color = KIND[kind].color;
    const g = h('svg:g', { 'data-state': b.id, 'data-only': only, class: on && d.refusedNow ? 'shake' : null });
    if (on && kind === 'you')
      g.append(
        h('svg:rect', {
          class: 'beacon',
          x: b.x,
          y: b.y,
          width: b.w,
          height: b.h,
          rx: 10,
          fill: 'none',
          stroke: 'var(--ink)',
          'stroke-width': 2,
        }),
      );
    const ended = kind === 'ok' || kind === 'fail';
    const fill = ended
      ? `color-mix(in srgb, ${color} 6%, var(--card))`
      : on
        ? 'color-mix(in srgb, var(--ink) 8%, var(--card))'
        : 'var(--card)';
    const border = on ? 'var(--ink)' : ended ? `color-mix(in srgb, ${color} 38%, transparent)` : 'var(--hair-strong)';
    g.append(
      h('svg:rect', {
        x: b.x,
        y: b.y,
        width: b.w,
        height: b.h,
        rx: 10,
        fill,
        stroke: only === 'today' ? 'var(--faint)' : border,
        'stroke-width': on ? 2 : 1,
        'stroke-dasharray': only === 'today' ? DASH : null,
      }),
    );
    const rows = boxText(meta?.stage ?? node.key, b.w, P);
    const extra = on || !!only;
    const block = rows.length * fs.row + (extra ? 15 * F : 0);
    let yy = b.y + (b.h - block) / 2;
    for (const row of rows) {
      g.append(
        h(
          'svg:text',
          {
            x: b.x + 12,
            y: yy + fs.row * 0.76,
            'font-size': fs.box,
            'font-weight': 600,
            fill: only === 'today' ? 'var(--muted)' : 'var(--ink)',
          },
          row,
        ),
      );
      yy += fs.row;
    }
    const extraY = yy + 12 * F;
    if (only)
      g.append(
        h(
          'svg:text',
          {
            x: on ? b.x + b.w - 12 : b.x + 12,
            y: extraY,
            'text-anchor': on ? 'end' : 'start',
            'font-size': fs.extra,
            'font-weight': 600,
            fill: 'var(--ink)',
          },
          tagOf(only),
        ),
      );
    if (on)
      g.append(
        h('svg:text', { x: b.x + 12, y: extraY, 'font-size': fs.extra, 'font-weight': 600, fill: 'var(--ink)' }, HERE),
      );
    svg.append(g);
  }
  const start = L.start[view] ?? Object.values(L.start)[0];
  if (start) {
    const [sx, sy] = start;
    svg.append(h('svg:circle', { cx: sx - 26, cy: sy, r: 4.5, fill: 'var(--faint)' }));
    svg.append(
      h('svg:path', {
        d: `M${sx - 21},${sy} H${sx}`,
        stroke: 'var(--faint)',
        'stroke-width': 1.2,
        'marker-end': 'url(#a-muted)',
      }),
    );
  }
  svg.append(labelLayer);

  const tg = toggleRect(width, P);
  const toggle = h('svg:g', {
    class: 'edge-btn',
    role: 'button',
    tabindex: 0,
    'data-key': 'labels',
    'aria-pressed': String(d.allLabels),
    onclick: d.flip,
    onkeydown: activate(d.flip),
  });
  const hitH = Math.max(tg.h, 44 / scale);
  toggle.append(
    h('svg:rect', { x: tg.x, y: tg.y + tg.h / 2 - hitH / 2, width: tg.w, height: hitH, fill: 'transparent' }),
  );
  toggle.append(h('svg:rect', { class: 'ring', x: tg.x - 3, y: tg.y - 3, width: tg.w + 6, height: tg.h + 6, rx: 9 }));
  toggle.append(
    h('svg:rect', {
      class: 'face',
      x: tg.x,
      y: tg.y,
      width: tg.w,
      height: tg.h,
      rx: 7,
      fill: d.allLabels ? 'var(--card)' : 'var(--veil)',
      stroke: d.allLabels ? 'var(--hair-strong)' : null,
    }),
  );
  toggle.append(
    h(
      'svg:text',
      {
        x: tg.x + tg.w / 2,
        y: tg.y + tg.h / 2 + 4 * F,
        'text-anchor': 'middle',
        'font-size': 11.5 * F,
        'font-weight': 500,
        fill: d.allLabels ? 'var(--ink)' : 'var(--muted)',
      },
      'Show all step names',
    ),
  );
  svg.append(toggle);
  return svg;
}
