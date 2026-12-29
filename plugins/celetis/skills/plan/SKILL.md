---
name: plan
description: Use when turning a finished feature spec into an implementation plan. Superset of superpowers:writing-plans. Not for the design/elicitation pass (specify) or executing the plan (implement).
---

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

# plan

Superset of `superpowers:writing-plans` for project features. Delegates to it; adds project context, capability scores, the build flow, and a Verify phase.

## Do this

1. Enter the issue's worktree per `<plugin>/references/procedures/worktree/worktree.md`.
2. Read the spec from the issue per `<plugin>/references/procedures/capture.md`, "A step with a record": the body when it opens with `Spec:`, else the latest `## Root cause` comment — a bug's debugging report is its spec. In the session that wrote it, the local spec file or the report in context holds the same text. The newest `## Captured` comment holds the person's answers: its `### Plan` part gives the tasks, their order, and their decided details, and the step writes the Celetis plan around them. Then invoke `superpowers:writing-plans` as the entry contract says, and follow it — it owns plan structure, file mapping, task right-sizing, bite-sized TDD steps, frequent commits.
3. Layer the project additions below.

## Additions

**Read the project context** per `<plugin>/references/procedures/project-context.md`, for the subsystems the spec touches. This closes the fresh-context handoff — a feature's plan runs clean (see `specify` Terminal), so the entry lane's reads do not carry over.

**Carry matched lesson rules into each affected task** per `<plugin>/references/procedures/task-lessons.md`, "Authoring", after those context reads and before finalizing task text.

**Assess current documentation** after those reads per
`<plugin>/references/procedures/behavior-documentation.md`, "Assessment" and "Change work". Include
required document work in the task that owns the behavior.

**Map acceptance coverage.** Read `<plugin>/references/procedures/acceptance-coverage.md` and apply
"Mapping" when authoring the plan, then "Review" in its existing self-review before publication.

**Carry the required behaviors.** Each line of a `### Required behavior` list in the spec or the `## Root cause` report gets a task or a Verify scenario, or the plan states the reason that it drops that line. A component that stays is the one of `Outcome: reuse` or `Outcome: drift` in the `### In the product` list of `## Prior art`. Each task that builds that component changes it and adds no second component of the job. On drift, each path of `Moves:` gets a build task that moves its uses to the component that stays. Or the plan states the reason, for example the issue that a `## Root cause` report names for the move. The Verify phase names each screen of the `Uses:` part of the line of the component that stays, and the check of each screen. It also names each `Moves:` path that a task moves, and its check. A `(measured)` line of `## Prior art` is a look reference, never a task target or the bar of the Verify phase. A task copies the code of a source-file finding only when the license in that line permits it.

**Check the accepted demo scenarios.** This rule applies when the spec has a `## Logic demo` section with the slots of `<plugin>/skills/prototype/LOGIC.md`, "The record". A section with only the `None: <the reason>.` sentence, and a spec with no such section, give no row from the demo. When the rule applies, read `<plugin>/skills/plan/DEMO.md` whole and follow it.

**Check the external facts.** Read the `## External facts` section of the spec or the `## Root cause` report. Settle per `<plugin>/references/procedures/docs-lookup.md` each library API a task calls that the section does not cover. Carry the merged section as the plan's `## External facts`; the published `## Plan` comment hands it to `implement`. Copy each fact line a task depends on into that task's text, because an implementer builds from its own task section.

**Map applicable principles with the affected tasks.** Read each principle below. Apply each one whose `Applies when` holds for a task, with its `Check`:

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

On an `inline` plan, put the exact path of each applicable principle in the task text. Resolve `<plugin>` to the absolute path bound by the entry. On a `subagent` plan, the list `**Read first:**` of each task holds these paths. An empty applicable set needs no path. The task carries the paths, not copies of the rules.

**Check the plan against the constitution.** Read the `## Constitution` section of the spec or the `## Root cause` report. Apply `<plugin>/references/procedures/constitution.md` to the choices that the plan adds: its tasks, its mechanisms, and its scope. When the `Read:` date of that section differs from the date of the last line of `## Amendments` of `CONSTITUTION.md`, apply the module to the design of the spec or the report too. Write a `## Constitution` section after `## Acceptance coverage` only for a goal, a tension, or a conflict that the section of the spec does not name. With no new one, the plan holds the line `Constitution: the section of the spec holds; this plan adds no goal, tension, or conflict.` When the spec has no such section, each goal, tension, and conflict is new, and the plan writes its own section. With no `CONSTITUTION.md`, the plan holds neither.

**Save the plan to `.celetis/scratch/plans/YYYY-MM-DD-<topic>.md`** (gitignored scratch; the Terminal step publishes it to the issue).

**Record in the plan header**, after `**Spec:**`:
- `Bias:`, only if the session effort bias ≠ default 0:
  ```
  Bias:         <n>
  ```
- The `Execution:` line, always: `Execution: inline — <one-sentence reason>` or `Execution: subagent — <one-sentence reason>`. `implement` reads the first line of the plan that starts with `Execution: `. It stops on a missing line, or on a word other than `inline` or `subagent`. It has no default flow. Write the line as shown, with no bold.

**The rule of the planner** chooses the flow of the `Execution:` line (ADR-0040 of the plugin `celetis`):
- `inline` when the plan has 1 or 2 tasks.
- `subagent` when the plan has 3 or more tasks and at least one task is not simple.
- `inline` for each other plan.

Each task that `plan` adds counts, for example the security review. A plan of 2 tasks has one final review and no task reviews. Judge "not simple" from the CAP line of each task. Weigh also how much a task depends on the interfaces of an earlier task. Ask no person to choose the flow. The line replaces the question of the execution method of `superpowers:writing-plans`. In a project where the gate of `implement` is `manual`, the maintainer reads the line in the plan review and can correct it before the build starts.

**Code notes.** When two or more tasks need the same existing file, add `## Code notes` to the plan header. Put the section before the first task. Its first line is `Read at: <commit>`. Each other line is `<path>:<line> <symbol>: <one short note>`. The section holds only what you already read, and it has no code.

**Read first.** Each task of a `subagent` plan has one list, `**Read first:**`, of paths. The list holds each principle that applies to the task. It holds `<plugin>/references/procedures/web-guidance/web-guidance.md` and `<plugin>/references/procedures/web-guidance/<host>.md` when "When" of that module covers the task. In a plan with the design-review task, each list holds `<plugin>/references/procedures/design/build.md`, `<plugin>/references/procedures/design/<host>.md`, and `<plugin>/references/procedures/ui/quality-bar.md`. Start each path with `<plugin>/`. Write `<plugin>` and `<host>` as text, and do not resolve them. The version and the host can change before the build. On a `subagent` plan, write each module path in a task text in this form too. This form replaces the absolute paths that the paragraphs below ask for. With no path, write `**Read first:** none.`

**Per task:**
- **Capability score.** Apply `<plugin>/references/procedures/capability-score.md`, "The rubric — six dimensions, each 0–2" and "Scorecard format — MANDATORY", to the task's digits and evidence reason. Emit the CAP line with the script — never hand-compute the tier:
  ```bash
  celetis --agent <host> capscore J V B N S X [--bias N]
  ```
  Put the emitted `CAP: J_ V_ B_ N_ S_ X_ = n [+bN] → model/effort` line in the task header, in both flows. The user reviews the scores with the plan. On the subagent flow, the engine takes the digits and the written bias from this line of the local plan. It resolves the model and the effort of the current host. Write the line `CAP reason: <reason>` right after the CAP line. On the inline flow, the line is a recommendation and evidence for the choice of the flow; the decision of Terminal sets the model and the level of an `implement` session that the daemon or the board starts (`<plugin>/references/procedures/effort.md`). An absent `+bN` means bias 0; the model label is a historical binding.

**Add the extract task to a web or mobile UI change.** When the change touches a web or mobile screen, the plan has the extract task of `<plugin>/references/procedures/design/extract.md`, "The extract pass". The change touches such a screen when the spec has a look decision, or the plan edits a UI file of those kinds. A desktop or terminal change gets none. The task comes after the build tasks and before the motion-pass task. The task text cites that file and `<plugin>/references/procedures/design/<host>.md` of the bound host, by their absolute paths. The task text names the missing case by a pointer to item 2, "The check", of that section. The task gets its CAP line like each task.

**Add the motion-pass task to a web or mobile UI change that adds or changes motion.** The task applies when the change touches a web or mobile screen and the spec names motion (a transition, an animation, an entrance or an exit, a state change that moves, a gesture), the picked variant of its `## Prototype` record has motion (its code on the prototype branch), or the plan edits motion code (a transition, keyframes, an animation call). When `origin` does not have the prototype branch, read `<plugin>/references/procedures/prototype-archive.md`. When the archive does not hold the commit, the other two signs decide. A change that only removes motion gets no motion pass, and a desktop or terminal change gets none. A child of a whole-app epic is its own change with its own plan, so it gets its own pass when its change adds or changes motion. The task comes after the extract task and before the design-review task. The order is: extract task, motion pass, design review, finish review, design document task, e2e task, security review, Verify phase. The task text names the elements of the change and their motion. It cites `<plugin>/references/procedures/design/motion-pass.md` and `<plugin>/references/procedures/design/<host>.md` of the bound host, by their absolute paths. The task text also names the case where `impeccable`, its command `animate`, or a reference file of the pass is missing at build time. In that case, the task prints the one line of `<plugin>/references/procedures/design/design.md`, "Missing", and completes with no change and no commit. On the web, the task holds the line `**Child agents:** impeccable-motion-reviewer`. On mobile, it holds the line `**Child agents:** none, because <reason>`. The task gets its CAP line like each task.

**Add the design-review task to a web or mobile UI change.** When the change touches a web or mobile screen, the plan has the review of `<plugin>/references/procedures/design/review.md`, "The design review". The change touches such a screen when the spec has a look decision, or the plan edits a UI file of those kinds. Only the finish-review task, the design document task, the e2e task, and the security-review task below come after it. The design-review task reviews the rendered screen at each size of the platform row (`<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows"), in at most two rounds. When the spec has a `## Prototype` record, the review is in the context of the brief of that record. Without that record, the review is of the screen as the change leaves it. When that record is on the world path (`<plugin>/references/procedures/ui/visual-world.md`), the review runs at the first screen. On each web change, the review runs also at the rest state of each other top-level screen of the kind. On mobile, only the world path adds these screens. The task text holds the list "Changed states" once, from the `## Prototype` record, else from the plan tasks. Write it as `<plugin>/references/procedures/design/review.md`, "The changed states", says. The task report of the review keeps each finding that it does not fix, for the task reviewer. A desktop or terminal change gets no review task. The task text cites the module, `<plugin>/references/procedures/design/<host>.md` of the bound host, and `<plugin>/references/procedures/design/design.md`, by their absolute paths. The task text also names the case where `<plugin>/references/procedures/design/design.md`, "Missing", gives the design review its quality-bar line. In that case, the task runs `<plugin>/references/procedures/design/review.md`, "Without `impeccable`", in place of "The design review". On the web, the task holds the line `**Child agents:** Assessment A, Assessment B`. On mobile, it holds the line `**Child agents:** none, because <reason>`. A task with both the motion pass and the design review holds one such line with all the names. Put the line in the task on both flows, outside a code fence.

**Add the finish-review task to a web or mobile UI change.** Each plan with the design-review task gets the finish review of `<plugin>/references/procedures/design/build.md`, "The finish review". It is the task right after the design-review task. The task text cites that file, `<plugin>/references/procedures/design/<host>.md` of the bound host, and `<plugin>/references/procedures/design/design.md`, by their absolute paths. It names `impeccable-finish-reviewer` as the one child agent that the task starts. The task text names the missing case by a pointer to item 2, "The check", of that section. The task gets its CAP line like each task.

**Add the design document task to a UI change.** Each UI change of each kind (web, mobile, desktop, terminal) gets the design document task of `<plugin>/references/procedures/design/document.md`. A change is a UI change when the spec has a look decision, or the plan edits a UI file. The task comes right after the finish-review task, and before the e2e task and the security-review task. On desktop and terminal, where the plan has no design-review task, it is the last task before the e2e task and the security-review task. The task text cites that module and `<plugin>/references/procedures/design/<host>.md` of the bound host, by their absolute paths. On the world path, it also cites `<plugin>/references/procedures/ui/visual-world.md` by its absolute path. It holds no copy of the rules of the section. The task gets its CAP line like each task.

**Add the e2e task to a change with a repeatable UI scenario.** Read `<plugin>/references/procedures/e2e.md`, "The runner" and "No runner". With no runner, add no task. Follow "No runner" for its line. With a runner, apply "The e2e task" of that file to each Verify scenario. Apply "The device" to each mobile target. When one or more scenarios meet its conditions, the plan has the e2e task. It comes after the design document task, or after the build tasks when the plan has no design task. It comes before the security-review task. The task text names each scenario, its target, and its test file. It cites that file by its absolute path, and a `subagent` plan lists it in "Read first". Each such scenario is also a scenario of the Verify phase. It runs the test file by "The PASS" of that file. The red test of a `## Root cause` report goes into the fix task, not into this task. The task gets its CAP line like each task.

**Add the security-review task to a change that touches a trust boundary.** When `<plugin>/references/principles/boundary-discipline.md` applies to one or more tasks of the plan, the last task of the plan is the review of `<plugin>/references/procedures/security/security.md`. This task comes before the Verify phase. It comes after the design-review, finish-review, design document, and e2e tasks of the plan, because it reviews the whole diff. The task text cites the module and `<plugin>/references/procedures/security/<host>.md` of the bound host by their absolute paths. It says: when `security-audit` is missing at build time, print the one line of its "Missing". Then complete the task with no change and no commit. The task gets its CAP line like each task.

**Open the plan with `### Your steps`.** It is the first section of the plan, before the header of `superpowers:writing-plans`. The publish of Terminal writes the `## Plan` line above it, so the plan file starts with `### Your steps`. It names each human act of the lane that the plan can see, in three lists, in this order:
- **Answers before the build**: each consent that a Verify scenario or Land needs. A consent is needed for an act that disturbs the maintainer's live tools (the terminal app, a browser profile), changes an account or a shared resource (repository settings, a temporary repository), or sends data to a service beyond the normal use of the session. An act on temporary data in the lane or in a scratch folder needs no consent. Ask each consent in this session (in a step session, as a question of rule 2 of the step text), and wait for the answer: silence is no yes, and the plan invents no answer. Ask no go-ahead or review of the plan itself. A "no" makes the plan choose another check, or keep the act in "During the build" when only the maintainer can do it. A notice, such as "do not use the terminal app while these checks run", is a line of the consent, not an act with a report. The list also holds each question that `<plugin>/references/procedures/e2e.md` gives to `plan`: the runner, and the device of a target. Ask each such question as you ask a consent.
- **During the build**: only acts outside the session (`<plugin>/references/procedures/stop/check.md`, class 3), never a consent. Each act prepares an agent check (for example a secret, or an install on the maintainer's machine), or is a precondition of the landing (for example an environment variable that the new code reads). An item names the act, the step that needs it (a Verify scenario, or Land), and its report: a line of a completed-step report whose first line is `## Human steps done`. The maintainer can post it, or assistance can record verified work and sourced human answers by `<plugin>/references/procedures/assisted-completion.md`.
- **After the landing**: each check by hand on the built change. An item names its commands and its expected result.

With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md`, "The steps", replaces each question and consent here and in "Terminal". The form below names the source of a consent. A consent from this header line has the source "the field `unattended`, or the unattended time that a person started or ordered". The header does not say which of the two it is, so name both. The first sentence of the list then names that source in place of the plan session. An act of "During the build" is then item 2 of "What still blocks" of that file.

With `- chief: yes` in the header, ask each question and consent here and in "Terminal" by `<plugin>/references/procedures/stop/chief.md`. When the chief of staff gave an answer, the first sentence of the list names each giver in place of only the maintainer.

A list with no item is one line: `**Answers before the build.** None.`, `**During the build.** None.`, or `**After the landing.** None.` A list with items has this form:

```markdown
### Your steps

**Answers before the build.** The maintainer gave these in the plan session. The build uses them and does not ask again.

1. <the act, and what it disturbs, changes, or sends; or the question>. Needed by: <Verify Vn, Land, or the e2e task>.
   Answer: <yes, or no and the check that replaces it; or the answer>. Source: <the maintainer's message in the plan session, or the message of the coordinator session with `authority: maintainer` or `authority: chief`>, <YYYY-MM-DD>.
   <A notice of the consent, when it has one.>

**During the build.** Do these now. The build does not wait for you until it needs them.

1. <the act>. Needed by: <Verify Vn, or Land>.
   Report: the line `<the line>` in the `## Human steps done` report.

**After the landing.** Run these after `/celetis:verify #<n>` lands the change.

1. <the check>: <the commands>. Expected: <the result>.
```

**Sort each check by its kind, not by the abilities of one session.** A check by hand needs what only a person has: the person's own signed-in account or a second identity, the person's own machine or device, or the person's judgment of a live result. It goes to "After the landing", never to the Verify phase. Each other check is a Verify scenario, also when it needs an act of "During the build". When you are not sure, the check stays in the Verify phase: a wrong sort to Verify costs a wait, and a wrong sort to "After the landing" removes a gate.

**Add a final Verify phase — how the feature is proven on the project's own runtime.** Read
`<plugin>/references/procedures/verification-recipes.md` and apply "Planning" to reuse relevant project
instructions when defining runtime scenarios. Read
`<plugin>/references/procedures/runtime-verification.md` and apply "Planning" when defining its runtime
scenarios and "Usage-limit exception" before requiring a new runtime hold or quota waiver. The concrete shape is project-specific (on-device E2E for an app, a live browser flow for web, a script that exercises the service for a backend). A scenario in a browser names its browser and the outcome when that browser is missing, from `<plugin>/references/procedures/browser/browser.md`, "The acts". State the scenario(s) and the below-the-UI oracle (probes/disk/logcat/HTTP) in this phase. A behavior that a reading case of a task checks (`<plugin>/references/principles/scale-reading-checks-to-the-change.md`) gets no Verify scenario of the same act, and its row of `## Acceptance coverage` names that case. The plan states its planned run count: the reading cases of the tasks and the host runs of the Verify phase. An agent runs each scenario. A scenario that needs an act of "During the build" names that act. Only such a scenario can wait for the maintainer: with no report of the act, `verify` stops with `## Before landing`. The Verify phase names no run of the full suite: the full suite runs once, on the tree that lands. `land` runs the `suite` of `.celetis.yaml` with the landing `merge`, and the CI of the lane PR runs it with the landing `pr`. When the `## Root cause` report links a capture repro, the Verify phase has a scenario for it. The scenario is a capture at the same label and size after the fix. The capture is posted on the issue per `<plugin>/references/procedures/ui/captures.md`, and compared with the repro. When the spec or the report has a `## Prototype` record of a look decision, on every path, the Verify phase has a scenario. This scenario is that of `<plugin>/references/procedures/ui/captures.md` (the build beside the pick). The oracle of this scenario is the judgment of the Verify agent by the FAIL rule of that scenario. The scenario needs no hold. When that record is on the world path, the Verify phase also has the scenario of the world tokens: each color and font token of the front matter of the new `DESIGN.md` occurs in the built token or theme source, even when the `DESIGN.md` of the trunk holds the same value; and each color and font value of the front matter of the `DESIGN.md` of the trunk that the new front matter does not also hold is gone from that source. With no `DESIGN.md` on the trunk, only the first part runs. The oracle of this scenario is a search of that source for each value, and it needs no hold. A web UI change gets the scenario of `<plugin>/references/procedures/design/review.md`, "The detect scenario", at each size of the platform row. The scenario runs on the page started the way the `AGENTS.md` of the product says. It cites the list "Changed states" of the design-review task by its task number. Its oracle, and its outcome with no background browser, are those of that section. The scenario names its condition: when `impeccable` is missing at Verify, print the one line of that module's "Missing"; the scenario then has no PASS and is no hold. When the plan has the extract task, the Verify phase has the scenario of `<plugin>/references/procedures/design/extract.md`, "The parity scenario".

**Name the reference.** State the external, named behavior the fix is measured against. When the spec or the `## Root cause` report has a `## Prior art` section, the reference is the found pattern that the design follows: the chosen approach of a spec, or the fix of a report. Use the platform's own native flow for the same action, a shipped sibling feature, or a competitor's equivalent in its place when the document has no such section, when the design follows no found pattern, when the section says "None found", or when the pattern has no behavior to measure against (for example a data format). The phase exits only when the fix is at least as good as that reference; never leave the bar as an adjective.

**Carry unverified premises as risks.** If the spec flagged any load-bearing claim as unverified (`specify` does so under "Flag unverified premises as risks"), the plan names it in a Global Constraint or the Verify phase as a decision point: the claim is checked on the runtime, and the fallback path is pre-decided so the plan does not depend on the claim being true.

## Terminal

The execution method is supplied: `/celetis:implement #<n>` in a fresh context, which follows the `Execution:` line of the plan.

- Get each answer of "Answers before the build" before the publish, and record it in the plan.
- Once the plan is written and self-reviewed, record the model and the effort level of `implement` per `<plugin>/references/procedures/effort.md`.
- Then publish the plan in the same turn with `celetis --agent <host> issue <n> plan <plan>`: it posts the plan with `## Plan` as its first line. The new plan starts a new build; earlier completion does not complete it.
- Then tell the user that the plan is on the issue for their review, name each void line of the record (step 2), repeat the three lists of `### Your steps` verbatim, and then tell the user to run `/celetis:implement #<n>` in a fresh context.
