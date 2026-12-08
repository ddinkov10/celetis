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
session gets a `<background-result kind="subagent">` message each time the child goes idle. The hook
records that text as the outcome `started`. Then wait for the message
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

In the task loop, a tool hook of the plugin runs `dispatch hook before` before each `subagent` call. It
runs `dispatch hook after` after the result or the failure. Write no report, and run no act for the
record. The hook records the child from the `sessionID` of the returned text. It records a failed call
that started no worker as `failed`. It records an uncertain result or a missing identity as
`incomplete`, and a difference that only the result shows as a mismatch. A refused call throws, so the tool returns an
error with the reason line that starts with `dispatch:`. A missing follow-up tool is a setup stop by
`<plugin>/references/procedures/stop/step-session.md`. Report no `unsupported` outcome.
