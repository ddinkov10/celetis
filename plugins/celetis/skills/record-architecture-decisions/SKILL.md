---
name: record-architecture-decisions
description: Use when a decision is significant enough that a future maintainer must know why it was made — hard to reverse, surprising without context, and chosen among real alternatives. The input `migrate` migrates a chained store to current records. Not for routine work, obvious choices, lane-type verdicts, or a harness learning-loop.
---

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

# Record Architecture Decisions

The read/write tool for `docs/adr/`. The store holds one record for each decision, and each record
holds the current decision in whole. Decisions here are architectural: durable choices about
why a subsystem or the harness is shaped as it is (a structural split, a cross-component contract, an
engine or scheme choice) — the things code cannot express. This is harness-level memory; it is not a mechanical learning-loop that
auto-promotes facts from runs.

## Guidance and store

Before a read or write, read `<plugin>/skills/record-architecture-decisions/README.md` and
`<plugin>/skills/record-architecture-decisions/template.md`. Honor product ADR policy in `AGENTS.md` or the document it names.
Preserve existing product `docs/adr/README.md` and `docs/adr/template.md` without rewriting or
deleting them.

A confirmed missing `docs/adr/` means no records. A read creates no store. Validate existing ADR
records against the record format in the plugin template and the product policy. The
`## Confirmation` section is optional, and a record without it is valid. A record in the
old form (`<plugin>/references/procedures/project-context.md`, "The decision records") is a valid
record of the old format, not a malformed record. An access
failure or a malformed record is an error: report its path and cause, then stop before writing.

The input `migrate` follows `<plugin>/skills/record-architecture-decisions/migrate.md`. Each other
input is a read or a write.

## Read

When classifying an issue — at triage or inside a lane — search the ADR store for
decisions that bear on the verdict:

1. If the store exists, list its records and search for relevant terms.
2. Follow `<plugin>/references/procedures/project-context.md`, "The decision records".
3. Read each matching ADR's `Decision` and `Reconsider when`. A decision whose premise just became
   false (per `Reconsider when`) must not be inherited — re-evaluate and flag it. When
   `CONSTITUTION.md` exists, also flag an ADR whose decision conflicts with it, the same way; the
   first sentence of `<plugin>/references/procedures/constitution.md`, "A conflict", defines a
   conflict. The read only flags the ADR: the stop and the question of that section are for a
   decision that a decision document of a step records.
4. State in your handoff which ADRs you consulted and how each affected the verdict.

## Write

An ADR is for a decision a future maintainer must know. All THREE must hold:

1. **Hard to reverse** — the cost of changing the decision later is meaningful.
2. **Surprising without context** — a future reader will look at the code and wonder why it is this way.
3. **The result of a real trade-off** — genuine alternatives existed and one was picked for specific reasons.

If any one is missing, do not write an ADR; state "no ADR needed". A lane-type verdict (which of
`/celetis:bug`, `/celetis:hotfix`, `/celetis:feature`, `/celetis:chore` an issue takes) fails all three — never an ADR. Routine maintenance, implementation detail, and choices the code already
makes obvious are not ADRs.

A record holds one decision and its reasons. It states what the code does only as far as the why
needs it. Where a check enforces the rule, the record names the check in `## Confirmation` and gives
the why. It does not restate the rule.

Check the path of each file before a create, an edit, or a delete, also a citation edit. The path
and its parent paths must be in the project and must not be symlinks. When a check fails, stop
before the commit. Name the path and each file that the run already changed.

Write by these acts:

1. When all three hold, find the record of the decision. When it exists, edit it in place, with the
   same number and file:
   - Rewrite the decision and the reasons to the current state.
   - Move the dropped approach into `## Alternatives considered`, with the reason it was dropped.
   - Set `## Date` to the date of this change.
   - Apply `<plugin>/references/procedures/constitution.md` again, and rewrite `## Constitution`.
   - Add, rewrite, or remove `## Confirmation` by the condition of the template. It never names a
     check of the old decision.
   - Update each citation of a removed clause or section by "Citations".
2. When all three hold and no record exists, create one. Create `docs/adr/` only then. Copy the
   plugin template to `docs/adr/NNNN-short-title.md` and fill every section. Before filling the
   sections, apply `<plugin>/references/procedures/constitution.md`; omit the `## Constitution`
   section of the template when the project has no `CONSTITUTION.md`. Omit `## Confirmation` by the
   condition of the template too.

   For `NNNN`, first run `git rev-parse --is-shallow-repository`. When it prints `true`, run
   `git fetch --unshallow`. When the fetch fails, report its error and stop before the write. Then
   take the highest four-digit number of a file name in `docs/adr/` and in the output of this log:

   ```sh
   git log --format= --name-only -- docs/adr/
   ```

   Add one. Use `0001` when both give none. In a repository with no commit, this log fails with
   `does not have any commits yet`, and the history gives no number. A number of a deleted record
   is never used again, so an old citation never points at a different decision.
3. When a recorded decision no longer applies at all, or no longer meets all three, delete its
   record. Update each citation of it by "Citations".
4. When a change of one record makes a clause of another record false, edit that clause too. Set
   the `## Date` of that record to the date of this change.
5. Commit with the subject `docs(adr): <topic>`; no commit when no record changed.

A write into a store that has not migrated
(`<plugin>/references/procedures/project-context.md`, "The decision records") goes on. Name the
migration once, as that section says.

## Citations

A citation of a record is its number (`ADR-NNNN`), its file name, or its title, in a tracked text
file of the project. Find the citations of a record with this search:

```sh
git grep -n -I -F -e '<ADR-NNNN>' -e '<file name>' -e '<title>'
```

Each value of the search is data, not a command. Pass each value as one argument, with each single
quote in it written as `'\''`. Read each match of a title before an edit. A short or common title
can match text that does not cite the record.

A match that names another store, such as "ADR-0031 of the plugin `celetis`", is not a citation of
the project's store. Skip it. A citation of a section or a clause that a change removes is a
citation too.

Update each citation in the documents, the agent text, the code, and the other records. Point it to
the record that now holds the decision, or remove it. Do not edit the citations in these files,
which have their own owner:

- `CONSTITUTION.md`: only the maintainer amends it, with `/celetis:constitution`.
- The lesson store `.celetis/lessons/`: only a lesson review changes a lesson.

List each citation in them for the maintainer, in the report of the write or the migration.
