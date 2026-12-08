## Codex

Use `collaboration.spawn_agent` with `fork_turns: "none"` and the CAP line first in `message`.
Set the effort of the pair as `reasoning_effort`, and omit `model` when the model of the pair is
null. Keep the parent settings. For `resume`, use the actual `collaboration.followup_task` with
`target` equal to the recorded child and the CAP line first in `message`. That follow-up has no
model or effort controls. In the task loop, the engine returns a replacement for a changed pair;
an unchanged pair can use the same child. Outside that loop, keep the setup stop of `<plugin>/references/procedures/dispatch/dispatch.md`, "One child".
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
native call. Save exact arguments and the complete native result. Report only `call` and `outcome`; the
engine binds the report to the active host/session record. Keep the settings that the host reports in
`outcome`, apart from the requested arguments in `call`. A spawn report has this shape:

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

An acknowledgment with `status: "reported"` issues no child. Report `failed` with
`noWorkerStarted: true` only when the tool failure establishes that no worker started. Report an
uncertain error or a missing identity as `incomplete`. After an accepted `failed` report, run `next`
again to retry. A mismatch makes `dispatch report <dispatch-id> <report-file>` exit 3 with the repair line. An issued call with no
report stops each later act with exit 6.
