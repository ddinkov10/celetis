## A stop in a step session

A stop is not a question. Where a skill says to ask, the step text says which decisions to ask
for: ask, and wait for the answer. With `- unattended: yes` in the header of the session,
`<plugin>/references/procedures/stop/unattended.md` replaces each such question. When the step cannot go on and no such decision is open, hand
the stop to the issue:

- **The issue holds the reason:** a comment that the skill posts for this stop
  (`## Landing refused`, `## Before landing`) is the reason. Three cases decide the next act:
  - The skill names the `issue` act of this stop as the last act of the turn. That act ends the
    turn, and `ready-for-human` does not run.
  - The skill names it as the act that moves the line (see `<plugin>/references/procedures/stop/act-that-moves-the-line.md`). No
    `ready-for-human` follows it: only the acts that the skill names after it follow it.
  - The skill names the act with neither form of words (`landing-refused` in
    `<plugin>/references/procedures/landing/landing.md` is such an act). The act does not end the turn. Run it,
    and each other act or message that the skill names for the stop. Then run
    `celetis --agent <host> issue <n> ready-for-human` as the last act of the turn.
- **Else** write the step, the exact message or the failure trail, and each act outside the
  session that lets the step go on to a file, with no heading. The file starts with one sentence
  that gives the reason of the stop. For each issue that the hold waits for, run
  `celetis --agent <host> issue <n> blocked-by <m>` before
  `celetis --agent <host> issue <n> stopped <file>`. Run the `stopped` act as the last act of the
  turn (`<plugin>/references/procedures/stop/act-that-moves-the-line.md`), after each other act that the skill names for the stop. It posts the file with `## Stopped`
  as its first line. No `ready-for-human` follows it.

  No run starts while the hold is on, so the start of a step session is never an act of the hold.
  When the way on includes a fresh session of the same step, the file names in its place the act
  "Allow a fresh `<step>` session: clear this hold, and the next run starts it.":
  - After a mismatch of a repair dispatch (an exit 6 of `dispatch <act>` after a repair), the
    allow is the only act.
  - After a limit of the engine (an exit 8 of `dispatch <act>`: attempt 4, or an adverse review
    after round 5), the allow is the act, and the file says that a fresh session starts the
    dispatch record again at attempt 1. A new plan stays a separate act when the step names it.
  - After a setup stop that needs a fix outside the session (an `unsupported` operation, an
    `incomplete` identity, an unavailable pair, an invalid `.celetis.yaml`), the file names that
    fix first, and the allow after it.

A later run reads the `build:` and `open:` lines of `celetis --agent <host> issue <n> state`.
Only a `## Built` or `## Before landing` comment after the latest plan records a built change, so
`build:` gives the build state after a hold and after the hold is cleared.

One of these ends this session: the `ready-for-human` act, the `stopped` act, the act that the
skill names as the last act, or the act that moves the line with the acts that the skill names
after it.

The next two paragraphs do not hold for the act `domain`: follow
`<plugin>/references/procedures/domain-label.md`, "The steps", step 5.

An `issue <n> <act>` that exits 6 with `complete it by hand: <steps>` stopped partway. Those steps are
an act of the maintainer. Do no part of them, and hand the stop to the issue with the line as the
message.

After an exit 6 of an `issue <n> <act>`, apply `<plugin>/references/procedures/stop/stop.md`, "The two modes", for a partial write.

When the tracker does not answer, or the issue is closed, show the message in this session and stop. A
command that the host sandbox keeps from the network is no such case: first follow the approval
procedure for a sandbox block of `<plugin>/references/procedures/entry/<host>.md`.
