# The Picker

The picker's appearance is **not a design decision** — it is this spec. Copy the markup, CSS, and wiring below verbatim; the only values that change per run are the variant names and count. It stays identical across every project so it always reads as harness chrome, never as part of the design being judged. Do not restyle it with the project's tokens, fonts, or colors.

It is a floating dark pill, bottom-center. Dark glass works on top of any page — light or dark — which is why it is not theme-aware.

## Markup

The sliding highlight span first, one button per variant, a hairline divider, then the replay button (only when at least one variant has motion to re-trigger):

```html
<nav class="proto-picker" aria-label="Prototype variants">
  <span class="proto-picker-highlight" aria-hidden="true"></span>
  <button class="proto-picker-item" data-active aria-current="true">Quiet</button>
  <button class="proto-picker-item">Editorial</button>
  <button class="proto-picker-item">Playful</button>
  <span class="proto-picker-divider" aria-hidden="true"></span>
  <button class="proto-picker-item proto-picker-replay" aria-label="Replay animation (R)">↻</button>
</nav>
```

In a framework, keep the class names and structure; only the rendering syntax changes.

## Styles

```css
.proto-picker {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2147483647;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(10, 10, 10, 0.82);
  -webkit-backdrop-filter: blur(12px) saturate(1.4);
  backdrop-filter: blur(12px) saturate(1.4);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.08) inset,
    0 8px 24px rgba(0, 0, 0, 0.24),
    0 2px 6px rgba(0, 0, 0, 0.12);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-size: 13px;
  line-height: 1;
  -webkit-font-smoothing: antialiased;
  user-select: none;
  -webkit-user-select: none;
}

.proto-picker-highlight {
  position: absolute;
  top: 4px;
  left: 0;
  height: 28px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
}

/* The slide is enabled only after first paint (data-ready), so load doesn't animate. */
.proto-picker[data-ready] .proto-picker-highlight {
  transition:
    transform 250ms cubic-bezier(0.23, 1, 0.32, 1),
    width 250ms cubic-bezier(0.23, 1, 0.32, 1);
}

@media (prefers-reduced-motion: reduce) {
  .proto-picker[data-ready] .proto-picker-highlight { transition: none; }
}

.proto-picker-item {
  position: relative; /* sits above the highlight */
  display: flex;
  align-items: center;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: rgba(255, 255, 255, 0.55);
  font: inherit;
  cursor: pointer;
  transition:
    color 150ms ease-out,
    transform 160ms cubic-bezier(0.23, 1, 0.32, 1);
}

@media (hover: hover) and (pointer: fine) {
  .proto-picker-item:hover {
    color: rgba(255, 255, 255, 0.85);
  }
}

.proto-picker-item:active {
  transform: scale(0.97);
}

.proto-picker-item:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.4);
  outline-offset: 2px;
}

.proto-picker-item[data-active] {
  color: #fff;
}

.proto-picker-divider {
  width: 1px;
  height: 16px;
  margin: 0 4px;
  background: rgba(255, 255, 255, 0.12);
}

.proto-picker-replay {
  padding: 0 10px;
  font-size: 14px;
}

.proto-picker[data-position="top"] {
  bottom: auto;
  top: 24px;
}
```

## Rules

- **Verbatim.** These values are the spec. No project fonts, no brand colors, no theme switching, no extra shadows or borders.
- **The highlight slides; the variant swap stays instant.** The active pill animates between buttons (250ms, strong ease-out) as spatial feedback on the picker itself — but the variant being previewed still switches with no transition. The `width` transition is a deliberate exception to the transform/opacity rule: the element is 28px tall, absolutely positioned, and has no layout dependents, so the paint cost is negligible.
- **One allowed modification:** if a variant occupies the bottom-center of the screen (a toast stack, a bottom sheet, a dock), set `data-position="top"` so the picker never covers the work. Nothing else about it may move or change.
- **Replay is conditional.** Render the replay button and its divider only when at least one variant has an entrance or state animation worth re-triggering; a static comparison gets a shorter pill.

## Behavior contract

The contract is fixed regardless of how the harness renders:

- Number keys `1–N` and `←`/`→` switch variants; `R` replays. Ignore key events when focus is in an input, textarea, select, or contenteditable, or when a modifier is held.
- Clicking an item switches to it; exactly one item carries `data-active` and `aria-current="true"` at all times, and the highlight slides to it.
- Selection persists across reload via a URL param (`?v=2`), falling back to variant 1. The highlight takes its initial position without animating (`data-ready` is added after first paint).
- Switching re-mounts the variant (so entrance animations re-run); the replay key re-mounts without switching.

## Reference wiring

Verbatim for the standalone-HTML branch; in a framework, keep the same behavior but express it idiomatically (state instead of `innerHTML`, a keyed re-mount instead of `requestAnimationFrame`, refs + a layout effect for the highlight measurement).

```js
// `variants` is an array of render functions, one per variant, in picker order.
const stage = document.getElementById('stage');
const picker = document.querySelector('.proto-picker');
const highlight = picker.querySelector('.proto-picker-highlight');
const items = [...picker.querySelectorAll('.proto-picker-item:not(.proto-picker-replay)')];
const replay = picker.querySelector('.proto-picker-replay');
let current = 0;

function moveHighlight() {
  const el = items[current];
  highlight.style.width = el.offsetWidth + 'px';
  highlight.style.transform = `translateX(${el.offsetLeft}px)`;
}

function mount(i) {
  stage.innerHTML = '';
  // Clear first, render next frame, so entrance animations re-run.
  requestAnimationFrame(() => { stage.innerHTML = variants[i](); });
}

function setActive(i) {
  if (i < 0 || i >= variants.length) return;
  current = i;
  items.forEach((el, j) => {
    el.toggleAttribute('data-active', j === i);
    if (j === i) el.setAttribute('aria-current', 'true');
    else el.removeAttribute('aria-current');
  });
  moveHighlight();
  const url = new URL(location);
  url.searchParams.set('v', i + 1);
  history.replaceState(null, '', url);
  mount(i);
}

items.forEach((el, i) => el.addEventListener('click', () => setActive(i)));
replay?.addEventListener('click', () => mount(current));
window.addEventListener('resize', moveHighlight);

document.addEventListener('keydown', (e) => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const num = parseInt(e.key, 10);
  if (num >= 1 && num <= variants.length) setActive(num - 1);
  else if (e.key === 'ArrowRight') setActive((current + 1) % variants.length);
  else if (e.key === 'ArrowLeft') setActive((current - 1 + variants.length) % variants.length);
  else if (e.key === 'r' || e.key === 'R') mount(current);
});

const requested = parseInt(new URLSearchParams(location.search).get('v'), 10);
setActive(requested >= 1 && requested <= variants.length ? requested - 1 : 0);
// Enable the slide only after first paint, so load doesn't animate.
requestAnimationFrame(() => requestAnimationFrame(() => picker.setAttribute('data-ready', '')));
```

## Celetis rules

The sections above are the text of Emil Kowalski at commit `cdc447a`, copied exactly. Celetis adds the rules below and changes nothing of the look.

- The keys: `0` is Today, and `1` to `N` are the new variants. `N` is at most 4.
- When the prototype has `0`, its item comes first, with the name `Today`, the key `0`, and `?v=0`. So with `0`, item `i` has the key `i`. With no `0`, item `i` has the key `i + 1`.
- The reference wiring reads `v` as a 1-based index and ignores the key `0`. When the prototype has `0`, do not copy that index mapping. Map each key, each `v` value, and the written `v` to the item that has that key: the key `0` and `?v=0` select Today. The number keys of the behavior contract cover `0` to `N`.
- A missing, unknown, or out-of-range `v` opens on the item with the key `1`, not on Today. This includes `?v=0` when the prototype has no `0`. The picker reads nothing else from the URL.
- The picker renders only outside a production build, for example behind `process.env.NODE_ENV !== 'production'`.
- The styles go into a stylesheet of the prototype checkout, as the framework of the product loads styles, not into an inline `<style>` element. So the CSP of the page applies to them as to each other style of the product.
- The picker is chrome: no theme, font, or color of the product styles it.

## Mobile and desktop

The picker is an overlay in the debug build, with the look of the web picker. One native spec holds these values:

| Part | Value |
| --- | --- |
| Shape and fill | A capsule, black at 82% opacity (`rgba(10,10,10,0.82)`) over the blur material of the platform where it has one, an inner hairline of white at 8%, and the two soft shadows of the web spec |
| Place | Bottom center, 24 pt or dp above the bottom safe area; at the top when a variant uses the bottom center |
| Text | The system font at 13 pt or sp, white at 55%, the active item white at 100% |
| Highlight | A capsule of white at 12% behind the active item, which slides in 250 ms on the curve `cubic-bezier(0.23, 1, 0.32, 1)`, and does not slide when the platform setting reduces motion |
| Item height | 44 pt on iOS and 48 dp on Android, 28 pt on desktop |
| Keys | Where the platform has a keyboard: `0` to `N`, `←` and `→`, `R`; ignored while a text field has the focus or a modifier is held |
| Replay | The item `↻` after a divider, only when a variant has motion |
| Accessibility | Each item is a button with its name; the active item has the selected state of the platform |
| Switch | A tap or a key re-mounts the variant view with a new identity, with no restart |
| Start | The launch argument `--prototype-variant <n>` opens on that variant and keeps it across a restart; a missing, unknown, or out-of-range value opens on `1` |
| Release | The overlay is compiled only into the debug build (for example `#if DEBUG`, a debug source set, or a debug flag of the desktop toolkit); a release build holds none of its code |

The item height grows on touch platforms and nothing else of the look changes. The desktop row has no checked source, and the first desktop product checks these values.

## The terminal

There is no picker.

- Still output (a help text, a table, an error): one command prints all variants one after another, each under a header `<key> · <name>: <axis>`, for example `1 · Quiet: one line per step`. `0 · Today` comes first when the prototype has it.
- Moving or interactive output (progress, a TUI): one variant at a time with `PROTOTYPE_VARIANT=<n>` (a missing, unknown, or out-of-range value opens on `1`). Also make one VHS GIF of each variant in `.celetis/scratch/captures/` of the prototype checkout, which the hand-over names. These GIFs are the view of the variants, not captures for the issue.

A terminal variant meets clig.dev in place of the craft floor: no animation when stdout is not a TTY, color with intention, and no color when `NO_COLOR` is set, `TERM` is `dumb`, or the stream is not a TTY.
