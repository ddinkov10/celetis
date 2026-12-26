# A failed run names its cause and a provider fault retries in its session

## Date

2026-12-26

## Related

- [Issue #372](https://github.com/ddinkov10/celetis/issues/372): the spec (the issue body, `Spec: 2026-11-29`). "Approach A", "Approach B", and "Approach C" name its approaches.
- [The plan of #372](https://github.com/ddinkov10/celetis/issues/372#issuecomment-7253604298): the tasks and the constants of the retry.
- [The Premise proof of #372](https://github.com/ddinkov10/celetis/issues/372#issuecomment-7253779434): the hc status and the send after a `StopFailure` on the installed Claude Code 2.1.332.
- [Issue #632](https://github.com/ddinkov10/celetis/issues/632): the spec of the card of a session (the issue body, `Spec: 2026-12-26`). An unattended `specify` session decided item 5.

## Context

A daemon-run step session could end or stop with no named cause. A person had to open the tab to learn why, and a short provider outage needed a person to type into the session again. The spec asks for one cause from a fixed table for each failed attempt, one recovery on the board, and an automatic recovery of a provider fault with no human act.

## Constraints and evidence

- The Premise proof: after a 529 `StopFailure`, the hc status is `error` on three reads 2 seconds apart. `hc send <terminal> --json -- Continue.` is accepted in the state `error` with no `--force`, answers `{"started":true,"status":"error","turn":1}`, and the next turn ends with a `Stop`. After a 401 `StopFailure`, the status is `blocked` with the kind `auth`, and a plain `hc send` is refused.
- The `StopFailure` hook of Claude Code gives the `error` type (the spec, "External facts"). No cause comes from the screen text.
## Decision

1. **One cause table.** `engine/lib/failure/failure.ts` maps each recorded `StopFailure` type and the session-end facts to one of five causes: Provider fault, Setup fault, Setup fault (no start), Broken session, and Unknown. `rate_limit` stays outside the table and keeps the usage-limit recovery.
2. **The retry of a provider fault in its live session** (Approach A). A provider fault gets `Continue.` at 60 seconds and at 300 seconds after the fault that it answers. A retry never fires before the start of the watch that schedules it, so a daemon that takes over a run keeps the count and the time of the fault, and sends nothing before its own watch starts. A third provider fault of one series, a skipped retry, or another cause in the series stops the retries.
3. **The send.** In the sequence of the terminal that the exit request also uses, the run reads the terminal again and types only at `idle`, `done`, or `error`, with `hc send <terminal> --json -- Continue.` and no `--force`. At `working` or `blocked` it types nothing and writes `skipped`. A failed read types and writes nothing. The run writes the retry entry as of unknown result before the send and the result after it, so a crash never repeats a send. A Stop request, the start of the exit request, and each end of the session type nothing.
4. **The record.** The hook is the only writer of the failure observations, and the daemon is the only writer of the retry entries, each under the capture lock. The status row shows the open failure and the retry that waits. The attempt end is written once, after the resolve, with the outcome `failed` and the cause when the step made no progress.
5. **The card of a session.** A session card shows the `failure` of its run row only while the failure stops the session. The status that the host reports decides this. A working session, and a session with a `permission` or `question` dialog, are not stopped. An `idle` or `done` session with a known time counts as stopped only after `HOLD_MS`. The board can see the end of a successful turn before the daemon reads the success.

## Constitution

- Serves 2, Autonomous steps: a provider fault recovers with no act of the maintainer, and each other failure names the act outside the session. A session card asks for that act only while the session is stopped.

## Alternatives considered

- **B. End and restart every time** (Approach B). Each failure ends the attempt with the existing proof, and a retry is a new session of the same step. Rejected: each provider fault loses the conversation context and closes the tab.
- **C. Read the error from the terminal screen** (Approach C). Rejected: screen text is fragile, and the lesson "tell an exit by the state sequence, not by the screen text" forbids it.
- **The card stays `failed` until a success of the attempt, a sent retry, or a Resume** (the board of #372). Rejected: it showed a working session as Failed, hid its dialogs, and offered a Resume that the daemon refuses.
- **The daemon drops the `failure` of its row while the session works.** Rejected: the row is also the condition of Resume and Start fresh, and the watch would need a second read of the terminal.
- **A host hook records the start of a prompt and ends the failure.** Rejected: it adds a record form, and an interrupted turn would lose its cause.

## Consequences

- The daemon types a second fixed text into a run session. A `Continue.` can join an unsent draft of the maintainer in the composer, as the exit request can.
- An unknown result of the send counts as an answered fault: the run never types `Continue.` twice for one fault.
- Codex and OpenCode record no failures, so they never retry, and their failed attempts get Unknown.

## Reconsider when

- Claude Code changes the hc status after a `StopFailure`, or stops accepting a typed prompt in the state `error`.
- A provider fault needs more than two retries, or other delays.
