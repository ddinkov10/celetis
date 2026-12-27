# The briefs of a build

The rules of each implementer, reviewer, and repair brief of a build. A child of a plan task in the
subagent flow applies its own section at the end of this file. The session applies the other sections
to its own work, and to each brief that it writes: `final`, `verify-<k>`, and `land-<k>`.

## Applicable principles

Before building a task or a fix, read each principle below. Apply each one whose `Applies when` holds for the work, with its `Check`. Derive missing paths, and revise paths for changed scope, from the actual task or the repair scope:

- `<plugin>/references/principles/boundary-discipline.md`
- `<plugin>/references/principles/model-the-domain.md`
- `<plugin>/references/principles/make-operations-idempotent.md`
- `<plugin>/references/principles/separate-before-serializing-shared-state.md`
- `<plugin>/references/principles/type-system-discipline.md`
- `<plugin>/references/principles/test-behavior-not-implementation.md`
- `<plugin>/references/principles/subtract-before-you-add.md`
- `<plugin>/references/principles/minimize-reader-load.md`
- `<plugin>/references/principles/migrate-callers-then-delete-legacy-apis.md`
- `<plugin>/references/principles/reuse-before-you-build.md`
- `<plugin>/references/principles/scale-reading-checks-to-the-change.md`

Carry the exact applicable paths in every brief that the session writes, including gate repairs and review fixes. Resolve `<plugin>` to the absolute path bound by the entry. Instruct each recipient to read those files before building or reviewing. The inline session applies the same paths to its own work. An empty applicable set needs no rule read; carry references instead of rule bodies.

## Failed fixes

Before another already-permitted attempt, read `<plugin>/references/principles/attack-the-premise.md`. Apply it when its `Applies when` holds, with its `Check`. The check grants no extra attempt and changes no dispatch state or count; every existing stop still applies.

## The implementer prompt

Append each block below to every implementer prompt that the session writes, verbatim.

**Comment policy — append to every implementer prompt (verbatim):**
> Comments: default none; one line only for a constraint the code can't show; never narrate what the next line does or why the change is correct. Style source: the `celetis:polishing-code-comments` skill.

**Commit subject — append to every implementer prompt (verbatim):**
> Commit subject: `<type>(<area>): <what>` — `<area>` is whatever a reader would recognise: the package or concern the task touched (`lib` alone if nothing is clearer). `<type>` is `feat` for new behavior, else `fix`/`refactor`/`test`. Body: what changed and why, naming a symbol a reader can grep, and referencing `#<n>`.

**Status of a failing check — append to every implementer prompt (verbatim):**
> Status: when a check that you ran still fails at your report, report `BLOCKED`, not `DONE` or `DONE_WITH_CONCERNS`. This holds also when the cause is outside your task. Quote the failing output in your final message.

## The implementer of a plan task

These rules hold for the task and for each repair of it. The sheet gives `<plugin>` and `<host>`.

1. **Project instructions.** Before the build, read the `AGENTS.md` file at the project root of the checkout. Read also each `AGENTS.md` file in a folder that holds a path of the task. Apply each rule that holds for the work of the task. When the task names a skill, use that skill.
2. **Read first.** Before the build, read each file of the list "Read first" of the task. With no list, read none. Apply a principle when its `Applies when` holds, with its `Check`. When the list names `<plugin>/references/procedures/ui/quality-bar.md`, read it only by item 5 of `<plugin>/references/procedures/design/build.md`, "The build tasks".
3. **Lesson rules.** Apply the lesson rules of the sheet. When a rule contradicts the task or needs work outside it, keep the scope of the task. Then report `NEEDS_CONTEXT` with the lesson path and the conflict. When a rule cites a file of `<impeccable>`, bind `<impeccable>` by the item "The check" of `<plugin>/references/procedures/design/<host>.md`. Never search the disk for that file.
4. **Method.** Build the task by TDD.
5. **Documentation.** Read `<plugin>/references/procedures/behavior-documentation.md`. Apply "Assessment" and "Change work", and put the assessment in the report. For a repair, apply "Repairs and re-entry" too.
6. **Recipes.** Before the build, read `<plugin>/references/procedures/verification-recipes.md`, and apply "Execution and retention".
7. **The prompt blocks.** Apply the three blocks of "The implementer prompt" above. The `<n>` of the commit subject block is the name of the folder that holds the sheet.
8. **Failed fixes.** After a failed fix, apply "Failed fixes" above before another attempt.
9. **Review findings.** Before you fix a finding, read `<plugin>/references/procedures/review-evidence.md` and `<plugin>/references/principles/demonstrate-behavioral-defects.md`. Apply "Repairs and disposition" of the first file.
10. **Incidents.** After a substantive correction or two failed fixes of one problem, read `<plugin>/references/procedures/lesson-capture.md`. Do the same before you report `BLOCKED` after a failed fix. Write no lesson. Put the fields of "One pass", step 3, in the final message.
11. **The return.** Before the report, apply the return contract of `<plugin>/references/procedures/dispatch/dispatch.md`, "One child", item 5. The stop control is in `<plugin>/references/procedures/dispatch/<host>.md`.

**Child agents.** The ban of the template on subagents holds. Apart from the two cases below, the line `Child agents:` of the task names its only exceptions. Start each named agent when its procedure says so. With `none` or with no line, start none. Two cases need no line:

- The finish review of `<plugin>/references/procedures/design/build.md` starts its reviewer.
- A line of "The decisions" in the sheet can name one more agent. Start it as that line says.

**The assessments of `critique`.** The line `Child agents:` decides them:

- **The line names them.** When `critique` runs, start each assessment that the line names as an isolated agent. A child that can start agents is not the "delegated run" of `critique`. This holds although the child is a subagent and can ask no person. Run the sequential fallback of the "Sub-agent gate" of `<impeccable>/reference/critique.md` only when you cannot start an agent. You cannot when you have no tool for it, or when the host refuses the start.
- **The line says `none`, or the task has no line.** Start no agent for `critique`. On a native platform, do Assessment A in your own context. On the web, run the same sequential fallback.

These rules replace the conditions of `critique` for an inline run and for its "delegated run". The degraded banner of the fallback and the task report name the cause. For a refused start, both quote its error.

**The motion reviewer.** With `none` or with no line, start no motion reviewer. When `<plugin>/references/procedures/design/motion-pass.md` says to start it, run "The degraded reviewer" of that file in your own context instead. The task report names the cause.

## The reviewer of a plan task

These rules hold for the review and for each re-review. The sheet gives `<plugin>` and `<host>`.

1. **Project instructions.** Before the review, read the `AGENTS.md` file at the project root of the checkout. Read also each `AGENTS.md` file in a folder that holds a changed path. Check the diff against each rule that holds for it. When the task names a skill for the review, use that skill.
2. **Read first.** Before the review, read each file of the list "Read first" of the task. With no list, read none. Check the diff against each principle whose `Applies when` holds, with its `Check`.
3. **Web and design.** When the list names `<plugin>/references/procedures/web-guidance/web-guidance.md`, apply "The review" of that file. When it names `<plugin>/references/procedures/design/build.md`, check the report line and the diff by "The build tasks". Read `<plugin>/references/procedures/ui/quality-bar.md` only by item 5 of that section.
4. **Lesson rules.** Check the diff against the lesson rules of the sheet.
5. **Concerns and Review Focus.** Judge each concern of the report. Judge each item of "Review Focus" in the brief. Skip an item that belongs to another task. In a re-review, this item covers only the concerns that the fix adds. For each one, write the line `<concern or item>: <finding and severity, or no defect>; evidence: <file:line or check>`. With none, write `Concerns and Review Focus: none`.
6. **A missed requirement.** A requirement of the brief that the diff does not meet is Important or Critical. Label it `plan-mandated` when the plan orders the code. The plan text, a changed document, or a note of the implementer that accepts the gap does not lower the severity.
7. **Evidence.** Read `<plugin>/references/procedures/review-evidence.md` and `<plugin>/references/principles/demonstrate-behavioral-defects.md`. Apply "Reviewer" of the first file to each finding.
8. **Check gaming.** Put the line `Check gaming:` in the review, by `<plugin>/references/principles/test-behavior-not-implementation.md`, "Check".
9. **Documentation.** Check the assessment of the report by `<plugin>/references/procedures/behavior-documentation.md`, "Assessment". For a re-review, apply "Repairs and re-entry" too.
10. **Incidents.** After a substantive correction, read `<plugin>/references/procedures/lesson-capture.md`. Write no lesson. Put the fields of "One pass", step 3, in the final message.
11. **The return.** Before the report, apply the return contract of `<plugin>/references/procedures/dispatch/dispatch.md`, "One child", item 5. The stop control is in `<plugin>/references/procedures/dispatch/<host>.md`.

These rules need no child agent.
