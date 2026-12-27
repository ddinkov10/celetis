---
name: implement
description: "Use when executing a written plan for a feature in the current session. Superset of superpowers:executing-plans and superpowers:subagent-driven-development; the plan's Execution: line picks one. Not for writing the plan (plan), the design pass (specify), or the Verify phase and the landing (verify)."
---

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

# implement

Superset of `superpowers:executing-plans` (the inline flow) and `superpowers:subagent-driven-development` (the subagent flow) for project plans. The `Execution:` line of the plan picks the flow. This skill gets each task-loop dispatch from `dispatch`, gates each task, and ends with the build mark. The step `verify` runs the Verify phase and the landing.

## Do this

1. Enter the issue's worktree with `worktree <n>` per `<plugin>/references/procedures/worktree/worktree.md`; on its exit 4, apply **A conflict with the lane base** below first. Then fetch the plan into `.celetis/scratch/plans/<n>.md`. A hotfix's micro-plan is already there, written by its lane. Every other lane's plan is the latest `## Plan` comment on the issue, which a local file from the `plan` session can lag. Fetch it with this block, on Windows in Git Bash:

   ```sh
   p=.celetis/scratch/plans/<n>
   mkdir -p .celetis/scratch/plans && celetis --agent <host> issue <n> view --latest '## Plan' > "$p.new.md" && {
     if [ ! -f "$p.md" ] || ! cmp -s "$p.new.md" "$p.issue.md"; then
       if [ -f "$p.md" ]; then rm -rf ".celetis/scratch/build/<n>"; fi
       cp "$p.new.md" "$p.md"
     fi
     mv "$p.new.md" "$p.issue.md"
   }
   ```

   The block keeps the corrections of the local plan while the plan of the issue stays the same. A new plan replaces the local plan and removes the old workspace. Exit 3 means the issue holds no plan: stop. Exit 6: report the `issue: blocked:` line and stop.

   **Re-entry**, for each lane but a hotfix (its micro-plan is a local file): run `celetis --agent <host> issue <n> state` and read its `build:` line (`<plugin>/docs/issue-tracker.md`, "Conventions"). `build: planned` is a plan to build. `build: built` means that an earlier run built the change. Do not build again: run no task of the plan. Tell the user to run `/celetis:verify #<n>` in a fresh context, and end `implement` there: this end is no stop. The `build:` line gives the build state, also after a stop, a failed readiness write, or a cleared hold. A new `/celetis:plan` run starts a new build.
2. **Read the flow.** Do this step with `build: planned`, or with a hotfix micro-plan. The plan names its flow on a line of the form `Execution: inline — <one-sentence reason>` or `Execution: subagent — <one-sentence reason>`. Read the first line of the plan file that starts with `Execution: `. The first word after `Execution: `, after any more spaces and up to the next space or the end of the line, is the flow: `Execution:    inline — …` is `inline`. No such line, or a word other than `inline` or `subagent`, is an invalid line. For a hotfix micro-plan with an invalid line, write `Execution: inline — one task` as its first line (step 5 of `/celetis:hotfix`) and go on. Any other invalid line stops `implement` before the first task: show the user this message, with `<n>` and `<found>` filled in, and stop. `<found>` is the first line that starts with `Execution: `, or `none`.
   - A plan from the issue: `implement: the plan of #<n> has no valid Execution: line (found: <found>). Run /celetis:plan #<n> again; the new plan names the build flow.`

   In a step session, hand the stop to the issue by `<plugin>/references/procedures/stop/step-session.md`.
3. **Review acceptance coverage before the first task.** For a plan produced by `celetis:plan`, fetch the current approved source with `celetis --agent <host> issue <n> view` (the body and the `history` hold it; on exit 6 report the `issue: blocked:` line and stop). Read `<plugin>/references/procedures/acceptance-coverage.md` and apply "Review" in the existing pre-build plan review. When the issue has the label `lesson-check`, first apply `<plugin>/references/procedures/lesson-curation/lesson-curation.md`, "The lines of the issue".
4. Invoke `superpowers:executing-plans` for `inline`, or `superpowers:subagent-driven-development` for `subagent`, as the entry contract says, and follow it. Before it starts, read `<plugin>/references/procedures/build-folder.md`, "The folder" and "The scripts", for both flows. Those rules replace its workspace rules. The upstream skill owns its task loop and its final whole-branch review. The limits of the fixes of that review come from `<plugin>/references/procedures/stop/decide.md`, "The repair limits". Tail step 5 replaces the deletion of the workspace by the upstream skill. With `executing-plans`, the verify gate of the project takes the place of its whole-suite run (`<plugin>/references/procedures/landing/landing.md`, "Step 3: the landing"). The sections of the plan after its last task belong to the step `verify`, also in a hotfix micro-plan. Run none of their checks in this skill, also where the upstream skill runs them before its final review. The build mark (Tail step 7) and the step `verify` take the place of the last step of the upstream skill. That step is the skill that finishes the development branch: do not invoke that skill.
5. Layer the project additions below: **Both flows**, and the group of the flow of the plan.

## Additions

### Both flows

**The briefs of the subagent flow.** The engine gives each child of a plan task its whole prompt, and the child finds its rules in `<plugin>/references/procedures/build-briefs.md`. Put no part into that prompt by hand. Some rules below read a module before a task, or put a part into a brief. Those rules hold for the inline flow and for the task `final`. The judgment stays with the session. It reads each child report and each review, reruns the focused checks, accepts or rejects each finding, gives the rulings, and runs `close`.

**Incident capture — tasks, reviews, and repairs.** After a substantive correction, after two
failed fixes of the same problem, and before an existing repair limit stops work, apply
`<plugin>/references/procedures/lesson-capture.md`. This covers inline and child implementation, task
and final review, and gate repairs, including re-entry. In each brief that the session writes, give its exact resolved path and incident return
contract. The coordinator owns the task's pending write. Reuse a checkpoint already handled in the
turn. Keep every existing attempt limit and stop.

**Current documentation — tasks, reviews, and repairs.** Before each task, read
`<plugin>/references/procedures/behavior-documentation.md` and apply "Assessment" and "Change work".
Carry the assessment of each task and the exact resolved module path into the final review context.
On the subagent flow, take each assessment from the report of its task. Apply "Repairs and re-entry"
to gate repairs and final-review fixes, with the affected assessment in each existing repair brief
and review.

**Acceptance changes.** For plans produced by `celetis:plan`, apply
`<plugin>/references/procedures/acceptance-coverage.md`, "Changes", to task and repair context and its
existing review or re-review, including final-review and gate repairs. On the subagent flow, put
the affected references of a plan task into the local plan. The engine writes the brief from it.

**Task dispatch — every child in the subagent task loop.** Get each dispatch from `celetis --agent <host> dispatch <act>` by `<plugin>/references/procedures/dispatch/task-loop.md`.

**Helper scripts of Superpowers — both flows.** Run each one with `bash` and its absolute path, from the lane worktree. On Windows, run it in Git Bash. The `bash` that PowerShell finds can be the one of WSL, which cannot open a Windows path.

**Choices — both flows.** Apply `<plugin>/references/procedures/stop/decide.md`, "The rule", to each choice that you would otherwise ask the maintainer. Before each stop of this step, post the new decisions by `<plugin>/references/procedures/stop/decide.md`, "The comment".

**Review evidence — both flows and every repair.** Apply `<plugin>/references/procedures/review-evidence.md`, "In a build".

**Lesson rules — both flows.** Apply `<plugin>/references/procedures/task-lessons.md`, "Refresh" and "Delivery", to implementation and review context. On the inline flow, do this at each task and repair boundary, including the final review and re-entry. On the subagent flow, do this at each boundary of the task `final`.

**Project verification recipes — both flows.** Before building a task, read
`<plugin>/references/procedures/verification-recipes.md` and apply "Execution and retention". Include
affected recipe edits and optional retention in the task scope before the existing final review.

**Applicable principles — both flows.** Before building a task, apply `<plugin>/references/procedures/build-briefs.md`, "Applicable principles".

**Web guidance — both flows.** Before building a task that `<plugin>/references/procedures/web-guidance/web-guidance.md`, "When", covers, read that module and apply it. When the session writes a fix brief for such a task, or its review brief, carry two exact resolved paths. They are the path of that module and the path of `<plugin>/references/procedures/web-guidance/<host>.md` of the bound host. Instruct each recipient to read both. The reviewer of the fix follows `<plugin>/references/procedures/web-guidance/web-guidance.md`, "The review". The inline session applies the module to its own work, and its final reviewer gets the path, with instructions to follow "The review" for each covered task.

**Design — both flows.** Apply `<plugin>/references/procedures/design/build.md`, "The build tasks", to a build task that edits a UI file of a web or mobile screen. Read it before you build that task. When the plan has the design-review task, the session carries three exact resolved paths in each fix brief and review brief that it writes. This holds also for a fix with no UI file. The paths are that file, `<plugin>/references/procedures/design/<host>.md` of the bound host, and `<plugin>/references/procedures/ui/quality-bar.md`. Tell each recipient to read the third path only by item 5 of that section. The actor applies it before its first edit of such a file. The reviewer of the fix checks the report line and the diff by "The build tasks". The inline session applies it to its own work.

**E2e task — both flows.** Apply `<plugin>/references/procedures/e2e.md`, "The test" and "The device", to each task that writes or runs an e2e test of the product. Read both sections before you build that task. Carry the exact resolved path of that file in each fix brief and review brief of such a task. Instruct each recipient to read both sections.

**Failed fixes.** Apply `<plugin>/references/procedures/build-briefs.md`, "Failed fixes".

**Implementer prompt.** Append the blocks of `<plugin>/references/procedures/build-briefs.md`, "The implementer prompt", to every implementer prompt that the session writes, verbatim.

On the inline flow, the session builds each task itself. It applies the comment policy and the commit subject to its own work.

**TDD** is the method of each task.

**The verify gate of the project at the end of each task.** On the inline flow, the limit of the repair of one task comes from `<plugin>/references/procedures/stop/decide.md`, "The repair limits". A question at that limit gives the options and the failure trail. With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md` replaces this question. When no answer lets this session go on, the session stops with the failure trail. On the subagent flow, the engine owns escalation and stops. In a step session, hand the stop to the issue by `<plugin>/references/procedures/stop/step-session.md`.

**A conflict with the lane base.** Exit 4 of `worktree <n>` is a conflict with the lane base. On exit 4 at step 1, read the build state before any act of the merge: for each lane but a hotfix, run `celetis --agent <host> issue <n> state`; a hotfix entry at step 1 is before the final review. With `build: built`, make no act of the merge: step 1 ends `implement` as its **Re-entry** says, and `verify` resolves the conflict. With `build: planned`, or with a hotfix micro-plan, resolve the conflict by `<plugin>/references/procedures/worktree/worktree.md`, "A conflict with the lane base", in both flows. Then the build goes on. Build the final review package from `git merge-base origin/<lane base> HEAD`, so it covers the resolution. Task ranges that were reviewed before the merge keep their reviews.

**Tail — after every task is review-clean, in order:**
1. `celetis:polishing-code-comments` sweep over the full branch diff (once per branch).
2. Broad final whole-branch review (the final review of the upstream skill). Give each final reviewer the exact applicable principle paths for the reviewed changes, with instructions to read them. Refresh lesson rules for the final review and each review fix per `<plugin>/references/procedures/task-lessons.md`. For each repair, derive paths from the changed repair scope and retain applicable task constraints in its brief:
   - On the inline flow, score the whole branch with `celetis --agent <host> capscore J V B N S X --bias BIAS --attempt 1 --reviewer --json`. Follow `<plugin>/references/procedures/capability-score.md`, "The rubric — six dimensions, each 0–2" and "Scorecard format — MANDATORY". Dispatch the reviewer by `<plugin>/references/procedures/dispatch/dispatch.md`, "One child", with the full diff in its brief. Add the module path of **Web guidance — both flows** to the brief when a task of the branch is covered. The session fixes Critical and Important findings, each fix test-first, with no second review. The limit of the passes comes from `<plugin>/references/procedures/stop/decide.md`, "The repair limits".
   - On the subagent flow, score the whole branch, then run `celetis --agent <host> dispatch next <n> final reviewer J V B N S X --bias N`. Send findings to `review <n> final findings`; its returned action starts the fix wave. Send the findings of each further wave with the same act. The limit of the waves comes from `<plugin>/references/procedures/stop/decide.md`, "The repair limits". The session writes each prompt by `<plugin>/references/procedures/dispatch/task-loop.md`, "Another task". After each implementer `DONE`, run `gate`. It runs the verify gate of the project. On a pass, the engine issues the scoped re-review. Apply the upstream skill's rulings for each residual finding that starts no further wave, then use `close <n> final`.
3. A re-run of the verify gate of the project.
4. **The reading-check report.** When the build ran one or more reading cases (`<plugin>/references/principles/scale-reading-checks-to-the-change.md`), post one report with `celetis --agent <host> issue <n> comment <file>`. Its first line is `## Reading checks for #<n>`. Then it has one line for each case and each host, and its last line is `Run count: <total>`:

   ```
   - Case <id>: act: <the act>; task: <Task N>; inputs: <paths>; commit: <full commit of the last run>; host: <host>; runs: <k> (<the result of each run>); verdict: <PASS | FAIL | unstable | open risk>; extra runs: <the reason of each run after the first | none>; corrected input: <the original input, the rule found, and the reason | none>
   ```

   With no reading case, post nothing. On exit 6 of the post, the comment can exist: read `celetis --agent <host> issue <n> view --latest '## Reading checks for #<n>'`, and post again only when the read does not show this report.
5. **The decisions.** Post the decisions of the build by `<plugin>/references/procedures/stop/decide.md`, "The comment". Only when each decision is on the issue, delete the build folder by `<plugin>/references/procedures/build-folder.md`, "The folder". Else keep the folder, and stop. With no decision, post nothing and delete the folder.
6. **The effort decision**, for each lane but a hotfix: record the model and the effort level of `verify` per `<plugin>/references/procedures/effort.md`.
7. **The build mark**, for each lane but a hotfix: run `celetis --agent <host> issue <n> built` as the act that moves the line (`<plugin>/references/procedures/stop/act-that-moves-the-line.md`). It posts `## Built` after the latest `## Plan` comment. On exit 3, run `celetis --agent <host> issue <n> state`: with `build: built`, the mark is already on the issue, and the message below follows; with another `build:` line, show the user the output, and stop. After the act, tell the user to run `/celetis:verify #<n>` in a fresh context.

   A hotfix micro-plan has no `## Plan` and no build mark: after Tail step 5, invoke `celetis:verify #<n>` in the same session, as the entry contract says.

### Subagent flow only

**Capability tier of each task.** Each task carries a `CAP: … → model/effort` line (plan scored it). The engine reads it from the local plan, and resolves the implementer and reviewer pairs.

**Gate each task before its review.** Apply `<plugin>/references/procedures/dispatch/task-loop.md`, "Gate each task before its review".

### Inline flow only

**The verify gate of the project ends each task.** Start and end each task by `<plugin>/references/procedures/build-folder.md`, "An inline task", with the verify gate of the project as its gate. A task is complete only when the gate passes.

**A failed gate** goes to `superpowers:systematic-debugging`, a fix, and a new run of that block. Nothing raises the model or the effort, because no child runs.

**The CAP line of each task** is a recommendation for the session model.
