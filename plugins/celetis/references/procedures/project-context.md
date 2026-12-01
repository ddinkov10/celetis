# The project context

The grounding reads of a change, before the step that designs, plans, debugs, or edits it.
`bug`, `chore`, `hotfix`, `plan`, and `specify` cite it.

Read, in the checkout of the lane:

- `AGENTS.md` — the architecture of the project.
- the `AGENTS.md` of each subsystem that the change touches, or likely touches.
- the lessons — run `celetis --agent <host> lesson-store read active`. It validates this
  checkout's lesson files. Scan its `active` records for lessons matching this change
  and read each match in full; its `files` entry holds the validated text and digest. A
  `history` record is evidence of past guidance, never a current instruction. A link between
  lessons is a lead to check, not a rule.
- `docs/adr/` — the decisions that bear on the change, by "The decision records" below; factor
  them in.

A confirmed missing ADR store means no recorded decisions. An empty `active` list means no
lessons. Create no store paths during grounding. Access failures and format failures in an
existing store are errors: report the path and cause instead of treating the store as empty.
A nonzero exit of the lesson read is such an error.

Surface the traps of those subsystems as constraints on the change early, so that the change
cannot violate them; a spec, a plan, or a report that the step writes carries them.

## The decision records

A record holds its current decision in whole. Read the records that bear on the change, and merge
no chain.

The old form is a `## Supersedes` section, or a status line or field whose value names a superseded
or replaced state. Examples are a Nygard `Status` and a MADR `status`. A store with one such
record has not migrated. Use each record as it stands for the task, and follow the chain that the
old form names. The old form is a valid record.

When the store has not migrated, name the migration `/celetis:record-architecture-decisions migrate`
once per session. Name it to the person in an interactive session, and in the handoff of a step
session. Do not migrate on your own.

A change that makes a recorded decision false, or narrows it, updates that record in the same
change. Use the `Write` of the skill `record-architecture-decisions`. The step that designs or
plans the change finds the record at this read. The plan holds the task that edits the record. A
lane with no plan edits the record in its own session. No gate checks this rule.
