---
name: plan
description: Use when turning a finished feature spec into an implementation plan. Superset of superpowers:writing-plans. Not for the design/elicitation pass (specify) or executing the plan (implement).
---

**Celetis entry.** Before any step or response, including commentary or an announcement, bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude` on Claude Code, `codex` on Codex, `opencode` on OpenCode. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan. Do this on each invocation, including a same-session handoff.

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

**Check the accepted demo scenarios.** This rule applies when the spec has a `## Logic demo` section with the slots of `<plugin>/skills/prototype/LOGIC.md`, "The record". A section with only the `None: <the reason>.` sentence, and a spec with no such section, give no row from the demo. When the rule applies:

- **The accepted scenarios** are the scenarios of the Scenarios slot: the scenarios of the latest round of the Rounds slot. When the Verdict slot has no complete verdict for that latest round, acceptance meaning is missing: apply `<plugin>/references/procedures/acceptance-coverage.md`, "Mapping", before you write a row of the demo.
- **One row for each accepted scenario.** Each accepted scenario is an approved criterion of `## Acceptance coverage`, with the source `## Logic demo`, Scenarios, "<the name of the scenario>". The row names the tasks that build its behavior and its check, or the reason that it has no check. "Mapping" and "Review" of `<plugin>/references/procedures/acceptance-coverage.md` apply to each such row unchanged. An example of a valid reason: each step of the scenario is an event that the proposed flow does not know, so the scenario shows only behavior of today that the change removes. Such a row names the check that shows that the real product no longer offers that act, or states that the removal has no observable act.
- **One row for each other transition of the machine.** The accepted machine is the proposed flow (the one flow of a single-module demo). Each transition of it that no accepted scenario walks gets a row of its own, with the source `## Logic demo`, Machine, "<the transition id>". The transitions are the `transitions` of that flow in the output of `LogicDemo.spec(LogicDemo.load(FLOWS, DEMO), DEMO)` that have an empty `walkedBy`. The check drives the code that lands along the shortest test path of that transition, from the output of `LogicDemo.pathText`, and compares the stage and the fields after the last step. "Mapping" and "Review" of `<plugin>/references/procedures/acceptance-coverage.md` apply to these rows too, so "the check is hard to build" is no reason for a missing row. The plan names the branch, the path, and the commit of the demo of the latest round. Each task that builds the flow carries these two lines: "The build adds no state, event, or transition that the accepted machine lacks." and "The state and event names of the build are the names of the machine."
- **What the check does.** It drives the code that lands: not the demo module, and not a copy of it. It starts from the initial state of the machine. It runs each event of the scenario, in order, through the real act that the event names. After each step, it compares the real product with the expected result of that step: in a compare demo, the facts of the comparison list in the proposed flow; in a single-module demo, the state facts that a person or another system can observe. A step that the demo refuses must be refused by the real product, with no change of the facts. When the plan cannot observe a fact of a step on the real product, the row names the step, the fact, and the reason, and the check compares the other facts of that step and each other step. The name of the check names its scenario.
- **A scenario of a hard-case kind.** Its check makes the real cause of its kind happen. Lifecycle: a real end of the process during the operation, and a real start again. Staleness: a real change of the data that the decision read, between the read and the act. Repeat: a real second delivery of the same act. Concurrency: two real actors on the same data. A test of the lifted module with a fake of that cause can also be a test of a task, but it does not prove the row alone.
- **Where the check goes.** The rule **Sort each check by its kind** of this skill decides whether the check is a test of a task, a Verify scenario, or a check by hand after the landing. One check can serve several rows, and a row can need several checks.
- **The source of the steps and the values.** Fetch the branch of the latest round from `origin`, and read the demo file at the path and the commit that the Rounds slot names for that round. The demo file counts as read only when it comes from that branch on `origin` at that commit. Build the runner of the demo and run it with Bun, per `<plugin>/skills/prototype/LOGIC.md`, step 3, "The runner". For each accepted scenario, print `LogicDemo.replayText(LogicDemo.load(FLOWS, DEMO), '<flow key>', '<scenario key>')`. The flow key is `proposed` in a compare demo, and the key of the one flow in a single-module demo. The scenario key is the `key` of the entry of `DEMO.scenarios` whose `tab` is the name of the scenario in the record. For each other transition, print `LogicDemo.pathText(LogicDemo.load(FLOWS, DEMO), '<flow key>', '<transition id>')`. Read no page code and write no step function. Never derive a value by hand.
- **The replay block.** For each accepted scenario and each other transition, the plan holds the output of the runner verbatim, as one block in this form. The `Path:` line is only in the block of a transition row. The step lines are the lines of the runner, from step 0:

  ```text
  Source: <the branch> <the path> <the full commit>
  Flow: <the key of the flow>
  Path: <the transition id>
  Step <k>: action <the action id, or none>; <refused: <the reason>, not in this flow, or not refused>; stage: <stage>; facts: <id> = <value>, ...; rules broken: <id>: <reason>, ... | none
  ```

  Write each line whole: never "the same as step <k>", an ellipsis, a part stated once for several lines, or a subset of the facts. The task or the Verify scenario that owns the check carries the block, because an implementer's brief carries only its own task. Put the block inside the text of that task or scenario, next to the check. When one block serves several checks, put it once in each owner. Never put the blocks in a shared section, and never point to a block from a check with "the block below" or "its block". Right above its block, each owner holds this sentence verbatim: "The check uses the values of this replay block, and the task review compares the values of the check with it." One statement for several owners, for example in a shared lead or section, is not enough: each owner holds its own copy. The build does not read the prototype branch again.
- **A gap of the design that the verdict closed in words.** This applies when the Gaps of the design slot says that the spec closes a gap, and a scenario of the latest round still breaks that rule. From the first step of that scenario where the replay breaks that rule, the check asserts that the rule of the domain holds on the real product, and asserts each fact that the closure text names. It compares no other fact of those steps, because the real product leaves the path of the demo at that step. The steps before that step keep the replay values. The row quotes the closure and names those steps.
- **A gap that the verdict accepted.** The check expects the accepted behavior: the replay values, also at the steps that break the rule.
- **A missing source.** When the branch, the commit, or the file cannot be read, the file has no `data-part` blocks, or the runner cannot print a replay or a path, the plan has no expected values. A branch that `origin` does not have is a missing source, also when the commit or the file can be read from another place: a commit object that a checkout still holds, another remote or repository, or a copy of the demo file. Stop by `<plugin>/references/procedures/stop/stop.md`, "The two modes", and name the missing ref or the part that cannot run, with its error. Never fall back to values by hand.

**Check the external facts.** Read the `## External facts` section of the spec or the `## Root cause` report. Settle per `<plugin>/references/procedures/docs-lookup.md` each library API a task calls that the section does not cover. Carry the merged section as the plan's `## External facts`; the published `## Plan` comment hands it to `implement`. Copy each fact line a task depends on into that task's text, because an implementer's brief carries only its own task.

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

Put the exact path of each principle that applies to a task in that task's text, alongside its external facts. Resolve `<plugin>` to the absolute path bound by the entry. An empty applicable set needs no path. The task carries the paths, not copies of the rules.

**Check the plan against the constitution.** Read the `## Constitution` section of the spec or the `## Root cause` report. Apply `<plugin>/references/procedures/constitution.md` to the choices that the plan adds: its tasks, its mechanisms, and its scope. When the `Read:` date of that section differs from the date of the last line of `## Amendments` of `CONSTITUTION.md`, apply the module to the design of the spec or the report too. Write a `## Constitution` section after `## Acceptance coverage` only for a goal, a tension, or a conflict that the section of the spec does not name. With no new one, the plan holds the line `Constitution: the section of the spec holds; this plan adds no goal, tension, or conflict.` When the spec has no such section, each goal, tension, and conflict is new, and the plan writes its own section. With no `CONSTITUTION.md`, the plan holds neither.

**Save the plan to `docs/superpowers/plans/YYYY-MM-DD-<topic>.md`** (gitignored scratch; the Terminal step publishes it to the issue).

**Record in the plan header**, after `**Spec:**`:
- `Bias:`, only if the session effort bias ≠ default 0:
  ```
  Bias:         <n>
  ```
- The `Execution:` line, always: `Execution: inline — <one-sentence reason>` or `Execution: subagent — <one-sentence reason>`. `implement` reads the first line of the plan that starts with `Execution: `. It stops on a missing line, or on a word other than `inline` or `subagent`. It has no default flow. Write the line as shown, with no bold.

**The rule of the planner** chooses the flow of the `Execution:` line (ADR-0040 of the plugin `celetis`):
- `subagent` when the plan has many tasks and at least one task is not simple.
- `inline` for each other plan. A plan with one task is always `inline`: its task review and its final review would read the same diff.

Judge "many" and "not simple" from the number of tasks, the CAP line of each task, and how much a task depends on the interfaces of an earlier task. The rule sets no number. Ask no person to choose the flow. The line replaces the question of the execution method of `superpowers:writing-plans`. In a project where the gate of `implement` is `manual`, the maintainer reads the line in the plan review and can correct it before the build starts.

**Per task:**
- **Capability score.** Apply `<plugin>/references/procedures/capability-score.md`, "The rubric — six dimensions, each 0–2" and "Scorecard format — MANDATORY", to the task's digits and evidence reason. Emit the CAP line with the script — never hand-compute the tier:
  ```bash
  celetis --agent <host> capscore J V B N S X [--bias N]
  ```
  Put the emitted `CAP: J_ V_ B_ N_ S_ X_ = n [+bN] → model/effort` line in the task header, in both flows. The user reviews the scores with the plan. On the subagent flow, `implement` reuses the digits and written bias, resolves the current host's model and effort, and re-scores only a task whose scope materially changed. On the inline flow, the line is a recommendation and evidence for the choice of the flow; the decision of Terminal sets the model and the level of an `implement` session that the daemon or the board starts (`<plugin>/references/procedures/effort.md`). An absent `+bN` means bias 0; the model label is a historical binding.

**Add the motion-pass task to a web or mobile UI change that adds or changes motion.** The task applies when the change touches a web or mobile screen and the spec names motion (a transition, an animation, an entrance or an exit, a state change that moves, a gesture), the picked variant of its `## Prototype` record has motion (its code on the prototype branch), or the plan edits motion code (a transition, keyframes, an animation call). A change that only removes motion gets no motion pass, and a desktop or terminal change gets none. A child of a whole-app epic is its own change with its own plan, so it gets its own pass when its change adds or changes motion. The task comes after the build tasks and before the design-review task. The order is: motion pass, design review, finish review, design document task when the plan has it, security review, Verify phase. The task text names the elements of the change and their motion. It cites `<plugin>/references/procedures/design/motion-pass.md` and `<plugin>/references/procedures/design/<host>.md` of the bound host, by their absolute paths. The task text also names the case where `impeccable`, its command `animate`, or a reference file of the pass is missing at build time. In that case, the task prints the one line of `<plugin>/references/procedures/design/design.md`, "Missing", and completes with no change and no commit. The task gets its CAP line like each task.

**Add the design-review task to a web or mobile UI change.** When the change touches a web or mobile screen, the plan has the review of `<plugin>/references/procedures/design/review.md`, "The design review". The change touches such a screen when the spec has a look decision, or the plan edits a UI file of those kinds. Only the finish-review task, the design document task, and the security-review task below come after it. The design-review task reviews the rendered screen at each size of the platform row (`<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows"), in at most two rounds. When the spec has a `## Prototype` record, the review is in the context of the brief of that record. When that record is on the world path (`<plugin>/references/procedures/ui/visual-world.md`), the review runs at the first screen. The review runs also at the rest state of each other top-level screen of the kind. Without that record, the review is of the screen as the change leaves it. The task report of the review keeps each finding that it does not fix, for the task reviewer. A desktop or terminal change gets no review task. The task text cites the module, `<plugin>/references/procedures/design/<host>.md` of the bound host, and `<plugin>/references/procedures/design/design.md`, by their absolute paths. The task text also names the case where `impeccable`, a command, or a reference file of the review is missing at build time. In that case, the task prints the one line of `<plugin>/references/procedures/design/design.md`, "Missing", and completes with no change and no commit.

**Add the finish-review task to a web or mobile UI change.** Each plan with the design-review task gets the finish review of `<plugin>/references/procedures/design/build.md`, "The finish review". It is the task right after the design-review task. The task text cites that file, `<plugin>/references/procedures/design/<host>.md` of the bound host, and `<plugin>/references/procedures/design/design.md`, by their absolute paths. It names `impeccable-finish-reviewer` as the one child agent that the task starts. The task text names the missing case by a pointer to item 2, "The check", of that section. The task gets its CAP line like each task.

**Add the design document task to a change of the visual world.** When the `## Prototype` record of the spec is on the world path (`<plugin>/references/procedures/ui/visual-world.md`), the task after the finish-review task is the design document of `<plugin>/references/procedures/design/document.md`. The design document task comes before the security-review task. On desktop and terminal, where the plan has no design-review task, it is the last task before the security-review task. The task text cites that module, `<plugin>/references/procedures/design/<host>.md` of the bound host, and `<plugin>/references/procedures/ui/visual-world.md` by their absolute paths. It holds no copy of the rules of the section. The task gets its CAP line like each task.

**Add the security-review task to a change that touches a trust boundary.** When `<plugin>/references/principles/boundary-discipline.md` applies to one or more tasks of the plan, the last task of the plan is the review of `<plugin>/references/procedures/security/security.md`. This task comes before the Verify phase. It comes after the design-review, finish-review, and design document tasks of the plan, because it reviews the whole diff. The task text cites the module and `<plugin>/references/procedures/security/<host>.md` of the bound host by their absolute paths. It says: when `security-audit` is missing at build time, print the one line of its "Missing". Then complete the task with no change and no commit. The task gets its CAP line like each task.

**Open the plan with `### Your steps`.** It is the first section of the plan, before the header of `superpowers:writing-plans`. The publish of Terminal writes the `## Plan` line above it, so the plan file starts with `### Your steps`. It names each human act of the lane that the plan can see, in three lists, in this order:
- **Answers before the build**: each consent that a Verify scenario or Land needs. A consent is needed for an act that disturbs the maintainer's live tools (the terminal app, a browser profile), changes an account or a shared resource (repository settings, a temporary repository), or sends data to a service beyond the normal use of the session. An act on temporary data in the lane or in a scratch folder needs no consent. Ask each consent in this session (in a step session, as a question of rule 2 of the step text), and wait for the answer: silence is no yes, and the plan invents no answer. Ask no go-ahead or review of the plan itself. A "no" makes the plan choose another check, or keep the act in "During the build" when only the maintainer can do it. A notice, such as "do not use the terminal app while these checks run", is a line of the consent, not an act with a report.
- **During the build**: only acts outside the session (`<plugin>/references/procedures/stop/check.md`, class 3), never a consent. Each act prepares an agent check (for example a secret, or an install on the maintainer's machine), or is a precondition of the landing (for example an environment variable that the new code reads). An item names the act, the step that needs it (a Verify scenario, or Land), and its report: a line of a completed-step report whose first line is `## Human steps done`. The maintainer can post it, or assistance can record verified work and sourced human answers by `<plugin>/references/procedures/assisted-completion.md`.
- **After the landing**: each check by hand on the built change. An item names its commands and its expected result.

A list with no item is one line: `**Answers before the build.** None.`, `**During the build.** None.`, or `**After the landing.** None.` A list with items has this form:

```markdown
### Your steps

**Answers before the build.** The maintainer gave these in the plan session. The build uses them and does not ask again.

1. <the act, and what it disturbs, changes, or sends>. Needed by: <Verify Vn, or Land>.
   Answer: <yes, or no and the check that replaces it>. Source: <the maintainer's message in the plan session, or the message of the coordinator session with `authority: maintainer`>, <YYYY-MM-DD>.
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
scenarios and "Usage-limit exception" before requiring a new runtime hold or quota waiver. The concrete shape is project-specific (on-device E2E for an app, a live browser flow for web, a script that exercises the service for a backend). A scenario in a browser names its browser and the outcome when that browser is missing, from `<plugin>/references/procedures/browser/browser.md`, "The acts". State the scenario(s) and the below-the-UI oracle (probes/disk/logcat/HTTP) in this phase. A behavior that a reading case of a task checks (`<plugin>/references/principles/scale-reading-checks-to-the-change.md`) gets no Verify scenario of the same act, and its row of `## Acceptance coverage` names that case. The plan states its planned run count: the reading cases of the tasks and the host runs of the Verify phase. An agent runs each scenario. A scenario that needs an act of "During the build" names that act. Only such a scenario can wait for the maintainer: with no report of the act, `verify` stops with `## Before landing`. The Verify phase names no run of the full suite: the full suite runs once, on the tree that lands. `land` runs the `suite` of `.celetis.yaml` with the landing `merge`, and the CI of the lane PR runs it with the landing `pr`. When the `## Root cause` report links a capture repro, the Verify phase has a scenario for it. The scenario is a capture at the same label and size after the fix. The capture is posted on the issue per `<plugin>/references/procedures/ui/captures.md`, and compared with the repro. When the spec or the report has a `## Prototype` record of a look decision, on every path, the Verify phase has a scenario. This scenario is that of `<plugin>/references/procedures/ui/captures.md` (the build beside the pick). The oracle of this scenario is the judgment of the Verify agent by the FAIL rule of that scenario. The scenario needs no hold. When that record is on the world path, the Verify phase also has the scenario of the world tokens: each color and font token of the front matter of the new `DESIGN.md` occurs in the built token or theme source, even when the `DESIGN.md` of the trunk holds the same value; and each color and font value of the front matter of the `DESIGN.md` of the trunk that the new front matter does not also hold is gone from that source. With no `DESIGN.md` on the trunk, only the first part runs. The oracle of this scenario is a search of that source for each value, and it needs no hold. A web UI change gets the scenario of `<plugin>/references/procedures/design/review.md`, "The detect scenario", at each size of the platform row. The scenario runs on the page started the way the `AGENTS.md` of the product says. The exit code of the scenario is the oracle. The scenario names its condition: when `impeccable` is missing at Verify, print the one line of that module's "Missing"; the scenario then has no PASS and is no hold.

**Name the reference.** State the external, named behavior the fix is measured against. When the spec or the `## Root cause` report has a `## Prior art` section, the reference is the found pattern that the design follows: the chosen approach of a spec, or the fix of a report. Use the platform's own native flow for the same action, a shipped sibling feature, or a competitor's equivalent in its place when the document has no such section, when the design follows no found pattern, when the section says "None found", or when the pattern has no behavior to measure against (for example a data format). The phase exits only when the fix is at least as good as that reference; never leave the bar as an adjective.

**Carry unverified premises as risks.** If the spec flagged any load-bearing claim as unverified (`specify` does so under "Flag unverified premises as risks"), the plan names it in a Global Constraint or the Verify phase as a decision point: the claim is checked on the runtime, and the fallback path is pre-decided so the plan does not depend on the claim being true.

## Terminal

The execution method is supplied: `/celetis:implement #<n>` in a fresh context, which follows the `Execution:` line of the plan.

- Get each answer of "Answers before the build" before the publish, and record it in the plan.
- Once the plan is written and self-reviewed, record the model and the effort level of `implement` per `<plugin>/references/procedures/effort.md`.
- Then publish the plan in the same turn with `celetis --agent <host> issue <n> plan <plan>`: it posts the plan with `## Plan` as its first line. The new plan starts a new build; earlier completion does not complete it.
- Then tell the user that the plan is on the issue for their review, name each void line of the record (step 2), repeat the three lists of `### Your steps` verbatim, and then tell the user to run `/celetis:implement #<n>` in a fresh context.
