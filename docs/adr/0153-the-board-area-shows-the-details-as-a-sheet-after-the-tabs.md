# The Board area shows the details as a sheet after the tabs

## Date

2026-12-20

## Related

- [Issue #398](https://github.com/ddinkov10/celetis/issues/398): the spec (the issue body) of this change. Its "Design" section names the Board area, the Coordinator
  area, the sheet, and the phone rules of this record.
- [ADR-0114](0114-the-engine-library-groups-its-files-into-feature-folders.md): a head file has the name of its folder. This
  record keeps that rule for `board/board.tsx`.
- [ADR-0131](0131-the-operations-screen-renders-in-react.md): the Operations screen. This record renames its folder and its area
  to Board. Its decisions 1, 3, and 7 change here.
- [ADR-0132](0132-the-coordinator-panel-renders-in-react.md): the coordinator panel. Its Chat button is removed, and its item
  becomes the Coordinator item.

## Context

ADR-0131 placed the details panel in `#center`, and the wide Pipeline gave the panel a right column beside its stage columns.
The spec of issue #398 makes the tab pane fill the Board area, moves the chat to its own Coordinator area, and shows the
details of a card as a sheet over the pane.

## Constraints and evidence

- In the base `aa677016dc3479eb1a287b108bf839169aad7feb`, the details panel was built in the Operations folder. It was placed
  in `#center`, or in the right column of the wide Pipeline.
- In the lane, `engine/board/page/board/board.tsx` renders the `Panel` of `engine/board/page/board/panel.tsx` inside
  `#center`. `engine/board/page/app/shell.tsx` renders the Coordinator item and the coordinator panel.
- The spec of [issue #398](https://github.com/ddinkov10/celetis/issues/398) gives the sheet width `clamp(360px, 30vw, 452px)`, the 720 px breakpoint, and the modal
  scope of the pane.

## Decision

1. **The Board area is a folder.** The Board area is the folder `engine/board/page/board/` with the head file `board.tsx`.
   Its area key is `board`. A stored area `operations` is an unknown value, so the page shows Home at the next load. The
   spec of [issue #398](https://github.com/ddinkov10/celetis/issues/398) states that there is no migration of the stored value.
2. **The chat is its own area.** The Coordinator area is the area `coordinator`. It holds the coordinator panel, which fills
   the area. The Board area holds the tabs only. The Chat button and the wide Pipeline are removed.
3. **The details are a sheet after the tabs.** The sheet is the `Panel` of `panel.tsx`, rendered by `board.tsx` in `#center`
   after the tabs in the DOM and in the focus order. It is a modal sheet over the right side of the pane, `clamp(360px, 30vw,
   452px)` wide. A dim layer covers the pane while the sheet shows, and `#pane` is `inert` then. The modal scope is the pane
   only, so the sidebar, the bottom bar, New intake, and Search stay usable. The header of the area is inside `#pane`, so the sheet covers it and it is `inert` too (ADR-0214). The frame of the sheet has radius 0 and a left border only. Below 720 px the sheet covers the Board area.
   Escape, Close, and a press on the dim layer close the sheet, and the focus returns to the element that opened it.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 2 Autonomous steps: the views that show what needs the maintainer get the whole area, so a hold or a waiting card is seen sooner.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **Keep the details beside the wide Pipeline (ADR-0131, decision 3).** Rejected: the spec of [issue #398](https://github.com/ddinkov10/celetis/issues/398) removes
  the wide Pipeline, so no tab widens over the chat, and the details need no column of their own.
- **A whole-page dialog.** Rejected: the spec keeps the sidebar, the bottom bar, New intake, and Search usable while the details
  show.
- **The chat as a tab of the Board area.** Rejected: the spec gives the Coordinator its own sidebar item and area, and the
  coordinator panel fills its area.

## Consequences

- While the details show, the sheet hides the right stage columns of Pipeline and the Idle column of Agents, as the risks of
  the spec of [issue #398](https://github.com/ddinkov10/celetis/issues/398) state. A card under the dim layer takes no press until the sheet closes.
- Tab reaches the tabs before the sheet, because the sheet comes after the tabs in the DOM.
- A stored area `operations` shows Home. A stored tab `pipeline` keeps its tab.
- The paths of ADR-0131 items 4 and 5 read `engine/board/page/board/` where they named `operations/`. Their decisions stay.
- The Coordinator panel renders in the Coordinator area (`engine/board/page/app/shell.tsx`), not in `#center`. It stays mounted: `engine/board/page/coordinator/panel.tsx` renders `hidden={!isOpen}`. The focus order changes, by the focus rule of ADR-0132, item 8.

## Reconsider when

- A maintainer needs to press another card while the details show, and the modal scope blocks that press.
- Two details of cards must show at the same time.
- The sheet hides a column that a maintainer reads at the same time, at a width of 720 px or more.
