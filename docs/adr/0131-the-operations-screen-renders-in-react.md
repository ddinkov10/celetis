# The Operations screen renders in React

## Date

2026-12-06

## Related

- [Issue #346](https://github.com/ddinkov10/celetis/issues/346): the spec and the plan of this change. Its "Decisions of
  the plan session" hold decision 5 below as its decision 2.
- [The plan session comment of #346](https://github.com/ddinkov10/celetis/issues/346#issuecomment-7063436400): the source
  of decisions 1 and 2 of the plan session.
- [The maintainer's ruling of 2026-11-21 on #346](https://github.com/ddinkov10/celetis/issues/346#issuecomment-7067167962):
  the narrowing of the card move animation (decision 4 below).
- [The maintainer's ruling of 2026-11-22 on #346](https://github.com/ddinkov10/celetis/issues/346#issuecomment-7077076915):
  the kept focus cases of the old page (decision 5 below).
- [Issue #442](https://github.com/ddinkov10/celetis/issues/442): cards flashed over the board during a card move. The
  maintainer chose the fix "Scoped to board" on 2026-12-05, in the session of its
  [`## Root cause`](https://github.com/ddinkov10/celetis/issues/442#issuecomment-7443826765) (decision 4 below).
- [Issue #452](https://github.com/ddinkov10/celetis/issues/452): the whole board flashed at a card move. Its
  `## Root cause` holds the frame capture and the isolation of the clip of the scope (decision 4 below).
- [ADR-0123](0123-the-board-page-runs-on-react-with-a-locked-build.md): the page runs on React, and each node has one
  owner. This record keeps that rule and renders the Operations screen in React.

## Context

The board page had one module per part of the page. The Operations screen (the tabs, the details panel, the cards, the
columns, the card menus, the Stop dialog, and the keys) was built by hand in `engine/board/page/board.ts`, with direct
DOM writes, and with a focus rule that saved and restored nodes by hand. Issue #346 moves that screen to React with the
shadcn components on Base UI, as the epic of ADR-0123 asks. This record states the shape of the new screen and the
rules that the old code must keep.

## Constraints and evidence

The base of the lane is `3570dc13781b10d8cc775d2f10b2d8b0f2b7f74c`. Each fact below was read in that base or in the lane
HEAD, as cited.

- In the base, `engine/board/page/board.ts` created the node `#panel` at start (lines 97 to 102). Its function `drawShell`
  moved the node with `moveTo` into `#area-operations` in the wide Pipeline or into `#center` otherwise (lines 1177 to 1204). Its
  `render` animated a reorder with `document.startViewTransition` (lines 1727 and 1728). Its one `keydown` listener on
  `document` closed the details with Escape (lines 2205 to 2220). The Stop dialog was the old Stop dialog module of the
  base, and the old panel module of the base built the panel sections.
- In the lane HEAD, `engine/board/page/board.ts` keeps its one `keydown` listener on `document` (line 563). After its
  guards and the update rule, the listener calls `handleKey` of `engine/board/page/operations/keys.ts` (line 586). The
  Escape rule of the details is in `pressOf` of that file (lines 96 to 99). The old panel module, the old Stop dialog
  module, and `drawShell` are gone from the page.
- Old code in `engine/board/page/board.ts`, `home.ts`, `palette.ts`, `coordinator.ts`, and `queue.ts` finds a React node by
  its `data-key`, reads it, and focuses it. It writes no content, attribute, or class on such a node. The
  function `tick` of `board.ts` writes text only on the nodes that have `data-since`. The React time nodes of the
  Operations screen have no `data-since` (`engine/board/page/operations/parts.tsx`, line 48), so `tick` does not write them.
- The shell state and the screen state are in stores. `engine/board/page/operations/state.ts` reads the screen state with
  `useScreen`, a `useSyncExternalStore` hook (line 376). The store holds the accepted read, the client state, and the shell
  actions. `engine/board/page/operations/cards.ts` builds the read model with `project`, `indexCards`, and `layoutOf`, and it
  reads no DOM. `engine/board/page/operations/actions.ts` holds the one action model of the cards, the details, the card
  menus, and the palette.
- The card menus use the shadcn `DropdownMenu` on Base UI with `modal={false}` (`engine/board/page/operations/card.tsx`,
  line 413). The Stop dialog uses the shadcn `AlertDialog` (`engine/board/page/operations/stop.tsx`). The tabs use the
  shadcn `Tabs` (`engine/board/page/ui/tabs.tsx`). The Agents and Pipeline panel is a keyed `div role="tabpanel"`, not a
  Base UI `Tabs.Panel`, because the exit frame of a Base UI panel holds a second `#tp-board` and drops the focus.
- Until #442, each card of the screen was a React `ViewTransition` named by its card key. React 19.3.1 runs such a move as a
  document view transition, and it names a card whose box is inside the window, with no test of the scroll box of its
  column. The document transition paints each named card above the whole page and the top layer, with no clip, so cards
  that a column scrolled out of view flashed over the column header, the tabs, and the top of the app (the capture repro
  of #442). `Element.startViewTransition` (Chrome 147) scopes a transition to one element: its overlay renders only on that
  element, and the layering of each element outside it stays.

## Decision

1. **The screen folder.** The Operations screen is the folder `engine/board/page/board/` (ADR-0153). Its files are:
   - `state.ts`: the store `screen` and the hook `useScreen`.
   - `cards.ts`: the pure read model. It reads no DOM.
   - `actions.ts`: the one action model of the cards, the details, the card menus, and the palette.
   - `keys.ts`: `handleKey`, the key handler of the screen.
   - `board.tsx`, `views.tsx`, `card.tsx`, `panel.tsx`, `history.tsx`, `stop.tsx`, and `parts.tsx`: the React views.

   The React views read the store and render. The store and the actions write the state.
2. **Old code only finds and focuses.** The old modules find a React node by its `data-key` inside the board view, read
   it, and call `.focus()` on it. They write no content, attribute, or class on it, and they call no `.click()` on it.
   The one first-party `keydown` listener on `document` is in `engine/board/page/app/keys.ts`, and it calls `handleKey`
   (ADR-0136).
3. **One place for the details panel.** The details panel has one place in the DOM: a sheet after the tabs in `#center`
   (ADR-0153).
4. **The card move animation.** The screen keeps the shown read in React state (`views.tsx`). A read with a changed
   layout key of the same view animates when the page is visible, the motion is not reduced, and `#columns` is rendered
   (the Board area is shown). It runs as one element-scoped view transition on the board root `#tp-board`, the parent of
   `#columns`: `moveCards` of `board/move.ts`. A press changes only the launches, so it never animates. A card takes
   part only when it shows in its column at both ends of the move: `isShown` of `board/move.ts` tests its box against
   the window and the client box of each ancestor that clips its overflow. A card cut by an edge counts as shown, and
   its cut part can show inside the board during the move. A card hidden by a scroll, outside the window, or not
   rendered takes no name, and changes its place with no animation. The name of a card is its key, set inline before the
   capture and cleared when the transition ends. The scope is `#tp-board`, which scrolls or clips its own overflow at
   each width, so the browser takes the clipped path of the transition. In Chromium 158, a scope that does not clip,
   with column bodies that clip, paints the whole board at about twice its height for about 3 frames at the start of
   each move. `#columns` as the scope did this at the phone width, and a clip of `#columns` fixed it at the desktop
   width only (#452). The update callback commits the newest read with `flushSync`, because the browser captures the new
   state when the callback returns. While a move waits for its commit, a new read waits too. With no
   `Element.prototype.startViewTransition`, or with no card shown, the read commits at once. An open card menu moves
   with its card. A read that removes the card of the open menu commits at once, so that the rescue of item 5 reads the
   focus inside the menu. The maintainer accepted the narrowing on 2026-11-21 and chose the scope to the board on
   2026-12-05 (see Related). The function `checkBoardTransitions` of `scripts/verify/board-transitions.ts`
   refuses a document view transition and a React `ViewTransition` in the page. The reason is that the fault of #442 shows only in a slowed capture.
5. **The focus rescue (decision 2 of the plan session).** When the node that holds the focus unmounts because a poll moved its
   card, the screen focuses, after the commit, the same control of the card with the same key. The control is found by its
   accessible name. If there is no such control, the screen focuses that card. If there is no card, it focuses the epic row
   of its closed group. If there is no epic row, it focuses the stop of the old column. The hook `useRescue` of `views.tsx`
   does this, and its function `targetOf` picks the target for each kind of held node. The maintainer chose this rule in
   the plan session of 2026-11-21. On 2026-11-22 the maintainer kept these focus cases of the old page as a part of this
   decision (see Related):
   - `useKeptFocus` of `board/parts.tsx`: the details panel and History focus the same control again when a render
     removes the focused one.
   - The `tail`, `pill`, `epic`, and `menu` kinds of `useRescue`: a focused tail of Needs you, a Human-session pill, an epic
     row, and an item of an open card menu.
   - The rescue of `setShell` (`board/state.ts`): a shell change that hides the focused node focuses the tab or the
     work area.
   - Another tab closes the epic group of the focused card: the focus goes to the epic row.
   - The palette entry "Collapse all epic groups" hides the focused card: the focus goes to the epic row.

   A pick of a card menu runs its act after Base UI refocuses the clicked item, and a closing menu gives up the focus
   while another menu is open, so that the act or the new menu keeps it. A read leaves the scroll of the board, of each
   Pipeline column, and of History: `useKeptScroll` of `board/parts.tsx` sets `scrollTop` back after a commit with new
   content, because Chrome scroll anchoring would move it, and the old redraw did not. A scroller between its `scroll`
   and `scrollend` events keeps its own position, so a smooth scroll that a read interrupts reaches its target. Scroll
   anchoring stays on for a layout shift that no read causes, as the collapse of the "more below" tail of Needs you.
6. **The menus, tabs, and dialog.** The card menus, the tabs, and the Stop dialog are the shadcn components on Base UI, in
   `engine/board/page/ui/`. The Base UI runs under `CSPProvider disableStyleElements`, so no `<style>` element is written.
7. **The panel sits in `#center`.** `board.tsx` renders the component `Panel` of `engine/board/page/board/panel.tsx`
   inside `#center` (ADR-0153). The page creates no `#panel` node.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the board shows the path from intent to the trunk, and the React screen keeps that view with
  fewer update bugs.
- Serves: 3 Verified landing: the rule that each node has one owner, and the gate of the page bundle, keep the screen checkable
  on the tip that lands.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **Use `useDeferredValue` for the card move animation.** Rejected. It failed in Task 6 of the build. The screen uses
  `startTransition` with the shown read in React state.
- **A React `ViewTransition` for each card, in a document view transition.** Dropped by #442. React names a card by a
  test of the window only, and the document overlay paints the named cards above the whole page with no clip.
- **Scope the move to `#columns` and clip it with `@min-[778px]:overflow-clip` and `::view-transition-group-children(root)`.**
  Dropped by #452. It fixed the desktop width only, and at the phone width the stretched frames stayed. The board root
  needs no clip rule.
- **Use a Base UI `Tabs.Panel` for the Agents and Pipeline panel.** Rejected. The exit frame of a Base UI panel holds a second
  `#tp-board` and drops the focus. The panel is a keyed `div role="tabpanel"`.
- **Save and restore the focus at each poll.** Rejected. Decision 5 keeps one narrow rule and the named cases of the old page,
  and the maintainer chose them.

## Consequences

- The Operations screen has one owner for each node. The old module finds and focuses a node, and it writes nothing on it.
- The card move animation covers only the cards that show in their column at both ends (decision 4). A move to a place
  that a scroll hides does not animate, and no card paints outside `#tp-board` or over an element outside it.
- A Chromium below 147 and each other browser with no `Element.prototype.startViewTransition` show no card move animation.
- A change to a React view can move the focus of a poll. Such a change must keep decision 5, and it must keep the rule of
  one owner for each node.

## Reconsider when

- A later change needs the panel in more than one place in the DOM.
- The browsers of the board change how an element-scoped view transition captures, clips, or layers its overlay, so that
  a card paints outside `#tp-board` or the decided narrowing no longer holds.
- The browsers of the board paint a scope that does not clip, with clipping scrollers inside, with no stretched frame, so
  the board root is no longer the scope that the move needs.
- The focus of a poll loses a node in a case that decision 5 does not name, and the maintainer decides a new rule.
