## Contents

- The task loop
- A plan task
- Another task
- Gate each task before its review

## The task loop

The task loop of a build takes each dispatch from
`celetis --agent <host> dispatch <act and arguments>`: each child of the subagent flow, and each
fix after the final review. The acts and their arguments are:

| Act and arguments | When to use it |
| --- | --- |
| `next <n> <N> implementer\|reviewer --sdd <sdd> --plugin <plugin>` | For a plan task, in each case of the next row. Add `--base <commit>` only in the three cases of "A plan task", item 6. |
| `next <n> final\|verify-<k>\|land-<k> implementer\|reviewer J V B N S X --bias N` | For the first dispatch of a role, an answer to a child's question, or a retry after a failed call that started no worker. Also for recovery after a saved gate issued no repair, and for the repair of a mismatched dispatch. |
| `gate <n> <N> --sdd <sdd> --plugin <plugin> -- <gate command>` | After each implementer `DONE` of a plan task. The one exception is in "Gate each task before its review". The engine runs the command and records its result. |
| `gate <n> final\|verify-<k>\|land-<k> -- <gate command>` | After each implementer `DONE` of each other task. |
| `review <n> <N> findings <findings-file> --sdd <sdd> --plugin <plugin>` | After the review of a plan task reports spec ❌, a Critical finding, or an Important finding. |
| `review <n> <N> blocked --sdd <sdd> --plugin <plugin>` | After an implementer of a plan task reports `BLOCKED`. |
| `review <n> final\|verify-<k>\|land-<k> findings\|blocked` | After the same two outcomes of each other task. |
| `close <n> <task>` | When the task review is clean. |

- `<sdd>` is the absolute path of the folder of the loaded `SKILL.md` of
  `superpowers:subagent-driven-development`. `<plugin>` is the path that the entry binds. Use both
  only for a plan task. On Windows, run the acts in Git Bash, and write both paths with `/`.
- Use the plan task number as `<task>`. Use `final` for the whole-branch review and its fix wave,
  `verify-<k>` for a fix after a Verify FAIL, and `land-<k>` for a fix of a landing refusal that
  the change caused. Use a new positive `<k>` for each new fix task; repairs of that task keep its
  ID.
- On `status: "ready"`, start the child by `<plugin>/references/procedures/dispatch/dispatch.md`, "One child" with the returned `line` and `pair`. Apply `pair.model` and `pair.effort` with the host's actual spawn controls. Omit the model field when it is null. The returned `line` goes first in the prompt or the message, unchanged, with its
  `[dispatch <id>]` suffix. The engine refuses a call or a report whose first line differs. Follow `action`. For `spawn`, start a child. For `resume`, send to `child`, at an address that the host part (`<plugin>/references/procedures/dispatch/<host>.md`) accepts, with the host's follow-up tool. For `replace`, start a fresh child in place of the prior child of that role.
  A resume retains the recorded pair. A changed model, effort, or runtime returns `replace`.
  Continue that task; keep its earlier evidence.
- When a saved gate failure has no repair dispatch, use `next` with the arguments of the table. Do not report the same gate failure again or reset the record.
- Send each returned `ready` dispatch once. The host part (`<plugin>/references/procedures/dispatch/<host>.md`) says who records the call:
  a host hook, or the session with `report <dispatch-id> <report-file>` before the next engine act.
- When the host refuses a call, no worker starts, and the reason line starts with `dispatch:`. Act on
  the reason:
  - Already sent: an earlier call sent this dispatch. Send nothing, and do not run `next`. Wait for
    the child of the earlier call.
  - Voided, unknown, or no dispatch record of the session: run `next` again with the same arguments.
    The act `next` returns the current dispatch, or the same dispatch when nothing changed.
  - The call comes from inside a child: send no task-loop call from a child.
  - Each other reason: build the call again from the returned `line` and `pair`, and send it once.

  A dispatch that no call sent blocks no act.
- Wait for the real completion of the child before its gate or review result. A gate pass already
  issues the reviewer; send that returned action once. Keep no second dispatch for it.
- To retry after a failed call that started no worker, run `next` again. An uncertain result or a
  missing identity is `incomplete`, a setup stop. For a missing follow-up operation, stop: the host part
  says whether to report it first. The host part says how each result is recorded.
- After a mismatch, the next `dispatch <act>` exits 3 with a line that names the mismatch and the repair act. Keep
  the evidence. A mismatched call can have started a worker. Wait for its real end, or stop it with
  the stop control of the host part (`<plugin>/references/procedures/dispatch/<host>.md`). Send it no more work. Then run the `next` that the line
  names, with the other arguments of the table. Send the returned `spawn` or `replace` once, and do
  not repeat the wrong argument of the mismatch. An incomplete identity cannot authorize a substitute child. Use the host's
  command approval procedure for a sandbox block.
- Exit 2 of `dispatch <act>`: the arguments or an input file are wrong, and the line names the
  cause. Correct the arguments or the file, and run the act again. When the line is a diagnostic
  of `.celetis.yaml`, report the field to the person and stop. Exit 3: correct the act that the
  reason names; an exit 3 with the repair line takes the repair above. Exit 8 or 6: stop with the
  reason and trail. Exit 6 after a repair stays a setup stop. So does exit 6 for `incomplete`, `unsupported`, or a call
  with no recorded execution (a session that ended in a call). In a step session, use
  `<plugin>/references/procedures/stop/step-session.md`.
- These acts replace the round count, model choice, and "most capable model" procedure of
  `superpowers:subagent-driven-development`, and the breaker of its fix loop. Keep no attempt or
  round count of your own: the engine owns escalation and stops
  (`<plugin>/docs/capability.md`, "Dispatch records").

### A plan task

The engine reads the CAP line of the task in the local plan `.celetis/scratch/plans/<n>.md`. It writes
the brief, the sheet, and the review package. `prompt` is the whole prompt of the child, and it
starts with `line`.

1. **The decisions.** Before the task starts, find each interface, ruling, parked finding, and lesson answer that it needs. Write one line `For Task <N>: <decision>` for each of them in `.celetis/scratch/build/<n>/progress.md`. With none, write none. Do the same for a ruling that a repair needs. An active lesson that the plan names for the task needs an answer when its rule holds the text `For Task <N>: `. Write that answer as `For Task <N>: <lesson name>: <text>`. The lesson name is the name of its file without `.md`. When the task needs nothing from the rule, the text is `none, because <reason>`. Without the answer, `dispatch next <n> <N> implementer` exits 3 and names the line.
2. **The prompt.** Send `prompt` unchanged with `pair`. Do not read the three prompt templates of `superpowers:subagent-driven-development`.
3. **A question of the child, or `NEEDS_CONTEXT`.** Run `next` again for that role. Send the returned `prompt`, with the answer after it. Add text to a `prompt` in no other case. When the child reports a conflict of a lesson rule with the task or its scope, run no `next`. Take the stop for such a conflict in `<plugin>/references/procedures/task-lessons.md`, "Refresh".
4. **The findings.** Apply `<plugin>/references/procedures/review-evidence.md`, "Receiving session". Write only the accepted findings, with their evidence, to `.celetis/scratch/build/<n>/task-<N>-findings-<k>.md`, with a new `<k>` for each review. Give each accepted finding the heading `## Finding <k>.<i>: <title>`. `<k>` is the number of the file, and `<i>` is the number of the finding in it. A finding that stays open after a re-review gets a new ID in the new file. Without these headings, `dispatch review <n> <N> findings <findings-file>` exits 3. Ask one question for each finding: can a line of the diff show that this finding is closed? When only the output or the stop of an act can show it, mark the finding. Put the line `Closes by: output` alone on the first line with text below its heading. Examples are a command that did not run, a check with no result, and a measurement that the report lacks. Split a finding that needs an edit and an act into two findings. Mark only the finding of the act. Put evidence that quotes a mark into a fenced block. The same `review` also exits 3 for a line outside a fenced block that starts with `Closes by` and is no valid mark. It does the same for a line outside a fenced block that holds the mark at another place. Letter case changes nothing. Put each risk that a rerun left open below the accepted findings, as context that is not to fix. Give that context no such heading. Keep a finding that the rerun disproves out of this file. Write its disposition to `progress.md`. Then run `review` with that file. When you accept no finding that the `review` row of the table names, write no file and run no `review`. When a material risk is unresolved, first apply "Repairs and disposition" of `<plugin>/references/procedures/review-evidence.md`. Then use `close`.
5. **A changed scope.** Correct the CAP line, the lesson lines, and the list "Read first" of the task in the local plan. Correct its line `Child agents:` too. Then run `next` again.
6. **The base commit.** In three cases, run `celetis --agent <host> dispatch next <n> <N> implementer --sdd <sdd> --plugin <plugin> --base <commit>`. `<commit>` is the commit before the first commit of the task.
   - An act of the task gives exit 3, and the reason says that its state file is lost. After the `next`, the refused act decides:
     - `gate` or `review` with `blocked`: send nothing, and run the refused act again.
     - `next` for the reviewer: send nothing, and run `gate` again.
     - `next` for the implementer: send the returned `prompt`.
     - `review` with `findings`: write `For Task <N>: fix the findings of <findings-file>` in `progress.md` before the `next`. Then send the returned `prompt`, and do not run the refused `review` again. The gate and a new review follow.
   - On a re-entry, the task has commits and its workspace `.celetis/scratch/build/<n>/` is gone. The engine cannot see this case. Send the returned `prompt`.
   - `gate` gives exit 3 for an empty range, the last `review` of the task had `findings`, and their fix needs no commit. Take `<commit>` from `base` in `.celetis/scratch/build/<n>/task-<N>.json`. Send the returned `prompt`. When the child reports `DONE`, run `gate` again. The reviewer then gets the whole task range and the findings file.
7. **Exit 6 of `dispatch review <n> <task> findings|blocked`.** The engine can save the review before this exit, and a second `review` then counts one more round. A saved review adds 1 to `round`, for `findings` and for `blocked`. It does not change `attempt`. When the cause of the stop is gone, run `next` for the implementer first. Compare its `round` with the `round` of the last dispatch before the `review`. When it is 1 higher, the engine saved the review: send the returned `prompt`. When it is equal, send nothing, and run the `review` again.

### Another task

The tasks `final`, `verify-<k>`, and `land-<k>` are no plan tasks. For them, the session gives the score and
writes each prompt:

- Score each new task by `<plugin>/references/procedures/capability-score.md`, "The rubric — six dimensions, each 0–2". Give `next` its six digits and its bias. Use the same values again for each later `next` of the task. Re-score only for a changed scope. The reviewer takes the digits and the bias of its task.
- Write the prompt by `<plugin>/references/procedures/dispatch/dispatch.md`, "One child", items 3 and 5, and by `<plugin>/references/procedures/build-briefs.md`. Give it the lesson rules of `<plugin>/references/procedures/task-lessons.md`, "Refresh" and "Delivery".
- Give a replacement the brief, the same checkout, the saved work, and the task constraints. Give it also the prior child and pair, the failure reports, the current counters, and the reason of a mismatch.

### Gate each task before its review

The base loop is implementer → task review; insert a deterministic gate between them. Run no `gate` and no `close` for a plan task only when two facts hold. The plan gives the task no commit, and the task made none. `gate` refuses an empty commit range. After the `DONE` of that task, write `Task <N>: complete (no commit by the plan, no review)` in the ledger. Then go on with the next task. In each other case:
1. Implementer returns `DONE` → run `celetis --agent <host> dispatch gate <n> <N> --sdd <sdd> --plugin <plugin> -- <gate command>`. For each other task, run `celetis --agent <host> dispatch gate <n> final|verify-<k>|land-<k> -- <gate command>`. Use the verify gate of the project as `<gate command>`. The engine runs it in the checkout with no shell, and records pass or fail. A gate that starts with variable assignments starts with `/usr/bin/env`. A gate with a shell operator (`&&`, `;`, a pipe, a redirection) runs as `/bin/sh -c '<gate command>'`. Both rules apply to each task ID.
2. Send the returned `ready` dispatch once. A pass returns the task reviewer; a fail returns the implementer for repair. For a plan task, send `prompt`. For each other task, include `GATE FAIL: <gate command>` and the path `log` in the repair prompt. The engine owns escalation and stops. After review findings or `BLOCKED`, use the corresponding `review` act; after a clean review, use `close`.
3. For these exits of `dispatch gate <n> <task> -- <gate command>`, the engine records nothing:
   - Exit 2, the command cannot start: correct the command, and run `gate` again.
   - Exit 3, the commit range is empty, the review package or `git diff` failed, or the finding check failed. A failed Git read of the decision check of a `land-<k>` task belongs here too. Correct the cause in the reason, and run `gate` again. The two causes of the finding check have their own acts below. For an empty range, read the plan and the report of the implementer. The first case that applies decides:
     - The last `review` of the task had `findings`, and the report shows that their fix needs no commit. Take the third case of "A plan task", item 6.
     - The work of the task or of the fix needs a commit, and no commit exists: write the ledger line `For Task <N>: commit the work of the task`. Then run `next` for the implementer, and send the returned `prompt`.
   - Exit 3, a finding has no valid line in the report. Write the ledger line `For Task <N>: correct the report lines of the findings <ids>`. Then run `next` for the implementer, and send the returned `prompt`. After its `DONE`, run `gate` again. Do not write the lines of the report yourself.
   - Exit 3, the report of a `land-<k>` task leaves out a changed decision. Run `next` for the implementer with the digits and the bias of the task. Put the reason of the refusal in the prompt. After its `DONE`, run `gate` again. Do not write the lines of the report yourself.
   - Exit 3, the findings file is lost, empty, or not readable. Write it again at the path of the reason, with the same IDs and the same marks. Then run `gate` again.
   - Exit 6, a signal ended the command: read the log that the reason names. Run `gate` again when the cause is gone; else stop.
