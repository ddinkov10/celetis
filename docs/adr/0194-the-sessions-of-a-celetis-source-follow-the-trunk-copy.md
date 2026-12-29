# The sessions of a Celetis source follow the trunk copy

## Date

2026-12-29

## Related

- [Issue #479](https://github.com/ddinkov10/celetis/issues/479): the spec (the body of the issue, `Spec: 2026-12-10`).
  In this record, "approach A" to "approach D" name approaches of that spec.
- [ADR-0148](0148-a-session-server-follows-the-installed-engine.md): this record replaces its Decision preamble,
  Decision 1 step 0, its Decision 8, its Consequences, and its `Reconsider when`. Decisions 2 to 7 stay.
- [ADR-0177](0177-the-celetis-source-runs-its-own-engine-and-skills.md): this record replaces its Decision 3 and its
  Decision 4. Decisions 1, 2, and 5 to 9 stay.
- [ADR-0090](0090-a-contract-version-replaces-the-same-revision-rule.md): the contract version and the digest, and the
  shape of `engine/lib/contract/versions.json`.
- [ADR-0150](0150-the-engine-checks-its-records-on-disk-with-zod-schemas.md): the run record and the coordinator record
  on disk. The new field is optional, so no schema number changes.
- [ADR-0092](0092-the-check-for-a-removed-version-folder-reads-the-engine-entry.md): `versionFolderGone`, which the pick
  keeps.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this record adds no Codex work and no
  Codex check.
- [ADR-0224](0224-a-chief-session-decides-for-the-maintainer.md): the chief record keeps the engine folder of its session, and `daemon status` prints its revision.

## Context

In a Celetis source checkout, each landing installs a new trunk copy and moves the daemon to it (ADR-0177). The cleanup
kept the three newest folders, the folder that `current` names, and the folders of the live daemons. A run session and
the coordinator session keep the plugin folder and the MCP server of their start revision. The old daemon ends at the
handover, so the next cleanup removed that folder. Each tool call then refused with
`celetis: an update removed the engine version of this session; start a fresh session`. On 2026-12-09 this happened to
the coordinator session and to three run sessions after five landings.

The coordinator session had a second injury. It held a wait inside its turn for three hours. The daemon types a note
only into a settled tab, so no note reached the coordinator while two runs waited.

## Constraints and evidence

- `pickEngine` of `engine/lib/mcp/engine.ts` runs before each call. Only `inSourceCheckout` of
  `engine/lib/source/source.ts` reaches its source branch, and that check reads the trust mark of the global Git config
  (ADR-0177, Decision 1).
- `versions.json` of another revision is data. A file that is missing, is not JSON, or has another shape does not serve.
  Its shape stays the interface of ADR-0148, Decision 4.
- The start root is a clone of the main checkout, so its Git folder is no common folder. The server reads the trunk-copy
  paths from the shape of its own root: `<common>/celetis/versions/<revision>` gives `<common>/celetis/current`. The
  pick reads that store only when it is the Git common folder of the checkout of the call. A store of another tree
  could let a folder choose the engine that runs a call.
- The process state of a session comes from `processState` of `engine/lib/process/identity.ts`, with the PID and the
  start time of its record. A failed read is not an exit.
- The install writes a version folder complete or absent (ADR-0042, ADR-0092). The cleanup renames a folder before it
  removes it, so a live call must keep its folder from the rename.
- Prior art, read on 2026-12-10. rbenv resolves the tool version at each invocation. Kubernetes, Docker, and Nix remove
  only versions that no live consumer reaches. The spec's `## Prior art` holds the sources.
- No check of a real session ran the follow when this record was written. The plan of the issue holds the lab check.

## Decision

The maintainer picked approach A on 2026-12-10. A session of a Celetis source follows the trunk copy at each call. A
landing keeps the folder of each live session. The coordinator ends its turn after each report.

1. **The pick of a call.** `pickEngine` runs these steps for a server that does not run from the install. It applies
   when the `checkout` of the call is a Celetis source checkout.
   1. It reads `current` of the trunk-copy store when its own root has the shape
      `<common>/celetis/versions/<revision>`. That `<common>` must be the Git common folder of the checkout of the call.
      It runs that root when its `versions.json` serves the contract and the digest of the start entry.
   2. Else it runs its own root while the folder of its engine exists (`versionFolderGone` is false).
   3. Else the call refuses, with code 3 and the line
      `celetis: an update removed the engine version of this session; start a fresh session`.

   A root of another shape, such as the folder of a lane checkout, has no trunk copy, so step 1 does not apply. A call
   whose `checkout` is in no Celetis source checkout keeps the pick of ADR-0148. The tool list and the schemas stay
   those of the start revision, so a new tool shows only in a fresh session.
2. **The keep of a live folder.** The daemon records the start revision of each session that it starts. The run record
   holds it as `session.revision`, and the coordinator record and the chief record hold it as `revision`. The fields are optional, so an
   older record reads as absent. `celetis daemon status` prints the revision of each run, of the coordinator, and of
   the chief.

   `liveSessions` of `engine/lib/install/live-sessions.ts` reads the run records, the coordinator record, and the chief record of the
   state folder at a landing. A session is live when its record is not `finished` and its barrier is absent or its process
   runs. A finished record, a record with no session, and a gone barrier keep nothing. A record that is unreadable, of
   an older shape, or of a failed process read gives `null`. The cleanup then removes no folder.

   `installTrunkCopy` of `engine/lib/source/trunk.ts` passes that set with the folder that `current` names.
   `installVersion` removes a folder only when the set is not `null`. The cleanup takes no live session from a status,
   because the status of an older daemon has no such field. The user install passes an empty set, so a product checkout
   does not change.
3. **The turn of the coordinator.** The skill `coordinate` states that the coordinator ends its turn after each report.
   It never waits inside a turn for a run, a note, or a message. The daemon keeps its rule. It types a note only into a
   settled tab, because the draft of the maintainer and the exit request share that tab.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 2 Autonomous steps: each session keeps its tools and its plugin text across a landing. No fresh session and
  no assist session is needed to continue the step.
- Tension: 3 Verified landing: the trunk copy that a session follows passed the verify gate at its landing. A session
  can run a newer engine mid-step than the one its step started with. The contract guard bounds the pair.
- Hard limits and non-goals: none touched. The change approves no update and installs no release. The trunk copy is not
  an installation for the user.

## Alternatives considered

- **B. A private copy of the version folder per session.** Not picked: the copy costs disk and setup time per session,
  and the session never follows the trunk. A fix then waits for a fresh session.
- **C. A front proxy server.** Not picked: ADR-0148 rejected this proxy for the same injury. It needs a client
  dependency, a supervisor, and a second protocol boundary.
- **D. A larger retention window.** Not picked: it is no rule, only a wider window, and the incident came after five
  landings.
- **A keep set from `celetis daemon status`.** Not picked: a cleanup that read the status of an older daemon would prune
  the folder that this change keeps.

## Consequences

- A source session that starts before four landings keeps a working engine and its plugin folder. Its calls run the
  trunk copy while that copy serves the start entry.
- A call can run an engine that is newer than the skills of its session. A command whose arguments change without a
  contract change can surprise the step.
- A live session keeps its folder from the rename of the cleanup. A session that ends frees its folder at the next
  landing.
- The kept set grows with the number of live sessions, not with the number of landings.
- The coordinator rule is agent text, not enforcement. A session that ignores it holds a note again.
- Not checked: Codex (ADR-0146), and the follow of a real session across landings. The lab check of the plan covers the
  second part.

## Reconsider when

- A landing moves the engine often enough that each session runs a newer engine than its own skills.
- A tool must reach an open session. This record adds no `list_changed` notification and no proxy.
- The cleanup keeps a folder that no live session reaches, or the state folder grows without bound.
- Work starts on making Codex sessions follow the trunk copy.
