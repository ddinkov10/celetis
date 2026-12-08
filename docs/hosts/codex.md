# Codex

A maintainer document: how the plugin `celetis` integrates with Codex CLI. No session reads it at
entry, and no skill or module cites it. Each agent rule of a host operation lives in the module of its procedure. It is in the host file `codex.md` of the module folder ("The module index").

## Skills and the entry

- Codex declares no Celetis lifecycle hook: `plugins/celetis/.codex-plugin/plugin.json` sets `"hooks": { "hooks": {} }`.
  This explicit empty override excludes the shared Claude native hooks file, `plugins/celetis/hooks/hooks.json`.
  The initial skills list holds each skill's name, description, and path, and Codex reads the
  whole `SKILL.md` when it uses the skill.
- With no hook, the entry line of each skill sends the session to `plugins/celetis/references/procedures/entry.md`,
  "Entry without the hook". With a shell, the entry runs the reader CLI, which validates the whole
  file and checks each `custom` key against the skills of the plugin. With no shell, full schema
  validation comes at each command that needs the configuration: `createOperation` validates
  before protected work.
- `guide` and `setup` are explicit-only: `policy.allow_implicit_invocation: false` in
  `plugins/celetis/skills/guide/agents/openai.yaml` and
  `plugins/celetis/skills/setup/agents/openai.yaml`.
- The prompt that starts a skill is
  `Use the celetis:<command> skill for #<n>. Complete its Celetis entry before any response, including commentary.`
  The prompt came from a wording test: its second sentence, the startup sentence, changed
  first-response compliance from 0 of 5 to 5 of 5. The V8 check of #105 records the 5 of 5 result
  (https://github.com/ddinkov10/celetis/issues/105#issuecomment-6481779510). The first sentence
  stays byte for byte. The second sentence names the entry of `plugins/celetis/references/procedures/entry.md`.

## The daemon and `developer_instructions`

`stepArguments` of `engine/lib/host/codex/adapter.ts` reads the effective `developer_instructions` with
`config/read`, keeps that text, and appends the step text: the facts header (`stepHeader`) and
`step-prompt.md` at the plugin root of the header. It passes the result as one quoted
`developer_instructions=<JSON string>` value after `-c`, then the prompt above. `specify` gets no
step text, and its configured developer instructions stay. Every interactive launch, also
`specify` and exact resume, uses `--no-daemon`, so its hooks use the environment of the current
pane. The daemon keeps the configured sandbox, approval, and model settings.

Codex has no option that sets the thread ID before the start (`codex --help`). The daemon finds
the thread of a step with the app-server `thread/list`: the one thread of the
main checkout whose `createdAt` is at or after the start of the step and whose `preview` is the
exact prompt above ([Sessions](../../engine/README.md#sessions), and ADR-0058). It ends the step with
`hc keys <terminal> ctrl+c ctrl+c`. After its exit, Codex 0.166.0 kept the status `done` on a live
terminal for more than 45 seconds. So the daemon reads only a status that changed at or after the
start of the step.

For each step, `specify` too, `stepArguments` also reads the session model: `model` of
`config/read`, else the `isDefault` model of `model/list`. It reads every page of `model/list` with
`includeHidden: true`, because a configured model can be hidden. The model of the start pair
([The start of a step](../../engine/README.md#the-start-of-a-step)) does not reach Codex: the
session keeps the model of the config. The pair gives only the chosen level. A level of the pair
with the source `pinned` or `override` is the chosen level as it is. Else `tierRaise` of
`engine/lib/workflow/effort.ts` raises the level by the tier of the model of the pair: 0 levels for
`haiku` and `sonnet`, 1 for `opus`, and 2 for `fable`, at most `max`. `selectCodexEffort` of
`engine/lib/host/codex/adapter.ts` takes the supported levels of the session model
(`supportedReasoningEfforts[].reasoningEffort`), keeps the five levels of Celetis, and applies the
highest one at or below the chosen level, else the lowest one.
The daemon passes it as `-c model_reasoning_effort="<level>"` before the prompt and saves it in the
session record. A resume runs `codex resume --no-daemon -c model_reasoning_effort="<level>" <id>`.
A model that `model/list` does not list, a model with none of the five levels, or a failed read
stops the start with a message.

The plugin root of the header is the result of `installedRoot('codex', …)` in
`engine/lib/plugin/metadata.ts`, resolved with `realpath`, which `requireContract` of
`engine/lib/contract/check.ts` returns. The lookup uses `skills/list` on a short-lived app-server
connection, with no thread or model turn.

## The sandbox

- The `workspace-write` sandbox has no network by default and permits no write outside the
  workspace. `issue`, `worktree`, and `land` reach GitHub; `issue` reads the issue before any write.
  In a sandbox with no network, `issue` exits 6
  with a line that says it cannot read the issue from GitHub, and each part of `update check` can fail.
- Codex runs a command that an `allow` rule matches outside the sandbox. A rule compares argument
  lists, and splits a shell script into commands only when each word is plain or quoted
  (`plugins/celetis/README.md`, "Personal landing permission"). The rule of `issue` is optional; with it, a session
  can post any file that it can read on the issue.
- In the checks of #104, `dispatch` wrote its record under `/tmp/celetis-<uid>/dispatch/` in the
  `workspace-write` sandbox with no approval.

## Dispatch

The engine does not intercept a native child call, and Codex needs no hook or trust change for the
task loop. A task-loop report is agent-reported evidence: `engine/lib/capability/dispatch-record.ts` validates
it against the issued action and cannot prove a consistent report true (ADR-0041; independent
native enforcement is #151). The observed follow-up tool has no model or effort control, so the
engine stops a changed pair before a resume. The native trace encrypts the message fields, so it
cannot prove the CAP line of a call. With no profile, a child keeps the parent's model, or the model
of `[agents].default_subagent_model` in the Codex config (`plugins/celetis/docs/capability.md`, "Codex model
profiles").

## Versions

- 0.162.1 is the floor: the install, the refresh, and the lookup of the plugin were checked on it,
  and so was `--no-daemon` (`plugins/celetis/README.md`, "Requirements"). An older release is not supported.
- 0.164.0 ran the report-flow checks of #104; 0.165.0 is the release on which the entry of #105
  was built.
- `plugins/celetis/docs/workflow.md`, "Acceptance status", separates observed versions from open checks.

## The module index

| Host operation | Module and section |
| --- | --- |
| Skill entry: the read of `.celetis.yaml` | [entry.md](../../plugins/celetis/references/procedures/entry.md), "Entry without the hook" |
| Skill invocation and its prompt, the approval procedure for a sandbox block, `issue` with no network, `update check` in `workspace-write`, and session recovery | [entry/codex.md](../../plugins/celetis/references/procedures/entry/codex.md); for `update check`, [entry.md](../../plugins/celetis/references/procedures/entry.md), "The contract" |
| Lane worktree binding of the command cwd and the file paths, the app worktree, and the network of `worktree` | [worktree/codex.md](../../plugins/celetis/references/procedures/worktree/codex.md) |
| The return before `land`, the wait for its exit, and its network | [landing/codex.md](../../plugins/celetis/references/procedures/landing/codex.md) |
| Child spawn and resume (`collaboration.spawn_agent`, `collaboration.followup_task`), `--runtime-models`, and the report shapes | [dispatch/codex.md](../../plugins/celetis/references/procedures/dispatch/codex.md) |
