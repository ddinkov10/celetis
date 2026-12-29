# The stop

How a step stops when it cannot go on, and which act ends a step. The skills and the step text
cite it.

## Contents

- **The two modes:** a stop in an interactive session, a stop in a step session, and a partial
  write after an `issue` act.
- **The check before a stop:** agent work, a live question, or a hold, in
  `<plugin>/references/procedures/stop/check.md`.
- **The decisions of an unattended session:** the rule in place of each question, and what still
  blocks, in `<plugin>/references/procedures/stop/unattended.md`.
- **The questions of a run that a chief reads:** how the run asks, and the record, in
  `<plugin>/references/procedures/stop/chief.md`.
- **A stop in a step session:** the reason on the issue, and the act that ends the session, in
  `<plugin>/references/procedures/stop/step-session.md`.
- **A Verify scenario that cannot run:** a guard refusal, the `## Before landing` hold, and its
  re-entry, in `<plugin>/references/procedures/stop/verify-scenario.md`.
- **The act that moves the line:** the last act of the turn, and the stop of each background
  process before it, in `<plugin>/references/procedures/stop/act-that-moves-the-line.md`.
- **The part of each host:** the lift of a guard refusal by the maintainer, and on Claude Code the stop of a background process. Each part is in `<plugin>/references/procedures/stop/<host>.md`: `claude.md`, `codex.md`, and `opencode.md`.

## The two modes

A skill stops when it says to stop, to show the user a message, or to escalate to the user.

Before the terminal message or issue act, when useful task incident evidence exists, apply
`<plugin>/references/procedures/lesson-capture.md`. Reuse a checkpoint already handled in the turn.
This adds no repair attempt. An entry read denial or another access stop takes precedence:
perform no capture access that the stop prohibits. A capture block leaves the original terminal
act and its order unchanged.

Before a stop in either mode, apply `<plugin>/references/procedures/stop/check.md`: a stop stays only for an act
outside the session (its class 3).

- **In an interactive session**, which has no step text: show the user the message, and stop.
- **In a step session**, which the daemon started with its step text: hand the stop to the issue
  (`<plugin>/references/procedures/stop/step-session.md`). With `- unattended: yes` in its header,
  `<plugin>/references/procedures/stop/unattended.md` applies before the stop.

The message of a block (a denied path, a missing tool, or an unsupported operation) names the
exact block and the setup action. The block stops only the work that depends on it: continue each
independent check.

In either mode, after an exit 6 of an `issue <n> <act>`, a partial write can remain. Read
`celetis --agent <host> issue <n> state`, keep the repair that the line of exit 6 names for the
maintainer, and do not run the act again blindly.
