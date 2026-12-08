## The task loop

The task loop of a build takes each dispatch from
`celetis --agent <host> dispatch <act and arguments>`: each child of the subagent flow, and each
fix after the final review. The acts and their arguments are:

| Act and arguments | When to use it |
| --- | --- |
| `next <n> <task> implementer\|reviewer J V B N S X --bias N` | For the first dispatch of a role, an answer to a child's question, a retry after an accepted report that no worker started, recovery after a saved gate issued no repair, or the repair of a mismatched dispatch. |
| `report <dispatch-id> <report-file>` | After each issued native call, before the next engine act. Use the execution report of the selected host. |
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
  `[dispatch <id>]` suffix. The engine refuses a report whose first line differs. Follow `action`. For `spawn`, start a child. For `resume`, send to `child`, at an address that the host part (`<plugin>/references/procedures/dispatch/<host>.md`) accepts, with the host's follow-up tool. For `replace`, start a fresh child in place of the prior child of that role.
  A resume retains the recorded pair. A changed model, effort, or runtime returns `replace`.
  Give the replacement the same checkout, saved work, task constraints, prior child and pair,
  failure reports, and current counters. Continue that task; keep its earlier evidence.
- When an earlier gate failure was saved but no repair dispatch was issued, use `next` with that
  task's saved digits and bias. Do not report the same gate failure again or reset the record.
- Send each returned `ready` dispatch once. Save the exact tool name, arguments, and native result
  of the real call in an execution report, then run `report <dispatch-id> <report-file>` before
  the next engine act. Report only `call` and `outcome`; the engine binds the report to the active
  host/session record. Keep the settings that the host reports in `outcome`, apart from the
  requested arguments in `call`. Follow the report shapes of the host (`<plugin>/references/procedures/dispatch/<host>.md`). Each execution is
  agent-reported; the engine validates the report, not the native call. It cannot prevent an
  incorrect call or prove an internally consistent report true.
- An acknowledgment with `status: "reported"` issues no child. Wait for the child's real
  completion before its gate or review result. A gate pass already issues the reviewer; send that
  returned action once. Keep no second dispatch for it.
- Report `failed` with `noWorkerStarted: true` only when the tool failure establishes that no
  worker started; report an uncertain error or a missing identity as `incomplete`. To retry after
  an accepted `failed` report, run `next` again. On exit 3 of `dispatch report` that names a
  mismatch and the repair act, keep the evidence. When the mismatched call can have started a worker, wait for its real end. You can instead stop it with the stop control of the host part (`<plugin>/references/procedures/dispatch/<host>.md`). In both cases, send it no more work. Then run the `next` that the line names, with the current digits and bias of the task.
  Send the returned `spawn` or `replace` once, with the brief of a replacement and the mismatch
  reason, so that the repair call does not repeat the wrong argument. An incomplete identity cannot
  authorize a substitute child. For a missing follow-up operation, report `call: null` with outcome
  `unsupported` and the exact limitation, then stop. Use the host's command approval procedure for a
  sandbox block.
- Exit 2 of `dispatch <act>`: the arguments or an input file are wrong, and the line names the
  cause. Correct the arguments or the file, and run the act again. When the line is a diagnostic
  of `.celetis.yaml`, report the field to the person and stop. Exit 3: correct the act that the
  reason names; an exit 3 with the repair line takes the repair above. Exit 8 or 6: stop with the
  reason and trail. Exit 6 after a repair, and exit 6 for `incomplete`, `unsupported`, or a missing
  report, stay setup stops. In a step session, use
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
