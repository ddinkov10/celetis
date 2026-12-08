## OpenCode

Use the `subagent` tool to spawn or replace a child. Set `agent` to `general`, the built-in
subagent-mode agent: the tool accepts only a subagent-mode agent. Give a short `description`, and
put the CAP line first in `prompt`. Set `model` to `<pair.model>#<pair.effort>`. Omit
`sessionID`: with no `sessionID`, the call starts a new child session with a fresh context, which
is the isolated child. For `resume`, use `subagent` with the same `agent`, `sessionID` equal to
the recorded child, the CAP line first in `prompt`, and no `model`. That follow-up uses the model
of the child. In the task loop, the engine returns a replacement for a changed pair. Outside that
loop, keep the setup stop of `<plugin>/references/procedures/dispatch/dispatch.md`, "One child". Keep the parent settings.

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
