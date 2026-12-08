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

In the task loop, a command hook of the plugin runs `dispatch hook before` before each `Agent` and
`SendMessage` call. It runs `dispatch hook after` after the result or the failure. Write no report, and
run no act for the record. The hook records the child, the model, and the effort from the native
result. It records a failed call that started no worker as `failed`. It records an uncertain result or a
missing identity as `incomplete`, and a difference that only the result shows as a mismatch. The tool returns a
refused call as the deny reason `dispatch: <reason>`. A missing follow-up tool is a setup stop by
`<plugin>/references/procedures/stop/step-session.md`. Report no `unsupported` outcome.
Send a resume to the agent ID of the child, because the observed result does not echo `name`.
