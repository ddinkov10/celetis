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
  card-veil: "color-mix(in srgb, #ffffff 8.5%, #19191d)"
  veil: "rgba(255, 255, 255, 0.05)"
  veil-strong: "rgba(255, 255, 255, 0.085)"
  hairline: "rgba(255, 255, 255, 0.07)"
  hairline-strong: "rgba(255, 255, 255, 0.13)"
  ink: "#ededf0"
  ink-muted: "#a6a6af"
  ink-faint: "#8d8d97"
  ink-on: "#111114"
  selection: "rgba(94, 162, 255, 0.3)"
  step-define: "#9887ef"
  step-define-on: "#0b0b0b"
  step-plan: "#1fb3ad"
  step-plan-on: "#0b0b0b"
  step-build: "#c93d85"
  step-build-on: "#ffffff"
  step-verify: "#a89200"
  step-verify-on: "#0b0b0b"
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
  card-veil-light: "color-mix(in srgb, #000000 7%, #ffffff)"
  veil-light: "rgba(0, 0, 0, 0.04)"
  veil-strong-light: "rgba(0, 0, 0, 0.07)"
  hairline-light: "rgba(0, 0, 0, 0.08)"
  hairline-strong-light: "rgba(0, 0, 0, 0.15)"
  ink-light: "#17171a"
  ink-muted-light: "#53535c"
  ink-faint-light: "#62626b"
  ink-on-light: "#ffffff"
  selection-light: "rgba(29, 100, 224, 0.16)"
  step-define-light: "#6a4ce2"
  step-define-on-light: "#ffffff"
  step-plan-light: "#12b0b0"
  step-plan-on-light: "#0b0b0b"
  step-build-light: "#a8246f"
  step-build-on-light: "#ffffff"
  step-verify-light: "#a38a00"
  step-verify-on-light: "#0b0b0b"
typography:
  headline:
    fontFamily: "Geist, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "-0.012em"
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
    lineHeight: "16px"
  mono:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.55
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
gradients, no charts, no hero graphics. The exceptions are the bars of the trend tile of Throughput,
the curve of `Waited for you, last 24 hours`, and the timelines of Throughput and of the issue
details. The bars of the trend tile have no axes and no gradient. The curve has a 5% Ink area fill,
with no gridlines and no dots. A dashed line in the strong hairline marks the last look. The board
shows nothing of one product. Only the folder name of the checkout appears in the sidebar (and the
phone top bar), so the same look fits any repository.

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
  A hover card fades in over 0.15s and out over 0.1s. Only its opacity moves.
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
  It marks the dot and the words of a human session with an open dialog or an unseen ended turn. It also marks the
  orange dot of the tab icon. It marks the state label of the Coordinator with an open dialog, and the mark of a waiting tool call. `beacon-tint` is the lighter partner. It tints the ask block of the sheet, and a dialog item of a human session. It tints the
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
- **Caution Amber** (`caution-amber`): a dirty worktree, requested changes, a failed read, and a
  failed Herdr check. It also marks a board server that does not answer, and each other warning in
  the `WARNING` form. Light theme: `caution-amber-light`.

### Neutral

- **Tower Night** (`tower-night`): the page background. Light theme: **Tower Day** (`tower-day`).
- **Console Grey** (`console-grey`): columns and the details panel.
- **Card Slate** (`card-slate`): cards, the search palette, menus, the sections of Control, toasts,
  and the active view tab.
  `card-slate-hover` is its hover step.
- **Veil** (`veil`, `veil-strong`): translucent fills for secondary buttons, tags, the search field, and
  hover states.
- **Hairline** (`hairline`, `hairline-strong`): 1px borders. The strong step is for hover, the
  details panel, scrollbars, and each part whose rule names it.
- **Ink** (`ink`): titles, the brand in the full sidebar, and the primary button fill. **Ink Muted** (`ink-muted`) is the
  body text color. **Ink Faint** (`ink-faint`) is for metadata, labels, and idle icons. **Ink On**
  (`ink-on`) is text on an Ink fill.

### Named Rules

**The One Meaning Rule.** Each signal color has one meaning: orange needs you, blue works, green is
ready or passed, red failed. Amber is a warning: a dirty tree, requested changes, a failed read or
Herdr check, a board server that does not answer, or another warning. Never use a signal color for
decoration or emphasis. One exception is the four step colors (`--step-define`, `--step-plan`,
`--step-build`, `--step-verify`, each with its `-on` token). They name the step of a run. Only the
timelines use them. The blue now line and the blue now chip of the chart are an exception: there blue means now, not work. The selected Codex and Claude Code icons are the only vendor-color
exception: retain their original colors and proportions at 18×18 px in both themes. In a menu row, they are 16px. Codex keeps its
white background; Claude Code keeps its transparency. Add no tile background, border, or shadow. The
one exception is the agent order, where each 12px icon sits on an 18px disc. The icons identify the agent
only; state indicators and card treatments keep their existing meanings.

**The Ink Action Rule.** The primary button is filled with Ink, not with a signal color. A filled
button means "the main action of this card", not a state.

**The Tint Not Fill Rule.** A state reaches a surface only as a `color-mix` tint (6–13% for
backgrounds, 22–55% for borders) over the neutral layer. Never fill a card or chip with a solid
signal color. Two chips are the exceptions: the now chip of the chart, in the blue of works, and the orange Badge of Navigation. A solid dot or bar is no chip, so this rule does not reach it.

## Typography

**Body Font:** Geist (with Segoe UI, system-ui, sans-serif)
**Mono Font:** Geist Mono (with ui-monospace, SFMono-Regular, Menlo, monospace), for a preformatted block (`pre`) only.

**Character:** Geist is a neutral, engineered sans that stays legible at 12–14px. It sets all
interface text: words, numbers, paths, step names, key caps, inline code, and commands. Numbers in a
column use tabular digits.

The sizes are set in `rem` on a 16px base, so the text follows the default font size of the browser.
The `px` values in this section are the sizes at that default.

### Hierarchy

- **Headline** (600, 17px, 1.5, -0.012em): the title in the details panel. The 28px value of a
  Throughput tile is larger. Otherwise it is the largest text in normal use. The h2 of Queue and of
  History has the size, weight, and letter spacing of Headline.
- **Title** (600, 14px, 1.43, -0.012em): card titles, clamped to two lines. The brand name uses the
  same size and weight at line height 1. On the rail, it takes the form of a rail label: 12px, 500, and Ink Muted.
- **Body** (400, 13px, 1.5): the base text of the page, toasts, and act lines.
- **Label** (500, 13px, 1): buttons, the pane tabs, and the search field.
- **Small** (600, 12px, on a 16px line): section labels in sentence case, such as `Waiting`. The state label and the chips use 500. A chip has line height 1. The state label is not a chip, and it keeps the 16px line.
- **Queue headings:** each h3 of Queue (Started, Up next, and Add from the board) takes the Frame heading form of "Shared needs". It does not take the Section label form.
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
  The body scrolls. Its inset is 20px at the top and bottom and 16px at the sides, or 12px on a phone.
  Its content is at most 1280px wide, or 720px on Control.
  A banner of a failed read or a dirty tree sits at the top of the work area.
  "Shared needs" gives the form of a failed read and of a read that runs.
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
- **Control screen:** the header holds the title `Control`. The body scrolls, with 20px of inset above and below and the Frame padding sides of "Shared needs".
  It holds one centred column, at most 720px wide. It has five sections in this order: `Agents`,
  `Automation`, `Updates`, `Notifications, keys, and theme`, and `Board status`. A section is a
  Card Slate card with a 1px hairline, a 12px radius, and Raise. The section itself has no padding.
  Its head has 14px at the top, the Frame padding sides, and 10px at the bottom. It holds the frame heading of "Shared needs".
  A 12px Ink Faint description sits 2px below the heading. A settings row (see "Settings row") has its label and its control on one line.
  The section `Notifications, keys, and theme` holds `Notifications`, `Single-key shortcuts`, `All shortcuts`, and `Theme`.
  `Notifications` and `Single-key shortcuts` are switches (see "Switch"). The row `All shortcuts` is a button with a `?` key cap and a chevron.
  With no hover, `Single-key shortcuts` and `All shortcuts` do not show. The status rows of `Board status` are the tracker read, `Herdr`, and the daemon.
  Each status row is full width, at least 48px high, with a dot and words and no ellipsis. Refresh is in the tracker row.
  The section `Agents` shows the agent order as an inline list (see "Agent order").
- **Home:** a screen with a header and a scrolling body. The body has 20px of inset above and below,
  and the Frame padding sides of "Shared needs". The header holds the title `Home`
  and the tabs All, Running, Needs you, Failed, and Done (each with the Count chip). The frame `Needs
  you` is on the tabs All, Needs you, and Failed. It comes first at every width, with the heading
  `Needs you` (`Failed` on that tab). Its header holds `You looked at <time>` when a last look
  exists, and the button `Got it`. If no row waits for you, the frame shows `Nothing waits for you`,
  with the line `No agent runs` when no agent works. Otherwise the line is `<n> agents work. A
  session shows here when it needs you.`. On the tab Failed, the frame shows `No
  run failed` when other rows wait for you. On the tab Needs you, it shows `No issue needs you` in
  the same case. A tab shows its count only when the board read its data. Needs you and Failed need the
  tracker and the terminals. Done needs the history, Running needs the terminals, and All needs all of
  them. An empty frame then reads `Not read yet`: Needs you without the tracker or the terminals, Done
  without the history, and Agents without the terminals. The rows
  of Needs you and of Done are the shared `IssueRow` of Board, in the shared
  `FRAME` (see "Issue row"). An unread row has the unread dot (see "Unread dot"). A Needs you row uses the
  large size and has the buttons `Show the details` and `Done`. A Done row uses the compact size and has the
  button `Done`. An unread title is 500 in Ink, and a read title is 400 in Ink Faint. No row is
  dimmed, and no text of a row is below 12px. On All, from 1100px, a side column of 336px beside
  Needs you holds the panels `Agents`, `Waited for you, last 24 hours`, and `Engine`. On Running,
  `Agents` takes the full width. Below 1100px, the frames stack in this order: Needs you, the side
  column, then Done. The side column is one frame. Its panels are divided by a hairline. Each panel
  has 16px of block padding and the Frame padding sides. Each heading takes the Frame heading form. In the
  `Agents` panel, a title of an issue that waits for a slot is Ink Muted, so the running sessions
  read first. The curve of `Waited for you, last 24 hours` has its start time at the left end and
  `Now` at the right end. It has a dashed line at the last look when a look exists, and no gridlines and no dots. It is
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
  link or from any other area close to Board. The exception is Throughput: its details return to
  Throughput, with the focus on the row when the chart shows it.
- **Placeholder screens:** none. Throughput shows the header `Throughput` and the two delivery tiles
  of "Trend tile", in one column, or in two from 720px. The chart `What ran when` is below them, 16px
  apart.
- **Rhythm:** gaps of 2, 4, 6, 8, 10, 12, 14, 16, and 24px. The epic track takes its own 3px gap (see "Epic Track"). Cards stack with an 8px gap. The parts
  inside a card have a 6px gap.

Responsive steps:

- From 1100px the sidebar shows; from 720px to 1099px the rail shows; below 720px the top bar and
  the bottom bar show.
- Below 720px Board always shows its tabs, and the details sheet covers the Board area. The
  details and the Coordinator keep the top bar and the bottom bar in view, and
  the work area keeps the bar height as bottom padding, so a focused control is never fully under
  the bar. On a phone, the page root and the scroll boxes keep 78px of bottom scroll padding. That is the bar and 8px. The scroll boxes are the Board tabs, the Details sheet, Queue, History, and the Coordinator log. The screen body keeps 96px at each width (`scroll-pb-24`).
- Touch targets grow to 44px below 720px; each pointer target is at least 24px from 720px, except a link inside a sentence.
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
  layers above the page. Those are the search palette, toasts, menus, popovers, hover cards, and dialogs,
  the update dialog too. The details sheet over the tabs of Board, the drag preview of the agent
  order, and the focused skip link also have it.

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
Controls use 8px, tags 6px, and small marks 5px. A 26px icon button, a menu row, and a row of the domain filter use 7px. The pane tab track uses 9px around 7px tabs. A checkbox keeps the shape that the browser draws.
Dots are full circles. Borders are 1px hairlines, with two exceptions of 2px. They are a key cap bottom edge and a quote rule.

**The Nesting Rule.** A child radius is never larger than its parent radius. A 7px tab sits in a 9px
track; a 12px card sits in a 16px column.

## Components

### Buttons

Compact, quiet, and exact. A button reads as a tool, not as an invitation.

- **Levels:** four, Primary, Secondary, Quiet, and Icon.
- **Shape:** gently rounded (8px), 28px high, 0 11px padding, Label type, 13px icon. A chevron that goes to another place or folds is 14px (see "Shared needs").
- **Primary:** an Ink fill with Ink On text. It is the main act of a card in Needs you, also in
  Pipeline. An act marked ghost stays secondary, for example Go on a failed card while a retry waits. Each other card has a secondary main button. A card
  has at most one primary button. Hover lowers the opacity to 0.88.
- **Secondary:** a Veil fill, a hairline border, and Ink text. Hover moves to Veil Strong and the strong
  hairline. New intake is a secondary button.
  The sidebar, the top bar, and the bottom bar have no Ink-filled button.
- **Quiet:** no fill and no border, with Ink Muted text. Hover adds Veil Strong and Ink.
- **Icon:** a 26px square with a 7px radius, transparent, Ink Faint; hover adds Veil Strong and Ink.
- **Busy act:** a failed card shows the busy word of its waiting act, such as `Setting aside`, in its status line.
- **States:** press scales to 0.97 in 0.1s. A button that opens a menu takes no scale: the menu takes the
  focus on the press, and the open menu is the sign. Busy shows a spinning icon and 0.7 opacity. "Shared needs"
  gives the disabled form.
- **Domain filter:** a button `Domain` at the right end of the head of Board, with its checkbox list in a
  popover. On a phone it is a 44px icon button, and it has a Veil Strong fill and Ink while a filter is on. From 720px the label keeps its place, and while a filter is on it turns Ink Faint and shows the domain names. The text button `Clear` sits beside it while a filter is on. The hidden count is a 32px Beacon
  Orange button with a 40% border and an 8% tint. Hover raises the tint to 13% and the border to 55%. On the rail, the domain names are at most 16 characters wide, and the tab row scrolls when the head is full.

### Chips

- **Neutral tag:** `First` and `Default` use one tag: a 6px corner, 12px text at 500, Ink Muted on Veil Strong.
- **Tag:** a 22px chip with a Veil fill for PR, checks, and review state. Check and review tags take
  an 8% tint and a 28–30% border of their state color. The text of a failed check mixes its state color with 30% Ink, at 4.5:1 in both themes.
- **State label:** the state icon and the state word, in the state color, with no Badge and no tint. It holds one line, and an ellipsis cuts the word; its full text is in `title`. With a note, such as `waits for your Run`, the state wraps instead. The details sheet wraps the whole state text. Set-aside, stopping, and the quota and slot waits use the neutral tone. The head of the Coordinator, the state beside the Queue title, and `Making visual` use this form too.
- **Issue state:** `Open` or `Closed` in the same neutral form, with an icon.
- **Count:** a neutral chip with the number. It follows the name of a column, group, fold, or Queue heading. It also shows in an epic row, on the Conversation and Queue tabs, and on the tabs of Home. It also shows after each name in the domain filter, where a screen reader hears `issue` or `issues` too. A screen reader hears `issue` or `issues` after the number of a column, a stage, a group, a fold, or an epic row. A Queue heading, the tab Queue, and the tabs of Home follow the same rule. The tab Queue and the tabs of Home show 0, and show no count before the first board answer. A tab of Home also shows no count when the board did not read its data (see "Home"). The tab Queue also shows no count when the board cannot read the queue and has no record of it. The Queue headings `Started` and `Up next` then show no count too. The heading `Add from the board` shows no count before the board read the tracker. The count of the Conversation tab counts comments and says no word. Navigation and the Agents tab use the orange Badge (see Navigation).

### Cards / Containers

- **Corner Style:** 12px.
- **Background:** Card Slate. An issue card takes Card Slate Hover on hover.
- **Shadow Strategy:** Raise (see Elevation & Depth).
- **Border:** a 1px hairline. An issue card takes the strong hairline on hover. A selected card keeps its Ink Faint ring on hover.
- **Internal Padding:** 12px 14px on an issue card, with a 6px gap between rows. A trend tile pads
  its top block by 20px. Its sides use the Frame padding of "Shared needs" (see "Trend tile").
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
  or radius of its own. Its summary is 36px high at least (44px on a phone), with an 8px radius. It holds the
  fold chevron, the section label `Waiting`, and the count. Hover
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
  55% Beacon Orange border and its tint. Its dot and its state words are Beacon Orange too. The state words stay lowercase, because they stand in small text after the session name, not in a Badge. An item with no dialog takes Card Slate Hover on hover.
- **Epic group row:** a full-width button of one line, 40px high at least (44px on a phone). It has a
  Veil fill, a 1px hairline, and a 12px radius. Hover moves to Veil Strong and the strong hairline. It
  holds the fold chevron, the title with an ellipsis, the number in Geist, and
  the count. The number hides in a row narrower than 260px. A closed row with unread children shows
  the unread dot. Open children are indented 16px, with no left line. It uses no signal color.
- **Issue row:** the row of Queue and of History (`engine/board/page/board/row.tsx`), and of Home
  (`engine/board/page/inbox/issues.tsx`). It has a lead place at the left, the title, a line of
  facts, and the acts at the right. On a phone, the acts go below the text. Its sizes are `large`
  (title 14px, 18px above and below) and `compact` (title 13px, 9px above and below, 12px on a
  phone). Started rows are `large`, and the other rows are `compact`. On Home, the Needs you rows
  are `large`, and the Done rows are `compact`. The line of facts is a Fact line of "Shared needs", and its
  state word takes the tone color at 500. A neutral state is in Ink Muted at 500. The order of the
  line is the state word, the step, the issue number in 12px Geist, and the other facts. Such facts
  include the failure label, the agent of a started row, and the commit and time of a History row.
  A needs row or a failed row on Home with a card counts its age from the start of the state. The agent shows its full name, in Geist. A row of Queue shows no age. Queue gives the order of the runs, and the wait time of an issue does not change that order. The step of a Started row is the step of its run, else the step of its card. Each row after the first has a
  1px hairline above it. The hover fill is Veil. A row that its list did not hold rises in (see Key
  Characteristics).
- **Issue row frame:** the rows of a Queue or History list stand in one frame: Card Slate, a 1px hairline, a 12px radius, and Raise. The frame clips its rows to the radius. Each heading of Queue (Started, Up next, and Add from the board) is inside its frame, in the Frame heading form of "Shared needs". Its head is a Frame head of the same section.
- **Issue row notes:** each note is a 13px line of text in Ink Muted, below the line of facts. A long note wraps. A started row shows its item error and its act text as notes, when each exists. The failure label is not a note.
- **Issue row title:** "Shared needs" gives what a press on the title does. An unread title is 500 in Ink, and a read title is 400
  in Ink Faint. On a phone each title button has a 44px tap area (`TAP`). Only the hit area
  grows; the layout stays the same.
- **Issue row mark:** on Home, an unread row shows the unread dot (see "Unread dot") in the left
  gutter. The title starts where the facts start. A read row shows no dot.
- **Issue row state:** the sign of a row (tone, icon, and word) comes from `engine/board/tones.ts`. Board cards show the sign of the card. A Started row of Queue shows the sign of its card. With no card, or with a card that has no state, it shows its entry state. The entry state is one of Starting, Works, Waits for a usage limit, Waits for your approval, or Stopped. Only the queue knows it. A Home row shows the sign of its card, except a Done row. A Done row shows a neutral check sign, with `Landed` for a landing or `<Step> ended` for an ended step. A needs row or a failed row on Home with no card shows `Waits for your step` or `Failed`. An Up next row shows its place in line, and its state is `Next: <step>`. An Up next row with no step shows no state. An Add from the board row shows a pending icon, with `Ready to add` as its title and accessible name. `engine/board/page/queue/add.tsx` holds this sign, not `engine/board/tones.ts`. It shows the state of its card, and then the step when its card has a state. The failure label is its own fact. A quota wait is neutral. A landed History row shows `Landed` with a neutral sign.
- **Issue row step bar:** one segment for each step, with the step name in 12px under it. The bar is at most 440px wide. A started row without lane steps shows its step in the line of facts instead. The current step segment has the tone of the state, and its name is Ink.
- **Issue row acts:** the order tools of Queue (move up, move down, remove) show on hover and when focus is in the row. On a device with no hover, they always show.
  The visual act of History has three forms. When the visual is ready, it is the link `Open visual`. When there is no visual, it is the button `Make visual`, which reads `Starting visual` after a press or while the server reports `starting`. While the visual is made, it is the status line `Making visual`. Each names itself by `aria-label`. Each visual act is 28px high (44px on a phone).
- **Home acts:** a Needs you row has the buttons `Show the details` and `Done`, and a Done row has `Done`. Each
  button has the name `Show the details: <title>` or `Done: <title>`. The Done button is 28px high, and 44px on
  a phone.
- **Agent choice:** the agent choice of Add from the board wraps when it is wider than its frame. On a phone the label and the choice stack.
- **Column:** Console Grey, a hairline border, a 16px radius, and a head. The head of an Agents column has a state glyph and a
  count, and the head of a Pipeline stage has a count. A Pipeline head is 46px high at least. From a pane width of 780px, an Agents head is 44px high at least. Below a pane width of 780px,
  a Pipeline column takes the page background, and an Agents column has no box. Below 720px a Pipeline
  column has no box either.

### Details panel

The details of a card or of a landed issue open as a modal sheet over the right side of the tabs. It is a Console Grey
region with a strong left hairline and radius 0, scrolling in its own box. The head is 48px high
(56px on a phone). It holds the agent mark of a session, the number, and the place of the row on Home when it applies. Then it holds the open control and the close control. A human session shows the words `human session` for a number.
The head of a landed issue, or of an issue with no card, holds only the number and the controls. Under
it come the Headline title, the state line, the action row, and the tabs. The state line of a card is its state
label with its note, its step when no step bar shows, and the time since. A starting card shows no time. A landed issue has `Landed on <trunk> in <commit>, <time>`, and a key with no
card has its issue state. The sheet opens with the focus on its title, and Tab moves to the first
control after it. The sheet has one primary act: the act that the board marks as main. Escape, the close
control, or a press on the dim layer closes it, and the focus returns to the opener.

- **Action row:** under the state line, the actions of the card. The action that the board marks as main is a Primary button, unless it is marked ghost. Each other action is a Secondary button. The run menu sits beside Run, also when Run is disabled. An issue of the inbox ends the row with a Quiet `Done`, or `Done, next` when a next issue exists.
- **Facts:** the Status tab lists the facts in two columns. A label is 13px in Ink Faint, in a 96px column. A value is 13px in Ink, with tabular numbers. The rows are Lane, Agent, Changes, Folder, Worktree, Why, Waits for or Blockers closed, Starts with, and a second Why. The first Why gives the epic wait. The second gives the reason for the effort. Waits for lists the open blockers, and Blockers closed lists the closed ones. A row shows only when it applies. A folder or a path has a copy button, `Copy the folder` or `Copy the path`.
- **Explained command:** a command in the details sheet, on a held card, and on the Control screen. It has a sentence that says what the command does, then a sentence that says where to run it, such as `Run it in a terminal, in the main checkout:`. The command line is in a bordered box in Geist, with a `Copy the command` icon button (44px on a phone). An optional sentence after the command says which part to replace.
- **Terminal lines:** a quiet button with the fold chevron shows or hides a Geist Mono block (`pre`) of the terminal lines. Its label is `Show` or `Hide`, then `the last terminal lines` or `what it asks`. The first is on a session with a screen, unless a dialog asks. The second is in the Ask block of a session card with a screen that waits on a dialog. The block starts closed. It opens in 0.2 s and closes in 0.15 s. Reduced motion stops the motion.
- **Tabs:** Status, Timeline, and Conversation, in the look of the Pane tabs (a Veil track, 26px tabs, 44px on a
  phone). Conversation carries the count of its comments as a neutral count chip. Only the selected tab is in
  the Tab order. The arrow keys take the form of "Shared needs". A card opens on Status. A key with no
  card opens on Conversation, and its Status holds one line. That line, and the Status line of a
  landed issue, are Ink Muted. The open issue and its tab are in the URL
  fragment `#issue=<key>&tab=<tab>`.
- **Timeline:** three totals (`Cost`, `Agent work`, `Waited for you`) come first, in a frame of their own.
  The value of `Waited for you` is `none` when each ended step has its waits recorded and no step waited.
  It ends with `in part` when an ended step has no recorded waits. It is `–` when no step has them.
  Then come one card of steps on one time axis and the key of the colors.
  A note says that the cost is the list-price
  estimate. A row shows its step, its time, its cost, and its bar. A running step shows `runs now`
  for the cost. A step with no recorded end shows `end not recorded` for the time and `–` for the cost.
  A press opens the row. It shows model and effort, start and end, tokens, and waiting time. It also
  shows one line for each child agent. The longest step is open at the start. It carries the mark
  `Longest` when more than one step shows. A dashed hatch marks a wait for you, and a red outline
  marks a failed step. The gap of a failed bar follows the entry Failure of [What ran when](#what-ran-when). An open issue and a closed issue show the tab.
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
    A code block is Geist Mono, 12px, on Veil, and it scrolls on its own row. Inline code and tables
    take the form of "Shared needs".
  - The read that runs, `Reading the issue`, takes the place of the timeline. With no
    description, the empty text `No description` stands under `Description`. "Shared needs" gives the form of a failed read.

### Trend tile

The tile of Throughput. It is a card with no action: no hover change, no tooltip, no focus stop.

- **Shape:** a card with a 1px hairline, a 12px radius, and Raise. Its top block has 20px of
  padding above and below. Its sides use the Frame padding of "Shared needs". The block of the bars and the foot line has 16px above
  and below, and the band has 10px above and below. The tile has the role `group`. Its name gives
  the label, the count or median, and the change. It also gives the source, except in a read state
  or with too few landings. Two tiles sit in one row from 720px; they take one column below 720px.
- **Parts, top to bottom:** the label (600, 13px, Ink Muted; it names a value, not a frame). Then the value, with its direction
  icon before it. Then one line of 13px Ink Faint, which states the change. Then a band of two
  cells, `Last 7 days` and `7 days before`, each a Label and value of "Shared needs". Then the bars. Then the foot line (12px, Ink Faint): the sample of a median, the
  window, and the source. With no read, the foot line and the name have no sample.
- **Value:** 28px, 600, on a 36px line, Ink. It is the change itself: `3 more`, `0.5 d faster`, or
  `Same`. With no earlier median, it is the current median, such as `2.0 d`. When a value is
  missing, it shows `–`. A median shows its unit as `d` after the number.
- **Bars:** eight bars, 64px high, `aria-hidden`. The last bar is Ink, the one before it Ink Faint,
  and the others Border Strong. A bar with no value is a Border line. The screen reader hears each
  value in a list, for example `3 landed` or `no landing`.
- **Change:** an arrow icon (24px) for a larger or smaller value, and no arrow for no change. No
  signal color marks a good or a bad change; the words say `more`, `fewer`, `faster`, or `slower`. A
  median tile says `Down is good.` in its name.
- **States:** `Reading the history` is the only line under the value, and its value is `–`. After a failed
  read with no good value, no line stands under the value. One amber warning above the tiles names the failed read. The line under the value is `Too few landings yet`, or `No
  landings listed` on a local project, when no change exists. After a line of change, it is a second
  line in lower case, for example `too few landings yet`. A line of change under `–` starts with a capital. After a failed read with a good value, the
  foot line says `last read <time>`.

### What ran when

The chart of Throughput. It shows each step that ran in the hours in view, with one row for each issue.

- **Head:** the heading `What ran when`, then one line with the range, the count of issues, and the summed cost.
- **Segments:** the control `Hours in view` sets 3h, 6h, or 12h. `Earlier`, `Later`, and `Now` move the range.
- **Axis:** the row above the rows has the labels `Issue` and `Cost in view`, the clock times, and a blue chip `now`. It sticks to the top while the rows scroll.
- **Axis lines:** thin lines in the border color mark the ticks of the axis. A tick that is not on a full hour is at 50% opacity. A 2px blue line marks the now time through the rows.
- **Rows:** each row has one button with the issue number, the title, and the facts for a screen reader. A press on the title or on a bar opens the issue on its Timeline tab.
- **Bars:** a bar takes the color of its step. It shows its name and span when they fit, else its name, else no text. A wait is a dashed hatch. Its text `waited` shows when it fits.
- **Unknown end:** a step with no recorded end is a 2px bar in the muted text color, with no text.
- **Failure:** a failed wait has a red outline. A failed work bar has a red outline with a 1px gap in the panel color between the outline and its color.
- **Cost:** the cost of each row is the cost in view, with the notes `in part`, `runs now`, or `so far` when they apply.
- **Key:** the key under the rows names each step color and `Waited for you`. It adds `Assist, epic acceptance`, `Failed`, and `End not recorded` only when a step has that mark.
- **Strip:** above the rows, the strip shows the last 7 days as one column for each hour. A column has the colors of its steps, and a 1px line of the panel color on its right side. That line is part of the mark.
- **Strip view:** the strip frames the hours in view. A cover in the panel color dims the hours outside the frame. The cover has 65% opacity in light and 40% in dark.
- **Strip control:** a native range input with the label `Hours in view, over the last 7 days` moves the view. Its box has a 6px focus offset.
- **Empty:** with no step in view, the chart shows its empty sentence in place of the rows, as the table of "Shared needs" gives it.
- **Hover card:** a hover on a bar opens a hover card after 200 ms, and it closes after 200 ms too. It shows the step name and cost, the times and span of work, the end state, the wait, the model, and the failure. Its edge is the ring of Float.

### Inputs / Fields

- **Search field:** a Veil field with a hairline border and an 8px radius, and a 14px search icon. It is a 32px row of the sidebar
  (see Sidebar items) and a 44px button of the phone top bar. It opens the palette.
- **Palette:** a 640px Card Slate dialog with a 12px radius and Float. Its input row is 48px high
  with 14px text, a close button, and no visible outline; the caret is Current Blue.
  A word query shows one row for each issue. Another action adds its row for a word that only it has.
  An exact number lists `Go to #<n>` first, then each action of the card.
  A partial number shows only the `Go to` row of each issue, so Enter starts nothing there. A landed issue keeps its link row.
- **Focus:** a 2px Current Blue outline with a 2px offset on every focusable element. An inset ring is the exception: a 2px outline with a -2px offset. The box of the strip of the chart has a 6px offset.
  The work area and an open popup can take the focus and show no ring, because a ring round a whole area marks no target.
  A container that clips an outward ring gets an inset ring. Examples are a palette row, a segment, a menu row, a dialog close button, and the drag handle of an agent row.

### Navigation

- **Sidebar items:** New intake and Search are 32px rows with the 10px left padding of a destination,
  so their icons start in one column. New intake is a secondary button.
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
  cards of Needs you with no issue number, and the human sessions that wait for you. It also shows on the tab Agents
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
  It has `aria-checked="true"`.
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
  layer. A row takes the form of "Settings row": 48px or more, with a full-width hairline and no
  radius. It holds the 24px handle (44px on a
  phone), the rank, and an 18px disc with a 12px icon. It also holds the name with a 12px Ink Faint detail, and the badge. A
  row has a Veil fill on hover. A dragged copy of a row has an 8px radius, and the drop line is Ink. An 8px Ink ring is at the left end of the drop line. An excluded row keeps full opacity: a grayscale icon, the name in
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
- **Lines:** the line of an ended session sits under the head on Veil at 12.5px, with no edge. The line of a
  failed read is the amber warning, with the side inset of the head. In the chat of an ended session, the Ink
  text turns Ink Muted. The old chat does the same while a new session starts. Each other color stays.
  After a failed read, the chat stays Ink at full opacity, because the notice says that it is the last good read.
- **Chat:** Geist at 13px on 1.55, Ink, in a column of at most 72ch with at least 20px of side padding.
  Entries are 14px apart. A table does not break inside a word, and its box scrolls sideways when the table is wider. Outside a table, long words wrap. The chat has no horizontal scroll.
  `Go to the end` is a secondary button on Card Slate with Raise, centred 10px above the bottom edge.
- **Message:** the message of the maintainer is a right bubble on Veil Strong with a 14px radius,
  at most 80% wide, with its line breaks kept. The message of the coordinator has no bubble. It takes the full width.
  Its content is paragraphs, headings at 13.5px 600, lists, quotes, tables, and horizontal rules. Inline code and
  tables take the form of "Shared needs", and code blocks are in Geist Mono.
- **Note:** a note of the daemon is a small centred pill on Veil, 12px Ink Faint, with its time.
- **Empty:** with no conversation, the shared Empty with an icon (see "Shared needs") stands in
  place of the chat. It does not show while the session works or a dialog is open.
- **Steps:** a run of calls is one quiet trigger in Ink Faint. It holds the fold chevron, a state
  mark, and `Ran 3 steps, 1 failed · 5s` or `Running 2 steps`. The time has the short
  form of an age: seconds below 60, then minutes, such as `· 1m`. The mark is a Go
  Green check, a Fault Red alert, or a Current Blue spinning mark. Its calls are triggers offset 24px.
  Each call shows the fold chevron, a state icon, the verb (`Used`, `Failed` in Fault Red, `Running`, `Waiting`), and the tool in 500 Ink Muted. The icon of a waiting call is the target mark in Beacon Orange. The summary is in 11.5px Geist with an ellipsis. An open call shows its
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
  Below 720px the buttons fill the foot in equal columns.

### Dialog form

The search palette, the shortcuts, and each question use one form: a Card Slate layer with Float, a 1px hairline, and a 12px radius.

- **Head:** 48px high with a 14px 600 title, a ruled lower edge, and a 26px close button (44px on a phone).
  The palette has its input in the head.
- **Body and foot:** the body scrolls. The head and the foot stay. The body of a question has 16px of padding.
  The lists of the search and the shortcuts have their own insets. The foot has a top hairline. Each foot button of
  a question and of the update dialog is 32px high (44px on a phone), an exception to the 28px of "Buttons".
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
Each row has a top hairline across the full width of its frame, the Frame padding of "Shared needs", and 10px above and below. Its height is 48px or more.

### Key cap

A key cap is at least 22px wide and 20px high, with a 6px radius, a Veil fill, and the strong hairline.
The bottom edge is 2px. Its text is 12px Geist at 500, Ink. In a menu row, a key cap
is at least 20px wide and has Ink Muted text.
The key caps of the Coordinator dialog keep their own form.

### Toast

A Card Slate layer with Float, a 12px radius, and Body type, fixed 48px above the bottom center. It
rises in over 0.24s. It names the failed press above the server line. A toast with an action holds a secondary button after its text, such as `Undo`, 44px high on a phone.
A toast with an action hides after 10 seconds, and a toast with no action hides after 6 seconds. An error stays until the person
closes it or a new toast takes its place. The hide waits while the pointer or the focus is on the toast. The announcement of a toast with an
action holds only the visible text of the toast and ends with `Actions available.`

### Shared needs

A screen takes the form of a shared need from its owner part. A new difference needs a reason in this list.
The paths in these tables start at `engine/board/`.

#### States

| Need | Form | Owner part | Differences that stay, with the reason |
| --- | --- | --- | --- |
| A read that failed | The amber warning holds `Cannot read the <thing>: <cause>`, in 12px Ink on an amber tint, with an amber hairline and an 8px radius. When the old data stays, the words add `This is the last good read`, and its time when known. The banner of the shell and the notice of Queue take `role="alert"`, because the failure stops an act there. Each other notice takes `role="status"`. | `failedRead` in `view.ts`, `WARNING` in `page/board/parts.tsx` | `Board status` of Control shows `Cannot read: <cause>` in amber as a row value, because the row already names the thing. The accessible name of the Control item holds the same words after the name of the tracker. A Throughput tile with no good value shows `–` and no line under it. Its accessible name says `Cannot read the history`. Neither gives the cause, because one warning above the tiles names the failed read. The agent state takes no role, because its announcer says the words. When the first read of the agent order fails, Control shows `Not read yet` with no cause, because the board sends a cause only with an order. An ended Coordinator session shows its own plain line, because it is no failed read. An unavailable Queue state asks for a refresh, because it reports no read. A queue error or a no-run reason from the engine shows in its own words, because that line can hold the remedy. A held card with no branch tip says why Land is off, and has no cause to show. The engine warning of a card, a refused act, and a refused `Land` take no role. The announcer or the toast says the words. A card shows its warning on the card and in the sheet. After a failed read, the coordinator mark puts the cause and `not current` in its title, because the mark has no room for a warning. |
| A read that runs | `Reading the <thing>` in 13px Ink Faint, with no `…`. Home, Pipeline, Queue, and Throughput show `Reading the board` before the first board answer. The line goes when the first read fails, because the banner names the failure. | `readingOf` in `view.ts` | The columns of Agents show a skeleton, because it holds their width. A value in a row says `Not read yet`, because the row names the thing. |
| An empty list or frame | One 13px Ink Faint line with no box. Its title is Ink Muted at 500, and an optional second line stays Ink Faint. The title has no final period. A `clear` icon in Go Green stands before the title when Needs you is clear. | `Empty` in `page/board/parts.tsx` | A sentence in a value or a note, such as `No reason given.`, is no empty line. A Throughput tile puts `Too few landings yet` or `No landings listed` under its value, because the tile still shows a value. |
| The empty words | On Home, the lines are `No issue needs you`, `No run failed`, `Nothing waits for you`, and `Nothing finished since you looked`. The side panels show `No agent runs` and `Too few samples yet for the last 24 hours`. The search shows `No card or command matches`. A Queue or History filter with no match shows `No issue matches the filter`. A frame or a panel of Home or Queue reads `Not read yet` when the board did not read its data. | `Empty` in `page/board/parts.tsx`; each screen gives its words | None. |
| An empty view with an icon | A centred block with a 40px tile that holds the icon. The tile stands 14px above the title. The title is 14px at 600 in Ink, and the text is 13px in Ink Faint. An optional action sits 18px below the text. | `Empty` with an `icon` in `page/board/parts.tsx` | None. |
| The chart empty sentence | The chart `What ran when` shows `No agent ran in these hours.`, with its period, centered in its frame when no step is in view. | `page/timeline/chart.tsx`, a paragraph of its frame | The chart has no `Empty`. Its sentence stands in place of the rows. |
| A disabled control | `aria-disabled`, 0.42 opacity, and `cursor: not-allowed`. Hover changes nothing on the control. The focus stays on the control. A control that has a reason keeps it for a screen reader. | `page/ui/button.tsx` | The update control takes 0.7 opacity and a wait cursor while it checks, because it is busy, not refused. Hover also changes nothing on it. A disabled menu row or search row keeps its highlight, because the highlight shows the position. A busy button that is also disabled takes the look of an act that runs, because the act runs. The handle of the agent order keeps full opacity and takes `cursor: default` while a save runs, because a notice says `Saving the agent order.` |
| An act that runs | The busy word is the verb in its `-ing` form, with no `…`. [Buttons](#buttons), "States", gives the look. | `page/ui/button.tsx` | The `Refresh` button keeps its label, because its icon spins. The acts `Interrupt` and `End session` keep their labels, because the line below names the act. A Coordinator key keeps its label and its look, because the line below names the act. A switch keeps its name, because it has no word to change. An act of Queue keeps its label, because the state beside the Queue title reads `Saving the queue`. The update control shows no spin, because its label names the check. |
| A board server that does not answer | `The board server does not answer`, in `Auto mode`, `Daemon`, and the tracker row of Control, and in each notice that names this state. | `SERVER_DOWN` in `page/ui.ts` | A toast and `Auto mode` also give the command that starts the daemon, because the person must run it. |

#### Controls and behavior

| Need | Form | Owner part | Differences that stay, with the reason |
| --- | --- | --- | --- |
| The arrow keys in a tab row | ArrowLeft and ArrowRight move between the tabs, open the new tab, and loop. | `TabsList` in `page/ui/tabs.tsx` | None. |
| The title of an issue | In History, in Queue, on Home, and on a card of Agents and Pipeline, a press on the title opens the details of the issue. | `TitleButton` in `page/board/row.tsx`, which `IssueRow` and `Card` use | A Queue row and a waiting run on Home with no card have a plain title, because the board holds no details of that issue. An epic group row is a fold, so its title opens or closes the group. |
| The name of the act that opens an issue | `Show the details` opens the details. `Open the issue` opens the tracker. | Written at each site, in `page/board/actions.ts`, `page/inbox/issues.tsx`, and `page/palette/items.ts` among others | The key hint bar shows the short words `Details` and `Open`, because the bar has little room. The card button reads `Open issue`, and #641 holds the content of cards. The search row `Go to #<n>` keeps the name of its `Go to` group, because it can also move the Board. It opens the Agents tab when the Board tab does not draw the card. |
| The commit of a landing | A link that shows the short sha, with the name `Commit <sha>`, in History, in a Done row of Home, and in the details. With no URL, it is plain text. | `CommitLink` in `page/board/parts.tsx` | A held card shows its head commit as a copy control, because there the reader copies the full id. |
| A fold | One 14px Ink Faint chevron before the label. It points right when the fold is closed, and turns 90° to point down in 0.15s. Reduced motion removes the animation of the turn. The folds are the Waiting fold, `Not in a step`, an epic group row, and `Add from the board`. So are the terminal lines, the slots button of Home, and each step or tool call of the Coordinator. | `FoldChevron` in `page/board/parts.tsx` | None. |
| A chevron that is no fold | A chevron that goes to another place is 14px, also in a button, and does not turn. A chevron that always points down opens a menu or scrolls to content below. | `page/app/icon.tsx` | `Go to the end` takes the 13px icon of its button, and a row of the search takes its 15px row icon. Each follows the icons beside it. The search rows that open or close all epic groups show the chevron as the sign of a fold, and it does not turn. |
| Copy, `Done`, and the acts of Queue | The shared button, with its own size and press form. | `page/ui/button.tsx` | None. |
| A list of cards that scrolls | A list of cards on Agents or Pipeline can scroll in its own box. Such a list fades its last 40px while cards are hidden below. At the end of the list, and in a list that fits, no fade shows. A focused card stops above the fade. | The utility `scroll-cue-y` in `page/app.css` | Under reduced motion, or with no support for scroll-driven animation, the thin scrollbar is the cue instead, as in the pane tabs. |
| A change in hover | A color, a fill, or a border that changes in hover changes in 0.15s. | `page/ui/button.tsx` for a button. Each other place uses a Tailwind transition of 0.15s, such as `transition-colors duration-150`. | A menu row and a search row change at once. Their highlight is also the position of the keyboard, and it must not trail a held arrow key. |

#### Words

| Need | Form | Owner part | Differences that stay, with the reason |
| --- | --- | --- | --- |
| The title prefix | No screen shows the `Intent: ` prefix, because each issue of the workflow has it. | `withoutIntent` in `heading.ts` | None. |
| Names and status values | The product name is Herdr on each screen. Each status value starts with a capital. | `capital` in `page/ui.ts` | The state words of the strip of human sessions stay in small letters, because they follow the session name in one line of text. |
| The size of the queue | Home and the Queue header read `Empty`, `1 issue`, or `2 issues`. When the board does not know the size, they read `Not read yet`. | `queueSize` and `queueText` in `page/home.ts` | None. |
| The next step | `Next: <step>`. | Written in `page/inbox/issues.tsx`, `page/queue/waiting.tsx`, and `tones.ts` | None. |
| The time of an end | A landing shows its date and time, such as `Dec 27 18:32`, on Home, in History, and in the details. An ended step in the done rows of Home has the same form. | `clock` in `view.ts` | None. |
| A key hint | The word beside a key cap starts with a capital, in the foot of the sidebar and in the foot of Search. | `showHints` in `page/board/keys.ts`, and `page/palette/palette.tsx` | None. |
| A new try | `Try again`, with the name `Try again #<n>`, in Queue and in Control. While the act of Control runs, it is `Trying again`. | Written in `page/queue/started.tsx` and `page/agents/agents.tsx` | `Automatic retry` and `Next retry` name a try that the engine starts by itself. |
| A move in the search | `Go to <name>`, with the name of its target, such as an area, a tab, `#<n>`, or `epic #<n>`. While History or Pipeline is open, its row reads `Go to Agents`. | Written in `page/palette/items.ts` | `Show the keyboard shortcuts` and `Show the details` open a layer, so they are no move. `Change the agent order` goes to one control, so it names the change. |
| A failed act of the Coordinator | One or more sentences, with no `coordinator:` prefix. | `sentences` in `page/coordinator/rules.ts` | The cause of a failed read keeps the words of the engine, by "A read that failed". A line that the daemon sends with no `coordinator:` prefix keeps its words, because a terminal shows the same line. For example, `celetis: <host> is not on PATH` is such a line. A refusal of the board server with no such prefix also keeps its words, as after other acts. The refusal `press Coordinator on the board` names the area, because the area holds the button that starts a session. |
| The name of a session of an issue | `the <step> session of #<n>`. A session with no step is `the session of #<n>`. | `sessionOf` in `page/board/actions.ts` | The toast of a new acceptance or assistance session names that kind, because the act knows it. |

#### Emphasis

| Need | Form | Owner part | Differences that stay, with the reason |
| --- | --- | --- | --- |
| The count of a name or a tab | The Count chip of [Chips](#chips). An unknown count shows nothing. | `IssueCount` in `page/board/parts.tsx` | The orange Badge of Navigation hides at 0, because it is a signal. The count of the Conversation tab says no word, because it counts comments. The stage strip on a phone keeps a Badge with no word, and #642 holds the phone. |
| A state beside a title | The State label of [Chips](#chips), at 12px and 500, with a 13px icon and a 6px gap. | `StateText` in `page/board/meta.tsx` | None. |
| A value beside its name (Label and value) | A label is 13px in Ink Faint. Its value is 13px at 400 in Ink, with tabular numbers. The Engine panel, the details facts, a Throughput tile, and the update dialog use it. | `Value` in `page/board/parts.tsx` | A row of Control has an Ink name and an Ink Faint value, because the name is a setting and the value is its state. A failed value there is amber. A value in the details starts at a fixed column, not at the right edge, because a path wraps. |
| The title of a frame or a screen (Title tracking) | The title of each screen, frame, column, details sheet, dialog, and empty view with an icon has -0.012em letter spacing. So have the Queue and History titles. | `TITLE_TRACKING` in `page/ui/card.tsx` | None. |
| Frame heading | The heading of each frame on Home, Queue, and Control is 14px at 600 in Ink. So is the chart heading `What ran when`. So is the stage `Not in a step` of Pipeline on a phone. | `FRAME_TITLE` in `page/ui/card.tsx` | The 13px label of a Throughput tile names a value, not a frame. |
| Section label | A heading (`h2`, `h3`, or `h4`) in Small type at 600, in Ink Muted and in sentence case. Its count follows the name. The group headings of the search and of the shortcuts use this form. | `SectionLabel` in `page/board/parts.tsx` | The `Description` head of the Conversation tab is 500, because it stands where a comment shows its author. |
| Inline code | 12px Geist at 400 on a 16px line, on Veil, with a 4px radius, 4px at the sides, and 1px above and below. It takes the color of its text. | The utility `inline-code` in `page/app.css`, and `withCode` in `page/ui/code.tsx` for a command in a sentence | The path line of a card and a command with a copy button stand in a box, because the person copies them. A line of the engine has no mark when a terminal shows the same line, such as the diagnostic line of the update dialog. In a sentence, a keyboard key has no mark, as in `Enter sends. Shift+Enter adds a line.`, because the person presses the key and does not type or copy it. |
| The underline of a link | 3px below the text. | `body` in `page/app.css` | None. |
| The bullet of a list | A solid bullet at each level, in the Coordinator and in Conversation. | Written in `page/coordinator/entries.tsx` and `page/board/markdown.tsx` | None. |
| A table | Hairline cells, with the alignment of the column. A header with no alignment stands left, over its cells. The words wrap at spaces, never inside a word, and the box scrolls when the table is wider. The region has a tab stop and the name `Table: <headers>`, from the first three header cells. With no header words, the name is `Table`. | `TableFrame` in `page/ui/table.tsx` | None. |

#### Spacing and icons

| Need | Form | Owner part | Differences that stay, with the reason |
| --- | --- | --- | --- |
| The gap between frames | Two frames are 16px apart on each screen, and so are the parts of a screen body. | `ScreenBody` in `page/app/screen.tsx`, and the `gap-4` grids of Home, Queue, and Throughput | Below a pane width of 780px, the three columns of Agents are one list with a 6px gap. |
| Frame padding | A frame pads its sides by 16px from 720px, and by 12px on a phone. Its parts keep the same sides. | `FRAME_INSET` in `page/ui/card.tsx` | None. |
| Frame head | A frame head is 44px high at least. One hairline stands below it, with rows and with no row. Needs you, Done since you looked, each Queue frame, and each Control group use it. | `FRAME_HEAD` in `page/ui/card.tsx`, and `SettingsCard` in `page/ui/settings.tsx` | The side panels of Home are sections of one frame and have no line below their titles. A Control group keeps its note below its title. The top hairline of its first row is the line below the head. A closed `Add from the board` has no line, because nothing stands below its head. The Agents group of Control has no line while it reads `Not read yet`, because that note is no row. |
| The space around the middle dot (Fact line) | Two facts stand 12px apart, with a middle dot between them. Cards, issue rows, the Agents panel, the Coordinator head, and a held card use it. | `MetaLine` in `page/board/meta.tsx` | A line that is one string, such as the foot of a Throughput tile, keeps the spacing of its text. |
| The edge of a floating layer | A menu, a popover, a hover card, and a toast have only the ring of Float, and no border. | `--float` in `page/app.css` | A dialog also has a 1px hairline ("Dialog form"), because it stands on a dimmed page. |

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
  marketing dashboard. The exceptions are the bars of the trend tile of Throughput, the curve of
  `Waited for you, last 24 hours`, and the timelines of Throughput and of the issue details. The bars of the trend
  tile have no axes and no gradient. The curve has a dashed line at the last look and a 5% Ink area fill, with no gridlines and no dots.
- **Don't** fill a button or a card with a solid signal color.
- **Don't** add a shadow other than Raise and Float.
- **Don't** load a font, an icon, or a script from the network.
- **Don't** show a repository product's brand, logo, or colors; only the folder name identifies
  the repository. The selected agent icons identify hosts, not the repository product.
- **Don't** use a colored glow for focus or selection; use a ring.
