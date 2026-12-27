---
name: hotfix
description: Type-axis lane for a hotfix — production is broken and the fix must ship now. Use when the human runs /celetis:hotfix, or when a request is a prod-down / blocking-regression fire needing immediate ship — as opposed to a normal bug with no fire (/celetis:bug), new behavior (/celetis:feature), or a zero-behavior-change edit (/celetis:chore). Ends by printing a manual ship checklist for you to run.
---

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

# /celetis:hotfix — production hotfix lane

Production is broken; the fix ships now. Type declared at entry; if undeclared, the signal is
**prod-broken + ship-now** (a normal bug with no fire is `/celetis:bug`).

## The Iron Law

Apply `<plugin>/references/procedures/lane-start.md`, "The Iron Law".

```
THE FIRE IS NOT A WAIVER.
```

No debugging without exploring, no fix without the root cause, no ship without the verify. Too
little time for the lane → the change does not ship tonight.

**Before step 1.** Check the wiring per `<plugin>/references/procedures/lane-start.md`, "Before step 1".

1. **Confirm classification.** Fire needing ship-now → continue. No fire → `/celetis:bug`. New behavior →
   `/celetis:feature`. Zero behavior change → `/celetis:chore`. Then start the issue per
   `<plugin>/references/procedures/lane-start.md`, "Start the issue", with `hotfix` as `<lane>`.
2. **Worktree.** Enter the issue's worktree per `<plugin>/references/procedures/worktree/worktree.md`. For the back-merge line of the entry, do the act of "The entry" in that module.
3. **Explore project context.** Read the project context per
   `<plugin>/references/procedures/project-context.md`, then explore per
   `<plugin>/references/procedures/diagnosis.md`, "The explore".
4. **Invoke `superpowers:systematic-debugging`** — MANDATORY. The red repro is the micro-plan's
   Verify probe. Apply
   `<plugin>/references/procedures/diagnosis.md`, "The diagnosis". Post the report, with
   its `## External facts` section, with `celetis --agent <host> issue <n> root-cause <report>`:
   it posts the report with `## Root cause` as its first line, so the report file has no heading.
5. **Author a micro-plan of one task, or two with its security review, in
   `.celetis/scratch/plans/<n>.md`** (gitignored scratch; the fire's substitute for `plan`):
   - The first line of the micro-plan is `Execution: inline — one task` for one task. With Task 2,
     it is `Execution: inline — ` and a reason of one sentence that names the fix and its security
     review. A micro-plan has no `### Your steps` and no `Bias:` line, so this line is its header.
   - The task is the root-cause fix under `### Task 1: <title>`, with step 3's traps as its
     constraints. Both build flows of `implement` find a task by its `Task <N>` heading.
   - Carry matched lesson rules into that task per `<plugin>/references/procedures/task-lessons.md`,
     "Authoring".
   - Assess current documentation per `<plugin>/references/procedures/behavior-documentation.md`,
     "Assessment" and "Change work", and include the affected sections in that task.
   - Each library call the fix adds is checked per `<plugin>/references/procedures/docs-lookup.md`; the facts go
     in the micro-plan's `## External facts` section.
   - Read each principle below. Apply each one whose `Applies when` holds for the task, with its
     `Check`. Put the exact path of each principle that applies in the task text, alongside its
     external facts. Resolve `<plugin>` to the absolute path bound by the entry. An empty applicable
     set needs no path:
     - `<plugin>/references/principles/boundary-discipline.md`
     - `<plugin>/references/principles/model-the-domain.md`
     - `<plugin>/references/principles/make-operations-idempotent.md`
     - `<plugin>/references/principles/separate-before-serializing-shared-state.md`
     - `<plugin>/references/principles/type-system-discipline.md`
     - `<plugin>/references/principles/test-behavior-not-implementation.md`
   - When `boundary-discipline` applies to Task 1, add `### Task 2: Security review`, the review
     of `<plugin>/references/procedures/security/security.md`. The task text cites the module and `<plugin>/references/procedures/security/<host>.md` of the bound host by their absolute paths. It says: when `security-audit` is missing at build time, print the one line of
     its "Missing". Then complete the task with no change and no commit.
   - Apply `<plugin>/references/procedures/capability-score.md`, "The rubric — six dimensions, each 0–2" and "Scorecard format — MANDATORY", to the digits and evidence reason of each task. Emit its CAP line via `celetis --agent <host> capscore J V B N S X` — never hand-computed. It is a recommendation for the session, because `implement` builds a micro-plan inline.
   - Verify phase: the red repro re-run post-fix, plus one error branch of any newly-enabled
     path (widened allow-list / enum / dispatch literal / flag). Read
     `<plugin>/references/procedures/runtime-verification.md` and apply "Planning" to its runtime
     scenarios.
   Fix crosses subsystems or unrolls a chain → not shim-able: route the issue to `bug` with
   `celetis --agent <host> issue <n> route bug`
   (the plan of a `bug` reads its `## Root cause` comment, which stays on the issue), then run the
   full `celetis:plan`; or the change does not ship tonight.
6. **Run `celetis:implement #<n>` on the micro-plan** — it hands on to `celetis:verify #<n>` in the
   same session, and the Land step of `verify` lands the fix, as each lane does. A micro-plan is a
   local file, so the re-entry rules of `implement` and `verify` do not apply to it.
   Window too small to verify → the change does not ship tonight: stop, report blocked.
7. **Terminal.** The entry result of `hotfix` decides the ship acts:
   - When the entry of `hotfix` gave custom text (`custom.hotfix`), that text names the ship acts of the project.
   - Only an entry that found no custom text (the facts line `- custom: none`, or that result on the path without the hook) means that the project has no ship act.
   - When the session cannot see its entry result, the checklist says that the ship acts are not known and tells the maintainer to do the ship acts of the project.

   By the end state of the landing:
   - The fix landed: print the acts of the maintainer, and stop.
     - [ ] Do the ship acts of the project.
   - The landing stopped with a `## Landing refused` comment: run `celetis --agent <host> issue <n> ready-for-human`, print the checklist, and stop.
     - [ ] Fix the cause that the `## Landing refused` comment names.
     - [ ] Remove `ready-for-human`.
     - [ ] Run `celetis --agent <host> land <n> '<subject>'` in your own shell.
     - [ ] Do the ship acts of the project.
   - The landing stopped with a `## Before landing` comment: print the checklist, and stop.
     - [ ] Do the act that the `## Before landing` comment names.
     - [ ] Remove `ready-for-human`.
     - [ ] Run `celetis --agent <host> land <n> '<subject>'` in your own shell.
     - [ ] Do the ship acts of the project.

   In each checklist, the removal of `ready-for-human` comes before `land`.
