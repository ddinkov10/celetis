---
name: verify
description: "Use when a built change runs the Verify phase of its plan and lands: the last step of the feature and bug lanes after implement, and the end of a hotfix after implement in the same session. Not for building the tasks of a plan (implement) or writing the plan (plan)."
---

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

# verify

The last step of the lanes `feature` and `bug`, after `implement` posts the build mark `## Built`. It runs the Verify phase of the plan on the runtime of the project and lands the change. It reads the plan, the issue, and the lane branch, and needs no history of the build. A hotfix runs it after `implement` in the same session. Each fix after the final review goes through the task loop of `dispatch`.

## Do this

1. Enter the issue's worktree with `worktree <n>` per `<plugin>/references/procedures/worktree/worktree.md`; on its exit 4, apply **A conflict with the lane base** below first. On the back-merge line of the entry, first do the act of "The entry" in that module. Then fetch the plan into `.celetis/scratch/plans/<n>.md`. A hotfix's micro-plan is already there, written by its lane. Every other lane's plan is the latest `## Plan` comment on the issue, which a local file from the `plan` session can lag: `mkdir -p .celetis/scratch/plans && celetis --agent <host> issue <n> view --latest '## Plan' > .celetis/scratch/plans/<n>.md`. Exit 3 means the issue holds no plan: stop. Exit 6: report the `issue: blocked:` line and stop. Then, for each lane, read the recorded decisions by `<plugin>/references/procedures/stop/decide.md`, "The reader". On exit 6 of that read, also report the line and stop.
2. **Read the state**, for each lane but a hotfix (its micro-plan is a local file): run `celetis --agent <host> issue <n> state` and read its lines (`<plugin>/docs/issue-tracker.md`, "Conventions"). Each `open:` line names a `## Before landing` comment of this build that has no completion evidence, and the evidence that is missing. `build: built` means that `implement` built the change and ran its final review: run no task of the plan. With another `build:` line, apply `<plugin>/references/procedures/landing/landing.md`, "Step 1: the build check". The `build:` line gives the build state, also after a stop, a failed readiness write, or a cleared hold. A new `/celetis:plan` run starts a new build. `verify` reads no `Execution:` line, so a built change lands with any plan. A hotfix goes from step 1 to step 4.
3. **Re-entry**, on each run for each lane but a hotfix: each run of `verify` comes after an earlier run built the change. For a plan produced by `celetis:plan`, read `<plugin>/references/procedures/acceptance-coverage.md` and apply "Reporting" while refreshing runtime evidence before Land. For deferred runtime scenarios or evidence affected by later changes, first read `<plugin>/references/procedures/runtime-verification.md` and apply "Reports and deferred checks", "Evidence lifetime", and "Usage-limit exception" before skipping old Verify scenarios or going to Land. Apply `<plugin>/references/procedures/behavior-documentation.md`, "Repairs and re-entry", before continuing to Land. Then handle the latest `## Landing refused` comment of this build by `<plugin>/references/procedures/landing/landing.md`, "Re-entry after a refusal", which goes on to Land, step 2. A `## Before landing` comment of this build that names an act of "During the build" with no report keeps its existing rule (the Verify phase below, or Land, step 2). When no `open:` line names that comment, and one or more `## Human steps done` comments after it report each act that it names, run the Verify scenarios that the comment names as waiting for those acts. Go to Land, step 2 when the runtime procedure permits continuation; a FAIL loops back to a fix, as in the Verify phase. Without that evidence, go to Land, step 2. When this build has no `## Landing refused` comment and no `## Before landing` comment, go to step 4.
4. The **Verify phase** (below) — apply `<plugin>/references/procedures/runtime-verification.md`, "Usage-limit exception", before treating an incomplete check as a landing hold. Each scenario with no result for this build runs. A scenario with an earlier result keeps it only by `<plugin>/references/procedures/runtime-verification.md`, "Evidence lifetime".
5. **Land** by `<plugin>/references/procedures/landing/landing.md`, from its step 1, after publishing the runtime
   evidence per `<plugin>/references/procedures/runtime-verification.md`, "Reports and deferred checks".
   "Land, step <k>" in this skill is step <k> of that module. Land, step 3, curates the lesson queue by `<plugin>/references/procedures/lesson-curation/lesson-curation.md`, "Curation at a landing". Post the new decisions by `<plugin>/references/procedures/stop/decide.md`, "The comment", before each `land` while the change is not on the lane base. Post them also before a `## Before landing`, `## Stopped`, or `## Landing refused` comment. The fix rule of its step 4 is **A fix after the final review** below: the fix is a new `land-<k>` task through `<plugin>/references/procedures/dispatch/task-loop.md`.

## Additions

**Incident capture — Verify, the landing, and their repairs.** After a substantive correction,
after two failed fixes of the same problem, and before an existing repair limit stops work, apply
`<plugin>/references/procedures/lesson-capture.md`. This covers Verify and landing repairs, their
gate repairs and task reviews, including re-entry. Give children its exact resolved path and
incident return contract; the coordinator owns the task's pending write. Reuse a checkpoint
already handled in the turn. Keep every existing attempt limit and stop.

**Current documentation — every fix.** Read
`<plugin>/references/procedures/behavior-documentation.md` and apply "Repairs and re-entry" to
Verify fixes, landing fixes, and their gate repairs, with the affected assessment in each existing
repair brief and review.

**Acceptance changes.** For plans produced by `celetis:plan`, apply
`<plugin>/references/procedures/acceptance-coverage.md`, "Changes", to repair context and its
existing review or re-review: Verify and landing repairs, and their gate repairs.

**Task dispatch — every child of a fix after the final review.** Get each dispatch from `celetis --agent <host> dispatch <act>` by `<plugin>/references/procedures/dispatch/task-loop.md`.

**Choices.** Apply `<plugin>/references/procedures/stop/decide.md`, "The rule", to each choice that you would otherwise ask the maintainer.

**Review evidence — every fix.** Apply `<plugin>/references/procedures/review-evidence.md`, "In a build".

**Lesson rules — every fix.** At each repair boundary, including re-entry, apply `<plugin>/references/procedures/task-lessons.md`, "Refresh" and "Delivery", to implementation and review context.

**Applicable principles — every fix.** Before building a fix, apply `<plugin>/references/procedures/build-briefs.md`, "Applicable principles".

**Web guidance — every fix.** Before a fix that `<plugin>/references/procedures/web-guidance/web-guidance.md`, "When", covers, read that module. Carry two exact resolved paths in each implementer brief, task reviewer brief, and repair brief of such a fix. They are the path of that module and the path of `<plugin>/references/procedures/web-guidance/<host>.md` of the bound host. A fix is a Verify or landing fix, a gate repair, or a review fix. Instruct each recipient to read both. The task reviewer follows `<plugin>/references/procedures/web-guidance/web-guidance.md`, "The review".

**Failed fixes.** Apply `<plugin>/references/procedures/build-briefs.md`, "Failed fixes".

**Implementer prompt.** Append the blocks of `<plugin>/references/procedures/build-briefs.md`, "The implementer prompt", to every implementer prompt, verbatim.

**TDD** is the method of each fix.

**The verify gate of the project at the end of each fix.** The engine owns escalation and stops. In a step session, post the new decisions as step 5 says. Then hand the stop to the issue by `<plugin>/references/procedures/stop/step-session.md`.

**Gate each task before its review.** Apply `<plugin>/references/procedures/dispatch/task-loop.md`, "Gate each task before its review".

**A conflict with the lane base.** Exit 4 of `worktree <n>` is a conflict with the lane base. On exit 4 at step 1, for each lane but a hotfix, run `celetis --agent <host> issue <n> state` before any act of the merge. With a `build:` line other than `built`, make no act of the merge. In that case, apply `<plugin>/references/procedures/landing/landing.md`, "Step 1: the build check". Each other conflict comes after the final review (an entry at step 1 with `build: built`, a hotfix entry at step 1, or Land, step 4). The merge is a `land-<k>` fix task by **A fix after the final review** below. The implementer of that task resolves the conflict by steps 2 to 5 of `<plugin>/references/procedures/worktree/worktree.md`, "A conflict with the lane base". The brief names the path of the report (`<plugin>/references/procedures/build-folder.md`, "The scripts") and `<plugin>/references/procedures/worktree/worktree.md`, "The decisions of both sides". Then the verify gate of the project and a task review run. The prompt of the task reviewer names both too, and orders the next two acts. The reviewer searches the subject word of each `Decision` line again in one other form. It judges each reason after `no search, because`. A sentence that an item makes false, or a false reason, is a finding. The session renews the affected runtime evidence by `<plugin>/references/procedures/runtime-verification.md`, "Evidence lifetime". A merge with no conflict makes no fix task.

**A fix after the final review.** One rule covers three causes. They are a Verify FAIL, a refusal that the change caused (Land, step 4), and a conflict with the lane base after the final review. The rule needs no `Execution:` line, so it also works on re-entry. The fix runs the task loop of `superpowers:subagent-driven-development` with the fix as its one task: an implementer, the verify gate of the project, a task review, and `close`. The loop follows **Task dispatch** and **Gate each task before its review**. The act `gate <n> verify-<k>|land-<k> -- <gate command>` runs the verify gate of the project. The fix is no plan task, so the session writes each prompt by `<plugin>/references/procedures/dispatch/task-loop.md`, "Another task". A session that did not invoke that skill invokes it now, for its task loop only. The plan has no task for the fix, and the Tail of `implement` deletes the workspace of the build. So the session makes the folder by `<plugin>/references/procedures/build-folder.md`, "The folder", and writes the fix brief there. It makes each review package by "The scripts" of that file. The brief holds the cause (the failed scenario and its output, the `land:` lines, or the output of the worktree entry and its checkout path). It also holds the Global Constraints of the plan (for a micro-plan, the constraints of its task), and the applicable task constraints. It also holds the exact applicable principle paths derived from the repair scope. It also holds the exact resolved path of `<plugin>/references/procedures/web-guidance/web-guidance.md` when its "When" covers the fix. It also holds the verify gate of the project. The session scores the fix as a new `verify-<k>` or `land-<k>` task by `<plugin>/references/procedures/capability-score.md`, "The rubric — six dimensions, each 0–2"; no published digits exist for it. The task reviewer takes that task's digits and bias through the engine. It gets the brief, the report, and a review package over the fix range. No review follows such a fix, so its task review is its only review.

The saved fix brief also carries the lesson rules refreshed for the repair scope per
`<plugin>/references/procedures/task-lessons.md`. On re-entry or after workspace cleanup, rebuild them
from the current plan by its "Refresh". Give the implementer and reviewer that same context.

Carry the affected documentation assessment by
`<plugin>/references/procedures/behavior-documentation.md`, "Repairs and re-entry", in that saved or
reconstructed brief and its task review.

**Verify phase — prove the plan's Verify scenarios on the project's own runtime.** Read
`<plugin>/references/procedures/verification-recipes.md` and apply "Execution and retention" to the
required scenarios. Read
`<plugin>/references/procedures/runtime-verification.md` and apply "Confirming a target", "Evidence
lifetime", "Reports and deferred checks", and "Usage-limit exception" to each runtime scenario
and its report, including a deferred scenario on re-entry.

- Execute the plan's Verify phase per the project's runtime shape (on-device for an app, a browser flow for web, a script for a backend). A scenario in a browser runs as `<plugin>/references/procedures/browser/browser.md`, "The role of a server" and "The acts", say. A scenario that is an e2e test of the product runs as `<plugin>/references/procedures/e2e.md`, "The device" and "The PASS", say. Its FAIL is a FAIL of this phase. With no result, it cannot run and has no PASS. The act is then the stop of `<plugin>/references/procedures/stop/verify-scenario.md` in a step session, and the report of the interactive session otherwise. The phase runs no full suite: the CI of the lane PR runs it with the landing `pr`, and `land` runs it with the landing `merge` (Land step 3).
- Read the reading-check report of the build from the `history` of `celetis --agent <host> issue <n> view`. The report is the last comment whose first line is exactly `## Reading checks for #<n>`. Only on a cut output, run `celetis --agent <host> issue <n> view --latest '## Reading checks for #<n>'`. There, exit 3 means that no report exists. With no report, the build ran no reading case. On exit 6 of either read, report the `issue: blocked:` line and stop. Each case of the report keeps its result by `<plugin>/references/procedures/runtime-verification.md`, "Evidence lifetime". A case whose inputs changed runs again by `<plugin>/references/principles/scale-reading-checks-to-the-change.md`. The runtime report carries each kept and each renewed result.
- A scenario whose consent is in "Answers before the build" of `### Your steps` uses that answer and does not ask again. A consent that the plan does not hold is a live question by `<plugin>/references/procedures/stop/check.md`. With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md` replaces this question.
- A scenario that needs an act of "During the build" reads the value of the act from a `## Human steps done` comment after the latest `## Plan` comment. With no report of the act, the scenario cannot run and has no PASS: run each other scenario.
  1. Before the `## Before landing` comment, apply `<plugin>/references/procedures/stop/check.md`: the comment names only acts outside the session.
  2. Then write one `## Before landing` comment for this build to a file, with no heading. It names each act with no report, its report form, and the scenarios that wait for it, not the commands of a scenario that waits for an act. In a step session, it also holds each scenario that a guard refused and that no approval in the session lets run (`<plugin>/references/procedures/stop/verify-scenario.md`).
  3. Publish the available runtime evidence, and post the new decisions as step 5 says, before this completion record.
  4. Then run `celetis --agent <host> issue <n> before-landing <file> --during-the-build` as the last act, and stop.
- This lane session never invents a human contribution or writes its completion report. An assistance report follows `<plugin>/references/procedures/assisted-completion.md`; read its sourced evidence under the same current-build and runtime rules.

In Verify, before relying on a result, read `<plugin>/references/principles/explain-the-number.md`. Apply it when its `Applies when` holds, with its `Check`.

A FAIL starts a new scored `verify-<k>` task through the dispatch task loop above (implementer, the verify gate of the project, task review, and `close`). Then run the failed scenarios again. Renew affected evidence and apply `<plugin>/references/procedures/runtime-verification.md`, "Usage-limit exception", before a new hold or continuation to Land. Step 4 of **Do this** sequences this phase.
