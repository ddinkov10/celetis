import { ANY_STAGE, drawDiagram, h, icon, KIND } from './draw.ts';
import { graphOf } from './graph.ts';
import { layout } from './layout.ts';
import { parseLink, writeLink } from './link.ts';
import type { Demo, Flow, FlowSpec, Loaded, LoadedFlow, Run, RunStep, ScenarioKind } from './types.ts';

declare const FLOWS: readonly Flow[];
declare const DEMO: Demo;
declare const LogicDemo: {
  load(flows: readonly Flow[], demo: Demo): Loaded | { notices: string[] };
  run(loaded: Loaded, actions: readonly string[]): Run;
  spec(loaded: Loaded, demo: Demo): { flows: FlowSpec[] };
};

const ICON_PLAY = 'M5 3.5v9l7-4.5z';
const ICON_PAUSE = 'M5.5 3.5v9M10.5 3.5v9';
const ICON_NEXT = 'M3 8h9M8.5 4.5L12 8l-3.5 3.5';
const ICON_CHEV = 'M6 3.5L10.5 8 6 12.5';
const chev = () => icon(ICON_CHEV, { class: 'chev' });
const show = (v: unknown) => (v === true ? 'yes' : v === false ? 'no' : String(v));
const KIND_LABEL: Record<ScenarioKind, string> = {
  happy: 'Happy path',
  edge: 'Edge case',
  illegal: 'Illegal attempt',
  lifecycle: 'Lifecycle',
  staleness: 'Staleness',
  repeat: 'Repeat',
  concurrency: 'Concurrency',
};

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`the page has no element #${id}`);
  return el;
}

function reveal(box: HTMLElement, el: Element) {
  const a = box.getBoundingClientRect();
  const b = el.getBoundingClientRect();
  if (b.left < a.left) box.scrollLeft += b.left - a.left;
  else if (b.right > a.right) box.scrollLeft += b.right - a.right;
}

function button(id: string): HTMLButtonElement {
  const el = $(id);
  if (!(el instanceof HTMLButtonElement)) throw new Error(`#${id} is not a button`);
  return el;
}

let toastTimer = 0;
function toast(text: string) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

function refuse(notices: readonly string[]) {
  for (const id of ['tools', 'tabs', 'bench', 'spec']) $(id).hidden = true;
  const notice = $('notice');
  notice.hidden = false;
  notice.replaceChildren(
    h(
      'p',
      { class: 'notice-head' },
      'This demo cannot run. Fix each part below in the module or the config of the file:',
    ),
    h(
      'ul',
      {},
      notices.map((n) => h('li', {}, n)),
    ),
  );
}

function start(loaded: Loaded, flows: readonly [LoadedFlow, ...LoadedFlow[]]) {
  const scenarios = DEMO.scenarios;
  const scenarioOf = (key: string | null) => scenarios.find((s) => s.key === key);
  const compare = flows.length === 2;
  const actions = new Map(flows.flatMap((f) => [...f.actions]));
  const idOf = new Map([...actions].map(([id, a]) => [a.type, id]));
  const labelIn = (f: LoadedFlow, id: string | null) =>
    id === null ? '' : (f.actions.get(id)?.label ?? actions.get(id)?.label ?? id);
  const graph = graphOf(flows);
  const LAYOUTS = {
    wide: layout(graph, 'wide'),
    narrow: layout(graph, 'narrow'),
  };
  const narrowQuery = matchMedia('(max-width: 640px)');
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const rulesCount = flows[0].module.rules.length;
  let flow = flows.at(-1) ?? flows[0];
  const labelOf = (id: string | null) => labelIn(flow, id);

  let log: string[] = [];
  let selected = 0;
  let scenarioKey: string | null = null;
  let allLabels = false;
  let timer: number | null = null;
  let lastSelected = -1;
  let lastLog = log;
  let rover = 'step';
  const hints = new Map<string, Node[]>();
  const hint = $('hint');
  let hintKey: string | null = null;
  let hintTimer = 0;

  const tried = (s: RunStep) =>
    [...flow.actions].map(([id, a]) => ({ id, label: a.label, type: a.type, r: flow.step(s.snapshot, a.type) }));
  const visible = (el: Element | null): el is HTMLElement | SVGElement =>
    (el instanceof HTMLElement || el instanceof SVGElement) && el.checkVisibility();
  const byKey = (key: string) => document.querySelector(`[data-key="${CSS.escape(key)}"]`);
  const toolbarItems = () => [...$('timeline').querySelectorAll('button')].filter(visible);

  function statusPill(s: RunStep) {
    return h('span', { class: `exit ${s.kind}` }, h('span', { class: 'pip' }), KIND[s.kind].pill);
  }

  function placeHint(el: Element) {
    const r = el.getBoundingClientRect();
    const w = hint.offsetWidth;
    const hh = hint.offsetHeight;
    const top = r.top - hh - 8 >= 4 ? r.top - hh - 8 : r.bottom + 8;
    hint.style.left = `${Math.max(4, Math.min(innerWidth - w - 4, r.left + r.width / 2 - w / 2))}px`;
    hint.style.top = `${top}px`;
  }
  function openHint(el: Element) {
    clearTimeout(hintTimer);
    const key = el.getAttribute('data-key');
    const body = key ? hints.get(key) : undefined;
    if (!key || !body) return;
    hintKey = key;
    hint.replaceChildren(...body);
    if (!hint.matches(':popover-open')) hint.showPopover();
    placeHint(el);
  }
  function closeHint() {
    clearTimeout(hintTimer);
    hintKey = null;
    if (hint.matches(':popover-open')) hint.hidePopover();
  }
  const leaveHint = () => {
    clearTimeout(hintTimer);
    hintTimer = setTimeout(closeHint, 300);
  };
  hint.addEventListener('pointerenter', () => clearTimeout(hintTimer));
  hint.addEventListener('pointerleave', leaveHint);
  const hinted = (key: string, refused: boolean, text: Node[]) => {
    hints.set(key, text);
    return {
      'data-key': key,
      'data-refused': refused,
      'aria-describedby': refused ? 'hint' : null,
      onpointerenter: (ev: Event) => ev.currentTarget instanceof Element && openHint(ev.currentTarget),
      onpointerleave: leaveHint,
      onfocus: (ev: Event) => ev.currentTarget instanceof Element && openHint(ev.currentTarget),
      onblur: closeHint,
    };
  };
  const stepHint = (n: number, steps: readonly (RunStep | undefined)[]) => {
    const title = n ? `Step ${n}: ${labelOf(log[n - 1] ?? null)}` : 'The start';
    const refusals = flows.flatMap((f, i) => {
      const x = steps[i];
      if (x?.outcome !== 'refused') return [];
      const who = compare ? `${f.name}: “${labelIn(f, x.action)}” is refused` : 'Refused';
      return [h('span', { class: 'why' }, `${who}, because ${x.reason}.`)];
    });
    return [h('b', {}, title), ...refusals];
  };

  function render(focusKey?: string) {
    const active = document.activeElement;
    const kept =
      focusKey ?? (active instanceof Element ? active.closest('[data-key]')?.getAttribute('data-key') : null);
    const from = active instanceof Element ? active.getBoundingClientRect() : null;
    hints.clear();
    const result = LogicDemo.run(loaded, log);
    const rows = result.flows.map((f) => f.steps);
    const steps = rows[flows.indexOf(flow)] ?? [];
    selected = Math.max(0, Math.min(selected, log.length));
    const s = steps[selected];
    if (!s) return;
    const before = selected > 0 ? steps[selected - 1] : undefined;
    const sel = selected > 0 ? s : null;
    const sc = scenarioOf(scenarioKey);
    const moved = selected !== lastSelected || log !== lastLog;
    lastSelected = selected;
    lastLog = log;
    const onScript = sc !== undefined && log.length === sc.actions.length && log.every((a, i) => sc.actions[i] === a);
    const meaning = flow.meta.get(s.stateId)?.meaning;

    const tabKeys = [null, ...scenarios.map((x) => x.key)];
    $('tabs').replaceChildren(
      ...tabKeys.map((key) => {
        const on = key === scenarioKey;
        const id = `tab-${key ?? 'free'}`;
        return h(
          'button',
          {
            class: 'tab',
            role: 'tab',
            type: 'button',
            id,
            'data-key': id,
            'aria-selected': String(on),
            tabindex: on ? 0 : -1,
            onclick: () => openScenario(key, 'click'),
          },
          scenarioOf(key)?.tab ?? 'Free play',
        );
      }),
    );
    const picked = $('tabs').querySelector('[aria-selected="true"]');
    if (picked) reveal($('tabs'), picked);
    $('bench').setAttribute('aria-labelledby', `tab-${scenarioKey ?? 'free'}`);
    $('story').replaceChildren(
      ...(sc ? [h('span', { class: 'kind' }, KIND_LABEL[sc.kind]), sc.story] : [DEMO.freeStory]),
    );

    const tries = tried(s);
    const edge = (via: string) => graph.edgeId(flow.key, via);
    const trail = new Set(steps.slice(1, selected + 1).flatMap((x) => (x.via ? [edge(x.via)] : [])));
    const L = narrowQuery.matches ? LAYOUTS.narrow : LAYOUTS.wide;
    const lost = graph.edges.filter((e) => L.unplaced.includes(e.id) && e.flows.includes(flow.key));
    $('drawNotice').hidden = lost.length === 0;
    $('drawNotice').textContent = lost.length
      ? `The diagram has no free place for the name of ${lost.map((e) => `“${e.labels[flow.key] ?? e.label}”`).join(', ')}, so it does not show that name. Make the machine smaller, or split it into two demos.`
      : '';
    $('canvas').replaceChildren(
      drawDiagram({
        graph,
        view: flow.key,
        compare,
        L,
        canvasWidth: $('canvas').clientWidth,
        here: graph.stateId(flow.key, s.stateId),
        stage: s.stage,
        trail,
        last: sel?.via ? edge(sel.via) : null,
        refusedNow: moved && sel?.outcome === 'refused',
        available: new Set(tries.flatMap((t) => (t.r.outcome === 'taken' ? [edge(t.r.via)] : []))),
        allLabels,
        groups: DEMO.groups,
        press: (type) => press(idOf.get(type) ?? type),
        flip: () => {
          allLabels = !allLabels;
          render();
        },
      }),
    );

    $('track').hidden = compare;
    $('rows').hidden = !compare;
    if (compare) renderRows(result);
    else {
      $('track').replaceChildren(
        ...(log.length === 0
          ? [h('span', { class: 'empty-track' }, 'Your steps show here.')]
          : steps.map((x, n) => {
              const refused = x.outcome === 'refused';
              const label = n ? `Step ${n}: ${labelOf(x.action)}${refused ? ', refused' : ''}` : 'The start';
              return h('button', {
                class: `dot ${n < selected ? 'past' : ''} ${refused ? 'refused' : ''} ${n === selected ? 'now' : ''}`,
                type: 'button',
                'aria-label': label,
                'aria-current': n === selected ? 'step' : null,
                ...hinted(`step-${n}`, refused, stepHint(n, [x])),
                onclick: () => {
                  stop();
                  selected = n;
                  render();
                },
              });
            })),
      );
      const now = $('track').querySelector('.now');
      if (now) reveal($('track'), now);
    }
    $('count').textContent = log.length ? `${selected}/${log.length}` : '';
    const able = (id: string, on: boolean) => button(id).setAttribute('aria-disabled', String(!on));
    able('back', selected > 0);
    able('fwd', selected < log.length);
    button('play').replaceChildren(
      icon(timer ? ICON_PAUSE : ICON_PLAY, timer ? {} : { fill: 'currentColor', stroke: 'none' }),
    );
    button('play').setAttribute('aria-label', timer ? 'Pause' : 'Play');
    able('play', timer !== null || selected < log.length);

    const broken = new Map(s.broken.map((b) => [b.id, b.reason]));
    const now = compare
      ? comparePanel(result, moved)
      : h(
          'div',
          { class: 'panel' },
          h(
            'p',
            { class: 'label' },
            selected === 0 ? 'Start' : `After step ${selected}: ${labelOf(log[selected - 1] ?? null)}`,
          ),
          h('p', { class: 'now' }, s.stage),
          statusPill(s),
          meaning ? h('p', { class: 'meaning' }, meaning) : null,
          sel?.outcome === 'refused'
            ? h(
                'div',
                { class: 'refusal' },
                h('b', {}, 'Refused. '),
                `“${labelOf(sel.action)}” cannot happen now: ${sel.reason}.`,
              )
            : null,
          h(
            'ul',
            { class: 'facts' },
            s.facts.map((f) => {
              const was = before?.facts.find((x) => x.id === f.id);
              const changed = was !== undefined && was.value !== f.value;
              return h(
                'li',
                { class: changed && moved ? 'changed' : null },
                h('span', {}, f.label),
                h(
                  'span',
                  { class: 'v' },
                  changed ? h('span', { class: 'was' }, `${show(was.value)} →`) : null,
                  show(f.value),
                ),
              );
            }),
          ),
          h(
            'details',
            { class: 'more', open: broken.size > 0 },
            h(
              'summary',
              {},
              chev(),
              h(
                'span',
                { class: `rules ${broken.size ? 'bad' : ''}` },
                h('span', { class: 'pip' }),
                broken.size ? `${broken.size} of ${rulesCount} rules broken` : `All ${rulesCount} rules hold`,
              ),
            ),
            h(
              'ul',
              { class: 'rules-list' },
              flow.module.rules.map((r) => {
                const why = broken.get(r.id);
                return h('li', {}, r.text, why ? h('div', { class: 'why' }, why) : null);
              }),
            ),
          ),
        );

    const next = () => {
      stop();
      selected++;
      render();
    };
    const panels = [now];
    const ended = s.snapshot.status === 'done';
    const legal = tries.filter((t) => t.r.outcome === 'taken');
    if (sc && onScript && selected < log.length) {
      panels.push(
        h(
          'div',
          { class: 'panel next-panel' },
          h('p', { class: 'label' }, `Next in “${sc.tab}”`),
          h(
            'button',
            { class: 'primary', type: 'button', id: 'nextBtn', 'data-key': 'next', onclick: next },
            labelOf(log[selected] ?? null),
            icon(ICON_NEXT),
          ),
        ),
      );
    } else if (sc && onScript && compare) {
      panels.push(compareResult(result, sc.key, sc.tab));
    } else if (sc && onScript) {
      const refused = steps.filter((x) => x.outcome === 'refused');
      const brokenRules = [...new Map(steps.flatMap((x) => x.broken.map((b) => [b.id, b] as const))).values()];
      panels.push(
        h(
          'div',
          { class: 'panel' },
          h('p', { class: 'label' }, `Result of “${sc.tab}”`),
          h('p', { class: 'now' }, s.stage),
          statusPill(s),
          meaning ? h('p', { class: 'meaning' }, meaning) : null,
          refused.length
            ? [
                h(
                  'p',
                  { class: 'group-label' },
                  `${refused.length} ${refused.length === 1 ? 'step' : 'steps'} refused`,
                ),
                h(
                  'ul',
                  { class: 'refused-list' },
                  refused.map((x) => h('li', {}, `“${labelOf(x.action)}”, because ${x.reason}.`)),
                ),
              ]
            : h('p', { class: 'meaning' }, 'No step was refused.'),
          brokenRules.length
            ? [
                h('p', { class: 'group-label' }, `${brokenRules.length} of ${rulesCount} rules broken`),
                h(
                  'ul',
                  { class: 'rules-list' },
                  brokenRules.map((b) => h('li', {}, b.text, h('div', { class: 'why' }, b.reason))),
                ),
              ]
            : h('p', { class: 'meaning' }, `All ${rulesCount} rules held at every step.`),
          h(
            'button',
            {
              class: 'ghost',
              type: 'button',
              style: 'margin-top:12px',
              'data-key': 'again',
              onclick: () => openScenario(sc.key, 'again'),
            },
            icon(ICON_PLAY, { fill: 'currentColor', stroke: 'none' }),
            'Play again',
          ),
        ),
      );
    } else if (!ended) {
      panels.push(
        h(
          'div',
          { class: 'panel' },
          h('p', { class: 'label' }, 'What can happen now'),
          h(
            'p',
            { class: 'hint' },
            narrowQuery.matches
              ? legal.length === 1
                ? 'Tap the step under the diagram.'
                : `Tap one of the ${legal.length} steps under the diagram.`
              : legal.length === 1
                ? 'Click the step on the diagram.'
                : `Click one of the ${legal.length} steps on the diagram.`,
          ),
        ),
      );
    }
    $('side').replaceChildren(...panels);

    const strip = [
      h('div', { class: 't' }, compare ? `${flow.name} · ${s.stage}` : s.stage, h('div', {}, statusPill(s))),
    ];
    if (sc && onScript && selected < log.length)
      strip.push(
        h(
          'button',
          { class: 'primary', type: 'button', 'data-key': 'next-strip', onclick: next },
          labelOf(log[selected] ?? null),
          icon(ICON_NEXT),
        ),
      );
    else if (sc && onScript)
      strip.push(
        h(
          'button',
          { class: 'ghost', type: 'button', 'data-key': 'again-strip', onclick: () => openScenario(sc.key, 'again') },
          'Play again',
        ),
      );
    else if (!ended)
      strip.push(
        h(
          'div',
          { class: 'strip-choices' },
          legal.map((t) =>
            h(
              'button',
              { class: 'choice', type: 'button', 'data-key': `choice-${t.id}`, onclick: () => press(t.id) },
              t.label,
            ),
          ),
        ),
      );
    $('nowstrip').replaceChildren(...strip);

    const both = () =>
      flows
        .map((f, i) => {
          const x = rows[i]?.[selected];
          return x ? `${f.name}: ${x.outcome === 'refused' ? 'refused, still at ' : ''}${x.stage}.` : '';
        })
        .join(' ');
    const say = compare
      ? `${selected ? `Step ${selected}: ${labelOf(log[selected - 1] ?? null)}.` : 'Start.'} ${both()}`
      : !sel
        ? `Start. Now: ${s.stage}.`
        : sel.outcome === 'refused'
          ? `Step ${selected}: ${labelOf(sel.action)} was refused. Still at: ${s.stage}.`
          : `Step ${selected}: ${labelOf(sel.action)}. Now: ${s.stage}.`;
    if (moved) $('live').textContent = say;
    history.replaceState(null, '', writeLink(scenarioKey, log, selected));
    rove();
    refocus(kept ?? null, focusKey !== undefined, from);
    if (hintKey) {
      const el = byKey(hintKey);
      if (el && (el === document.activeElement || el.matches(':hover'))) openHint(el);
      else closeHint();
    }
  }

  function rove() {
    const items = toolbarItems();
    const want = rover === 'step' ? `step-${selected}` : rover;
    const on = items.find((b) => b.dataset.key === want) ?? button('play');
    for (const b of items) b.tabIndex = b === on ? 0 : -1;
  }

  function refocus(key: string | null, force: boolean, from: DOMRect | null) {
    if (!key) return;
    const active = document.activeElement;
    if (!force && active && active !== document.body && active.isConnected) return;
    const first = (sel: string) => [...document.querySelectorAll(sel)].find(visible);
    const far = (el: Element) => {
      const r = el.getBoundingClientRect();
      return from
        ? Math.hypot(r.x + r.width / 2 - from.x - from.width / 2, r.y + r.height / 2 - from.y - from.height / 2)
        : 0;
    };
    const nearest = (sel: string) =>
      [...document.querySelectorAll(sel)].filter(visible).sort((a, b) => far(a) - far(b))[0];
    const target =
      [byKey(key)].find(visible) ??
      (key.startsWith('step-') ? first(`[data-key="step-${selected}"]`) : undefined) ??
      (key.startsWith('edge-')
        ? (nearest('#canvas [data-key^="edge-"]') ?? first('#canvas [data-key="labels"]'))
        : undefined) ??
      (key.startsWith('choice-') || key.startsWith('next')
        ? first('#nowstrip [data-key^="choice-"], [data-key^="next"], [data-key^="again"]')
        : undefined) ??
      (key.startsWith('tab-') ? first('[role="tab"][aria-selected="true"]') : undefined) ??
      first('#play');
    target?.focus({ preventScroll: true });
  }

  const markChip = (m: string) =>
    h(
      'span',
      {
        class: `mark ${m === 'Same as today' ? 'same' : m.startsWith('Refused') || m.startsWith('Rule broken') ? 'bad' : ''}`,
      },
      m,
    );
  const select = (k: number) => () => {
    stop();
    selected = k;
    render();
  };

  function renderRows(result: Run) {
    const rows = result.flows.map((f) => f.steps);
    const firstDiff = result.marks.findIndex((m) => m.includes('Differs from today'));
    const cols = (rows[0] ?? []).map((_, k) => k);
    const at = (k: number) =>
      [k === selected ? 'on' : '', k === firstDiff ? 'diff' : ''].filter(Boolean).join(' ') || null;
    const cell = (x: RunStep, prev: RunStep | undefined) => {
      if (!prev) return x.stage;
      if (x.outcome === 'refused') return h('span', { class: 'cell-refused' }, 'refused');
      if (x.outcome === 'unknown') return h('span', { class: 'cell-faint' }, 'not in this flow');
      if (x.stateId !== prev.stateId) return x.stage;
      return [
        h('span', { class: 'stay', 'aria-hidden': 'true' }),
        h('span', { class: 'sr-only' }, `Stays at ${x.stage}`),
      ];
    };
    $('rows').replaceChildren(
      h(
        'table',
        {},
        h('caption', { class: 'sr-only' }, 'The stage of each flow after each step'),
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            h('th', { scope: 'col' }, h('span', { class: 'sr-only' }, 'Flow')),
            cols.map((k) =>
              h(
                'th',
                { scope: 'col', class: at(k), 'aria-current': k === selected ? 'step' : null },
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'step-no',
                    ...hinted(
                      `step-${k}`,
                      rows.some((r) => r[k]?.outcome === 'refused'),
                      stepHint(
                        k,
                        rows.map((r) => r[k]),
                      ),
                    ),
                    onclick: select(k),
                  },
                  k ? `Step ${k}` : 'Start',
                  k ? h('span', { class: 'act' }, labelOf(log[k - 1] ?? null)) : null,
                  rows.some((r) => r[k]?.outcome === 'refused')
                    ? [
                        h('span', { class: 'refused-mark', 'aria-hidden': 'true' }),
                        h('span', { class: 'sr-only' }, ', refused'),
                      ]
                    : null,
                ),
                k === firstDiff
                  ? h('span', { class: 'first-diff', 'data-first-difference': '', 'data-step': k }, 'First difference')
                  : null,
              ),
            ),
          ),
        ),
        h(
          'tbody',
          {},
          flows.map((f, i) =>
            h(
              'tr',
              { 'data-flow': f.key },
              h('th', { scope: 'row' }, f.name),
              (rows[i] ?? []).map((x, k) => h('td', { class: at(k), onclick: select(k) }, cell(x, rows[i]?.[k - 1]))),
            ),
          ),
        ),
      ),
    );
    const box = $('rows');
    const on = box.querySelector('th.on');
    const sticky = box.querySelector('th');
    if (on instanceof HTMLElement && sticky instanceof HTMLElement) {
      const left = on.offsetLeft - sticky.offsetWidth;
      const right = on.offsetLeft + on.offsetWidth - box.clientWidth;
      if (box.scrollLeft > left) box.scrollLeft = left;
      else if (box.scrollLeft < right) box.scrollLeft = right;
    }
  }

  function comparePanel(result: Run, moved: boolean) {
    const pair = flows.map((f, i) => {
      const steps = result.flows[i]?.steps ?? [];
      return { f, s: steps[selected], before: selected > 0 ? steps[selected - 1] : undefined };
    });
    const ids = [...new Map(flows.flatMap((f) => f.module.fields.map((x) => [x.id, x.label] as const)))];
    const value = (s: RunStep | undefined, id: string) => s?.facts.find((x) => x.id === id)?.value;
    const broken = pair.map(({ s }) => new Map((s?.broken ?? []).map((b) => [b.id, b.reason])));
    const brokenCount = broken.map((m) => m.size);
    return h(
      'div',
      { class: 'panel' },
      h(
        'p',
        { class: 'label' },
        selected === 0 ? 'Start' : `After step ${selected}: ${labelOf(log[selected - 1] ?? null)}`,
      ),
      h('div', { class: 'marks' }, (result.marks[selected] ?? []).map(markChip)),
      h(
        'div',
        { class: 'pair' },
        pair.map(({ f, s }) =>
          s
            ? h(
                'div',
                {},
                h('p', { class: 'group-label' }, f.name),
                h('p', { class: 'now' }, s.stage),
                statusPill(s),
                s.outcome === 'refused'
                  ? h(
                      'p',
                      { class: 'refusal' },
                      h('b', {}, 'Refused. '),
                      `“${labelIn(f, s.action)}” cannot happen now: ${s.reason}.`,
                    )
                  : s.outcome === 'unknown'
                    ? h('p', { class: 'hint' }, 'This step is not in this flow.')
                    : null,
              )
            : null,
        ),
      ),
      h(
        'table',
        { class: 'fields' },
        h('caption', { class: 'sr-only' }, 'The fields of both flows'),
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            h('th', { scope: 'col' }, 'Field'),
            flows.map((f) => h('th', { scope: 'col' }, f.name)),
          ),
        ),
        h(
          'tbody',
          {},
          ids.map(([id, label]) => {
            const differs = value(pair[0]?.s, id) !== value(pair[1]?.s, id);
            return h(
              'tr',
              { 'data-field': id, 'data-differs': differs, class: differs ? 'differs' : null },
              h('th', { scope: 'row' }, label, differs ? h('span', { class: 'mark' }, 'Differs') : null),
              pair.map(({ s, before }) => {
                const v = value(s, id);
                const was = value(before, id);
                const changed = before !== undefined && was !== v;
                return h(
                  'td',
                  { class: changed && moved ? 'changed' : null },
                  changed ? h('span', { class: 'was' }, `${show(was)} →`) : null,
                  v === undefined ? '—' : show(v),
                );
              }),
            );
          }),
        ),
      ),
      h(
        'details',
        { class: 'more', open: brokenCount.some((n) => n > 0) },
        h(
          'summary',
          {},
          chev(),
          h(
            'span',
            { class: `rules ${brokenCount.some((n) => n > 0) ? 'bad' : ''}` },
            h('span', { class: 'pip' }),
            brokenCount.some((n) => n > 0)
              ? flows.map((f, i) => `${f.name}: ${brokenCount[i]} of ${f.module.rules.length} broken`).join(' · ')
              : 'All rules hold in both flows',
          ),
        ),
        h(
          'ul',
          { class: 'rules-list' },
          [...new Map(flows.flatMap((f) => f.module.rules.map((r) => [r.id, r] as const))).values()].map((r) =>
            h(
              'li',
              {},
              r.text,
              flows.map((f, i) => {
                const why = broken[i]?.get(r.id);
                return why ? h('div', { class: 'why' }, `${f.name}: ${why}`) : null;
              }),
            ),
          ),
        ),
      ),
    );
  }

  function compareResult(result: Run, key: string, tab: string) {
    const all = new Set(result.marks.flat());
    const order = [
      "Not in today's flow",
      'Not in the proposed flow',
      ...flows.map((f) => `Refused: ${f.name}`),
      'Rule broken today',
      'Rule broken in the proposed flow',
    ];
    const marks = [
      all.has('Differs from today') ? 'Differs from today' : 'Same as today',
      ...order.filter((m) => all.has(m)),
    ];
    return h(
      'div',
      { class: 'panel' },
      h('p', { class: 'label' }, `Result of “${tab}”`),
      h('div', { class: 'marks' }, marks.map(markChip)),
      flows.map((f, i) => {
        const steps = result.flows[i]?.steps ?? [];
        const end = steps.at(-1);
        if (!end) return null;
        const meaning = f.meta.get(end.stateId)?.meaning;
        const refused = steps.filter((x) => x.outcome === 'refused');
        const broken = new Map(steps.flatMap((x) => x.broken.map((b) => [b.id, b] as const)));
        return h(
          'div',
          { class: 'end' },
          h('p', { class: 'group-label' }, f.name),
          h('p', { class: 'now' }, end.stage),
          statusPill(end),
          meaning ? h('p', { class: 'meaning' }, meaning) : null,
          refused.length
            ? h(
                'ul',
                { class: 'refused-list' },
                refused.map((x) => h('li', {}, `Refused: “${labelIn(f, x.action)}”, because ${x.reason}.`)),
              )
            : null,
          broken.size
            ? h(
                'ul',
                { class: 'rules-list' },
                [...broken.values()].map((b) => h('li', {}, b.text, h('div', { class: 'why' }, b.reason))),
              )
            : h('p', { class: 'meaning' }, `All ${f.module.rules.length} rules held at every step.`),
        );
      }),
      h(
        'button',
        {
          class: 'ghost',
          type: 'button',
          style: 'margin-top:12px',
          'data-key': 'again',
          onclick: () => openScenario(key, 'again'),
        },
        icon(ICON_PLAY, { fill: 'currentColor', stroke: 'none' }),
        'Play again',
      ),
    );
  }

  function press(id: string) {
    stop();
    if (selected < log.length && log[selected] === id) {
      selected++;
      render();
      return;
    }
    const left = scenarioKey !== null;
    scenarioKey = null;
    log = [...log.slice(0, selected), id];
    selected = log.length;
    render();
    if (left) toast('You left the scenario. This is free play now.');
  }
  function openScenario(key: string | null, how: 'click' | 'key' | 'again') {
    const playing = timer !== null;
    stop();
    closeHint();
    scenarioKey = key;
    log = [...(scenarioOf(key)?.actions ?? [])];
    selected = 0;
    render();
    if (key && (how === 'again' || (how === 'click' && !playing && !reducedQuery.matches))) play();
  }
  function stop() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  }
  const refusedAt = (k: number) =>
    LogicDemo.run(loaded, log.slice(0, k)).flows.some((f) => f.steps.at(-1)?.outcome === 'refused');
  function tick() {
    timer = null;
    if (selected < log.length) {
      selected++;
      if (selected < log.length && !refusedAt(selected)) timer = setTimeout(tick, 1600);
    }
    render();
  }
  function play() {
    if (timer) {
      stop();
      render();
      return;
    }
    if (selected >= log.length) return;
    timer = setTimeout(tick, 900);
    render();
  }
  const step = (to: number) => {
    stop();
    selected = Math.max(0, Math.min(to, log.length));
    render();
  };
  const copy = async (text: string, done: string, failed: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(done);
    } catch {
      toast(failed);
    }
  };
  const enabled = (id: string) => button(id).getAttribute('aria-disabled') !== 'true';

  $('back').addEventListener('click', () => enabled('back') && step(selected - 1));
  $('fwd').addEventListener('click', () => enabled('fwd') && step(selected + 1));
  $('play').addEventListener('click', () => enabled('play') && play());
  $('copyLink').addEventListener('click', () => copy(location.href, 'Link copied', 'Copy the address bar'));
  $('openSpec').addEventListener('click', () => {
    const spec = $('spec');
    if (spec instanceof HTMLDetailsElement) spec.open = true;
    spec.scrollIntoView({ behavior: reducedQuery.matches ? 'auto' : 'smooth' });
  });
  $('tabs').addEventListener('keydown', (ev) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const keys = [null, ...scenarios.map((x) => x.key)];
    const i = keys.indexOf(scenarioKey);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: keys.length - 1 }[ev.key];
    if (to === undefined) return;
    ev.preventDefault();
    ev.stopPropagation();
    openScenario(keys[(to + keys.length) % keys.length] ?? null, 'key');
    $(`tab-${scenarioKey ?? 'free'}`).focus();
  });
  $('timeline').addEventListener('focusin', (ev) => {
    const key = ev.target instanceof HTMLElement ? ev.target.dataset.key : undefined;
    if (!key) return;
    rover = key.startsWith('step-') ? 'step' : key;
    rove();
  });
  $('timeline').addEventListener('keydown', (ev) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === 'Home' || ev.key === 'End') {
      ev.preventDefault();
      ev.stopPropagation();
      stop();
      selected = ev.key === 'Home' ? 0 : log.length;
      rover = 'step';
      render(byKey(`step-${selected}`) ? `step-${selected}` : 'play');
      return;
    }
    if (ev.key === ' ' && ev.target instanceof HTMLButtonElement && ev.target.id !== 'play') {
      ev.preventDefault();
      ev.stopPropagation();
      play();
      return;
    }
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    ev.preventDefault();
    ev.stopPropagation();
    stop();
    selected = Math.max(0, Math.min(selected + (ev.key === 'ArrowRight' ? 1 : -1), log.length));
    rover = 'step';
    render(byKey(`step-${selected}`) ? `step-${selected}` : undefined);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === 'Escape') {
      if (hintKey) closeHint();
      return;
    }
    const target = ev.target instanceof Element ? ev.target : null;
    if (target?.closest('[role="tablist"], input, textarea, select, [contenteditable]')) return;
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      const to = selected + (ev.key === 'ArrowRight' ? 1 : -1);
      if (to < 0 || to > log.length) return;
      ev.preventDefault();
      step(to);
    } else if (ev.key === 'Home' || ev.key === 'End') {
      ev.preventDefault();
      step(ev.key === 'Home' ? 0 : log.length);
    } else if (ev.key === ' ') {
      if (target?.closest('button, [role="button"], summary, a')) return;
      ev.preventDefault();
      play();
    }
  });
  narrowQuery.addEventListener('change', () => render());

  const specs = LogicDemo.spec(loaded, DEMO).flows;
  const copyBlock = (what: string, text: string, shown: Node) => [
    h(
      'p',
      { class: 'copy-row' },
      h(
        'button',
        {
          class: 'ghost',
          type: 'button',
          'aria-label': `Copy ${what}`,
          onclick: () => copy(text, 'Copied', 'Select the text to copy it'),
        },
        'Copy',
      ),
    ),
    shown,
  ];
  function renderSpec() {
    const named = (f: LoadedFlow) => (compare ? h('h3', {}, f.name) : null);
    const pairs = flows.flatMap((f) => {
      const fs = specs.find((x) => x.key === f.key);
      return fs ? [{ f, fs }] : [];
    });
    const stageOf = (f: LoadedFlow, id: string) => {
      if (id === f.module.machine.root.id) return ANY_STAGE;
      const key = id.split('.').at(-1) ?? id;
      return f.meta.get(id)?.stage ?? DEMO.groups[key]?.[0] ?? key;
    };
    const eventLabel = (f: LoadedFlow, type: string) => labelIn(f, idOf.get(type) ?? type);
    const enums = pairs.some(({ fs }) => fs.kotlin !== undefined || fs.swift !== undefined);
    const body = h(
      'div',
      {},
      h('h2', {}, 'Mermaid ', h('code', {}, 'stateDiagram-v2')),
      h('p', {}, 'Written from the machine config.'),
      pairs.map(({ f, fs }) => [
        named(f),
        copyBlock(`the Mermaid text of ${f.name}`, fs.mermaid, h('pre', {}, fs.mermaid)),
      ]),
      h('h2', {}, enums ? 'Names for Kotlin and Swift' : 'State and event names'),
      h('p', {}, 'Generated from the machine. The clients use these names exactly.'),
      pairs.map(({ f, fs }) => [
        named(f),
        enums
          ? h(
              'div',
              { class: 'grid2' },
              [
                ['Kotlin', fs.kotlin],
                ['Swift', fs.swift],
              ].map(([lang, text]) =>
                text === undefined
                  ? null
                  : h('div', {}, copyBlock(`the ${lang} names of ${f.name}`, text, h('pre', {}, text))),
              ),
            )
          : h(
              'div',
              { class: 'grid2' },
              [
                ['States', fs.states],
                ['Events', fs.events],
              ].map(([what, names]) =>
                h(
                  'div',
                  {},
                  h('p', { class: 'group-label' }, what),
                  copyBlock(
                    `the ${String(what).toLowerCase()} of ${f.name}`,
                    (names as string[]).join('\n'),
                    h(
                      'ul',
                      { class: 'names' },
                      (names as string[]).map((n) => h('li', {}, n)),
                    ),
                  ),
                ),
              ),
            ),
      ]),
      h('h2', {}, 'Test paths'),
      pairs.map(({ f, fs }) => {
        const withPath = fs.transitions.filter((t) => t.path.length);
        const unwalked = fs.transitions.filter((t) => !t.walkedBy.length);
        const transitionOf = (id: string) => f.transitions.find((t) => t.id === id);
        const nameOf = (id: string) => {
          const t = transitionOf(id);
          return t ? `${eventLabel(f, t.event)} (${stageOf(f, t.source)} → ${stageOf(f, t.target)})` : id;
        };
        return [
          named(f),
          h(
            'p',
            {},
            `${withPath.length} of ${fs.transitions.length} transitions have a generated path, failure transitions included.`,
            fs.cut
              ? ` The walk of the test paths stopped at the limit of ${fs.limit} states, so a path can be missing. Give the module a pathKey that caps each field with no bound, such as a counter.`
              : '',
          ),
          h(
            'p',
            {},
            unwalked.length
              ? `The scenarios use ${fs.transitions.length - unwalked.length} of ${fs.transitions.length} transitions. Not used by a scenario: ${unwalked.map((t) => nameOf(t.id)).join(', ')}.`
              : `The scenarios use all ${fs.transitions.length} transitions.`,
          ),
          h(
            'table',
            {},
            h(
              'thead',
              {},
              h(
                'tr',
                {},
                h('th', { scope: 'col' }, 'Transition'),
                h('th', { scope: 'col' }, 'Shortest path'),
                h('th', { scope: 'col' }, h('span', { class: 'sr-only' }, 'Play')),
              ),
            ),
            h(
              'tbody',
              {},
              fs.transitions.map(({ id, path }) => {
                const t = transitionOf(id);
                return h(
                  'tr',
                  {},
                  h(
                    'td',
                    {},
                    t ? eventLabel(f, t.event) : id,
                    h('br'),
                    h('span', { class: 'faint' }, t ? `${stageOf(f, t.source)} → ${stageOf(f, t.target)}` : ''),
                  ),
                  h('td', {}, path.length ? path.map((a) => labelIn(f, a)).join(' → ') : 'No path found'),
                  h(
                    'td',
                    {},
                    path.length
                      ? h(
                          'button',
                          {
                            class: 'ghost',
                            type: 'button',
                            'aria-label': `Play the path of ${nameOf(id)}`,
                            onclick: () => {
                              stop();
                              if (compare && flow !== f) {
                                flow = f;
                                for (const input of $('switch').querySelectorAll('input'))
                                  input.checked = input.value === f.key;
                              }
                              scenarioKey = null;
                              log = [...path];
                              selected = 0;
                              render();
                              scrollTo({ top: 0, behavior: reducedQuery.matches ? 'auto' : 'smooth' });
                              play();
                            },
                          },
                          'Play',
                        )
                      : null,
                  ),
                );
              }),
            ),
          ),
        ];
      }),
      h('h2', {}, 'About this model'),
      h('p', {}, DEMO.about),
    );
    $('specBody').replaceChildren(...body.childNodes);
  }
  renderSpec();

  if (compare) {
    $('viewbar').hidden = false;
    for (const input of $('switch').querySelectorAll('input')) input.checked = input.value === flow.key;
    $('switch').addEventListener('change', (ev) => {
      if (!(ev.target instanceof HTMLInputElement)) return;
      const key = ev.target.value;
      flow = flows.find((f) => f.key === key) ?? flow;
      render();
    });
  }

  const known = { scripts: new Map(scenarios.map((x) => [x.key, x.actions])), actions: new Set(actions.keys()) };
  function readLink() {
    stop();
    closeHint();
    const link = parseLink(location.hash, known);
    scenarioKey = link.scenario;
    log = link.actions;
    selected = link.step ?? log.length;
    const notice = $('notice');
    notice.hidden = link.bad.length === 0;
    notice.textContent = link.bad.length
      ? `Part of this link is not valid, so it opens at the last valid step: ${link.bad.join('; ')}.`
      : '';
    render();
  }
  addEventListener('hashchange', readLink);
  readLink();
}

document.title = DEMO.title;
$('title').textContent = DEMO.title;
$('subtitle').textContent = DEMO.subtitle;
const loaded = LogicDemo.load(FLOWS, DEMO);
if ('notices' in loaded) refuse(loaded.notices);
else if (loaded.flows[0]) start(loaded, [loaded.flows[0], ...loaded.flows.slice(1)]);
else refuse(['FLOWS names no flow.']);
