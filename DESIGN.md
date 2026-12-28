---
name: Celetis Agent Board
description: A local control tower for the agent sessions and issues of one repository.
colors:
  beacon-orange: "#ff7a45"
  beacon-tint: "#ff7a45"
  current-blue: "#5ea2ff"
  go-green: "#3dd68c"
  fault-red: "#ff6170"
  caution-amber: "#f5b13d"
  tower-night: "#0d0d0f"
  console-grey: "#121215"
  card-slate: "#19191d"
  card-slate-hover: "#1d1d22"
  veil: "rgba(255, 255, 255, 0.05)"
  veil-strong: "rgba(255, 255, 255, 0.085)"
  hairline: "rgba(255, 255, 255, 0.07)"
  hairline-strong: "rgba(255, 255, 255, 0.13)"
  ink: "#ededf0"
  ink-muted: "#a6a6af"
  ink-faint: "#8d8d97"
  ink-on: "#111114"
  selection: "rgba(94, 162, 255, 0.3)"
  beacon-orange-light: "#a93a09"
  beacon-tint-light: "#f08a3c"
  current-blue-light: "#1d64e0"
  go-green-light: "#106934"
  fault-red-light: "#cf2637"
  caution-amber-light: "#8f5300"
  tower-day: "#f7f7f8"
  console-grey-light: "#efeff2"
  card-slate-light: "#ffffff"
  card-slate-hover-light: "#fcfcfd"
  veil-light: "rgba(0, 0, 0, 0.04)"
  veil-strong-light: "rgba(0, 0, 0, 0.07)"
  hairline-light: "rgba(0, 0, 0, 0.08)"
  hairline-strong-light: "rgba(0, 0, 0, 0.15)"
  ink-light: "#17171a"
  ink-muted-light: "#53535c"
  ink-faint-light: "#62626b"
  ink-on-light: "#ffffff"
  selection-light: "rgba(29, 100, 224, 0.16)"
typography:
  headline:
    fontFamily: "Geist, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "-0.016em"
  title:
    fontFamily: "Geist, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.43
    letterSpacing: "-0.012em"
  body:
    fontFamily: "Geist, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1
  small:
    fontFamily: "Geist, Segoe UI, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1
  mono:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1
rounded:
  xs: "5px"
  sm: "6px"
  inner: "7px"
  md: "8px"
  capsule: "9px"
  lg: "12px"
  xl: "14px"
  surface: "16px"
  full: "50%"
spacing:
  hair: "2px"
  xs: "4px"
  sm: "6px"
  md: "8px"
  md-plus: "10px"
  lg: "12px"
  column-gap: "16px"
  xl: "16px"
  gutter-min: "20px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ink-on}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 11px"
    height: "28px"
  button-secondary:
    backgroundColor: "{colors.veil}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 11px"
    height: "28px"
  button-secondary-hover:
    backgroundColor: "{colors.veil-strong}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 11px"
    height: "28px"
  button-icon:
    backgroundColor: "transparent"
    textColor: "{colors.ink-faint}"
    rounded: "{rounded.inner}"
    size: "26px"
  button-icon-hover:
    backgroundColor: "{colors.veil-strong}"
    textColor: "{colors.ink}"
  view-switch:
    backgroundColor: "{colors.veil}"
    rounded: "{rounded.capsule}"
    padding: "2px"
    height: "32px"
  view-switch-active:
    backgroundColor: "{colors.card-slate}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.inner}"
    height: "26px"
  search-field:
    backgroundColor: "{colors.veil}"
    textColor: "{colors.ink-faint}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 6px 0 10px"
    height: "32px"
    width: "100%"
  tag:
    backgroundColor: "{colors.veil}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.sm}"
    padding: "0 8px 0 6px"
    height: "22px"
  column:
    backgroundColor: "{colors.console-grey}"
    rounded: "{rounded.surface}"
  card:
    backgroundColor: "{colors.card-slate}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.lg}"
    padding: "12px 14px"
  card-hover:
    backgroundColor: "{colors.card-slate-hover}"
  palette:
    backgroundColor: "{colors.card-slate}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.lg}"
    width: "min(640px, calc(100vw - 32px))"
  toast:
    backgroundColor: "{colors.card-slate}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "10px 8px 10px 12px"
  switch:
    backgroundColor: "transparent"
    rounded: "9999px"
    padding: "3px"
    width: "32px"
    height: "20px"
  switch-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ink-on}"
  settings-row:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: "10px 16px"
  key-cap:
    backgroundColor: "{colors.veil}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 5px"
    height: "20px"
    width: "22px"
  dialog:
    backgroundColor: "{colors.card-slate}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.lg}"
    width: "min(400px, calc(100vw - 32px))"
  dialog-list:
    width: "min(480px, calc(100vw - 32px))"
  dialog-close:
    backgroundColor: "transparent"
    textColor: "{colors.ink-faint}"
    rounded: "{rounded.inner}"
    size: "26px"
---

# Design System: Celetis Agent Board

## Overview

**Creative North Star: "The Control Tower"**

The board is a watch post over many agents at once. From one seat, the maintainer sees every
session and every issue of one repository, and the one thing that needs them stands out from the
rest. The tower is quiet at rest: the surface is near-neutral grey and the furniture recedes. Color
appears as a state signal or in the selected agent icons. Each state signal has one meaning.

The mood is calm, precise, and utilitarian. The density is high but ordered: small type (13px
body), tight controls (28px), and a strict three-column field. The page must read at a glance after
hours of use, so it uses no decorative graphics. It is never a marketing dashboard: no decorative
gradients, no charts, no hero graphics. The exceptions are the bars of the trend tile of Throughput
and the curve of `Waited for you, last 24 hours`. The bars of the trend tile have no axes and no
gradient. The curve has a dashed line at the last look and a 5% Ink area fill, with no gridlines and
no dots. The board shows nothing of one product. Only the folder name of the checkout appears in the
sidebar (and the phone top bar), so the same look fits any repository.

The board follows the light or dark theme of the OS until the maintainer picks Light or Dark with
the theme control; the choice stays in the browser. Dark is the base definition, and light
redefines every color token. It loads nothing from the network and carries its own two fonts.

**Key Characteristics:**

- Neutral grey surfaces in three tonal layers: page, column, card.
- Five state colors, each with one meaning, used only for state.
- Fixed vendor colors in Codex and Claude Code icons identify the agent, not its state.
- Hairline borders and translucent fills instead of heavy shadows.
- Geist for all interface text. Geist Mono only for a preformatted block.
- Small, dense, keyboard-first controls with a visible focus ring.
- Motion shows state: card moves, busy and starting spinners, the loading shimmer,
  and the breathing Needs you glyph. Sheets, the palette, and toasts enter with a short motion.
  The slot explanation of the Agents panel opens in 0.2s and closes in 0.15s.
  A dialog enters and exits with a fade, a rise of 8px, and a scale from 0.98.
  A new row of a Queue or History list rises in over 0.16s. Each row also rises in the first time that its list shows rows. The Add from the board panel opens in 0.2s and closes in 0.15s, and its chevron turns in 0.15s.
  The backdrop fades, the segments fade, and the switch thumb slides. All of it stops for reduced motion.

## Colors

The palette is a near-neutral grey scale with five signal colors that carry state, never
decoration.

### Primary

- **Beacon Orange** (`beacon-orange`): the color of "needs you". It marks the Needs you column glyph
  and the state label of a card that needs you. It marks the orange count of navigation and of the
  Agents tab. It marks the current step segment of a step bar that waits or is blocked, outside Waiting.
  It marks the dot and the words of a human session at an unseen ended turn. It also marks the
  orange dot of the tab icon. `beacon-tint` is the lighter partner. It tints the ask block of the sheet, and a dialog item of a human session. It tints the
  hidden count of the domain filter and a dialog of the Coordinator. It tints the update control.
  Light theme: `beacon-orange-light` for text and marks, `beacon-tint-light` for tints.

### Secondary

- **Current Blue** (`current-blue`): the color of work in progress and of focus. It marks a working card's status and the spinner of a starting card.
  It also marks the blue tab dot, the focus ring, the text caret, and the selection tint. Light theme: `current-blue-light`.

### Tertiary

- **Go Green** (`go-green`): ready and passed. It marks passing checks and approved
  reviews. Light theme: `go-green-light`.
- **Fault Red** (`fault-red`): failure. It marks `no progress`, failing checks, and danger pills.
  Light theme: `fault-red-light`.
- **Caution Amber** (`caution-amber`): a dirty worktree and requested changes. Light theme:
  `caution-amber-light`.

### Neutral

- **Tower Night** (`tower-night`): the page background. Light theme: **Tower Day** (`tower-day`).
- **Console Grey** (`console-grey`): columns and the details panel.
- **Card Slate** (`card-slate`): cards, the search palette, menus, the sections of Control, toasts,
  and the active view tab.
  `card-slate-hover` is its hover step.
- **Veil** (`veil`, `veil-strong`): translucent fills for secondary buttons, tags, the search field, and
  hover states.
- **Hairline** (`hairline`, `hairline-strong`): 1px borders. The strong step is for hover, the
  details panel, and scrollbars.
- **Ink** (`ink`): titles, the brand, and the primary button fill. **Ink Muted** (`ink-muted`) is the
  body text color. **Ink Faint** (`ink-faint`) is for metadata, labels, and idle icons. **Ink On**
  (`ink-on`) is text on an Ink fill.

### Named Rules

**The One Meaning Rule.** Each signal color has one meaning: orange needs you, blue works, green is
ready or passed, red failed, amber is a dirty tree. Never use a signal color for decoration or
emphasis. The selected Codex and Claude Code icons are the only vendor-color exception: retain
their original colors and proportions at 18×18 px in both themes. Codex keeps its white background;
Claude Code keeps its transparency. Add no tile background, border, or shadow. The one exception
is the agent order, where each icon sits on an 18px disc. The icons
identify the agent only; state indicators and card treatments keep their existing meanings.

**The Ink Action Rule.** The primary button is filled with Ink, not with a signal color. A filled
button means "the main action of this card", not a state.

**The Tint Not Fill Rule.** A state reaches a surface only as a `color-mix` tint (6–13% for
backgrounds, 22–55% for borders) over the neutral layer. Never fill a card or chip with a solid
signal color.

## Typography

**Body Font:** Geist (with Segoe UI, system-ui, sans-serif)
**Mono Font:** Geist Mono (with ui-monospace, SFMono-Regular, Menlo, monospace), for a preformatted block (`pre`) only.

**Character:** Geist is a neutral, engineered sans that stays legible at 12–14px. It sets all
interface text: words, numbers, paths, step names, key caps, inline code, and commands. Numbers in a
column use tabular digits.

The sizes are set in `rem` on a 16px base, so the text follows the default font size of the browser.
The `px` values in this section are the sizes at that default.

### Hierarchy

- **Headline** (600, 17px, 1.5, -0.016em): the title in the details panel. The 28px value of a
  Throughput tile is larger. Otherwise it is the largest text in normal use. The h2 of Queue and of
  History has the size and weight of Headline, with no letter spacing.
- **Title** (600, 14px, 1.43, -0.012em): card titles, clamped to two lines. The brand name uses the
  same size and weight at line height 1.
- **Body** (400, 13px, 1.5): the base text of the page, toasts, and act lines.
- **Label** (500, 13px, 1): buttons, the pane tabs, and the search field.
- **Small** (600, 12px, 1): section labels in sentence case, such as `Waiting`. The state label and the chips use 500.
- **Queue headings:** each h3 of Queue (Started, Up next, and Add from the board) follows "Frame heading" in Shared parts. Queue does not follow the Section label of Shared parts, which is 12px in Ink Muted.
- **Mono** (400, 12px, 1.55): a preformatted block: terminal lines, code blocks, and tool input and result.

### Named Rules

**The One Font Rule.** Geist sets all interface text, including numbers, paths, step names, key caps,
inline code, commands, and toasts. Geist Mono sets only a preformatted block (`pre`). Numbers in a
column use tabular digits.

**The Four Weights Rule.** Use 400 for reading, 500 for controls, and 600 for titles and labels.
Do not add a weight above 600 for emphasis; use Ink color instead.

## Layout

The page is one full-height application frame: the sidebar at the left and the work area (`main`)
beside it. The page itself does not scroll; each list or column scrolls inside its own box, and Needs
you keeps a line for the cards below the fold.

- **Logo:** The Fold mark is a C with a diagonal gap. The sidebar, phone header, browser tab, and
  notifications use the same shape. Only the status dot changes color, and in the tab and
  notifications it sits in the gap, so it never covers the mark.
- **Sidebar:** 232px wide from 1100px, with a right hairline on the page background. From the top:
  the logo and the folder name; New intake and Search as 32px rows, apart from the destinations by
  a hairline; the five destinations Home, Board, Coordinator, Control, and Throughput as 34px rows,
  each an icon and a label; and, pushed to the foot, the key hints. The controls of the board are on
  the Control screen. The Coordinator row carries the coordinator mark ("Coordinator mark") at
  its right end. The Control row carries the mark of the controls: an 8px dot at the right end of its row.
  The dot is Caution Amber while the tracker read or Herdr failed. Otherwise, it is Beacon Orange
  while the update control shows **Update available** or **Restart needed**. When the window is short, the
  destinations scroll in their own
  box down to Home and Board, so the foot keeps its place; below that height the sidebar
  scrolls inside itself.
- **Rail:** from 720px to 1099px the sidebar is an 88px icon rail. Each item is an icon above its
  label, 50px high, and the badges of Home and Board sit at the top right of its icon. The foot
  does not show. The mark of the Control item keeps its 8px dot, at the top right of its icon,
  in the same colors.
- **Phone:** below 720px the sidebar is a slim top bar of 56px.
  It stays in view and holds the logo, the folder name, New intake, and a 44px Search. New intake is 44px high.
  The destinations and the foot have no box.
  The bottom bar of 70px shows.
  The rail and the sidebar never show with it.
  The reason that New intake is unavailable shows in the flow of the work area, above the header of the screen.
  The reason label is 12px text in a Card Slate box with a 1px hairline.
  It sits at the right end, with a 12px side margin.
- **Work area:** the work area has no outer padding. Each screen has a header and a body.
  The header is 64px high, or 56px on a phone, with a hairline below it. It holds the title, then the views, then the acts.
  The body scrolls. Its inset is 20px at the top and bottom and 16px at the sides, or 12px on a phone. Its parts are 16px apart.
  Its content is at most 1280px wide, or 720px on Control.
  A banner of a failed read or a dirty tree sits at the top of the work area.
- **Board:** the pane of the tabs fills the work area at each width, with no frame.
  Its head is the screen header, and it holds the tab list. The tab panel of Agents and Pipeline has an inset of 16px, or 12px on a phone.
  Queue and History are at most 920px wide.
  The domain filter sits at the right end of the head of Board, after the tabs. It appears only when the project names domains.
  The button `Domain` opens a checkbox list of the domains of `.celetis.yaml`, ending with `No domain`. Each row shows its count of open issues. `Clear` resets the filter. A filter that hides issues that need you shows a Beacon Orange count. It reads `N hidden issues need you`, or `N hidden` below 1100px, and clears the filter.
- **Agents:** the Human sessions strip (one slim strip at the top), then Needs you, Running, and Idle.
  From a pane width of 780px they are three equal columns with a 16px gap. Each column is a Console
  Grey box with a hairline and a 16px radius. Its head stays at the top and its body scrolls inside
  the box; the tab panel does not scroll. Below 780px the three are one scroll list with a 6px gap.
  Each head there is sticky and 40px high at least. The heads, the lists, and the Human sessions
  strip take the page background there.
- **Pipeline:** a fold `Not in a step` sits above the stage columns, in the form of the Waiting fold.
  It is closed at load and keeps its own open state. Its cards sit in a grid that wraps, with columns
  of 280px at least, and it scrolls above 40% of the window height. A stage with cards keeps 190px at
  least. An empty stage is 108px wide at least. When the stages do not fit, it narrows to 30px at
  least. Below 108px, its name, count, and text are vertical text, centered in the stage. The columns are 16px
  apart and scroll inside the pane, with a 56px fade at the right edge while columns are cut. A stage
  head is 46px high at least. Below a long name, the count wraps to a second line. An empty stage
  reads `No issues`.
  Below 720px one stage shows at a time. The strip `Stages` at the top holds a tab for each stage,
  with its count. A tab `Not in a step` comes last, only when a card is there, and it has no fold.
- **Details:** a card opens as a modal sheet over the right side of the pane.
  The sheet is `clamp(360px, 30vw, 452px)` wide.
  It covers the full height of the pane, the header included, and has Float.
  Its frame has radius 0 and a left hairline only.
  A dim layer of black at 35% covers the pane, and the pane is `inert`.
  The sidebar, the bottom bar, and Search stay usable.
  Below 720px the sheet covers the whole Board area.
- **Coordinator:** the Coordinator panel fills the work area of the Coordinator. With no
  conversation, it shows the shared Empty with an icon. Its title and text follow the state of the
  session. The start action shows when no session runs or the last one ended, and the view allows
  `open`. It shows no Empty while the session works or a dialog is open. The chat keeps only the
  conversation.
- **Control screen:** the header holds the title `Control`. The body scrolls, with 20px of inset above and below and the side padding of Shared parts.
  It holds one centred column, at most 720px wide. Its parts are 16px apart, the gap of `ScreenBody`: five sections in this order: `Agents`,
  `Automation`, `Updates`, `Notifications, keys, and theme`, and `Board status`. A section is a
  Card Slate card with a 1px hairline, a 12px radius, and Raise. The section itself has no padding.
  Its head has 14px at the top, the side padding of Shared parts, and 10px at the bottom. It holds the frame heading (see "Frame heading").
  A 12px Ink Faint description sits 2px below the heading. A settings row (see "Settings row") has its label and its control on one line.
  The section `Notifications, keys, and theme` holds `Notifications`, `Single-key shortcuts`, `All shortcuts`, and `Theme`.
  `Notifications` and `Single-key shortcuts` are switches (see "Switch"). The row `All shortcuts` is a button with a `?` key cap and a chevron.
  With no hover, `Single-key shortcuts` and `All shortcuts` do not show. The status rows of `Board status` are the tracker read, `Herdr`, and the daemon.
  Each status row is full width, at least 48px high, with a dot and words and no ellipsis. Refresh is in the tracker row.
  The section `Agents` shows the agent order as an inline list (see "Agent order").
- **Home:** a screen with a header and a scrolling body. The body has 20px of inset above and below,
  and the side padding of Shared parts. The frames are 24px apart. The header holds the title `Home`
  and the tabs All, Running, Needs you, Failed, and Done (each with the Count of Shared parts). The frame `Needs
  you` is on the tabs All, Needs you, and Failed. It comes first at every width, with the heading
  `Needs you` (`Failed` on that tab). Its header holds `You looked at <time>` when a last look
  exists, and the button `Got it`. If no row waits for you, the frame shows `Nothing waits for you`,
  with the line `No agent runs` when no agent works. Otherwise the line is `<n> agents work. A
  session shows here when it needs you.`. On the tab Failed, the frame shows `No
  run failed` when other rows wait for you. On the tab Needs you, it shows `No issue needs you` in
  the same case. The rows of Needs you and of Done are the shared `IssueRow` of Board, in the shared
  `FRAME` (see "Issue row"). An unread row has the unread dot (see "Unread dot"). A Needs you row uses the
  large size and has the buttons `Open` and `Done`. A Done row uses the compact size and has the
  button `Done`. An unread title is 500 in Ink, and a read title is 400 in Ink Faint. No row is
  dimmed, and no text of a row is below 12px. On All, from 1100px, a side column of 336px beside
  Needs you holds the panels `Agents`, `Waited for you, last 24 hours`, and `Engine`. On Running,
  `Agents` takes the full width. Below 1100px, the frames stack in this order: Needs you, the side
  column, then Done. The side column is one frame. Its panels are divided by a hairline. Each panel
  has 16px of block padding and the side padding of Shared parts. Each heading follows "Frame heading". The
  curve of `Waited for you, last 24 hours` has its start time at the left end and `Now` at the right
  end. It has a dashed line at the last look when a look exists, and no gridlines and no dots. It is
  `aria-hidden`, and the count is in a text for a screen reader. The frame `Done since you looked`
  lists the done rows, and no row folds. On the tab Done, its header holds `You looked at <time>`
  and the button `Got it`. On All, it shows below the frames when a row is done, with no button.
  With no done row on the tab Done, the frame shows the text `Nothing finished since you looked`.
  The `Done` button handles one row and gives the toast `Handled #n` with `Undo`. The `Got it`
  button handles all rows and gives `Handled N items` with one `Undo`. The focus goes to the next
  row after `Done`. When `Got it` had the focus, the focus goes to the heading of its frame. The
  focus stays on its row across a redraw. When that row is gone, the focus goes to the row at the
  same place, or to the last row. When no row is left, it goes to the first heading of Home. In the
  details sheet, `Done` on the last row moves the focus to the close control. The details of a row
  of Home open over Board; Escape and the close control return to Home with the focus on the row. A
  hidden polite status line announces each change of the count of Home. Details that open from a
  link or from any other area close to Board.
- **Placeholder screens:** none. Throughput shows the header `Throughput` and the two delivery tiles
  of "Trend tile", in one column, or in two from 720px, with a 16px gap.
- **Rhythm:** gaps of 6, 8, 10, 14, 16, and 24px. Cards stack with an 8px gap. The parts
  inside a card have a 6px gap.

Responsive steps:

- From 1100px the sidebar shows; from 720px to 1099px the rail shows; below 720px the top bar and
  the bottom bar show.
- Below 720px Board always shows its tabs, and the details sheet covers the Board area. The
  details and the Coordinator keep the top bar and the bottom bar in view, and
  the work area keeps the bar height as bottom padding, so a focused control is never fully under
  the bar. On a phone, the page root and the scroll boxes keep 78px of bottom scroll padding. That is the bar and 8px. The scroll boxes are the Board tabs, the Details sheet, Queue, History, and the Coordinator log. The screen body keeps 96px at each width (`scroll-pb-24`).
- Touch targets grow to 44px below 720px; each pointer target is at least 24px from 720px.
- The tab list scrolls in its own box when its tabs do not fit. At 320px no region scrolls the page
  sideways: a region that needs more width scrolls in its own box.
- The columns use container queries, and a card does not. Its foot row wraps.

## Elevation & Depth

Depth comes from tonal layering, not from shadows. The page (Tower Night), the column (Console
Grey), and the card (Card Slate) are three steps of the same grey, each with a hairline border.
Shadows are small and have two jobs only.

### Shadow Vocabulary

- **Raise** (dark: `0 1px 0 rgba(255,255,255,0.035) inset, 0 1px 2px rgba(0,0,0,0.25)`): cards and
  the active view tab. It gives a surface a faint top edge, not a lift.
- **Float** (dark: `0 16px 40px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.08)`): only for
  layers above the page: the search palette, toasts, menus, and dialogs, the update dialog too,
  and the details sheet over the tabs of Board.

### Named Rules

**The Two Shadows Rule.** A surface in the page uses Raise or nothing. Only a layer that floats
above the page uses Float. No other shadow exists.

**The Ring Not Glow Rule.** Selection and focus are rings: a 2px Current Blue outline with a 2px
offset for focus, except the inset rings of Focus. A selected card has a 1px Ink Faint ring.
Never use a colored glow.

**The No Blur Rule.** The sidebar, the pane of the tabs, and the bars of the phone have no backdrop blur.
Only the backdrop of a modal dialog blurs the page, at 2px.

## Shapes

Corners are gently rounded and nest: an inner shape is smaller than its container. Columns use 16px.
The search palette, each dialog, cards, and toasts use 12px. A list of Queue and History stands in a frame with a 12px radius. Its empty line sits inside the frame. The sheet has radius 0.
Controls use 8px, the pane tab track 9px around 7px tabs, tags 6px, and small marks 5px.
Dots are full circles. Borders are always 1px hairlines.

**The Nesting Rule.** A child radius is never larger than its parent radius. A 7px tab sits in a 9px
track; a 12px card sits in a 16px column.

## Components

### Buttons

Compact, quiet, and exact. A button reads as a tool, not as an invitation.

- **Levels:** four, Primary, Secondary, Quiet, and Icon.
- **Shape:** gently rounded (8px), 28px high, 0 11px padding, Label type, 13px icon.
- **Primary:** an Ink fill with Ink On text. It is the main act of a card in Needs you, also in
  Pipeline. An act marked ghost stays secondary, for example Go on a failed card while a retry waits. Each other card has a secondary main button. A card
  has at most one primary button. Hover lowers the opacity to 0.88.
- **Secondary:** a Veil fill, a hairline border, and Ink text. Hover moves to Veil Strong and the strong
  hairline. New intake is a secondary button.
  The sidebar, the top bar, and the bottom bar have no Ink-filled button.
- **Quiet:** no fill and no border, with Ink Muted text. Hover adds Veil Strong and Ink.
- **Icon:** a 26px square with a 7px radius, transparent, Ink Faint; hover adds Veil Strong and Ink.
- **Busy act:** a failed card shows the busy word of its waiting act, such as `Setting aside`, in its status line.
- **States:** press scales to 0.97 in 0.1s. Busy shows a spinning icon and 0.7 opacity. Disabled
  is 0.42 opacity with `cursor: not-allowed`, and keeps its accessible reason.
- **Domain filter:** a button `Domain` at the right end of the head of Board, with its checkbox list in a
  popover. On a phone it is a 44px icon button, and it has a Veil Strong fill and Ink while a filter is on. From 720px the label keeps its place, and while a filter is on it turns Ink Faint and shows the domain names. The text button `Clear` sits beside it while a filter is on. The hidden count is a 32px Beacon
  Orange button with a 40% border and an 8% tint. Hover raises the tint to 14%.

### Chips

- **Neutral tag:** `First` and `Default` use one tag: a 6px corner, 12px text at 500, Ink Muted on Veil Strong.
- **Tag:** a 22px chip with a Veil fill for PR, checks, and review state. Check and review tags take
  an 8% tint and a 28–30% border of their state color. The text of a failed check mixes its state color with 30% Ink, at 4.5:1 in both themes.
- **State label:** the state icon and the state word, in the state color, with no Badge and no tint. It holds one line, and an ellipsis cuts the word; its full text is in `title`. With a note, such as `waits for your Run`, the state wraps instead. The details sheet wraps the whole state text. Set-aside, stopping, and the quota and slot waits use the neutral tone. The head of the Coordinator uses this form too.
- **Issue state:** `Open` or `Closed` in the same neutral form, with an icon.
- **Count:** a neutral chip with the number. It follows the name of a column, group, fold, or Queue heading. It also shows in an epic row, on the Conversation and Queue tabs, and on the tabs of Home. A screen reader hears `issue` or `issues` after the number of a column, a stage, a group, a fold, or an epic row. A Queue heading follows the same rule. Navigation and the Agents tab use the orange Badge (see Navigation).

### Cards / Containers

- **Corner Style:** 12px.
- **Background:** Card Slate; Card Slate Hover on hover.
- **Shadow Strategy:** Raise (see Elevation & Depth).
- **Border:** a 1px hairline; the strong hairline on hover.
- **Internal Padding:** 12px 14px on an issue card, with a 6px gap between rows. A trend tile pads
  its top block by 20px. Its sides use the Frame padding of Shared parts (see "Trend tile").
- **Anatomy:** one card form in each column. The title row holds the title in Title type, at most two lines. The unread dot sits in the left gutter (see "Unread dot"). Notes sit between the title and the foot row. A note is a failure, a start line, a PR, a path, an act sentence, a warning, and a held panel. The foot row holds the facts line: the state label, the step, the number, and the age, all in Geist. A part has a `·` separator on its left, except the first part of each line. It then holds the main button when the card has one, and More. A part shows only when it applies. The More menu of the card holds the run levels. A failed card shows its failure summary and its retry status, then its main button and More.
- **More below:** a button in its own row under the list of Needs you, from a pane width of 780px, while
  cards lie below. It is full width and 34px high at least, with an 8px radius. It has a Card Slate fill, a 1px strong
  hairline, Raise, and Ink Muted text at 500, 13px. It reads `<n> more below` after a
  down chevron. Hover moves to Ink text and a 60% Ink Faint border. A press goes to the first card
  below and focuses it.
- **Run note:** with auto mode on, a card that waits for your Run shows the note `waits for your Run` in its state line.
- **Unread dot:** a 6px Ink dot with no ring. On a card and on a row of Home, it stands in the left
  gutter and takes no width. It is centred on the first line of the title. It shows while Home holds a
  change of the issue that you did not open. Hover, focus, and a blur of the window do not remove
  it. A human session keeps its own turn mark. It also stands at the end of the head of a closed
  epic group with a changed card. On the item Coordinator, the dot shows an ended turn that the
  chat did not show. There it is 7px with a soft ring (3px, 14% Ink). It stands beside the 7px
  state mark, and the ring makes it different from that mark.
- **Card that waits for your answer:** the state `waits`. It has the same surface as each other card.
  It has no Beacon Orange surface, no orange border, and no pulse. The group heading, the primary
  button, and the first place in Needs you carry the signal. Outside its group, the state label is orange.
- **Waiting fold:** a native `details` at the end of Needs you, closed at each load, with no box, border,
  or radius of its own. Its summary is 36px high at least (44px on a phone), with an 8px radius. It holds a
  14px Ink Faint chevron that turns 90° when open, the section label `Waiting`, and the count. Hover
  gives a Veil fill. Each group has a section label, `Blocked by <refs>` or `Deferred by you`, and its
  count. With one blocker, the tooltip of that label gives its title. The cards are 8px apart, with no
  left line and no indent.
- **Card of the Waiting column:** neutral in each state, also in Pipeline. Its state label keeps its
  icon, and its main button is secondary.
- **Start line:** one 12px line between the title and the foot row. A slow start shows the progress line in Ink Muted after 5s; a failed start shows
  `Last start failed:` and its cause in Fault Red.
- **Human session item:** a 28px item (46px on a phone) in the Human sessions strip, a slim band.
  The strip has 6px block padding (8px on a phone), a 6px gap, and a section label. At an ended turn
  that you have not seen, the item carries the quiet mark: the dot is Beacon Orange in place of Ink Muted, the state words
  `your turn` are Beacon Orange, and the title takes weight 600, with no tint, no border change, and
  no pulse. On a narrow width the state words shorten with an ellipsis before the title does. A seen ended turn keeps the Ink Muted dot and `turn ended`. A dialog item keeps its
  55% Beacon Orange border and its tint. The state words stay lowercase, because they stand in small text after the session name, not in a Badge.
- **Epic group row:** a full-width button of one line, 40px high at least (44px on a phone). It has a
  Veil fill, a 1px hairline, and a 12px radius. Hover moves to Veil Strong and the strong hairline. It
  holds a chevron (right closed, down open), the title with an ellipsis, the number in Geist, and
  the count. The number hides in a row narrower than 260px. A closed row with unread children shows
  the unread dot. Open children are indented 16px, with no left line. It uses no signal color.
- **Issue row:** the row of Queue and of History (`engine/board/page/board/row.tsx`), and of Home
  (`engine/board/page/inbox/issues.tsx`). It has a lead place at the left, the title, a line of
  facts, and the acts at the right. On a phone, the acts go below the text. Its sizes are `large`
  (title 14px, 18px above and below) and `compact` (title 13px, 9px above and below, 12px on a
  phone). Started rows are `large`, and the other rows are `compact`. On Home, the Needs you rows
  are `large`, and the Done rows are `compact`. The line of facts is 12px in Ink Faint, and its
  state word takes the tone color at 500. A neutral state is in Ink Muted at 500. The order of the
  line is the state word, the step, the issue number in 12px Geist, and the other facts. Such facts
  include the failure label, the agent of a started row, and the commit and time of a History row.
  A needs row or a failed row on Home with a card counts its age from the start of the state. The agent shows its full name, in Geist. A row of Queue shows no age. Queue gives the order of the runs, and the wait time of an issue does not change that order. The step of a Started row is the step of its run, else the step of its card. Each row after the first has a
  1px hairline above it. The hover fill is Veil. A row that its list did not hold rises in (see Key
  Characteristics).
- **Issue row frame:** the rows of a Queue or History list stand in one frame: Card Slate, a 1px hairline, a 12px radius, and Raise. The frame clips its rows to the radius. Each heading of Queue (Started, Up next, and Add from the board) is inside its frame, in the frame heading form of Shared parts. Its head is 44px high.
- **Issue row notes:** each note is a 13px line of text in Ink Muted, below the line of facts. A long note wraps. A started row shows its item error and its act text as notes, when each exists. The failure label is not a note.
- **Issue row title:** in History and on Home, the title is a button that opens the details of the
  issue. In Queue, the title is plain text. An unread title is 500 in Ink, and a read title is 400
  in Ink Faint. On a phone each title button has a 44px tap area (`TAP`). Only the hit area
  grows; the layout stays the same.
- **Issue row mark:** on Home, an unread row shows the unread dot (see "Unread dot") in the left
  gutter. The title starts where the facts start. A read row shows no dot.
- **Issue row state:** the sign of a row (tone, icon, and word) comes from `engine/board/tones.ts`. Board cards show the sign of the card. A Started row of Queue shows the sign of its card. With no card, or with a card that has no state, it shows its entry state. The entry state is one of Starting, Works, Waits for a usage limit, Waits for your approval, or Stopped. Only the queue knows it. A Home row shows the sign of its card, except a Done row, which shows a neutral check sign. A needs row or a failed row on Home with no card shows `Waits for your step` or `Failed`. An Up next row shows its place in line, and its state is `Next: <step>`. An Up next row with no step shows no state. An Add from the board row shows a pending icon, with `Ready to add` as its title and accessible name. `engine/board/page/queue/add.tsx` holds this sign, not `engine/board/tones.ts`. It shows the state of its card, and then the step when its card has a state. The failure label is its own fact. A quota wait is neutral. A landed History row has a neutral sign.
- **Issue row step bar:** one segment for each step, with the step name in 12px under it. The bar is at most 440px wide. A started row without lane steps shows its step in the line of facts instead. The current step segment has the tone of the state, and its name is Ink.
- **Issue row acts:** the order tools of Queue (move up, move down, remove) show on hover and when focus is in the row. On a device with no hover, they always show.
  The visual act of History has three forms. When the visual is ready, it is the link `Open visual`. When there is no visual, it is the button `Make visual`, which reads `Starting visual` after a press or while the server reports `starting`. While the visual is made, it is the status line `Making visual`. Each names itself by `aria-label`. Each visual act is 28px high (44px on a phone).
- **Home acts:** a Needs you row has the buttons `Open` and `Done`, and a Done row has `Done`. Each
  button has the name `Open: <title>` or `Done: <title>`. The Done button is 28px high, and 44px on
  a phone.
- **Agent choice:** the agent choice of Add from the board wraps when it is wider than its frame. On a phone the label and the choice stack.
- **Column:** Console Grey, a hairline border, a 16px radius, and a head with a state glyph and a
  count. The head is 44px high at least in Agents and 46px in Pipeline. Below a pane width of 780px,
  a Pipeline column takes the page background, and an Agents column has no box. Below 720px a Pipeline
  column has no box either.

### Details panel

The details of a card or of a landed issue open as a modal sheet over the right side of the tabs. It is a Console Grey
region with a strong left hairline and radius 0, scrolling in its own box. The head is 48px high
(56px on a phone). It holds the agent mark of a session, the number, and the place of the row on Home when it applies. Then it holds the open control and the close control. A human session shows the words `human session` for a number.
The head of a landed issue, or of an issue with no card, holds only the number and the controls. Under
it come the Headline title, the state line, the action row, and the tabs. The state line of a card is its state
label with its note, its step when no step bar shows, and the time since. A starting card shows no time. A landed issue has `Landed on <trunk> in <sha>, <time>`, and a key with no
card has its issue state. The sheet opens with the focus on its title, and Tab moves to the first
control after it. The sheet has one primary act: the act that the board marks as main. Escape, the close
control, or a press on the dim layer closes it, and the focus returns to the opener.

- **Action row:** under the state line, the actions of the card. The action that the board marks as main is a Primary button, unless it is marked ghost. Each other action is a Secondary button. The run menu sits beside Run, also when Run is disabled. An issue of the inbox ends the row with a Quiet `Done`, or `Done, next` when a next issue exists.
- **Facts:** the Status tab lists the facts in two columns. A label is 13px in Ink Faint, in a 96px column. A value is 13px in Ink, with tabular numbers. The rows are Lane, Agent, Changes, Folder, Worktree, Why, Waits for or Blockers closed, Starts with, and a second Why. The first Why gives the epic wait. The second gives the reason for the effort. Waits for lists the open blockers, and Blockers closed lists the closed ones. A row shows only when it applies. A folder or a path has a copy button, `Copy the folder` or `Copy the path`.
- **Explained command:** a command in the details sheet, on a held card, and on the Control screen. It has a sentence that says what the command does, then a sentence that says where to run it, such as `Run it in a terminal, in the main checkout:`. The command line is in a bordered box in Geist, with a `Copy the command` icon button (44px on a phone). An optional sentence after the command says which part to replace.
- **Terminal lines:** a quiet button with a chevron shows or hides a Geist Mono block (`pre`) of the terminal lines. Its label is `Show` or `Hide`, then `the last terminal lines` or `what it asks`. The first is on a session with a screen, unless a dialog asks. The second is in the Ask block of a session card with a screen that waits on a dialog. The block starts closed. It opens in 0.2 s and closes in 0.15 s. The chevron turns 90 degrees in 0.15 s. Reduced motion stops both motions.
- **Tabs:** Status and Conversation, in the look of the Pane tabs (a Veil track, 26px tabs, 44px on a
  phone). Conversation carries the count of its comments as a neutral count chip. Only the selected tab is in
  the Tab order, and ArrowLeft and ArrowRight move between them. A card opens on Status. A key with no
  card opens on Conversation, and its Status holds one line. The open issue and its tab are in the URL
  fragment `#issue=<key>&tab=<tab>`.
- **Conversation:** a meta row, then one timeline.
  - The meta row holds the issue state (`Open` or `Closed`, the Issue state form) and the labels. The
    labels are outline chips.
  - The timeline is an ordered list, oldest first, with 16px between items and a hairline between
    them. The first item is headed `Description` (12px, 500, Ink Muted). A comment shows its author (500,
    Ink Muted) and its time (12px, Ink Faint) above its body. A label change is one line: `Added`
    or `Removed`, the label as an outline chip, and the time.
  - A first heading that equals the title, also after a `Spec: <date>` line, does not show.
  - `New` is the one Ink-filled chip of the timeline. It marks each item that the last content did not
    hold, and a hidden `role="status"` line announces the count.
  - The Markdown of a body is 13px on 1.5 in Ink, with 12px blocks of gap and no browser margin.
    Headings are 600 (17px, 14px, then 13px) with 4px more above. A list indents 18px. A quote has
    a 2px strong hairline and 18px of padding. A paragraph, an item, and a quote wrap as pretty text.
    A code block is Geist Mono, 12px, on Veil, and it scrolls on its own row. Inline code is Geist. A table has hairline cells;
    its words wrap at spaces, never inside a word, and its box scrolls when the table is still wider.
    The box is a region named from its first header cells (`Table: Tab, Shows`) with a tab stop.
  - The state text `Loading the issue…` in Ink Faint takes the place of the timeline. With no
    description, the empty text `No description` stands under `Description`. A failed read shows the amber warning `Cannot read the issue: <cause>` in Ink.

### Trend tile

The tile of Throughput. It is a card with no action: no hover change, no tooltip, no focus stop.

- **Shape:** a card with a 1px hairline, a 12px radius, and Raise. Its top block has 20px of
  padding above and below. Its sides use the Frame padding of Shared parts. The block of the bars and the foot line has 16px above
  and below, and the band has 10px above and below. The tile has the role `group`. Its name gives
  the label, the count or median, and the change. It also gives the source, except in a read state
  or with too few landings. Two tiles sit in one row from 720px; they take one column below 720px.
- **Parts, top to bottom:** the label (600, 13px, Ink Muted; it names a value, not a frame). Then the value, with its direction
  icon before it. Then one line of 13px Ink Faint, which states the change. Then a band of two
  cells, `Last 7 days` and `7 days before`, at 13px: the labels in Ink Faint and the values in Geist in Ink. Then the bars. Then the foot line (12px, Ink Faint): the sample of a median, the
  window, and the source.
- **Value:** 28px, 600, on a 36px line, Ink. It is the change itself: `3 more`, `0.5 d faster`, or
  `Same`. With no earlier median, it is the current median, such as `2.0 d`. When a value is
  missing, it shows `–`. A median shows its unit as `d` after the number.
- **Bars:** eight bars, 64px high, `aria-hidden`. The last bar is Ink, the one before it Ink Faint,
  and the others Border Strong. A bar with no value is a Border line. The screen reader hears each
  value in a list, for example `3 landed` or `no landing`.
- **Change:** an arrow icon (24px) for a larger or smaller value, and no arrow for no change. No
  signal color marks a good or a bad change; the words say `more`, `fewer`, `faster`, or `slower`. A
  median tile says `Down is good.` in its name.
- **States:** a read state (`Reading the history` or `The history read failed`) is the only line
  under the value, and its value is `–`. The line under the value is `Too few landings yet`, or `No
  landings listed` on a local project, when no change exists. After a line of change, it is a second
  line in lower case, for example `too few landings yet`. After a failed read with a good value, the
  foot line says `last read <time>`.

### Inputs / Fields

- **Search field:** a Veil field with a hairline border and an 8px radius, a 32px row of the sidebar
  (see Sidebar items) and a 44px button of the phone top bar. It opens the palette.
- **Palette:** a 640px Card Slate dialog with a 12px radius and Float. Its input row is 48px high
  with 14px text, a close button, and no visible outline; the caret is Current Blue.
  A word query shows one row for each issue. Another action adds its row for a word that only it has.
  An exact number lists `Go to #<n>` first, then each action of the card.
  A partial number shows only the `Go to` row of each issue, so Enter starts nothing there. A landed issue keeps its link row.
- **Focus:** a 2px Current Blue outline with a 2px offset on every focusable element. An inset ring is the exception: a 2px outline with a -2px offset.
  A container that clips an outward ring gets an inset ring. Examples are a palette row, a segment, a menu row, a dialog close button, and the drag handle of an agent row.

### Navigation

- **Sidebar items:** New intake and Search are 32px rows. New intake is a secondary button.
  Search is a Veil field with a 1px hairline, an 8px radius, and a key cap with `⌘K` or `Ctrl K`. A destination
  is a 34px row with a 16px icon and a 13px label in Ink Muted. It turns Ink on a Veil fill on
  hover. The current destination has a Veil Strong fill, a 1px hairline, and Ink text, and it
  carries `aria-current="page"`. Home and Board carry the badge at the right end of their rows, and
  Coordinator carries the coordinator mark there. On the rail each item is an icon above a 12px
  label. The item is 50px high. The badge or the mark sits at the top right of the icon. The focus ring of a destination sits inside its row, because the destinations can scroll.
- **Bottom bar:** below 720px only, a 70px bar fixed to the bottom edge, with a top hairline and the
  page background, and no hide on scroll. It has five items of equal width, in the order of the sidebar:
  Home, Board, Coordinator, Control, and Throughput. Each item is an 18px icon above an 11px label.
  The current area has a Veil Strong pill behind its icon and Ink text; the other items are Ink Faint.
  Home and Board carry the badge. Coordinator carries the coordinator mark (a 7px mark at the top right of its icon).
  Control carries the mark of the controls (an 8px dot at the top right of its icon).
  The bar sits below the panels and above the page, and a toast sits above it.
- **Badge:** a Beacon Orange pill with Ink On text, 18px high, 18px wide at least. It has 5px of
  side padding and a 600 12px tabular count. The badge of Home, also on the bottom bar, counts the
  issues that Home counts. It counts an issue in Needs you or Failed with a change that you did not
  handle. The badge of Board counts the issues of Needs you that Home counts. It also counts the
  cards of Needs you with no issue number, and the human sessions. It also shows on the tab Agents
  and on the bottom bar. It leaves out an issue that you handled. The coordinator dialog counts only
  in the title of the browser tab and its icon. A badge hides at 0 and has a box in each area and
  width.
- **Pane tabs:** a Veil track with a 1px hairline, a 9px radius, and 2px padding. A tab is 26px high
  (44px on a phone) with a 7px radius and 13px Ink Faint text. The selected tab is Card Slate
  with the strong hairline, Raise, and Ink text. The tab list scrolls in its own box when its tabs do not fit, and it centres the selected tab.
  A fade of 28px sits at each end while tabs lie beyond it (the utility `scroll-cue-x`). Under reduced motion, or with no support for scroll-driven animation, a thin scrollbar is the cue instead. Its
  focus ring sits inside the tab.
- **Segmented control:** a radio group for one fixed choice, as the queue agent. The track is
  Veil with a 1px hairline, a 9px radius, and 2px padding. A segment is 26px high (44px on a phone) with a 7px
  radius and 13px Ink Faint text. The checked segment is Card Slate with the strong hairline, Raise, and Ink text.
  It has `aria-checked="true"`. A disabled segment is 0.42 opacity and keeps `aria-disabled="true"`.
- **Foot of the sidebar:** the key hints, 12px Ink Faint text, below a top hairline, from 1100px.
  The controls of the board are on the Control screen. Below 720px the foot does not show, and the
  page keeps the banner of a failed read at the top of the work area.
- **Menu rows:** the run menu shows the icon of each agent in place of the run icon. In the More menu of a card, the agent that the card details name has a `Default` tag after its label. The tag is the neutral tag (see Chips), outside the label that can be cut. The run menu of the details does not list that agent. Level rows keep the run icon, and the current level the check. Each agent icon is 16px.
- **Menu:** on a phone it keeps 12px from each screen edge, wraps its labels, has rows of 44px or
  more, and shows no key hints. A coarse pointer shows no key hints at any width.
- **Theme control:** a radio group of three icon segments at the end of the row `Theme` of Control. It uses the Segmented control.
  Each segment is 36×26px (44×44px on a phone) and has a 14px icon: a half-filled circle, a sun, or a moon.
  The row shows the word of the choice (`System`, `Light`, or `Dark`) in 13px Ink Faint before the group.
- **Update control:** the secondary Button in the section `Updates` of Control, 28px high (44px on a phone).
  Its label names what a press does. At rest the label is **Check for updates**, and the row value
  holds the state **Up to date**. Each other label names the state that the press opens, or the check that runs.
  Only **Update available** and **Restart needed**, the states
  that need you, take the accent: Beacon Orange text on a 10% Beacon Tint fill (13% on hover).
  Each other state uses the secondary Button text color, Ink (`text-foreground`). In its busy state the button is dimmed and adds no spin.
- **Agent order:** the inline list of the section `Agents` of Control, with no trigger and no
  layer. A row is 40px high (48px on a phone) with an 8px radius: the 24px handle (44px on a
  phone), the rank, an 18px icon disc, the name with a 12px Ink Faint detail, and the badge. A
  row has a Veil fill on hover. An excluded row keeps full opacity: a grayscale icon, the name in
  Ink Muted, and the detail. The `First` badge is the neutral tag (see Chips), not a color.

- **Coordinator mark:** a 7px state mark on the item Coordinator of the sidebar, the rail, and the
  bottom bar. The mark changes its shape with the state: an empty Ink Faint ring for no session, a
  Current Blue ring while it starts, a Current Blue dot while it works, an Ink Muted dot at an
  ended turn, and a Beacon Orange diamond while the host shows a dialog. The unread dot (see "Unread dot") marks an ended turn that the chat did not show. After a failed read the mark drops to
  0.55 opacity.

### Coordinator panel

A conversation column that fills the area Coordinator, with no frame and no radius.

- **Head:** the screen header, 64px high (56px on a phone), with the title in Title type.
  It shows the agent name in 12px Geist in Ink Faint. An agent that the registry does not know shows its ID. With no agent, no name shows. It also shows the state with its age.
  Its acts are text-style acts (Interrupt, End session, Go) at the right. It has no Close.
  On a phone the agent name and the age hide. The state word stays, and Go is a 44px icon button.
  The state is a State label (see Chips), and `Starting` shows while the session starts. Its icon turns then.
  Its age stands beside the label in Ink Faint.
- **Lines:** the line of a failed read or an ended session sits under the head on Veil at 12.5px
  (a failed read adds a 3px Fault Red edge), and the chat dims to 0.7.
- **Chat:** Geist at 13px on 1.55, Ink, in a column of at most 72ch with at least 20px of side padding.
  Entries are 14px apart. Long words wrap. The chat has no horizontal scroll.
  `Go to the end` is a secondary button on Card Slate with Raise, centred 10px above the bottom edge.
- **Message:** the message of the maintainer is a right bubble on Veil Strong with a 14px radius,
  at most 80% wide, with its line breaks kept. The message of the coordinator has no bubble. It takes the full width.
  Its content is paragraphs, headings at 13.5px 600, lists, and quotes. Inline code is on Veil in 12px Geist, and code blocks are in Geist Mono.
- **Note:** a note of the daemon is a small centred pill on Veil, 12px Ink Faint, with its time.
- **Empty:** with no conversation, the shared Empty with an icon (see "Shared parts") stands in
  place of the chat. It does not show while the session works or a dialog is open.
- **Steps:** a run of calls is one quiet trigger in Ink Faint: a state mark, `Ran 3 steps, 1 failed
  · 5s` or `Running 2 steps`, and a chevron at the right that turns 90° when open. The time has the short
  form of an age: seconds below 60, then minutes, such as `· 1m`. The mark is a Go
  Green check, a Fault Red alert, or a Current Blue spinning mark. Its calls are triggers offset 24px.
  Each call shows a state icon, the verb (`Used`, `Failed` in Fault Red, `Running`, `Waiting`), and the tool in 500 Ink Muted. The summary is in 11.5px Geist with an ellipsis. An open call shows its
  input, then `Result:` or `Error:` and the result, as 12px Geist Mono blocks on Veil with an 8px
  radius, offset 24px and wrapped. The chevron and the spinning marks stop under reduced motion.
- **Dialog:** a 9% Beacon Tint group with a 10px radius at the end of the chat.
  It shows the target mark and `Waiting on you: <tool>` in 600 Beacon Orange mixed with 20% Ink.
  The summary is in 12px Geist. The dialog lines are a 12px Geist Mono block.
  Each key is a key cap. It is 28px high, at least 32px wide, and on Veil.
  It has the strong hairline, a 2px bottom edge, and an 8px radius. Its label is 12px Geist.
  After the dialog the group becomes a quiet line with a check or the target mark. `The coordinator works` with a spinning mark ends the chat while the session works.
- **Shell:** one raised shell at the foot, centred, at most 94ch of 12.5px Geist wide: Card Slate, the strong
  hairline, a 12px radius, and Raise. It holds the field (44px to 168px, no border, growing with
  its text), the hint (12px Ink Faint, Fault Red for an error), and Send (primary). The focus ring
  goes around the shell only while the field has the focus; an invalid field turns the border to
  55% Fault Red.
- **Phone:** below 720px the chat fills the work area between the top bar and the bottom bar and
  keeps its border and radius, each button, trigger, key, and icon button is 44px, the bubble is at most 90% wide, the summary of the dialog
  goes on its own line under `Waiting on you: <tool>`, and the keys fill four equal columns.

### Step bar (signature)

A row of 4px segments, one for each step of a lane, with the step name in 12px under each segment. The bar is
at most 440px wide. The details sheet and the rows of Queue and Home show it. A done step is an Ink Faint
segment. The current step is a segment in the tone of the state.
  When the tone is neutral, it is Ink. Its name is Ink at weight 500. A next step takes Veil Strong. The bar names the current step
as `Step n of m: <step>`.

### Epic Track

A row of 14px × 6px segments with a 3px radius and a 3px gap. It sits in the card of an epic that waits for its acceptance, above the sentence that says so. Each segment is a solid Go Green segment, because only an epic with each child closed waits. The count `<closed>/<total> closed` sits beside the track in Geist, and the track keeps its `<closed> of <total> children closed` name. The segments have no minimum width. With about 49 children or more, each segment is narrower than 14px.

### Update dialog

The update dialog is a modal dialog of the question size (see "Dialog form").
From 720px it is 400px wide and centered over the backdrop. Below 720px it is a full-width sheet at the bottom.
The person closes it, and a change of the screen away from Control closes it too. A press on the backdrop does not close it.
It says what happens and the action, with no revision list and no note.
For an offer with an exact release, it also shows `Version`, `Revision`, and `Integrity`.

- **Title:** 14px at 600, Ink, in the head with the close button. The line below is 13px Ink Muted at line height 1.5.
- **Lines of a state:** the busy line in Current Blue during a check, an update, or a restart; the
  error line in Fault Red and the recovery line in Ink Muted after a failure.
- **Actions:** in the ruled foot, at the right, with an 8px gap: the secondary button first, then the Primary button.
  Each button is 32px high (44px on a phone). Below 720px the buttons fill the foot in equal columns.

### Dialog form

The search palette, the shortcuts, and each question use one form: a Card Slate layer with Float, a 1px hairline, and a 12px radius.

- **Head:** 48px high with a 14px 600 title, a ruled lower edge, and a 26px close button (44px on a phone).
  The palette has its input in the head.
- **Body and foot:** the body scrolls. The head and the foot stay. The body of a question has 16px of padding.
  The lists of the search and the shortcuts have their own insets. The foot has a top hairline.
- **Search groups:** a group of issues has the name of its Board column, such as `Idle`. The groups `Waiting` and `Human sessions` keep their own names. The icon of an issue
  item takes the color of its card sign. A neutral sign keeps the icon Ink Faint, so that only a state color stands out. A row with no sign, such as `Go to #<n>`, has the same icon. A highlighted row of this kind has an Ink icon.
- **Widths:** 400px for a question, 480px for the shortcuts, and 640px for the search.
- **Backdrop:** black at 50% with a 2px blur.
- **Motion:** the dialog fades in, rises 8px, and scales from 0.98. It leaves the same way.
- **Phone:** below 720px a question and the shortcuts are a full-width sheet at the bottom.
  The search stays 12px from the edges.

### Switch

A 32×20px pill with a 12px thumb. Off, it has an Ink Faint border and thumb. On, it has an Ink fill and an Ink On thumb.
The name is the label of its row, and it does not change with the state. Its target is 24px (44px on a phone).
While a save runs, it is dimmed with a progress cursor.

### Settings row

A row has a 13px 400 Ink label, a value or a control at the end, and a 12px Ink Faint help line.
The help line sits under the line of the label and the control. The control does not wrap on a phone.
Each row has a top hairline across the full width of its frame, the Frame padding of Shared parts, and 10px above and below. Its height is 48px or more.

### Key cap

A key cap is at least 22px wide and 20px high, with a 6px radius, a Veil fill, and the strong hairline.
The bottom edge is 2px. Its text is 12px Geist at 500, Ink. In a menu row, a key cap
is at least 20px wide and has Ink Muted text.
The key caps of the Coordinator dialog keep their own form.

### Toast

A Card Slate layer with Float, a 12px radius, and Body type, fixed 48px above the bottom center. It
rises in over 0.24s. It names the failed press above the server line. A toast with an action holds a secondary button after its text, such as `Undo`, 44px high on a phone.
It hides after 10 seconds, and the hide waits while the pointer or the focus is on the toast. The announcement of a toast with an
action holds only the visible text of the toast and ends with `Actions available.`

### Shared parts

- **Title:** no screen shows the `Intent: ` prefix, because each issue of the workflow has it. One function cuts it.
- **Words:** the product name is Herdr on each screen. Each status value starts with a capital, except the state words of the strip of human sessions. The strip words stay in small letters, because they follow the session name in one line of text.
- **Section label:** a heading (`h2`, `h3`, or `h4`) in Small type at 600, in Ink Muted and in sentence case. Its count follows the name. The group headings of the search and of the shortcuts use this form.
- **Empty:** one 13px Ink Faint line with no box. Its title is Ink Muted at 500, and an optional
  second line stays Ink Faint. A `clear` icon in Go Green stands before the title when Needs you is
  clear.
- **Empty text:** each empty line of the board uses this form. Its first line has no final period. On Home, the lines are `No issue needs you`, `No run failed`, `Nothing waits for you`, and `Nothing finished since you looked`. The side panels show `No agent runs` and `Too few samples yet for the last 24 hours`. The search shows `No card or command matches`. A Queue or History filter with no match shows `No issue matches the filter`.
- **Empty with an icon:** a centred block with a 40px tile that holds the icon. The tile stands 14px
  above the title. The title is 14px at 600 in Ink, and the text is 13px in Ink Faint. An optional
  action sits 18px below the text.
- **Frame padding:** a frame pads its sides by 16px from 720px, and by 12px on a phone. Its parts keep the same sides.
- **Frame heading:** the heading of each frame on Home, Queue, and Control is 14px at 600 in Ink. So is the stage `Not in a step` of Pipeline on a phone. The one exception is the 13px label of a Throughput tile, which names a value, not a frame.
- **Fold chevron:** the chevron of each fold points right when closed and down when open. A chevron that always points down is no fold: it opens a menu or scrolls to content below.
- **Time of an end:** a landing shows its date and time, such as `Dec 27 18:32`, on Home, in History, and in the details. An ended step in the done rows of Home has the same form.
- **Key hint:** the word beside a key cap starts with a capital, in the foot of the sidebar and in the foot of Search.
- **Cut list of cards:** a list of cards on Agents or Pipeline can scroll in its own box. Such a list fades its last 40px while cards are hidden below (the utility `scroll-cue-y`). At the end of the list, and in a list that fits, no fade shows. A focused card stops above the fade. Under reduced motion, or with no support for scroll-driven animation, the thin scrollbar is the cue instead, as in the pane tabs.
- **State label and count:** see Chips.

## Do's and Don'ts

### Do:

- **Do** keep every surface neutral grey and reserve color for state and the selected agent icons,
  per the One Meaning Rule.
- **Do** tint a state onto a surface with `color-mix` (6–13% fill, 22–55% border).
- **Do** set all interface text in Geist, including numbers, paths, and commands. Set only a preformatted block in Geist Mono.
- **Do** define every new color for both themes: the dark base and the light variant.
- **Do** use the existing ease `cubic-bezier(0.2, 0.8, 0.2, 1)` for entrances and 0.15s for color
  and border transitions.
- **Do** stop all animation and transition under `prefers-reduced-motion: reduce`.
- **Do** check every change at 1440×900 in Chromium. The phone checks are deferred (`AGENTS.md`, "The board").

### Don't:

- **Don't** add decorative gradients, charts, illustrations, or hero graphics. The board is not a
  marketing dashboard. The exceptions are the bars of the trend tile of Throughput and the curve of
  `Waited for you, last 24 hours`. The bars of the trend tile have no axes and no gradient. The
  curve has a dashed line at the last look and a 5% Ink area fill, with no gridlines and no dots.
- **Don't** fill a button or a card with a solid signal color.
- **Don't** add a shadow other than Raise and Float.
- **Don't** load a font, an icon, or a script from the network.
- **Don't** show a repository product's brand, logo, or colors; only the folder name identifies
  the repository. The selected agent icons identify hosts, not the repository product.
- **Don't** use a colored glow for focus or selection; use a ring.
