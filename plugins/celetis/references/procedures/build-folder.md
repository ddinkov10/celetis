# The build folder

The files of a build go in `.celetis/scratch/` at the project root of the checkout that does the work. The two upstream build skills write to `.superpowers/` by default. This module replaces those paths. `<n>` is the number of the issue, and `<N>` is the number of a task.

## The folder

- The plan is `.celetis/scratch/plans/<n>.md`.
- The workspace of the build is `.celetis/scratch/build/<n>/`. It is the workspace of the upstream build skill.
- The workspace holds the ledger `progress.md`, the briefs, the reports, the findings, the review packages, and the gate logs.
- Make the workspace with `mkdir -p .celetis/scratch/build/<n>` before its first use.
- Before the first task, create the ledger `progress.md` with the first line `# SDD ledger — plan: .celetis/scratch/plans/<n>.md`. Keep an existing ledger.
- At Tail step 5 of `implement`, post the decisions by `<plugin>/references/procedures/stop/decide.md`, "The comment". Delete `.celetis/scratch/build/<n>/` only when each decision is on the issue. With no decision, post nothing and delete it. Delete no other folder of `.celetis/scratch/`.
- A fix after the final review writes its brief and its review package to the same folder. When the folder is gone, make the folder and its ledger again.

## The scripts

- Run none of `sdd-workspace`, `task-start`, and `task-done`. They take no output path, and they write to `.superpowers/`.
- Run `task-brief` and `review-package` only with an explicit output file in the workspace. This holds also for the final review and for each fix.
- The argument order is `task-brief PLAN N OUTFILE` and `review-package PLAN BASE HEAD OUTFILE`.
- Name the file `task-<N>-brief.md` for a brief, and `review-<base>..<head>.diff` for a review package.
- The report of a `land-<k>` task is `task-land-<k>-report.md` in the workspace, because `gate` reads this name.
- For a fix, `<N>` is the ID of the fix task, for example `verify-1`. After the final review, write the brief of a fix by hand, because the plan has no task for it.
- Make the workspace first. Both scripts stop when the folder of the output file does not exist.
- Confirm that the plan file exists before each run. Without it, both scripts call `sdd-workspace`, also with an output file.
- On Windows, run each script in Git Bash.

## An inline task

Start the task with `task-brief`. Give it the plan, the number `<N>`, and the output file `.celetis/scratch/build/<n>/task-<N>-brief.md`. Then run `git rev-parse HEAD`. The result is the base of the task.

End the task with this block, at the project root of the checkout. On Windows, run it in Git Bash. `<base>` is the base of the task.

```sh
(
  w=.celetis/scratch/build/<n>
  b=$(git rev-parse --verify --short=7 "<base>^{commit}") || exit
  (
    set -ex
    <the verify gate of the project>
  ) > "$w/task-<N>-tests.log" 2>&1
  s=$?
  tail -n 5 "$w/task-<N>-tests.log"
  [ "$s" -eq 0 ] || exit "$s"
  echo "Task <N>: complete (commits $b..$(git rev-parse --short=7 HEAD))" >> "$w/progress.md"
)
```

- Join the commands of the gate with `&&`, also when the project gives them on separate lines. Put a command that contains `||` in parentheses.
- The first joined command that fails stops the gate. The log holds each command that ran.
- The block exits with the status of the gate.
- Only a passed gate adds the line to the ledger. After a failed gate, add no line by hand.
- A task is complete only when the line exists.
- A wrong base or a missing workspace adds no line, and the block exits with a non-zero status.
- The gate runs in a shell. It needs no `/usr/bin/env` and no `/bin/sh -c`.
- After a fix, run the block again.
