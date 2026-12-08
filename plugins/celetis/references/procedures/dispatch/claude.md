## Claude Code

Use `Agent` with `subagent_type: "celetis:worker"` to spawn or replace a child, in the task loop and
in `<plugin>/references/procedures/dispatch/dispatch.md`, "One child". Apply the model and the effort of the pair through its actual controls. Use
`SendMessage` to resume the recorded child; it has no model or effort control. In the task loop,
use the returned replacement for a changed pair. Outside that loop, keep the setup stop of `<plugin>/references/procedures/dispatch/dispatch.md`, "One child". This type replaces the agent type that an upstream prompt template names. Put the CAP line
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
