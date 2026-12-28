# The engine writes the prompts of a plan task

## Date

2026-12-27

## Related

- [Issue #497](https://github.com/ddinkov10/celetis/issues/497): the spec (the body of the issue). In this record, "Approaches", "The acts", and "The plan" name parts of it.
- [Issue #644](https://github.com/ddinkov10/celetis/issues/644): the refusal for a lesson with no answer.
- [Issue #646](https://github.com/ddinkov10/celetis/issues/646): the refusal for a finding with no hunk.
- [Issue #664](https://github.com/ddinkov10/celetis/issues/664): the mark of a finding that closes by output.
- [Issue #650](https://github.com/ddinkov10/celetis/issues/650): the refusal for a plan task that does not name its child agents.
- [Issue #652](https://github.com/ddinkov10/celetis/issues/652): the refusal for a changed decision with no line.
- [ADR-0040](0040-the-planner-chooses-the-build-flow.md): this record edits its rule in place. A plan of 1 or 2 tasks is `inline`.
- [ADR-0041](0041-the-engine-owns-the-attempts-and-checks-each-dispatch.md) and [ADR-0176](0176-one-mismatched-dispatch-gets-one-recorded-repair.md): the attempts, the rounds, the pairs, and the stops stay as they are.
- [ADR-0185](0185-the-engine-observes-each-task-loop-call-on-claude-code-and-opencode.md): the first line of a prompt stays the issued CAP line, because the host hook compares it.
- [ADR-0010](0010-the-superpowers-plugin-stays-and-updates-itself.md): Superpowers updates itself. The engine uses only its file names, the arguments of its scripts, and the placeholder names of its templates.
- `engine/dispatch.ts`, `engine/lib/handoff/`, `plugins/celetis/references/procedures/build-briefs.md`, `plugins/celetis/references/procedures/dispatch/task-loop.md`, and `plugins/celetis/skills/plan/SKILL.md`.

## Context

The session that controls a subagent build did fixed work by hand for each task. It scored the task and wrote the brief. It copied the lesson rules, ran the gate, made the diff, and filled in the review prompt. Each extra turn of that work read the whole context of the controller again. The spec measured these turns at 9.2% of the cost of 18 past builds, as an upper limit.

## Constraints and evidence

- The first line of a prompt stays the issued CAP line (ADR-0185).
- The attempts, the rounds, the pairs, and the stops of `dispatch` do not change (ADR-0041, ADR-0176). The schema of the dispatch record does not change.
- Superpowers 7.1.0 has the scripts `task-brief` and `review-package` and three templates. The engine copies no text of a template.
- The project supplies its gate command. The plugin names only the role.
- On Windows, the engine starts a native program of the gate directly. It starts each other program through the bash of Git.
- On Windows, a gate that a signal ends is a recorded fail, not exit 6. The engine reads the exit code of the process.
- No compatibility path: each changed form replaces the old form.

## Decision

The engine writes the prompt of a plan task, and the controller sends it as the engine returns it.

- `dispatch next <n> <N> implementer|reviewer` takes the digits and the written bias from the CAP line of the local plan. It writes the sheet of the role and returns the key `prompt`.
- `dispatch gate <n> <N> -- <gate command>` runs the gate, saves its output, and records pass or fail. After a pass it makes the review package and returns the prompt of the reviewer. After a fail it returns the prompt of the repair. With no new commit since the start of the review, it refuses before the gate command. It then exits 3 and records nothing.
- `dispatch review <n> <N> findings <file>|blocked` returns the prompt of the fix or of the fresh implementer.
- The forms for `final`, `verify-<k>`, and `land-<k>` keep the digits, and the session writes their prompts as before.
- `dispatch next` for the implementer of a plan task exits 3 when a lesson asks for an answer that the ledger does not hold. Only the active lessons that the plan names for the task count. A lesson asks when its rule holds the text `For Task <N>: `. The answer is the line `For Task <N>: <lesson name>: <text>` of `progress.md`. The refusal comes before the engine changes the dispatch record. The engine does not judge the text of the answer. The trigger is the text of the rule, because the engine knows no lesson by name. The text that asks a session for the line also starts the check.
- `dispatch next` for the implementer of a plan task exits 3 when the task does not name a required child agent. A line of the task that holds the `<plugin>/` path of `design/review.md` or of `design/motion-pass.md` starts the check. The task names the children in its `**Child agents:**` line, or writes `none, because <reason>` there. The refusal comes before the engine changes the dispatch record. The `next` act for the reviewer, `gate`, `review`, and `close` make no such check.
- The findings file of a plan task gives each accepted finding a heading `## Finding <id>: <title>`. The act `review` with `findings` exits 3 for a file with no such heading or with a heading in another form. It also exits 3 for two equal IDs, or for an ID with a line in the report of the task. It then changes no record and no state.
- A finding that only the output or the stop of an act closes has the mark `Closes by: output`. The mark is alone on the first line with text below the heading. The controller sets it. The act `review` with `findings` also exits 3 for a line outside a fenced block that starts with `Closes by` and is no valid mark. It does the same for a line outside a fenced block that holds the mark at another place. Letter case changes nothing.
- In a fix round, the report of the task needs one line for each ID: `Finding <id>: fixed at <path>:<line>` or `Finding <id>: no hunk, because <reason>`. A marked finding takes only the second form, also when the act changed files. The prompt of the implementer gives both forms and this rule.
- In a fix round, `gate` exits 3 before the gate command when an ID has no valid line. For a finding with no mark, a place that is in no hunk is not valid. For a marked finding, no place is valid. The diff goes from the start of the review to `HEAD`. The `gate` act also exits 3 for a lost, empty, or unreadable findings file, and for a failed `git diff`. The hunks have 3 lines of context, whatever the Git config says.
- The engine does not judge that a hunk fixes its finding, and it does not judge the reason. The re-reviewer judges each finding and reads the reason.
- When a `land-<k>` task merged a branch, `gate` checks its report before the gate command. It exits 3 when a changed decision item has no valid line. The report needs `Decision <record> <i>: searched <words>; <result>` or `Decision <record> <i>: no search, because <reason>`. The engine finds the items from Git, and it judges no search and no reason. A failed Git read of this check also gives exit 3. [capability.md](../../plugins/celetis/docs/capability.md), "Dispatch records", gives the rule.
- The prompt has the issued line, the `CAP reason:` line of the task, and the instruction to read the sheet whole. The sheet points to the upstream template and to the build rules of the role. A repair prompt also names its cause. In a fix round, the prompt of the implementer gives the line forms.
- The workspace of the plan is `.celetis/scratch/build/<n>/` ([#507](https://github.com/ddinkov10/celetis/issues/507)). The engine makes this folder, and gives `task-brief` and `review-package` their output files in it. It first checks that the plan file exists, because with no plan file these scripts use the default workspace of Superpowers.
- The state of a task is the file `task-<N>.json` in the workspace of the plan. It holds four values: `base`, `start`, `reviewed`, and `findings`.
- The plan gives the engine the CAP line, the lesson lines, the `**Child agents:**` line, and `Lessons read at:`. The list "Read first" of a task names the principles. A child reads the list of its own task and no other list.
- The planner writes a `## Code notes` section for a file that two or more tasks need. Each brief holds the plan header, so each child gets the notes.
- A plan of 1 or 2 tasks is `inline`. A plan of 3 or more tasks is `subagent` when at least one task is not simple. A plan of 2 tasks has one final review and no task reviews.

The decision serves goal 1 of the constitution, and it uses the pointer pattern of approach B for the prompts.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the path from intent to the trunk costs less for each change.
- Serves: 2 Autonomous steps: the session clears the refusal for a lesson answer with one line for each such lesson, and no person acts.
- Serves: 2 Autonomous steps: a correction of the report or of the findings file clears the refusal for a finding, and no person acts.
- Serves: 2 Autonomous steps: the session clears the refusal for the child agents with one line, and no person acts.
- Serves: 2 Autonomous steps: the session clears the refusal for a changed decision with lines in the report, and no person acts.
- Serves: 4 Product neutrality: the session gives the gate command, and the engine knows no product and no lesson by name.
- Tension: 2 Autonomous steps. A recorded gate fail uses an attempt also when the environment caused it. The engine already stops at attempt 4, and one act that runs and records the gate serves goal 1.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A. The engine does the fixed steps (picked).** The spec of #497 records it as "picked by the maintainer". It gives the same result in each build and on each host, and the controller does not load the templates. GSD Core ships this pattern. It costs engine code, a new contract version, and a dependency on five files of Superpowers.
- **B. Text only.** The skill tells the controller to do the fixed steps in one script. The controller sends only paths. mattpocock/skills, BMAD-METHOD, and HumanLayer use this pattern, and it is the smallest change. Rejected: nothing enforces it. 3 of the 18 builds already work near the minimum, and the other 15 do not.
- **C. A script is the controller.** It saves the most turns. Rejected: no session judges the findings between tasks, and the [scope comment of the issue](https://github.com/ddinkov10/celetis/issues/497#issuecomment-7659334070) drops it.
- **The earlier decision.** The session built each prompt from the text of `implement` and its modules. This record replaces that text for a plan task.

For the lesson answer, the spec of #644 names these rejected approaches:

- **The skill `plan` writes the reader into each document task.** It changes only agent text, so no code rejects the mistake. In #12, #534, and #537, the plan already had an audit step, and the audit did not run.
- **The engine knows the lesson by name, or looks for the word "reader".** The name is a part of one repository. The word passes lines that are about another thing.
- **A new key or a tag in the lesson file starts the check.** An older engine refuses the whole lesson store for a new key. A tag sorts lessons today. Both can differ from the rule text.
- **The engine writes the line itself.** The rule of `audit-each-written-document-with-a-fresh-reader` says that the controller names the reader, and the engine does not know which reader fits.

For the check of the finding lines, the spec of #646 names these rejected approaches:

- **Only the lines in the report, with no IDs in the findings file.** It is smaller. But the engine then does not know the findings of the round, and a line of an earlier round can pass.
- **The controller compares the report with the diff.** It is only agent text, so no code rejects the mistake.
- **The refusal at `next` for the reviewer, or after the gate command.** The gate pass issues the reviewer itself. So a later refusal comes after a full gate run, and the pass is already recorded.
- **The engine finds the hunk for each finding from the places in the findings file.** A correct fix is often in another file, so the engine refuses correct fixes.

For the mark of a finding, the spec of #664 names these rejected approaches:

- **A mark on each finding, refused when absent.** A forgotten mark then cannot pass. But each finding in each project pays one more line and one more way to get a refusal. The mistake is on record one time. This approach can come later as an addition to the optional mark, when marks are forgotten.
- **A third report form.** The rule of `.celetis/lessons/read-the-diff-of-each-edit-before-the-commit-and-the-report.md` names `no hunk, because` for this case. The engine cannot judge an output, so the form rejects nothing more.
- **The engine reads the kind of the finding from its words.** The words are no reliable sign, so the engine refuses correct fixes and misses others.
- **No check, and the rule stays text.** This is the smallest change, but a check can reject the mistake.

For the check of the child agents, the spec of #650 rejects these approaches:

- **The engine writes the exception into the sheet.** The engine does not know the platform of the task. A mobile review starts no child, so a fixed text names children that do not run. The engine then refuses no input.
- **The controller writes the exception into the ledger.** The plan knows the platform, but the controller writes the ledger during the build. A controller that forgets the line gets a refusal at the first `next` of each such task.
- **`gate` refuses a report with a degraded review.** It finds the mistake only after the run that is then wasted. A review can also be degraded for a good reason.
- **Only the text of `build-briefs.md` changes.** The picked approach includes this change. Alone, it gives no check in code.
- **The finish review starts the check too.** Each task of a UI plan names `design/build.md`, so the path does not show which task runs the finish review.

For the check of the changed decisions, the spec of #652 names these rejected approaches:

- **One line for each record.** A line for a record passes while its other decisions stay unlisted, as in the second #315 incident.
- **Only the new section in `worktree/worktree.md`.** It is only text, so no code rejects the mistake. The picked approach includes this section.
- **The check at the second `worktree <n>` run of a conflict.** No report exists there. The engine then needs a new file and a state for an open merge.
- **The engine writes the list into the prompt of the implementer.** The merge does not exist at the first dispatch. The controller also writes this prompt, not the engine.
- **A check in the verify gate of this repository.** The gate reads tracked files only, and the report is not tracked. It also protects only this repository.

## Consequences

- The controller reads fewer templates and runs fewer fixed turns. The saving has a ceiling of 9.2% for the turns.
- Each task needs a CAP line and a `CAP reason:` line. The plan needs a line `Lessons read at:` with a revision. The engine refuses a plan task that lacks one of them. A task with no list "Read first" makes the child read no principle.
- A plan task with a gate fail uses an attempt also when the environment caused the fail.
- An update of Superpowers that removes a script or a template stops the acts with exit 6. The message names the file.
- A 2-task plan has no task reviews, so its final review is the only review.
- A build from before the update can get one refusal for a task whose lesson asks for an answer. The reason names the line.
- An edit of a lesson rule that removes the text `For Task <N>: ` turns the check off with no message.
- A wrong line in the report costs one more turn of the implementer, but no attempt and no gate run.
- A session that is open during the update can get one refusal at `review` for findings with no headings. The reason names the heading form.
- A findings file from before the update with no finding heading has no ID, so `gate` does not check it.
- When the controller forgets the mark of a finding, a place in a hunk satisfies that finding, with no message.
- A wrong mark can cost one more turn of the implementer, but no attempt and no gate run.
- A line that only quotes the mark outside a fenced block gets one refusal at `review`. A fenced block clears it.
- After a lost state file and `next --base`, `gate` checks no finding until the next `review` with `findings`.
- A plan from before the update can get one refusal for a task that runs the design review or the motion pass. The reason names the line.
- A merge report needs one line for each changed item. The measured conflicts changed 10 to 32 items.
- A lane that is weeks behind its base can need about 100 lines.
- A session that is open during the update can get one refusal at `gate` of a `land-<k>` task. The reason names the line forms.
- A renamed procedure file makes the table of the engine wrong. The check then does not start, with no message.

## Reconsider when

- A measured build has more than 2 fixed turns for each child start.
- Superpowers changes a script argument or a template placeholder in a way that the engine cannot follow.
