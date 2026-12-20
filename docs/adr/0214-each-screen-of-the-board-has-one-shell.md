# Each screen of the board has one shell

## Date

2026-12-20

## Related

- [Issue #542](https://github.com/ddinkov10/celetis/issues/542): the spec of this change (`Spec: 2026-12-20`).
- [ADR-0123](0123-the-board-page-runs-on-react-with-a-locked-build.md): the shell inputs of the store. Its decision 8 changed here.
- [ADR-0131](0131-the-operations-screen-renders-in-react.md): the Board screen. Its page gets the shared header, and Pipeline shows one stage at a time on a phone.
- [ADR-0136](0136-the-last-board-surfaces-render-in-react.md): the phone More menu and the `moreOpen` input are gone. Its decisions 3, 4, 7, and 10 change here.
- [ADR-0153](0153-the-board-area-shows-the-details-as-a-sheet-after-the-tabs.md): the details sheet. Its frame and its cover change here.
- [ADR-0140](0140-the-board-style-sheet-has-no-hand-written-layer.md): a rule of one component is a utility of that component. This record keeps that rule.

## Context

Each screen of the board built its own top row, inset, and width, and Board had no title row. Its tabs and its Domain control stood alone. On a phone, the bottom bar held four areas, New intake, and a More menu. The More menu hid Throughput. A stage of Pipeline could be out of reach.

## Constraints and evidence

- The areas are the list `AREAS` of `engine/board/page/shell.ts`: Home, Board, Coordinator, Control, and Throughput.
- The phone is below 720 px. The rail is 720 to 1099 px. The bar height `--dock` is 70 px.
- Base UI 1.9.0 `Tabs.List` has `activateOnFocus` and `loopFocus`. The tab row must stay on one row.
- Scroll-driven animations are Baseline Newly available since 2026-10-27. A fade is a mask on the scroller, and its band sizes are custom properties that need `@property`.
- The accepted prototype is commit `6879f1d1bb4a9010f7e7f12806fb0c81317f786c` of `prototype/451-one-visual-system`. By accident, it dropped the stale and unseen marks of the bottom bar and changed "See Needs you" of Home.

## Decision

1. **One header.** `ScreenHeader` of `engine/board/page/app/screen.tsx` is the one header of each screen. It holds a real heading (`h2`) with its ID, then the views, then the acts. The views stand beside the title and never replace it. The `h1` "Agent board" stays the only `h1`.
2. **One body.** `ScreenBody` of the same file gives one inset and two widths: 1280 px, and 720 px with `isNarrow`. Home and Throughput use 1280 px. Control uses 720 px. Queue and History set 920 px in their own wrappers in the area of Board. Board and Coordinator use the full width and do not use `ScreenBody`.
3. **Five destinations on a phone.** The bottom bar holds the five areas of `AREAS` in the order of the sidebar. It has no More menu and no action. The top bar holds the logo, the folder name, New intake, and Search. The store has no `moreOpen` input.
4. **One stage at a time below 720 px.** The function `shownStage` of `engine/board/stages.ts` picks the stage that Pipeline shows. It takes the pressed key, else the first stage with a card, else the first stage. The press is state of the page view. No store holds it, and a change of tab clears it. From 720 px, Pipeline shows each stage.
5. **A cue on a tab row.** `TabsList` keeps the tabs on one row and centers the selected tab. The utility `scroll-cue-x` of `engine/board/page/app.css` fades the row end. The fade is a scroll-driven animation. Where the browser has no such animation, or the person asks for reduced motion, the scrollbar shows instead.
6. **The details sheet covers the header.** The header is inside `#pane`, so it is `inert` while the details show. The frame of the sheet has radius 0 and a left border only.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the maintainer finds what needs them at one place on each screen, and reaches each stage from a phone.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **The code of the prototype.** Rejected. It carried the picker, the style file, and the dev change of the prototype. It also dropped two marks of the bottom bar.
- **A change in place on each screen.** Rejected. Five screens would keep five headers, and each would drift again.
- **A scroll listener for the cue.** Rejected. A scroll-driven animation needs no script and no state, and the scrollbar is its fallback.
- **The More menu and the action slot in the bottom bar.** Used by ADR-0136. Dropped. It hid Throughput in a menu and gave the bar an act that is not a screen.

## Consequences

- A new screen uses `ScreenHeader`. It takes `ScreenBody` for 1280 px or 720 px, or it sets 920 px or the full width itself.
- A new area is a new slot of the bottom bar. Six areas need a new decision for the phone.
- The choice of a stage is lost at a change of tab. The first stage with a card shows again.
- The cue depends on the browser. An older browser shows the scrollbar and no fade.

## Reconsider when

- The board gets a sixth area.
- A screen needs a width that none of the four gives.
- A person needs to keep the chosen stage of Pipeline across a change of tab.
