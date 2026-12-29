# A project can run unattended

## Date

2026-12-29

## Related

- [Issue #537](https://github.com/ddinkov10/celetis/issues/537): the spec (`Spec: 2026-12-19`), the plan, and the runtime evidence of each task. In this record, "plan decision <k>" names item k of "Decisions of this plan" in the plan. "Block <k>" names item k of "What still blocks" in `stop/unattended.md`.
- [Issue #562](https://github.com/ddinkov10/celetis/issues/562): the spec (`Spec: 2026-12-24`) of the unattended time, decision 11.
- [Issue #559](https://github.com/ddinkov10/celetis/issues/559): the spec (`Spec: 2026-12-28`) of the required `autoLanes`. An unattended session decided it, and the maintainer did not approve it.
- [ADR-0007](0007-specify-is-a-step-of-the-runner.md): the session of `specify` had no step text and asked for the approval of its design. In an unattended project it gets the text and no question.
- [ADR-0011](0011-a-step-session-hands-a-stop-to-the-issue.md): a step session that asks for a decision waits in its pane. An unattended session never asks.
- [ADR-0056](0056-epic-completion-requires-declared-acceptance.md): the maintainer starts the acceptance of an epic. In an unattended project auto mode starts it too. A person who starts it keeps today's rule.
- [ADR-0063](0063-a-step-stops-only-for-an-act-outside-the-session.md): a step stops only for an act outside the session, and a live question holds the queue. An unattended session holds the issue for the six blocks and asks nothing.
- [ADR-0072](0072-one-master-daemon-runs-every-issue-run.md) and [ADR-0077](0077-the-master-daemon-hosts-the-board-and-restarts-as-a-successor.md): a normal start and a start after a crash keep auto mode off. In an unattended project each start turns it on.
- [ADR-0096](0096-the-lanes-of-auto-mode-are-tracked-policy.md) and [ADR-0211](0211-auto-mode-picks-by-lane-priority-and-blockers.md): the conditions of the pick of auto mode. A waiting epic of an unattended project takes the place of the first tests, and it keeps the order and the blocker test.
- [ADR-0097](0097-a-coordinator-session-steers-the-runs-for-the-maintainer.md): the coordinator session never makes a product decision. This is the reason to reject approach C.
- [ADR-0127](0127-the-gates-are-keyed-by-lane.md): the gates are keyed by lane. `gateOf` now reads the field first.
- [ADR-0128](0128-the-coordinator-session-starts-assist-runs-for-held-issues.md): the run input kinds. The kind `accept` joins them.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): Codex support stays as it is. Decision 6 follows it.
- [ADR-0182](0182-a-maximum-of-agents-admits-the-starts-of-the-daemon-by-one-line.md): the slots. An acceptance run takes a slot.
- [ADR-0203](0203-a-build-decides-a-small-choice-and-records-it.md): a build decides a small choice and keeps a closed list that still asks. An unattended session uses the six blocks in place of that list. A late read of a decision is a risk that the field accepts.
- [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md), [ADR-0067](0067-component-research-binds-behavior-and-guides-looks.md), [ADR-0159](0159-the-hand-built-prototype-picks-in-one-ask.md), [ADR-0164](0164-a-look-decision-can-create-or-replace-the-visual-world.md), [ADR-0165](0165-a-logic-decision-of-specify-gets-its-logic-demo-with-no-request.md), [ADR-0186](0186-the-plugin-cites-the-references-of-impeccable-and-states-only-its-changes.md), [ADR-0188](0188-the-build-of-ui-code-uses-impeccable-and-ends-with-its-finish-reviewer.md), [ADR-0191](0191-the-lane-keeps-design-md-current-with-init-extract-and-document.md), and [ADR-0192](0192-without-impeccable-the-look-decision-takes-the-hand-built-path-with-the-quality-bar.md): a look decision, a logic verdict, and a `PRODUCT.md` check ask the maintainer. An unattended session picks by the table "The steps" of `stop/unattended.md`.
- [ADR-0206](0206-the-start-folder-proposes-the-base-of-a-new-issue.md): the question about the base of a new issue. An unattended session decides the base by the rule of `stop/unattended.md`.
- [ADR-0101](0101-a-run-session-tab-never-takes-the-focus.md): the new daemon refuses an old carried auto mode and keeps auto mode off. In an unattended project each start turns it on, also after this refusal.
- [ADR-0105](0105-a-product-project-has-one-constitution-at-a-fixed-path.md): a conflict with the constitution stops the step with a question. An unattended session holds the issue by block 5 in place of the question.
- [ADR-0090](0090-a-contract-version-replaces-the-same-revision-rule.md): the change adds the contract version 35. Issue #562 adds version 36.
- [ADR-0125](0125-each-agent-form-is-an-mcp-tool-that-runs-the-cli.md): a form or a flag that only a person runs gets no MCP tool.
- [ADR-0177](0177-the-celetis-source-runs-its-own-engine-and-skills.md): `sauron` is a daemon command, so it runs the trunk copy.
- `engine/lib/workflow/workflow.ts` (`gateOf`, `autoWork`), `engine/lib/daemon/autostart.ts`, `engine/lib/daemon/server.ts`, `engine/lib/run/engine.ts`, `engine/lib/run/pick.ts`, `engine/lib/host/claude/adapter.ts`, `engine/lib/contract/contract.ts` (`unattendedHeader`), and `engine/lib/config/core.ts`.
- `plugins/celetis/references/procedures/stop/unattended.md`, `plugins/celetis/docs/configuration.md`, "A project that runs unattended", `plugins/celetis/docs/workflow.md`, "Gates", and `engine/README.md`.
- [ADR-0221](0221-a-person-starts-the-lane-quick.md): the lane `quick`, which only a person starts.
- [ADR-0224](0224-a-chief-session-decides-for-the-maintainer.md): a chief session answers the questions of an attended project, and it starts the unattended time on a direct order of the maintainer.

## Context

A project could set each gate to `auto`, and still no issue went from the intent to the landing with no person. Four things stopped it. The approval of the spec of `specify`, and each other question of a step, waited for a person. The acceptance of an epic needed a press or a command. Auto mode was off at each start of the daemon, and only a planned restart carried it. A step had no rule for the case that nobody can answer.

The maintainer wants a project that runs as a "dark factory": the intent goes in, and the change lands with no act of a person.

With the field, one unattended night needs one commit to turn it on and one commit to turn it off. In issue #562 the maintainer asked to "run unnatend just once, not each time the auto is enabled". The reason is in the same words: "so i can run it on demand". The maintainer also asked for the "easter egg command 'sauron' mode".

## Constraints and evidence

- The host adds one fact. After 3 blocks in a row or 20 in total, auto mode of Claude Code pauses and asks the person for each action. That prompt is a control of the host, and Celetis cannot lift it.
- A session can still ask in plain text. The tool for questions is closed (`--disallowedTools AskUserQuestion`), but a text of a message can still end with a question.
- Observed rate of plain-text questions: 2 of 2 real `specify` sessions of Task 4 asked nothing. Each ran in a lab (`celetis-lab-abdc81` and `celetis-lab-4b6beb`) and passed each oracle. A third session of Task 4 (`#fb98141`, lab `celetis-lab-abdc81`, session `c072d887-b059-4438-9d51-704a058e9c90`) held the issue on a fixture defect and asked nothing. It is not in the 2 of 2, because it wrote no spec. The sample is small: 2 sessions of one step on one small fixture. It proves no rate for another step, a large project, or a host version other than Claude Code 2.1.353.
- ADR-0097 gives each product decision to the maintainer, and the coordinator session never makes it. A second agent that answers the questions would be a new place of authority.
- Codex support stays as it is (ADR-0146). No Codex check ran.
- The field is in `.celetis.yaml`, so Git holds it. Each person who can push to the file changes it.
- The text of an issue reaches code with no review. On GitHub an owner, a member of the organization, and a collaborator can start work through an issue, also with read access only (ADR-0144). With the local tracker each person with push access can add one.
- The work has no limit of cost except `maxAgents` (ADR-0182) and the usage limit of the host.

## Decision

1. **The field.** `.celetis.yaml` accepts the optional root boolean `unattended`. `true` turns the project into an unattended project. Configuration schema 9 added the field. A file that sets it together with `holdLanding: true` is invalid, because the label asks for a person at each landing. Since schema 11, a file with `unattended: true` and no `autoLanes` is invalid too (issue #559, ADR-0096). Setup never writes the field, and no skill or session sets or removes it (block 2).
2. **One lookup.** `gateOf` of `engine/lib/workflow/workflow.ts` returns `auto` for each step of each lane when the field is `true`, whatever `gates` says. A lane that only a person starts is the exception: its gate stays `manual` (ADR-0221). Each reader of a gate calls it, so the start of a step, the continue check of a run, and the board read agree. The tests of `autoLanes` and the other tests of the pick stay (ADR-0096).
3. **The daemon start.** With the field in the main `.celetis.yaml`, each start of the daemon turns auto mode on after its identity file. This holds also after a crash, a normal start, and an update restart (`autoAtStart` of `engine/lib/daemon/autostart.ts`). The start prints `daemon: .celetis.yaml sets unattended: auto mode takes the lanes of autoLanes, and no person approves a decision`, and `daemon status` prints `daemon: unattended`. A carried selection of a restart wins over the host order of the configuration (plan decision 2). A refused carried value no longer keeps auto mode off. `daemon auto off` holds only until the next start (plan decision 1).
4. **The session line.** The header of each step session has the line `- unattended: yes`. A session of a lane that only a person starts is the exception: it has no such line and keeps the question tool (ADR-0221). The step text of each host that gets one carries the rule of decision 5. On Claude Code, the session also starts with `--disallowedTools AskUserQuestion`. On Claude Code, the session of `specify` gets the step text, which it did not get before (ADR-0007). Decision 9 gives each host.
5. **The decision rule.** `plugins/celetis/references/procedures/stop/unattended.md` applies when the header has that line. It replaces the rule of `stop/decide.md` and its closed list of six items. The session names the options, takes the best option for the long term, takes the easiest to undo when none is clear, and goes on. It never ends a turn with a question and never waits in its tab. Six blocks still hold the issue. Block 1 is no way back. Block 2 is only a person can do it (a secret, a login, an update, a refusal of a guard, a change of `unattended`). Block 3 is a security risk or a failed check (a repair limit too). Block 4 is a spending limit. Block 5 is a rule that names a person. Block 6 is no outcome, and it puts the issue in `needs-info`. The other blocks use `stopped`. A start of the unattended time is an act of block 2 too (ADR-0224). In a run that a chief reads, the six blocks also apply to each question that the session asks (ADR-0224). A different result for a real user and a look pick are no blocks.
6. **The record.** Each decision is a `Decision:` line before its act. The session posts them as the comment `Decisions of <step> of #<n>`. A spec, a look record, or a demo that no person approved carries the sentence `Approval: none. Unattended: the agent decided.` A later instruction of the maintainer replaces a decision.
7. **The acceptance run.** In an unattended project, auto mode also takes an epic with the stop `epic-waits` (`autoWork` returns `acceptance`). The run has the kind `accept` and opens one `accept-epic` session in a background tab. It is modelled on the run `assist` (plan decision 3). It takes a slot. An `autoLanes` with one or more names does not limit it, and an empty list stops it (ADR-0096). The order and the blocker test of the pick apply to it. Each state of an epic gets one attempt. The reason of the wait with the closed and total counts is a row of `no-progress` (plan decision 4). The run saves no session record, and a successor daemon adopts it. A Stop sets the epic aside, and `celetis run <n>` clears that. A session that a person starts (`celetis accept-epic <n>`, the Accept press) has no unattended line and asks as before.
8. **The end of an acceptance.** An acceptance never ends auto mode (plan decision 5). Each normal end has the code 0. A refusal before its session starts, such as a missing host, makes only that epic quiet for 60 seconds (`quietAfter` of `engine/lib/run/pick.ts`). Auto mode goes on with the other issues. Plan decision 5 made the whole loop quiet for 60 seconds. The build keeps the narrower rule, so that the refusal of one epic does not delay the other issues. A session that ends with an error gets the row of decision 7.
9. **The hosts.** Claude Code gets the header line and the step text in each step of Decision 4. It also gets the closed question tool and the unattended text of the acceptance session. Its `specify` session gets the step text only when the step is unattended or a chief session lives (ADR-0224). Codex gets the header line and the step text in each step except `specify`, so its `specify` session gets no line. OpenCode gets them in each step. Codex and OpenCode have no closed question tool. Their acceptance is an interactive session of today with no unattended text. It can wait for an answer (plan decision 6, ADR-0146). No Codex check ran, and no session of OpenCode ran.
10. **The sites.** Each place of agent text that asks a person is sorted into a group below. The sort is not an edit: only the first four groups name a file that has text of its own. A pointer sends the session to the rule or to the table "The steps" of `stop/unattended.md`. A block item sends it to the named block. A site that only a person starts keeps its question.

   - Edited, a pointer to the rule: `stop/decide.md`, `stop/check.md`, `stop/step-session.md`, `stop/stop.md`, `stop/verify-scenario.md`, and `step-prompt.md` (rules 2, 4, and 5). Also the entry contract rules "The daemon" and "Decisions and evidence", and `entry.md`. Also `acceptance-coverage.md`, `behavior-documentation.md`, `constitution.md` (a conflict), `epic.md`, `landing/landing.md` (steps 2 and 5), `new-issue.md`, `prior-art.md`, `task-lessons.md`, `ui/anti-patterns.md`, `verification-recipes.md`, and `worktree/worktree.md`. Also the skills `triage`, `specify`, `implement` (the repair limits are block 3), `verify`, `prototype`, and `accept-epic`.
   - Edited, a pointer to the table "The steps": `design/design.md`, `design/pick.md`, `component-research/component-research.md`, `ui/ui.md`, `ui/look-decision.md`, `ui/visual-world.md`, `ui/whole-app.md`, and the skills `bug`, `plan`, and `prototype/LOGIC.md`.
   - Edited, a pointer to a block: `browser/browser.md` and `design/page-csp.md` name block 2 for a sign-in. Also, `landing/landing.md` names the act `landing-refused` as the hold of an unattended session.
   - Edited, text of its own: `stop/unattended.md`, and `ui/quality-bar.md`, which a look decision of an unattended session also loads. Also `assisted-completion.md`, which says that auto mode starts the continuation in an unattended project. Also the row of `guide`, and the line of `setup` that never writes or proposes the field (block 2).
   - Not edited, the rule comes from another file. Each item names that file.
   - `design/product-files.md` and `design/<host>.md` come from `design/design.md` and each caller.
   - `dispatch/task-loop.md` has two owners. `task-lessons.md` gives the rule for a lesson conflict, and `stop/step-session.md` gives block 2 for a setup act.
   - For `dispatch/dispatch.md`, `lane-start.md` ("Each other exit"), `updates.md`, `entry/<host>.md`, and `stop/<host>.md`, the stop is an act of a person (block 2). They cite no stop file. The session reads the rule from its step text (`step-prompt.md`).
   - Block 2 comes through the stop files for `ui/captures.md` and `ui/platform-rows.md`.
   - `review-evidence.md` and `runtime-verification.md` use block 2 or 3 through `stop/decide.md`, `stop/stop.md`, and `stop/verify-scenario.md`.
   - `plan/DEMO.md` comes from `acceptance-coverage.md`. The skills `feature` and `chore` come from `epic.md` and `landing/landing.md`.
   - The skill `record-architecture-decisions` comes from `constitution.md`. The skill `hotfix` uses block 2 for the ship acts. The skill `intake` asks no question in a step session.
   - No question: `landing/back-merge.md` holds no question. Its stops use `ready-for-human`.
   - Person-started, so no change: `assist`, `capture`, `constitution`, `coordinate`, `create-verification`, `docs-site`, `document`, `feedback`, `ideate`, `lesson-review`, `maintain-verification`, `ui/direct-run.md`, `capture.md`, `lesson-format.md`, `lesson-curation/`, and `record-architecture-decisions/migrate.md`.

11. **The unattended time (issue #562).** The field stays the policy of a project. The unattended time is its runtime form for one time.

    - **The start.** `POST /auto` with `on: true` and `"unattended": true` turns auto mode on and starts the time. A person sends it with `celetis daemon auto on --unattended` or `celetis sauron`. The chief session sends the same request with `celetis chief unattended`, only on a direct order of the maintainer (ADR-0224). This is a rule with no guard, as for the field.
    - **The holder.** Only the memory of auto mode holds the time (`engine/lib/daemon/unattended.ts`). No file and no commit records it. An update restart carries it (ADR-0077). The daemon log has one line when it starts and one when it ends. A daemon that gets the time from a restart writes the start line again. Three cases write no end line: a crash, a successor that refuses the carried value, and a restart with the field in the config. In the last case, the field replaces the time. `daemon status` prints `daemon: unattended this time`.
    - **The end.** The time ends with auto mode: `daemon auto off`, a failed run of auto mode, an error of the loop, a stop, or a crash. At a failed run or an error it ends at once, while the other runs of the loop still work. The next start is attended.
    - **The effect.** Some rules of this record, and of the records that cite it, are for a step in an unattended project. Each such rule also holds for a step that starts in the time. In the time, auto mode also takes a waiting epic (decision 7). Decision 3 is the exception. The time turns auto mode on by its request, not at a start of the daemon. The function `asUnattended` of `engine/lib/workflow/workflow.ts` gives each reader of decision 2 the configuration with the field set. This holds also for a step of a queue run and of a run by a person. The key `autoLanes` still limits auto mode.
    - **The latest request wins.** An auto on with no key makes auto mode attended and keeps its selection. With the field in the main `.celetis.yaml`, the key has no effect.
    - **The refusals.** The request gets 409 with exit 3 when `holdLanding` is `true` or `.celetis.yaml` is not valid. It gets the same while auto mode ends after a failed run of auto mode or an error. A refusal changes nothing. When `holdLanding: true` comes into the file during the time, no further step starts unattended, and auto mode ends at its next pick.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release. An intent can reach the trunk with no act of a person in between.
- Serves: 2 Autonomous steps. No step waits for an answer that nobody gives.
- Tension: 2 Autonomous steps, block 1 of the rule: block 1 holds an issue for an act that the session could do. The maintainer chose this on 2026-12-19, in the spec of issue #537 ("Constitution" and "What still blocks", item 1).
- Tension: 2 Autonomous steps, goal 2 of `CONSTITUTION.md`, says that a live question waits in the tab of the step. An unattended session asks no live question and holds the issue in its place. The field itself asks for this: the person who sets `unattended` takes a project in which no question waits.
- Tension: 2 Autonomous steps, goal 2, in an unattended time (issue #562). The same person accepts the tension of the field for one time, with a command.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A. A field of the project configuration (picked).** The field is tracked policy, as `gates` and `autoLanes` are. Each person and each machine of the project reads it from Git.
- **B. A switch of the daemon** (for example `daemon unattended on`). It needs saved state, and an update restart must carry it. No file shows it, and the next machine does not have it. Rejected as a saved switch. The unattended time of issue #562 is not this switch. Its spec answers the three reasons. No state is saved, and the restart already carries auto mode. One machine for one time is what the maintainer asks for.
- **C. A second agent answers the questions of the first.** It costs a second session at each question, and it makes a product decision for the maintainer. ADR-0097 forbids that for the coordinator session. Rejected for an unattended project. For an attended project, the maintainer later picked a chief session that answers (ADR-0224).
- **Only set each gate to `auto`.** It leaves the questions and the acceptance, so the factory still stops. Rejected.

For one time (issue #562), the maintainer picked the first of these on 2026-12-24 with the answer "A", after the session recommended it:

- **A flag, and the daemon remembers it (picked).** A runtime setting beside the saved one, as systemd and firewalld have it. It is the smallest change, because auto mode already crosses a restart. Only `daemon status` and the daemon log show the mode, and Git does not.
- **A command that holds the mode while it runs,** as `caffeinate` does. A closed terminal or a lost connection ends the time, and the command must connect again after each restart. Rejected.
- **A saved switch in a local file that Git ignores.** It survives a crash and `daemon stop`, so one missed delete makes the next start unattended. Rejected.

## Consequences

- A wrong decision can land with no review. The undo of it is a new change. The warning of `plugins/celetis/docs/configuration.md` says so. It says that the text of an issue becomes code, and that the field is in Git. It says that the cost has no limit except `maxAgents` and the usage limit of the host. It also says that 2 of 2 test sessions of `specify` asked nothing, a small sample.
- Each person who starts the daemon in the project starts the factory. On GitHub an owner, a member of the organization, and a collaborator can start work with an issue, also with read access only.
- A session can still ask in plain text, and then it waits in its tab. The host can still prompt after 3 blocks in a row. Neither limit has a guard.
- A short fault of the host can put an issue on hold, and it then waits in "Needs you" while the other issues go on.
- The stop of `lane-start.md` ("Each other exit") posts no stop comment and sets no readiness label, so it leaves no hold on the issue.
- A session that a person starts by hand or resumes has no unattended line. It asks as before.
- After a start of the daemon with adopted runs of auto mode, the loop takes its first new issue only when those runs end. The successor steps are in `engine/README.md`. A session that waits in its tab at the crash delays the other issues.
- The daemon start turns auto mode on each time, so `daemon auto off` does not survive a restart or an update. To stop the factory, stop the daemon and remove the field. Or set `autoLanes: []`: auto mode then starts nothing, also after a restart. Only the quota recovery of a started step goes on.
- `daemon auto off` ends an unattended time. A restart to an engine from before issue #562 refuses the carried value, so auto mode stays off and the time ends.
- A refused acceptance makes only that epic quiet for 60 seconds, not the whole loop, against plan decision 5. A Stop sets the epic aside until `celetis run <n>` clears it.
- Codex and OpenCode get no closed question tool and no unattended text in the acceptance (ADR-0146). Decision 9 gives what their step sessions get, and no Codex check ran.
- The pick of auto mode keeps the conditions of ADR-0096 and ADR-0211. The conditions are the gate `auto` (now by decision 2), the lane test, no row in the record, and a free issue lock. The order and the blocker test stay too. A waiting epic uses the same order and the same blocker test.

## Reconsider when

- A real session of a step other than `specify` asks in plain text. Or the observed rate of such a question is more than 0 on a larger sample.
- Claude Code gives a supported way to close the pause after 3 blocks, or Codex support resumes.
- A project needs a limit of cost.
