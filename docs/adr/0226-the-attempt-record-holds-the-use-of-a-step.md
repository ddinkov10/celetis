# The attempt record holds the use of a step

## Date

2026-12-29

## Related

- [Issue #373](https://github.com/ddinkov10/celetis/issues/373): the spec (the body of the issue), with its external facts, its approaches, and its risks.
- `engine/README.md`, "The attempt record": the field, each `null`, and the limits.
- `plugins/celetis/docs/compatibility.md`, "The exceptions", exception 7: the way back to an older release.

## Context

Celetis recorded the start and the end of each step attempt, but no record held its cost, its tokens, its waits, or its child agents. The host has these values in its own session files. The board needs them to show which steps take too much time or money.

## Constraints and evidence

- The host deletes its session files, so a later read finds nothing. The spec of #373 gives this as a reason for the save.
- The session files of this project were 7.2 GB in 2,607 files (the spec of #373).
- The format of a Claude Code session file is internal and can change in any release. Source: https://code.claude.com/docs/en/sessions
- Claude Code computes the cost at list price. It is not the bill of a Pro, Max, or Ultra plan. Source: https://code.claude.com/docs/en/costs
- In 79 of 84 matched step sessions, the last write came 2 to 13 seconds before the recorded end (the spec of #373). So the file is usually complete when the daemon reads it. A killed session can have no cost line, and its cost is then `null`.
- The compatibility promise covers major 4. The field is optional and the schema number stays 1, so each old record stays valid.
- Prior art: Langfuse records the tokens and the cost with each generation when the generation is written. Source: https://langfuse.com/docs/observability/features/token-and-cost-tracking

## Decision

The maintainer chose Approach 1 of #373. The body of the issue records it: "Save the use at the end of each step (picked by the maintainer)."

1. The attempt record has one optional field `use`. The daemon stays the only writer.
2. The daemon writes the end first. Then it reads the session one time and writes the record again.
3. The run keeps the session ID of each attempt in memory. It takes the ID from the start or the adoption of the session, or from the usage watch. The act that records the end does not read the session record of the issue. An assist session writes no such record, so that read can give the ID of another attempt.
4. The read has a limit of 30 seconds. A failed or late read leaves the end and the run unchanged, and the event record gets one entry.
5. The board takes the use from the attempt records and never from a session file.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the maintainer sees where the path of a change takes time and money.
- Serves: 4 Product neutrality: the record names steps, issues, and hosts, and no part of a product.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **Save the use at the end of each step (picked).**
- **Read the sessions when the board opens.** Old steps also get a cost while their files exist. The files are large, so it needs a cache. A format change of the host can remove the costs of all steps. Rejected.

## Consequences

- The board stays fast, and the values stay after the host deletes the session.
- A format change of the host affects only new steps. Their use can then be absent, incomplete, or wrong.
- A step that ended before this change has no use.
- The next act of a run waits up to 30 seconds more after an attempt ends.
- The two OpenCode commands of the read do not take the limit. Each has its own limit of 60 seconds, so they can run for up to 90 seconds after the run went on.
- An older engine refuses a record with `use`. Exception 7 of the compatibility promise permits this.
- **Not checked:** Codex (ADR-0146). Its adapter gives no use.

## Confirmation

`tests/integration/run-ends.test.ts` checks the use for the outcomes, an adopted session, an assist session, and a failed or late read.

The file `tests/integration/attempt-use.test.ts` checks the write of the record and the read of the Claude Code session files.

## Reconsider when

- A host gives the use of a session through a stable interface.
- The limit of 30 seconds delays runs in practice.
