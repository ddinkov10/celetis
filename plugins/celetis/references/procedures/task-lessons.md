# Lesson rules in task context

The lesson file in the task checkout is the authority for its rule. A line in a plan is a
reference to that file. A copy in a brief is a versioned lead to that file, never another rule
store.

## The finding

1. Run `celetis --agent <host> lesson-store index <page>` for page 1. Then run it for each next
   page, up to the last page that page 1 states. Read each page whole. Select each lesson whose
   rule (its "Applies when" part and its action) can constrain the change, the task, its
   implementer, or its reviewer, or the repair scope. Decide from the rule body, not from the title
   alone.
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

Put no rule body and no digest in the plan. Include every applicable lesson. Repeat a shared
lesson independently in each affected task. A task with no applicable lesson has no lesson
section. Keep principle bodies in their canonical files and carry their paths as before.

## Refresh

A boundary is the start of a task in either build flow, the start of the final review, and the
start of each repair: a task-review fix, gate repair, final-review fix, Verify fix, or landing
fix. A changed task or repair scope, re-entry, and a rebuild of a lost saved brief are also
boundaries. At each boundary, before an implementer or reviewer starts:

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
3. Find the other lessons of the task or repair scope by "The finding". Read each added name
   with `rule` for its digest. With no added name, skip this read.

The result is the complete rule set of the boundary. A running implementer or reviewer keeps its
brief until its next boundary.

A nonzero exit of a read, or a `missing` entry, is a context problem. Before that task or repair
starts, stop by `<plugin>/references/procedures/stop.md` with the path and cause.

When a carried rule requires work outside the approved task or repair scope, or contradicts it,
keep the approved scope. Before that task or repair starts, stop by
`<plugin>/references/procedures/stop.md` with a resolution request that names the lesson path, its
digest, and the conflicting part of the scope.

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
