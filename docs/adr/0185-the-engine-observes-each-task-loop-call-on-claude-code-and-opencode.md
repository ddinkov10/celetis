# The engine observes each task-loop call on Claude Code and OpenCode

## Date

2026-12-07

## Related

- [Issue #459](https://github.com/ddinkov10/celetis/issues/459): the spec (the body of the issue). In this record, "Design" and
  "Approaches" name parts of it. The maintainer picked the route, the refusal, and the host scope in the specify session of
  2026-12-07.
- [Issue #459, comment](https://github.com/ddinkov10/celetis/issues/459#issuecomment-7494592621): the probe results of the
  installed hosts (Claude Code 2.1.337, OpenCode 2.4.5).
- [Issue #151](https://github.com/ddinkov10/celetis/issues/151): the hook route that ADR-0041 deferred. The audit found 0
  mismatches in 705 Claude Code and 44 Codex dispatches.
- [ADR-0041](0041-the-engine-owns-the-attempts-and-checks-each-dispatch.md): its "Reconsider when" names a supported native
  interception route. This record is that route for two hosts, and it edits ADR-0041, ADR-0049, ADR-0053, and ADR-0176 in place.
- [ADR-0053](0053-dispatch-replaces-a-child-when-its-pair-changes.md): its "Reconsider when" names native execution evidence.
  The replacement rule of its Decision stays.
- [ADR-0070](0070-automatic-runtime-state-migration.md): the record of schema 3 converts to schema 4 at its access boundary.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): Codex keeps `dispatch report`, and no Codex
  check ran.
- [ADR-0156](0156-opencode-binds-each-child-by-a-profile-and-the-nearest-variant.md): the `surfaces` table of
  `engine/lib/capability/dispatch-record.ts` stays. The hook checks use its tool, prompt, address, isolation, and model
  rules.
- `engine/dispatch.ts`, `engine/lib/capability/dispatch-record.ts` (`admitCall`, `observeCall`),
  `plugins/celetis/hooks/hooks.json`, and `engine/lib/host/opencode/plugin.ts`.

## Context

Until now the session built by hand the prompt, the spawn arguments, and the execution report of each child call of the task
loop. The engine saw only the report, after the worker started (ADR-0041). Five lessons record the mistakes of this
work. Each one stopped a task or lost a worker:

- A prompt lost its dispatch line (#409).
- A spawn had a literal model (#368).
- A report had `model: null` over the native model (#360, #359).
- A report had a summary of the prompt (#338).
- A child ran `dispatch next` with the session ID of its coordinator (#267).

ADR-0049 already rejected stronger reminders, and
the lessons show that text did not prevent these mistakes.

## Constraints and evidence

- Claude Code 2.1.337 refuses a call from a `PreToolUse` hook (`permissionDecision: "deny"` or exit 2). A hook that exits with
  another code is a non-blocking error, and the call runs. Plugin hooks also run for calls inside subagents, and then the input
  carries `agent_id`. `PostToolUse` and `PostToolUseFailure` give the native result.
  Source: https://code.claude.com/docs/en/hooks.
- OpenCode 2.4.5 runs a plugin tool hook `execute.before` before the tool. A thrown error refuses the call, and the call
  starts no child. `execute.after` carries the call and the result, and it cannot fail. The `subagent` result does not wait
  for the child: its status is `running`. The probe comment above holds the raw events. The command `opencode session list` shows no
  child session. So the proof that a refused call started no child rests on the hook events.
- The hook sessions of both hosts have the same session ID as the shell variable, also after `/clear` on Claude Code (probe
  comment, R7).
- Kubernetes admission control and the tool guardrails of the OpenAI Agents SDK check a call where it runs. In both, the record comes
  from the host, not from the caller.
- Costs and limits that the build measured or accepted:
  - On OpenCode the plugin starts the engine twice for each `subagent` call, also for a call that names no dispatch. Each start
    takes about 0.4 s.
  - An engine failure, or an engine with no `hook` act, does not block a call. The hook commands end in `|| exit 1`, and exit
    1 is the non-blocking error of Claude Code. The call then runs unchecked and unrecorded, as it does with no `celetis` on
    `PATH`. The gate then refuses the task, because it finds no started worker.
  - A call that the pre-check marked as sent and that the host then fails or refuses gets its record from
    `PostToolUseFailure` on Claude Code. A sent dispatch with no execution stops the session, as decision 4 says.

## Decision

On Claude Code and OpenCode, a host hook gives each `Agent`, `SendMessage`, and `subagent` call to
`dispatch hook`. The hook passes the session ID of the host. The engine checks the call before it runs and records the result after it.

1. **The check before the call.** The function `admitCall` checks a call when the first line of the prompt or message ends
   with `[dispatch <id>]`. It refuses the call with one reason line in each of these cases:
   - The record has no such dispatch, or the dispatch is voided or already sent.
   - The first line differs from the issued line, or the tool is not the tool of the issued action.
   - A spawn is not isolated, or has another model or effort.
   - A spawn has another agent type than the one of `dispatch.md`.
   - A resume has another address, or carries a model or an effort.
   - The call comes from inside a child.

   Else it marks the dispatch as sent under the record lock, and the call runs.
   An engine error for a call that names a dispatch is a refusal. Each other call passes with no record. A `celetis:worker`
   spawn on Claude Code needs a CAP line as its first line.
2. **The record after the call.** The function `observeCall` writes the execution from the real call and the native result.
   The child, the model, and the effort never come from the session. Its provenance is `host-observed`. The result rules of ADR-0041 stay:
   `started`, `failed`, `incomplete`, and `mismatch` with the one repair of ADR-0176 for a difference that only the
   result shows.
3. **No report.** `dispatch report` exits 3 on Claude Code and OpenCode, with a line that says the host hook records the
   execution. Codex keeps `dispatch report` and its agent-reported provenance (ADR-0146).
4. **The guard.** A dispatch that no call marked as sent blocks no act. The act `dispatch next` returns it again with the same ID
   and line while the score is the same. A changed score voids it with no change of attempt, round, or level. A dispatch that is
   sent and has no execution stops each later act (exit 6).
5. **The host stop.** When a host lacks the follow-up tool, the session stops for setup. The `unsupported` outcome does not
   exist on these two hosts.
6. **The state.** The record is schema 4 with the sent mark and the provenance `host-observed`. A record of schema 3 converts
   by ADR-0070. The raise of the contract version removed the old version, so no code keeps the report path of these hosts.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 2 Autonomous steps: a wrong call is refused before a worker starts. A wrong report can no longer stop the session,
  so fewer steps end in a setup hold.
- Serves: 1 Intent to release: an issue whose dispatch went wrong once goes on in the same session.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A. Command hooks that refuse a wrong call (picked).** It is validating admission at the tool call, and the record comes from
  the host.
- **B. A hook that corrects a wrong call.** Rejected: the session does not see what ran. In auto mode, a changed input with
  no `allow` can be denied, and `allow` skips the permission check of the call.
- **C. A `tool.call` event in the native `entry.js` module.** Rejected: it adds JavaScript glue around `$.process.run` and
  uses a less public API, and the command hooks keep all logic in the TypeScript engine.
- **D. Claude Code only.** Rejected: OpenCode would keep the agent-reported report.
- **E. Keep the agent-reported report and add text or lessons.** Rejected: five lessons show that text did not prevent the
  mistakes.
- **The earlier decision.** The session reports each call, and the engine checks only the report (ADR-0041, ADR-0049). Dropped
  on these two hosts: a consistent false report passes, and each report repeats the whole prompt.

## Consequences

- While the hook command runs, a wrong call never starts a worker. A failed hook command lets the call run unchecked (below).
  A wrong report cannot exist on Claude Code and OpenCode. The session loses the report
  act and gains one refusal reason to read. The five lessons no longer apply there.
- Each `Agent`, `SendMessage`, and `subagent` call of a session with the plugin starts the engine, also in a product
  project. A call that names no dispatch exits fast.
- The OpenCode hook runs the engine twice for each `subagent` call. This costs about 0.8 s for each call.
- A failed hook command does not block a call. With an engine that has no `hook` act, a call runs unchecked and unrecorded,
  and the gate refuses the task.
- A product project gets the OpenCode hook when its maintainer runs setup again (ADR-0031 of the plugin `celetis`). Until then,
  `setup status` reports the plugin file.
- A consistent false call cannot pass on these hosts, but the engine still trusts the host to run the hook.
- Codex keeps the agent-reported report and its limits. No Codex part ran a check (ADR-0146).

## Reconsider when

- A host gives a hook that cannot fail open.
- The cost of the two OpenCode starts matters, and a way to run one start exists.
- The maintainer resumes Codex, and its host has a hook that sees each child call.
- A host runs a child call that no hook sees.
