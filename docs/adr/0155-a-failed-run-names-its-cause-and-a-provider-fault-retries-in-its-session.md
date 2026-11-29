# A failed run names its cause and a provider fault retries in its session

## Date

2026-11-29

## Related

- [Issue #372](https://github.com/ddinkov10/celetis/issues/372): the spec (the issue body, `Spec: 2026-11-29`). "Approach A", "Approach B", and "Approach C" name its approaches.
- [The plan of #372](https://github.com/ddinkov10/celetis/issues/372#issuecomment-7253604298): the tasks and the constants of the retry.
- [The Premise proof of #372](https://github.com/ddinkov10/celetis/issues/372#issuecomment-7253779434): the hc status and the send after a `StopFailure` on the installed Claude Code 2.1.332.

## Supersedes

Only these clauses change. The records keep their historical text and evidence.

- [A coordinator session steers the runs for the maintainer](0097-a-coordinator-session-steers-the-runs-for-the-maintainer.md), in part:
  - in "Constraints and evidence", the sentence "The daemon still types only the exit request, the notes, and the sends of the coordinator session, and it types them in one sequence for each terminal (Decision, point 4)." The daemon also types the automatic `Continue.` of a provider fault into the live step session, in the same sequence for each terminal.
  - in "Consequences", the item "The daemon types text into run sessions." with its trust boundary. The automatic retry is a second text of the daemon in a run session. It has no token and no header: the text is fixed, and its guards are the status read directly before the paste, the sequence of the terminal, and no `--force`.

## Context

A daemon-run step session could end or stop with no named cause. A person had to open the tab to learn why, and a short provider outage needed a person to type into the session again. The spec asks for one cause from a fixed table for each failed attempt, one recovery on the board, and an automatic recovery of a provider fault with no human act.

## Constraints and evidence

- The Premise proof: after a 529 `StopFailure`, the hc status is `error` on three reads 2 seconds apart. `hc send <terminal> --json -- Continue.` is accepted in the state `error` with no `--force`, answers `{"started":true,"status":"error","turn":1}`, and the next turn ends with a `Stop`. After a 401 `StopFailure`, the status is `blocked` with the kind `auth`, and a plain `hc send` is refused.
- The `StopFailure` hook of Claude Code gives the `error` type (the spec, "External facts"). No cause comes from the screen text.
- The search of the record store (`grep -n -i` over `docs/adr/*.md`) used these wordings: "types only", "only the exit", "types text", "types into", "type into", "no text into", "never types", "types nothing into", "sends text", "daemon sends", "hc send", "Continue.", "automatic retr", "retries by itself", "StopFailure", "server_error", "529", "overloaded", and "provider fault". The matches in decision clauses are in "Supersedes". These other matches stay true after the change, or are no decision clause:
  - ADR-0097, "Decision", point 4: "After the exit request began, no text goes into the session". The retry types nothing after the exit request began.
  - ADR-0106, "Supersedes", the sentence "The engine still types no text into a host dialog, and no key into a run session." The retry types only at `idle`, `done`, or `error`, never at `blocked`, and it presses no key.
  - ADR-0080, "Decision", "no key to a dialog", and the same clause in ADR-0113: true for the same reason.
  - ADR-0128, "Related", the sentence "The daemon still types only the exit request, the notes, and the sends." It is context, not a decision clause, so it stays out.
  - ADR-0028 and ADR-0042 say "no automatic retry" about the plugin updater. They are about another operation.

## Decision

1. **One cause table.** `engine/lib/failure/failure.ts` maps each recorded `StopFailure` type and the session-end facts to one of five causes: Provider fault, Setup fault, Setup fault (no start), Broken session, and Unknown. `rate_limit` stays outside the table and keeps the usage-limit recovery.
2. **The retry of a provider fault in its live session** (Approach A). A provider fault gets `Continue.` at 60 seconds and at 300 seconds after the fault that it answers. A retry never fires before the start of the watch that schedules it, so a daemon that takes over a run keeps the count and the time of the fault, and sends nothing before its own watch starts. A third provider fault of one series, a skipped retry, or another cause in the series stops the retries.
3. **The send.** In the sequence of the terminal that the exit request also uses, the run reads the terminal again and types only at `idle`, `done`, or `error`, with `hc send <terminal> --json -- Continue.` and no `--force`. At `working` or `blocked` it types nothing and writes `skipped`. A failed read types and writes nothing. The run writes the retry entry as of unknown result before the send and the result after it, so a crash never repeats a send. A Stop request, the start of the exit request, and each end of the session type nothing.
4. **The record.** The hook is the only writer of the failure observations, and the daemon is the only writer of the retry entries, each under the capture lock. The status row shows the open failure and the retry that waits. The attempt end is written once, after the resolve, with the outcome `failed` and the cause when the step made no progress.

## Constitution

- Serves 2, Autonomous steps: a provider fault recovers with no act of the maintainer, and each other failure names the act outside the session.

## Alternatives considered

- **B. End and restart every time** (Approach B). Each failure ends the attempt with the existing proof, and a retry is a new session of the same step. Rejected: each provider fault loses the conversation context and closes the tab.
- **C. Read the error from the terminal screen** (Approach C). Rejected: screen text is fragile, and the lesson "tell an exit by the state sequence, not by the screen text" forbids it.

## Consequences

- The daemon types a second fixed text into a run session. A `Continue.` can join an unsent draft of the maintainer in the composer, as the exit request can.
- An unknown result of the send counts as an answered fault: the run never types `Continue.` twice for one fault.
- Codex and OpenCode record no failures, so they never retry, and their failed attempts get Unknown.

## Reconsider when

- Claude Code changes the hc status after a `StopFailure`, or stops accepting a typed prompt in the state `error`.
- A provider fault needs more than two retries, or other delays.
