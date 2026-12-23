# Migrate a decision store

The input `migrate` changes a store with records in the old form into a store of current records.

## Who and where

The product maintainer runs the migration in an interactive session, in a checkout of the project.
An example is the lane worktree of a `chore` issue. The migration runs only on this input, never at
a read.

A step session, which the daemon started with its step text, changes no file on this input. It
stops by `<plugin>/references/procedures/stop/stop.md`, "The two modes". Its stop names the interactive
invocation `/celetis:record-architecture-decisions migrate`.

A product ADR policy in `AGENTS.md`, or the document that it names, wins over the migration. When
the policy conflicts with the migration, name the conflict and stop with no change.

Run `git status --porcelain` before the steps. When it prints a line, name each dirty path and
stop.

## The steps

`<plugin>/references/procedures/project-context.md`, "The decision records", defines the old form.
Before each create, edit, or delete, also a citation edit, apply only the path check of
`<plugin>/skills/record-architecture-decisions/SKILL.md`, "Write". The migration
changes no decision, so it does not apply the constitution check.

1. Find each record in the old form, and each later record that names an older one.
2. For each older record that a later record replaces in part, remove the replaced clauses from it.
   Move a dropped approach worth keeping into its `## Alternatives considered`. Each record keeps its
   number and its own current decision. Update each citation of a removed clause by
   `<plugin>/skills/record-architecture-decisions/SKILL.md`, "Citations".
3. Remove each `## Supersedes` section and each superseded status. Update each citation of the
   removed text by `<plugin>/skills/record-architecture-decisions/SKILL.md`, "Citations".
4. Delete each record with no current decision left, and each record that only restates a rule that
   a check enforces. A record that a check enforces only in part keeps the why and the part that no
   check enforces. It names the check in `## Confirmation`. A record in doubt stays, and the list
   of step 7 flags it. Update each citation of a deleted record by
   `<plugin>/skills/record-architecture-decisions/SKILL.md`, "Citations".
5. Find an index whose only job is to show the chains. Name it, and its generator when the product
   owns one, in the list of step 7. Delete neither file in this step. A product
   `docs/adr/README.md` stays, also when it shows the chains. The list of step 7 flags it.
6. Set `## Date` of each edited record to the date of the migration. A record with no edit keeps its
   date.
7. Before the commit, show the maintainer the list of the deleted, edited, and flagged records. The
   list also holds the citations in `CONSTITUTION.md` and the lesson store, by
   `<plugin>/skills/record-architecture-decisions/SKILL.md`, "Citations". The list also names
   each other file that the steps edit or delete. Ask the maintainer for a yes, and act on the
   reply:

| Reply | Act |
| --- | --- |
| Yes, in any words | Delete the index and the generator of step 5. Then commit only the changed files of the list, with the subject `docs(adr): migrate to current decision records` |
| A change of the list, in any words ("keep ADR-NNNN") | Make the change, show the whole list again, and ask again |
| No, in any words | No commit; say that the changes stay uncommitted in the tree |
| A reply and another request | Act on the reply by its row. Then do the other request as usual, outside the migration commit |
| Both, an unclear reply, or a reply that picks nothing | Ask again |
| An unrelated request | Do it as usual; the question stays open, with no commit |

The commit goes on the current branch. The project lands it by its normal landing.

## Nothing to migrate

With no record in the old form and no record to delete, say so and make no commit.
