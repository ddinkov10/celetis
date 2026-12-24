# The dialogs of the board share one modal form

## Date

2026-12-23

## Related

- [Issue #544](https://github.com/ddinkov10/celetis/issues/544): the spec of this change (`Spec: 2026-12-20`).
- [ADR-0136](0136-the-last-board-surfaces-render-in-react.md): the nonmodal Update dialog and the layer order of the search. This record replaces its decisions 5 and 8 and changes its decisions 4 and 7.
- [ADR-0048](0048-direct-board-update-confirmation.md): the direct click that approves an update. It stays.

## Context

The board had five dialogs: the Stop question, the Discard question, the update question, the list of shortcuts, and the search. They did not share one form. The update question opened beside its button, was nonmodal, and covered two cards of Control.

## Constraints and evidence

- Base UI 1.9.0 has `Dialog` and `AlertDialog`. A modal dialog traps the focus, locks the page scroll, and turns off outside pointer acts.
- The WAI-ARIA APG modal dialog takes the focus, keeps Tab inside, closes on Esc, returns the focus, and has a visible close button.
- A Base UI dialog is not in the top layer, so its layer comes from `z-index` and the order of the portals.
- In the second prototype round, the maintainer accepted a head bar, a ruled footer, a phone sheet, and a 50% backdrop. The round is commit `8470b232` of `prototype/544-one-set-of-controls`.

## Decision

1. **One frame.** The five dialogs use `Dialog` of `engine/board/page/ui/dialog.tsx`, on Base UI `Dialog` or `AlertDialog`. It has a backdrop with blur, a rounded popup, and a fixed head and foot around a scrolling body. It has three widths: a question, the shortcuts, and the search. Below 720 px, a question and the shortcuts are a sheet at the bottom. The search stays at the top, so that the phone keyboard does not cover it. The search has its own head with the field.
2. **One layer.** All five use the same layer, above the menus and the toast. The dialog that opens last is on top. So the search stays above the Stop question and the shortcuts.
3. **The update question is modal and persistent.** The person closes it with the close button, Esc, or the secondary button. A change of the screen away from Control also closes it. A backdrop press does not close it. Its title gets the first focus, so that Enter approves nothing at once. When a change of state removes the focused button, the focus moves to the title. The focus returns to the update control. Ctrl/Cmd+K does not open the search from inside this dialog.
4. **The questions.** The Stop and Discard questions have the role `alertdialog`, are persistent, and give Cancel the first focus.
5. **The keys of the board.** While a dialog of the frame is open, the single-key shortcuts and the card keys do nothing. The guards of `engine/board/page/app/keys.ts` and `engine/board/page/board/keys.ts` read the slot of the frame, `[data-slot="dialog-content"][data-open]`. The search popup has its own slot, `palette`, and `app/keys.ts` reads its open state from `paletteStore`.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the maintainer reads and answers the questions of the board in one form.
- Hard limits and non-goals: "No agent approval of an update" is touched and kept. The update starts only by the direct click of a person on the exact offer, as before.

## Alternatives considered

- **Keep each dialog and only align its styles.** Rejected. Less code changes, but the parts stay separate and drift again.
- **The native `<dialog>` element.** Rejected. ADR-0136 chose Base UI for the dialogs of the board.
- **The nonmodal update question beside its button.** Used by ADR-0136. Dropped. It covered two cards, and it needed its own Esc rule and Tab order.
- **The other two dialog forms of the second prototype round** (after shadcn/ui and Apple). Not picked by the maintainer.

## Consequences

- A new dialog of the board uses the shared frame and gets the key guard with it.
- The update question blocks the board while it shows. **Hide progress** gives the board back and does not cancel the update.
- The layer of two open dialogs depends on the order of their portals.

## Reconsider when

- A dialog must leave the page usable while it shows.
- A Base UI release changes the focus trap, the focus return, or the portal order of a modal dialog.
