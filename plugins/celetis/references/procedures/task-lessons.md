# Lesson rules in task context

The lesson file in the task checkout is the authority for its rule. A line in a plan is a
reference to that file. A copy in a brief is a versioned lead to that file, never another rule
store.

## Contents

- The finding
- Authoring
- Refresh
- Delivery

## The finding

1. Run `celetis --agent <host> lesson-store index <page>` for page 1. Then run it for each next
   page, up to the last page that page 1 states. Page 1 states the revision of the read in its
   header. Read each page whole. Select each lesson whose rule (its "Applies when" part and its
   action) can constrain the change, the task, its implementer, or its reviewer, or the repair
   scope. Decide from the rule body, not from the title alone.
2. Read the complete lesson file by its path (`.celetis/lessons/<name>.md`) only when a decision
   needs its incidents or its other sections.

## Authoring

After the project-context reads, select every lesson whose rule constrains the actual task, by
"The finding". Inside each affected `Task <N>` heading's body, add `**Lesson rules:**` once. For
each applicable lesson, put one line with its project lesson path and its title. The title is the
title line of its index entry:

```markdown
`.celetis/lessons/{name}.md` {title}
```

Before the tasks, the plan holds the line `Lessons read at: <rev>` once. Give it the revision in
the header of page 1 of the find. Give `none` when the header states `none`.

Put no rule body and no digest in the plan. Include every applicable lesson. Repeat a shared
lesson independently in each affected task. A task with no applicable lesson has no lesson
section. Keep principle bodies in their canonical files and carry their paths as before.

## Refresh

A boundary is the start of a task in either build flow, the start of the final review, and the
start of each repair: a task-review fix, gate repair, final-review fix, Verify fix, or landing
fix. A changed task or repair scope, re-entry, and a rebuild of a lost saved brief are also
boundaries. The engine does "Refresh" and "Delivery" for each boundary of a plan task in the subagent flow.
When its child reports that a rule conflicts with the scope, take the stop at the end of this section. At each other boundary, before an implementer or reviewer starts:

1. Run `celetis --agent <host> lesson-store rule --name <name>` in the task checkout. Give one
   `--name` for each lesson that the plan or an earlier brief of this work carries. The name is
   the file name of its lesson path without `.md`, also in a line with a digest and a copied
   body. The read gives the lessons of that checkout, not newer versions in the main checkout.
   When the plan and the earlier briefs carry no lesson, skip steps 1 and 2.
2. For each entry of the result:
   - **`active`:** carry its current `rule`, complete and unchanged, and its `digest`. This
     replaces an older copy.
   - **`superseded`:** drop its rule. It is past guidance, never a current instruction. Its
     `replacement`, when it has one, names a lesson to check with `rule`: carry that rule only
     when it constrains the task.
   - **`missing`:** a context problem.
3. Find the other lessons of the boundary. The plan revision is the value of the line
   `Lessons read at:` of the plan. A boundary that makes a whole read makes no `--since` read.
   - **A plan with no `Lessons read at:` line, the value `none`, or an exit 2 of
     `lesson-store index --since`:** run "The finding" for this boundary. This is a whole read.
   - **A task start or a re-entry of a task:** run
     `celetis --agent <host> lesson-store index --since <plan revision> <page>` for page 1, then
     for each next page, up to the last page that page 1 states. Select from its entries each
     lesson whose rule can constrain the task. The plan selection covers the lessons that did not
     change. With a usable revision, this boundary makes no whole read: run no `lesson-store index`
     without `--since`, also not to learn the command or its output.
   - **The final review, a repair, a changed task or repair scope, or the rebuild of a lost
     brief:** when the pages of a whole read of this session are still in your context, select
     from that copy and from the `--since` pages. Read those as for a task start. Else run
     "The finding" once. That read is the copy of this session for its later boundaries. When you
     are unsure that the copy is in your context, the session has no copy.

   A `--since` read of one page with no entry adds no lesson, and the boundary makes no other
   index read. That page changes no selection from the plan, or from the copy that a case above
   uses.
   Read each added name with `rule` for its digest. With no added name, skip this read.

The result is the complete rule set of the boundary. A running implementer or reviewer keeps its
brief until its next boundary.

A nonzero exit of a read, except the exit 2 of `lesson-store index --since`, or a `missing` entry,
is a context problem. Before that task or repair starts, stop by
`<plugin>/references/procedures/stop/stop.md` with the path and cause.

When a carried rule requires work outside the approved task or repair scope, or contradicts it,
keep the approved scope. Before that task or repair starts, stop by `<plugin>/references/procedures/stop/stop.md` with a resolution request. The request names the lesson path, its digest, and the conflicting part of the scope. With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md` replaces this request.
When the child of a plan task reports the conflict, the task runs already: stop before its next act. The sheet of the child gives the digest.

## Delivery

Give the implementer and the reviewer of a task or repair the same rule set from its boundary,
with each path and digest. An inline session applies that set to its own work. Final reviewers
receive the rules that constrain the reviewed changes. A re-reviewer receives the set of the
repair it checks.

A resumed child keeps its earlier brief in context. When a repair or re-review resumes a kept
child, its message states that the new set replaces every earlier lesson rule of that child. The
message lists as withdrawn, by path only, each lesson path of the earlier brief that the new set
does not carry.

A saved repair brief carries the rule set of its boundary. When an earlier task brief or the
workspace is unavailable, rebuild the set by "Refresh" from the current plan and the repair
scope. This needs no earlier transcript.
