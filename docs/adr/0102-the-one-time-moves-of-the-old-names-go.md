# The one-time moves of the old names go

## Date

2026-12-13

## Related

- [Issue #275](https://github.com/ddinkov10/celetis/issues/275): the spec (the body of the issue) and the
  [plan comment](https://github.com/ddinkov10/celetis/issues/275#issuecomment-6800292234). In this record, "Approaches"
  and "Prior art" name parts of the spec. The plan comment holds the list of what stays and the scenarios of the build.
- [Issue #141](https://github.com/ddinkov10/celetis/issues/141): the rename that ADR-0075 records, and the moves of
  its old names.
- [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md): it adds one move of the setup
  record, an exception to Decision 4. Decisions 1 to 3 stay.
- [Issue #99](https://github.com/ddinkov10/celetis/issues/99): the cleanup of the old launcher `scripts/celetis`.
  [Issue #293](https://github.com/ddinkov10/celetis/issues/293) merged it into #275.
- [ADR-0070](0070-automatic-runtime-state-migration.md): the conversion rule for runtime records. Its conversions of
  the session record and of the queue record from schema 1 to schema 2 stay. The conversion of the run record from
  schema 2 to schema 3 (#290, ADR-0099) stays too.
- Records that hold an old name:
  - [ADR-0017](0017-setup-writes-the-wiring-of-a-product-project.md), "A record holds the ownership": it names the
    record path of its time. The current path is the one that ADR-0075 gives.
  - [ADR-0018](0018-setup-proposes-and-tests-the-worktree-setup.md), "The marker means that a script ran": it names
    the marker of its time. Its marker rule stays: the marker is written only after a script that is not empty ran.
  - [ADR-0030](0030-the-installed-plugin-owns-the-entrypoint.md), "Existing launchers … need a reviewed manual
    cutover": [ADR-0031](0031-plugin-development-is-independent-of-adoption.md) holds the current rule of a product
    cutover.
  - The old names in the other records are names of their time (ADR-0075, "Consequences").
- `engine/lib/state.ts`, `engine/lib/worktree.ts`, `engine/lib/quota-recovery.ts`, `engine/lib/run-record.ts`,
  `engine/lib/setup-record.ts`, `engine/setup.ts`, and `plugins/celetis/docs/setup.md`, "Review old wiring".

## Context

ADR-0075 renamed the workflow, the daemon, and a run. One-time moves kept the state of the products of that time: the state folder and the lock refs, the worktree marker, the setup record, and the schema-1 records
(issue #141). The cleanup of the old launcher `scripts/celetis` (ADR-0030, issue #99) left a similar check in setup:
a search of the tracked callers, and two warnings. The move code stayed until #275 removed it.

The maintainer decided on 2026-11-11 that the window of the move has ended: "every new product will make brand new
setup" (the `## Human steps done` comment of
[#275](https://github.com/ddinkov10/celetis/issues/275#issuecomment-6793448693)). So the moves serve only old
products. The code costs reading time, and the caller search warns on each setup run about each tracked file that only
mentions `scripts/celetis`. In this repository that is 12 ADRs and three current files (spec, "Problem").

## Constraints and evidence

- Prior art (spec, "Prior art"): Django 5.2 deletes a squashed migration in a second release, "once you are sure all
  instances of the codebase have applied the migrations you squashed". The Kubernetes deprecation policy keeps the
  decoding of persisted data for good. The maintainer's decision and principles choose the Django order (spec,
  "Approaches").
- This repository has moved. The assistance comment of 2026-11-07
  ([#275](https://github.com/ddinkov10/celetis/issues/275#issuecomment-6711685492)) reads its state: the new state
  folder and the new lock refs, a run record of schema 2, no schema-1 recovery record, and the tracked wiring
  `.claude/celetis/wiring.json`. It also names what keeps an old name: the marker of the worktree of #26, and the
  tracked old wiring on the branches of #127, #241, and #26, which come from the time before #141.
- The setup record of this repository holds no removed claim (spec, "Old records with removed scopes", read on
  2026-11-11).

## Decision

1. **These moves go.** The move of the state folder and the lock refs. The rename of the old worktree marker. The move
   of the setup record. The conversions of the recovery record and the run record from schema 1. The caller search of
   setup, the launcher check, the `.gitattributes` check, and the two scopes of the old launcher in the setup record
   (the whole file `scripts/celetis` and the `.gitattributes` line). The old flow lines, with their flow scope of the
   setup record, the flow check of the report of old wiring, and the lines of the setup document. The maintainer
   decided their removal on 2026-11-11 in the specify session.
2. **Old state is not read, or it meets a refusal that exists today.**
   - Not read: the old state folder, the old lock refs, the old marker, and the old record file. A repository with
     only the old names starts with empty state, and a worktree with only the old marker reads as not set up. A project
     with only the old record reads as a project with no record, and setup writes a new one.
   - The existing refusals: a schema-1 recovery record (`invalid or obsolete recovery record`), a schema-1 run record
     (`the record has another schema`), and a setup record with a removed claim (`unsupported whole-file claim` or
     `unsupported entry`). No new refusal is special to old state.
3. **These stay.** The conversion of the run record from schema 2 to schema 3 (#290). The conversions of the session
   record and of the queue record from schema 1 to schema 2 (ADR-0070). `retireLines` for each recorded entry that
   setup no longer owns. In the report of old wiring, the check of the `permissions.allow` entries of the entrypoint
   and the check of `enabledPlugins.celetis@celetis`, with the allow item form of `engine/lib/setup-record.ts`. The
   line `docs/lessons/_pending/` of the scope of the setup record in `.gitignore`.
4. **No new compatibility path.** There is no alias, no fallback read, and no refusal that is special to old state. One
   exception holds: the move of the setup record `.claude/celetis/wiring.json` to `.celetis-lock.yaml` (ADR-0195).
   This decision holds for the old names of this record only. It is no rule for a later change:
   [ADR-0199](0199-a-major-version-from-v4-keeps-what-its-releases-left-working.md) holds that rule.

## Alternatives considered

- **Keep the readers of old stored data for good** (approach 2 of the spec; the Kubernetes pattern). It serves a
  product that skipped the update of #141. It conflicts with the decision of the maintainer that the window ended, and
  with the principle to remove obsolete paths.
- **Replace the moves with a special refusal of old state** (approach 3). It tells an old product what to do, but it is
  a new compatibility path that stays in the code, against the same principles.

## Consequences

- The code and the documents of the engine no longer describe a move. Each setup run no longer warns about a file that
  only mentions `scripts/celetis`.
- An old daemon that still runs is not seen, because it locks under the old refs. So it must end before the update.
  Nothing refuses a new daemon beside an old daemon, because they lock under different refs. Both can take one issue.
- A product that skipped the update of #141 loses its quota waits, queue, run records, agent order, and usage records.
  Its setup record or its worktree marker reads as missing.
- In this repository, the next `worktree` run for #26 runs the worktree setup again, because only the old marker is
  there. A merge of an old branch of #127, #241, or #26 brings the old record file back as an unowned file.
- A setup record with a removed claim refuses setup. Its owner repairs it by hand.

## Reconsider when

- A product must still move from the names before #141.
- The engine before this record still has the move, and a product needs it.
