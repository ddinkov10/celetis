# The board uses one text font, and types each act

## Date

2026-12-27

## Related

- [Issue #577](https://github.com/ddinkov10/celetis/issues/577): the spec (the body of the issue, `Spec: 2026-12-26`) and the plan. In this record, "approach <X>" names an item of "Approaches" of the spec.
- These records changed a clause:
  - [ADR-0004](0004-the-board-shows-what-each-agent-asks-and-unblocks-a-stuck-card.md): the card shows no resume command.
  - [ADR-0005](0005-herdr-gives-the-session-state-and-ends-each-step.md): the panel shows the last lines behind a disclosure.
  - [ADR-0007](0007-specify-is-a-step-of-the-runner.md): the step bar of the sheet shows the step name, not the lane track of a card.
  - [ADR-0127](0127-the-gates-are-keyed-by-lane.md): the card has no auto mark and no lane track.
  - [ADR-0129](0129-triage-is-a-stage-before-the-lanes.md): the card has no lane track.

## Context

The board mixed two faces on one card and in one sheet. Geist Mono also set interface text, for example the issue number, the age, and the commands. A card showed a command for each act that a person ran in a terminal. A deferred issue came back only through `issue <n> undefer`. A card carried an auto mark and a lane track. The sheet showed the terminal lines of a session at once.

## Constraints and evidence

- Approach 1 of the spec was picked. It prunes the mono face, and adds one command part and one press.
- A held card has no main button. `hasMain` of `engine/board/page/board/actions.ts` is false for the state `held`, so `Enter` opens its details.
- The spec keeps two commands in any design: the landing by hand and the daemon start. A board cannot start its own daemon.

## Decision

1. **One text font.** Geist sets all interface text, including numbers, paths, step names, key caps, inline code, commands, and toasts. Geist Mono sets only a `pre` element. Numbers in a column use tabular digits.
2. **A typed act.** The read model gives `actKind` beside the act sentence. The page reads `actKind` to find a command. It does not search the act sentence. The act sentences of the resolver do not change.
3. **Bring back is a press.** `POST /api/undefer` takes only the issue number. The server checks that the issue is in the group `deferred`. It then runs the fixed command `issue <n> undefer`, as Hold landing does. A press on an issue that is not deferred gets 409 and changes nothing. The press adds no right, because a person can run the same command.
4. **One explained-command part.** A command that a person must run shows one shared part. The part says what the command does and where to run it. It then shows the command with the button "Copy the command", and what to replace. A deferred card and its sheet show Bring back and no command. The resume command leaves the card and the sheet. The part serves each command of the table in R2.5 of the spec. A sentence that the page only passes on stays a sentence, for example a toast.
5. **Terminal lines behind a disclosure.** The sheet shows no terminal lines when it opens. A disclosure shows them and starts closed.
6. **One main action.** A card has at most one main button. It is the first action of the card, and Bring back on a deferred card. A starting card has no main button (R3.2 of the spec, `engine/board/place.ts`). A held card, or a card that waits for a blocker, has no main button (`hasMain`, `engine/board/page/board/actions.ts`). So `Enter` opens its details. `Enter` never lands a held change. The one act of a failed card comes from #576, not from this change. Land and Discard stay buttons, and the person chooses between them.
7. **Marks leave the card.** The auto mark, the lane track, and the track marks leave the card. The state line keeps the note `waits for your Run`. The step bar of the sheet keeps the steps.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the maintainer sees the next act, and brings a deferred issue back with one press.
- Serves: 4 Product neutrality: the texts name roles, and no part of a product.
- Tension: 2 Autonomous steps: a deferred issue that comes back can start by itself in auto mode. The button title says so.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **Only change the font token** (approach 2 of the spec). It is the smallest change. It fixes the first point of "Done when" and none of the others.
- **Give each command a button, and show no command** (approach 3 of the spec). A landing by hand needs a subject that a person writes. The daemon cannot start itself from a board that it hosts. So two commands stay in any design.

## Consequences

- Each text outside a `pre` element uses one font family.
- A card shows fewer marks. The sheet keeps the step bar.
- The page reads a typed value, so the wording of a sentence no longer picks a command.
- A deferred issue comes back by a press, or by the command in a terminal.

## Confirmation

- The checks of the plan of #577, in its table "Acceptance coverage".

## Reconsider when

- The maintainer asks for a second font for the text.
- A card needs a command for an act that the board cannot do.
