# The engine binds dispatch report identity

## Date

2026-12-07

## Related

- [Issue #171](https://github.com/ddinkov10/celetis/issues/171).
- [The observed stop on #166](https://github.com/ddinkov10/celetis/issues/166#issuecomment-6501883048).
- `engine/dispatch.ts`, `engine/lib/dispatch-record.ts`, and [Dispatch records](../../plugins/celetis/docs/capability.md#dispatch-records).

## Context

The command already selects a private record with the running host and validated host session
environment. Asking the agent to repeat that identity creates a second input for the same fact.
On #166, a task name in the report's session field stopped implementation after a native spawn
and required the maintainer to clear the hold.

## Constraints and evidence

The maintainer reports repeated failures of this kind. The observed #166 stop identifies the
wrong value and the actual session. A scratch probe on the unchanged checkout rejects a report
that supplies only call and outcome with `invalid report.host`. Dispatch IDs are issued inside
the selected record, and reports cannot complete an unknown ID there. The record loader checks
the host and session before an act can mutate it.

## Decision

On Codex, an execution report contains exactly `call` and `outcome`. On Claude Code and OpenCode there is no report: the host hook records the execution (ADR-0185). Keep host/session identity once,
in the engine-owned record. The active command selects that record; its dispatch ID must exist
there. Preserve the exact report, provenance, action checks, counters, and immutable evidence.

Use record schema 2 for the changed stored report shape. A dispatch record of schema 1 becomes
schema 2 at its access boundary: the report host and session must match the enclosing record and
the active binding, and then only those duplicates go (ADR-0070). The CLI result envelope remains
schema 1.

## Alternatives considered

- Add stronger prompt reminders or expose the identity for copying: this retains the second
  input and the same failure mode.
- Correct the evidence of an identity mismatch after submission: this changes rejected evidence.
  A retry after a mismatch is the recorded repair, a new dispatch, and a repeated mismatch still
  stops setup (ADR-0176).
- Accept both report formats: this keeps an obsolete path and two sources for one identity.

## Consequences

On Codex, agents cannot invent a current session field in valid report input. Cross-session and cross-host
dispatch IDs refuse as unknown in the selected record. Missing or invalid environment identity
still stops setup. Native mismatches still save their evidence. A mismatch of a repair, and a first
mismatch until its repair is issued, stop dependent work (ADR-0176).

On Codex the engine still validates agent-reported calls; this does not add independent native enforcement or
prevent a consistently false report. The guarantees still depend on the actual host environment
reaching the command.

## Reconsider when

- A supported host supplies independently verified execution events that replace agent reports. Met on Claude Code and OpenCode (ADR-0185); open for Codex.
- A dispatch must intentionally move between host sessions, with a defined authority transfer.
