# The child dispatch

How a step starts a child agent with the model and the effort that the engine resolves, and how
the task loop of a build takes each dispatch from the engine.

## Contents

- **One child:** the score, the pair, the CAP line, the identity, and the brief of each child.
- **The task loop:** the acts of `dispatch`, a ready dispatch, the execution report, the retry,
  the exits, and the gate of each task.
- **Claude Code**, **Codex**, and **OpenCode:** the spawn, the resume, the identity, and the report
  shapes of each host. Both parts above use them.

## One child

Each child that a step starts, in the task loop or outside it:

1. **The score.** Outside the task loop, score the child with
   `celetis --agent <host> capscore J V B N S X --json`, with the digits, the bias, and the attempt
   that the skill names. For new scores, apply `<plugin>/references/procedures/capability-score.md`, "The rubric — six
   dimensions, each 0–2". Add `--reviewer` for a
   review. Its `line` is the CAP line, and `dispatch.model` and `dispatch.effort` are the pair.
   The task loop takes the line and the pair from `dispatch` in place of a score
   ("The task loop"); a `capscore` line is never the line of a task-loop child. Dispatch only on
   `status: "ready"`. A `stop` status dispatches no child: hand off the failure trail.
   An existing plan CAP line is a historical record, in the task loop and outside it. Reuse its
   six digits and its written bias (`+bN`; an absent token means `--bias 0`), with the attempt
   count of the current task. Do not rescore the task because the host or the rubric changed. Do
   not replace a written bias with a current default or an environment override.
2. **The pair.** Inspect the active tool schema before each call. Apply the model and the effort
   of the pair through the host's actual spawn controls (the part of the host below). Omit the
   model when it is null. A CAP line alone does not set them. Keep the parent model and effort.
   When the spawn tool cannot apply the pair, stop with a setup error.
3. **The scorecard.** Apply `<plugin>/references/procedures/capability-score.md`, "Scorecard format — MANDATORY", to
   new scores and reused published inputs. The emitted CAP line goes first in the child prompt,
   unchanged, immediately followed by its evidence reason. This includes reviews and repairs.
4. **The identity.** Record the CAP line, the applied arguments, and the child identity that the
   host returns. A repair or a scoped re-review keeps the same child, unless `dispatch` returns
   `replace` or the skill names a fresh child. Outside the task loop, resolve the required pair
   again with `capscore` and the attempt count, including any gate-failure escalation. Resume a
   kept child with the host's follow-up tool, which keeps the recorded pair. An unchanged pair
   resumes the same child. In the task loop, only a returned `replace` starts a fresh child in
   place of it. Outside the task loop, do not start a fresh child only to change the effort.
   When the tool cannot apply the required pair to that identity, stop for setup with both pairs,
   the identity, the tool limitation, and the failure trail.
5. **The brief.** Give the isolated child the exact checkout, the relevant project instructions,
   its task and constraints, the required skills and custom text, the gate, and the return
   contract. The return contract also requires: before its report, the child stops each
   background process that it started, and the report names each process that still runs, with
   its command and the reason. A process that a later task or a reviewer needs is not kept
   running: the child keeps its start script and names it in the report, and a later task starts
   the process only through that script.
   For a correction, two failed fixes of the same problem, or a pre-stop incident, give the child
   the exact resolved path of `<plugin>/references/procedures/lesson-capture.md` and require its read.
   The child returns the stable incident ID, action, expected/observed behavior, evidence and
   source, uncertain cause, and candidate suggestion. It writes no lesson. The coordinator
   applies that procedure once with the same ID and evidence, including a replayed report.

A missing identity or an uncertain result stops the work that depends on the child. A setup stop
needs the reported host setup before that work goes on: do not do that work in the main session.
A call outside the task loop needs no execution report, and the engine does not intercept or
record it.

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

- For `next`, use the published six digits and bias as step 1 of "One child" says. Published
  model labels are history. Re-score only when the task scope changed. The task reviewer takes
  the digits and bias of its task; the engine applies the reviewer rules. Score each new task.
- Use the plan task number as `<task>`. Use `final` for the whole-branch review and its fix wave,
  `verify-<k>` for a fix after a Verify FAIL, and `land-<k>` for a fix of a landing refusal that
  the change caused. Use a new positive `<k>` for each new fix task; repairs of that task keep its
  ID.
- On `status: "ready"`, start the child by "One child" with the returned `line` and `pair`: apply
  `pair.model` and `pair.effort` with the host's actual spawn controls, and omit the model field
  when it is null. The returned `line` goes first in the prompt or the message, unchanged, with its
  `[dispatch <id>]` suffix. The engine refuses a report whose first line differs. Follow `action`:
  `spawn` starts a child; `resume` sends to `child`, at an address that the host part accepts, with
  the host's follow-up tool; `replace` starts a fresh child in place of the prior child of that role.
  A resume retains the recorded pair. A changed model, effort, or runtime returns `replace`.
  Give the replacement the same checkout, saved work, task constraints, prior child and pair,
  failure reports, and current counters. Continue that task; keep its earlier evidence.
- When an earlier gate failure was saved but no repair dispatch was issued, use `next` with that
  task's saved digits and bias. Do not report the same gate failure again or reset the record.
- Send each returned `ready` dispatch once. Save the exact tool name, arguments, and native result
  of the real call in an execution report, then run `report <dispatch-id> <report-file>` before
  the next engine act. Report only `call` and `outcome`; the engine binds the report to the active
  host/session record. Keep the settings that the host reports in `outcome`, apart from the
  requested arguments in `call`. Follow the report shapes of the host below. Each execution is
  agent-reported; the engine validates the report, not the native call. It cannot prevent an
  incorrect call or prove an internally consistent report true.
- An acknowledgment with `status: "reported"` issues no child. Wait for the child's real
  completion before its gate or review result. A gate pass already issues the reviewer; send that
  returned action once. Keep no second dispatch for it.
- Report `failed` with `noWorkerStarted: true` only when the tool failure establishes that no
  worker started; report an uncertain error or a missing identity as `incomplete`. To retry after
  an accepted `failed` report, run `next` again. On exit 3 of `dispatch report` that names a
  mismatch and the repair act, keep the evidence. When the mismatched call can have started a
  worker, wait for its real end, or stop it with the stop control of the host part, and send it no
  more work. Then run the `next` that the line names, with the current digits and bias of the task.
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
  `<plugin>/references/procedures/stop.md`, "A stop in a step session".
- These acts replace the round count, model choice, and "most capable model" procedure of
  `superpowers:subagent-driven-development`, and the breaker of its fix loop. Keep no attempt or
  round count of your own: the engine owns escalation and stops
  (`<plugin>/docs/capability.md`, "Dispatch records").

### Gate each task before its review

The base loop is implementer → task review; insert a deterministic gate between them:
1. Implementer returns `DONE` → run the verify gate of the project and save its report.
2. Report the result with `celetis --agent <host> dispatch gate <n> <task> pass|fail <gate> <report>`.
3. Send the returned `ready` dispatch once. A pass returns the task reviewer; a fail returns the implementer for repair. Include `GATE FAIL: <name>` and the report path in the repair prompt. The engine owns escalation and stops. After review findings or `BLOCKED`, use the corresponding `review` act; after a clean review, use `close`.

## Claude Code

Use `Agent` with `subagent_type: "celetis:worker"` to spawn or replace a child, in the task loop and
in "One child". Apply the model and the effort of the pair through its actual controls. Use
`SendMessage` to resume the recorded child; it has no model or effort control. In the task loop,
use the returned replacement for a changed pair. Outside that loop, keep the setup stop of "One
child". This type replaces the agent type that an upstream prompt template names. Put the CAP line
first in the prompt or the message. Keep the parent settings.

Before a repair of a mismatch, wait for the completion notification of the worker of the mismatched
call, or stop it with `TaskStop` and its task ID or name.

A child stops a background command of its own with `TaskStop` and the task ID of its shell result.

`dispatch` has no tool, because only the shell gives the current session ID after `/clear`.
In the task loop, after the call, run
`celetis --agent claude dispatch report <dispatch-id> <report-file>`. The report is agent-reported
evidence. It records what the agent says it sent and received; the engine cannot independently
check the native call. Save the actual arguments and complete native result. Use the returned
`agentId` as `child`. Set `outcome.model` to the `resolvedModel` of the native result, else its
`model`, and to null only when the result names neither, as in the resume example below. Set
`outcome.effort` to the `effort` of the result, and to null when it has none. Never infer either
value from the requested arguments: the engine refuses a report whose model or effort differs from
the native result. A spawn report has this shape:

```json
{
  "call": {
    "tool": "Agent",
    "arguments": {"prompt": "<issued CAP line, with its [dispatch <id>] suffix>\nCAP reason: <task evidence>\nReply OK.", "model": "haiku", "effort": "medium", "subagent_type": "celetis:worker"},
    "result": {"agentId": "worker-id", "resolvedModel": "claude-haiku-5-5"}
  },
  "outcome": {"result": "started", "child": "worker-id", "model": "claude-haiku-5-5", "effort": null}
}
```

For a same-pair resume, retain that child and report `SendMessage` with the exact `to` and
`message` arguments, its full result, and the same `outcome.child`. The `to` address is the
`child` agent ID, or the spawn `name` that the recorded `Agent` report binds to it: its `name`
argument, echoed in the native result as `name` next to `agentId`, or as a `name:` line next to
the `agent_id:` line of a text result. When another recorded `Agent`
call of the session also used that name, send to the agent ID: the engine refuses the name.
`outcome.child` stays the agent ID. For example:

```json
{
  "call": {
    "tool": "SendMessage",
    "arguments": {"to": "worker-id", "message": "<issued CAP line, with its [dispatch <id>] suffix>\nCAP reason: <task evidence>\nContinue."},
    "result": {"success": true, "resumedAgentId": "worker-id"}
  },
  "outcome": {"result": "started", "child": "worker-id", "model": null, "effort": null}
}
```

These are report shapes, not fabricated execution evidence. Replace each value with the actual
call and result. If the active surface lacks the required follow-up, submit `call: null` with
`outcome: {"result":"unsupported","error":"<exact limitation>"}` and stop. Keep the recorded
child.

## Codex

Use `collaboration.spawn_agent` with `fork_turns: "none"` and the CAP line first in `message`.
Set the effort of the pair as `reasoning_effort`, and omit `model` when the model of the pair is
null. Keep the parent settings. For `resume`, use the actual `collaboration.followup_task` with
`target` equal to the recorded child and the CAP line first in `message`. That follow-up has no
model or effort controls. In the task loop, the engine returns a replacement for a changed pair;
an unchanged pair can use the same child. Outside that loop, keep the setup stop of "One child".
Do not assume that another host's `Agent` or message API exists.
A returned stable task name, such as `/root/worker`, is a usable identity.

With a nonempty `codexProfiles` mapping or an explicit profile, pass fresh model and effort
evidence from the active dispatch tools through `--runtime-models` (or `CAP_RUNTIME_MODELS`) to
each `capscore` call and each `dispatch` act that issues a dispatch. Take the IDs and the efforts
from the supported tools or the model-list API of the dispatch controller that will create or
resume the child. Refresh them before each dispatch. Name the actual dispatch environment in
`runtime`, by a surface and a version or capability revision. A CLI catalog, a bundled catalog,
or the saved snapshot of another surface is not evidence: CLI and desktop can expose different
models and efforts, so these sources do not establish desktop tool availability. A refused
pair is a setup stop; do not lower it or substitute another pair. If the sandbox blocks
`dispatch`, request one approved retry with the same command, arguments, and cwd before reporting
a setup stop.

In the task loop, after each call, run
`celetis --agent codex dispatch report <dispatch-id> <report-file>`. The evidence is
agent-reported. The engine validates the report; it does not intercept or independently check the
native call. Save exact arguments and the complete native result. A spawn report has this shape:

```json
{
  "call": {
    "tool": "collaboration.spawn_agent",
    "arguments": {"task_name": "worker", "message": "<issued CAP line, with its [dispatch <id>] suffix>\nCAP reason: <task evidence>\nReply OK.", "reasoning_effort": "low", "fork_turns": "none"},
    "result": {"task_name": "/root/worker"}
  },
  "outcome": {"result": "started", "child": "/root/worker", "model": null, "effort": null}
}
```

For a same-pair resume, retain that identity and report the exact follow-up arguments and result:

```json
{
  "call": {
    "tool": "collaboration.followup_task",
    "arguments": {"target": "/root/worker", "message": "<issued CAP line, with its [dispatch <id>] suffix>\nCAP reason: <task evidence>\nContinue."},
    "result": {"task_name": "/root/worker"}
  },
  "outcome": {"result": "started", "child": "/root/worker", "model": null, "effort": null}
}
```

Replace the example values with the actual call and result. Keep native model IDs verbatim;
leave model and effort null when the host does not report them. Requested effort is not applied
effort evidence. If follow-up is absent, report `call: null` and
`outcome: {"result":"unsupported","error":"<exact limitation>"}`, then stop. Keep the recorded
child.

## OpenCode

Use the `subagent` tool to spawn or replace a child. Set `agent` to `general`, the built-in
subagent-mode agent: the tool accepts only a subagent-mode agent. Give a short `description`, and
put the CAP line first in `prompt`. Set `model` to `<pair.model>#<pair.effort>`. Omit
`sessionID`: with no `sessionID`, the call starts a new child session with a fresh context, which
is the isolated child. For `resume`, use `subagent` with the same `agent`, `sessionID` equal to
the recorded child, the CAP line first in `prompt`, and no `model`. That follow-up uses the model
of the child. In the task loop, the engine returns a replacement for a changed pair. Outside that
loop, keep the setup stop of "One child". Keep the parent settings.

A subagent always runs in the background. The call returns a text that names the child, and the
session gets a `<background-result kind="subagent">` message each time the child goes idle. That
text is the outcome `started`. Report the call at once. Then wait for the message
that holds the return of the child, such as `DONE` or `BLOCKED`, before the next act
that uses that return: `gate`, `review`, or `close`. Before a repair of a mismatch, wait for the
`<background-result kind="subagent">` message of the worker of the mismatched call.

`dispatch` has no tool on OpenCode: run it in the shell. The shell sets `OPENCODE_SESSION_ID` to
the ID of the current session, and `dispatch` reads it.

Before each `capscore` call and each `dispatch` act `next`, `gate`, or `review`, write the
runtime file from a fresh call of the session tool `models`, and pass the file with
`--runtime-models`. Set `runtime` to `opencode-<version>`, with the version that
`opencode --version` prints: `opencode-2.4.2` for `opencode v2.4.2`. For each model of the result,
write its `id` verbatim as `id` and its `variants` verbatim as `efforts`. Leave out a model with
no variants. For example:

```json
{
  "schema": 1,
  "runtime": "opencode-2.4.2",
  "models": [
    {"id": "p/s", "efforts": ["low", "medium", "high", "xhigh", "max"]},
    {"id": "p/m", "efforts": ["low", "medium", "high", "xhigh", "max"]},
    {"id": "p/l", "efforts": ["low", "medium", "high", "xhigh", "max"]}
  ]
}
```

When a refusal line says `needs a readable --runtime-models FILE`, write the file and run the
command again. Each other refusal of the OpenCode profile or the pair is a setup stop. Do not
lower the pair or substitute another pair.

In the task loop, after each call, run
`celetis --agent opencode dispatch report <dispatch-id> <report-file>`. The evidence is
agent-reported. Save the exact arguments and the exact text that the tool returned as `result`:
never an object that you build from the example. Set `outcome.child` to the ID after `sessionID: `
in that text. The text names no model and no effort, so `outcome.model` and `outcome.effort` are
null. A spawn report has this shape:

```json
{
  "call": {
    "tool": "subagent",
    "arguments": {"agent": "general", "description": "Task 1 implementer", "prompt": "<issued CAP line, with its [dispatch <id>] suffix>\nCAP reason: <task evidence>\nReply OK.", "model": "p/m#medium"},
    "result": "The subagent is working in the background (sessionID: ses_0123456789abcdefghijklmnop). You will receive a <background-result kind=\"subagent\"> message when it goes idle, and again after each later round of work.\nDO NOT sleep, poll, proactively check on its progress, or duplicate this subagent's work.\nWork on non-overlapping tasks, or briefly tell the user what you launched and end your response.\nTo send it follow-ups or change its instructions while it runs, call subagent again with this sessionID."
  },
  "outcome": {"result": "started", "child": "ses_0123456789abcdefghijklmnop", "model": null, "effort": null}
}
```

For a same-pair resume, retain that child and report the exact follow-up arguments and result:

```json
{
  "call": {
    "tool": "subagent",
    "arguments": {"agent": "general", "description": "Task 1 implementer", "prompt": "<issued CAP line, with its [dispatch <id>] suffix>\nCAP reason: <task evidence>\nContinue.", "sessionID": "ses_0123456789abcdefghijklmnop"},
    "result": "The subagent is working in the background (sessionID: ses_0123456789abcdefghijklmnop). You will receive a <background-result kind=\"subagent\"> message when it goes idle, and again after each later round of work.\nDO NOT sleep, poll, proactively check on its progress, or duplicate this subagent's work.\nWork on non-overlapping tasks, or briefly tell the user what you launched and end your response.\nTo send it follow-ups or change its instructions while it runs, call subagent again with this sessionID."
  },
  "outcome": {"result": "started", "child": "ses_0123456789abcdefghijklmnop", "model": null, "effort": null}
}
```

Replace the example values with the actual call and result. If the active surface lacks the
follow-up of `subagent` with `sessionID`, report `call: null` and
`outcome: {"result":"unsupported","error":"<exact limitation>"}`, then stop. Keep the recorded
child.
