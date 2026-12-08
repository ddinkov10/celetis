## The task loop

The task loop of a build takes each dispatch from
`celetis --agent <host> dispatch <act and arguments>`: each child of the subagent flow, and each
fix after the final review. The acts and their arguments are:

| Act and arguments | When to use it |
| --- | --- |
| `next <n> <task> implementer\|reviewer J V B N S X --bias N` | For the first dispatch of a role, an answer to a child's question, or a retry after a failed call that started no worker. Also for recovery after a saved gate issued no repair, and for the repair of a mismatched dispatch. |
| `gate <n> <task> pass\|fail <gate> <report>` | After each implementer `DONE`, with the gate name and the report path. |
| `review <n> <task> findings` | After a task review reports spec ❌, a Critical finding, or an Important finding. |
| `review <n> <task> blocked` | After an implementer reports `BLOCKED`. |
| `close <n> <task>` | When the task review is clean. |

- For `next`, use the published six digits and bias as step 1 of `<plugin>/references/procedures/dispatch/dispatch.md`, "One child" says. Published
  model labels are history. Re-score only when the task scope changed. The task reviewer takes
  the digits and bias of its task; the engine applies the reviewer rules. Score each new task.
- Use the plan task number as `<task>`. Use `final` for the whole-branch review and its fix wave,
  `verify-<k>` for a fix after a Verify FAIL, and `land-<k>` for a fix of a landing refusal that
  the change caused. Use a new positive `<k>` for each new fix task; repairs of that task keep its
  ID.
- On `status: "ready"`, start the child by `<plugin>/references/procedures/dispatch/dispatch.md`, "One child" with the returned `line` and `pair`. Apply `pair.model` and `pair.effort` with the host's actual spawn controls. Omit the model field when it is null. The returned `line` goes first in the prompt or the message, unchanged, with its
  `[dispatch <id>]` suffix. The engine refuses a call or a report whose first line differs. Follow `action`. For `spawn`, start a child. For `resume`, send to `child`, at an address that the host part (`<plugin>/references/procedures/dispatch/<host>.md`) accepts, with the host's follow-up tool. For `replace`, start a fresh child in place of the prior child of that role.
  A resume retains the recorded pair. A changed model, effort, or runtime returns `replace`.
  Give the replacement the same checkout, saved work, task constraints, prior child and pair,
  failure reports, and current counters. Continue that task; keep its earlier evidence.
- When an earlier gate failure was saved but no repair dispatch was issued, use `next` with that
  task's saved digits and bias. Do not report the same gate failure again or reset the record.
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
  names, with the current digits and bias of the task. Send the returned `spawn` or `replace` once.
  Give a replacement the brief and the mismatch reason, so that the repair call does not repeat
  the wrong argument. An incomplete identity cannot authorize a substitute child. Use the host's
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

### Gate each task before its review

The base loop is implementer → task review; insert a deterministic gate between them:
1. Implementer returns `DONE` → run the verify gate of the project and save its report.
2. Report the result with `celetis --agent <host> dispatch gate <n> <task> pass|fail <gate> <report>`.
3. Send the returned `ready` dispatch once. A pass returns the task reviewer; a fail returns the implementer for repair. Include `GATE FAIL: <name>` and the report path in the repair prompt. The engine owns escalation and stops. After review findings or `BLOCKED`, use the corresponding `review` act; after a clean review, use `close`.
