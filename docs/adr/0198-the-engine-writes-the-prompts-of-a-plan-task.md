# The engine writes the prompts of a plan task

## Date

2026-12-13

## Related

- [Issue #497](https://github.com/ddinkov10/celetis/issues/497): the spec (the body of the issue). In this record, "Approaches", "The acts", and "The plan" name parts of it.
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
- The prompt has the issued line, the `CAP reason:` line of the task, and one instruction: read the sheet whole. The sheet points to the upstream template and to the build rules of the role.
- The workspace of the plan is `.celetis/scratch/build/<n>/` ([#507](https://github.com/ddinkov10/celetis/issues/507)). The engine makes this folder, and gives `task-brief` and `review-package` their output files in it. It first checks that the plan file exists, because with no plan file these scripts use the default workspace of Superpowers.
- The state of a task is the file `task-<N>.json` in the workspace of the plan. It holds four values: `base`, `start`, `reviewed`, and `findings`.
- The plan gives the engine the CAP line, the lesson lines, and `Lessons read at:`. The list "Read first" of a task names the principles. A child reads the list of its own task and no other list.
- The planner writes a `## Code notes` section for a file that two or more tasks need. Each brief holds the plan header, so each child gets the notes.
- A plan of 1 or 2 tasks is `inline`. A plan of 3 or more tasks is `subagent` when at least one task is not simple. A plan of 2 tasks has one final review and no task reviews.

The decision serves goal 1 of the constitution, and it uses the pointer pattern of approach B for the prompts.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the path from intent to the trunk costs less for each change.
- Serves: 4 Product neutrality: the session gives the gate command, and the engine knows no product.
- Tension: 2 Autonomous steps. A recorded gate fail uses an attempt also when the environment caused it. The engine already stops at attempt 4, and one act that runs and records the gate serves goal 1.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A. The engine does the fixed steps (picked).** The spec of #497 records it as "picked by the maintainer". It gives the same result in each build and on each host, and the controller does not load the templates. GSD Core ships this pattern. It costs engine code, a new contract version, and a dependency on five files of Superpowers.
- **B. Text only.** The skill tells the controller to do the fixed steps in one script. The controller sends only paths. mattpocock/skills, BMAD-METHOD, and HumanLayer use this pattern, and it is the smallest change. Rejected: nothing enforces it. 3 of the 18 builds already work near the minimum, and the other 15 do not.
- **C. A script is the controller.** It saves the most turns. Rejected: no session judges the findings between tasks, and the [scope comment of the issue](https://github.com/ddinkov10/celetis/issues/497#issuecomment-7659334070) drops it.
- **The earlier decision.** The session built each prompt from the text of `implement` and its modules. This record replaces that text for a plan task.

## Consequences

- The controller reads fewer templates and runs fewer fixed turns. The saving has a ceiling of 9.2% for the turns.
- Each task needs a CAP line and a `CAP reason:` line. The plan needs a line `Lessons read at:` with a revision. The engine refuses a plan task that lacks one of them. A task with no list "Read first" makes the child read no principle.
- A plan task with a gate fail uses an attempt also when the environment caused the fail.
- An update of Superpowers that removes a script or a template stops the acts with exit 6. The message names the file.
- A 2-task plan has no task reviews, so its final review is the only review.

## Reconsider when

- A measured build has more than 2 fixed turns for each child start.
- Superpowers changes a script argument or a template placeholder in a way that the engine cannot follow.
