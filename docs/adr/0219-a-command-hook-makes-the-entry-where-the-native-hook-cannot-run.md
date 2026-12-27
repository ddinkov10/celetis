# A command hook makes the entry where the native hook cannot run

## Date

2026-12-27

## Related

- [ddinkov10/celetis#637](https://github.com/ddinkov10/celetis/issues/637): the spec (the body of the issue, `Spec: 2026-12-27`) and the plan. "The spec" and "the plan" name these parts.
- These records changed a clause:
  - [ADR-0032](0032-shared-configuration-operation-snapshots.md): the native entry reads its file through the host's permission-checked tools. This record adds the command hook for the other entry.
  - [ADR-0047](0047-skills-load-shared-procedures-on-demand.md): "Entry is a facts block" and "A hook that did not run leaves the entry line". This record adds the second hook.
  - [ADR-0183](0183-the-agent-text-loads-by-part-and-host-and-the-gate-limits-its-size.md): the entry line reads `entry.md` and `entry/<host>.md` unless both blocks came with the invocation.
- These records do not change: [ADR-0147](0147-the-config-file-records-its-schema-number.md) (the schema stop), [ADR-0170](0170-setup-converts-an-older-config-file.md) (the `setup` exception), and [ADR-0196](0196-setup-keeps-the-config-schema-readable-by-the-plugin-of-the-session.md) (the schema of the session).
- [ADR-0185](0185-the-engine-observes-each-task-loop-call-on-claude-code-and-opencode.md): the exit codes of a `PreToolUse` hook, and the failure rule of the `dispatch` hooks that this record follows.

## Context

On Claude Code, the native entry hook (`plugins/celetis/hooks/entry.js`) gives each skill its facts block. The setup script of the cloud environment removes the `modules` line from the installed plugin copy. A thread refuses each skill of a plugin with a hooks module, so the copy runs no native hook. A skill then loaded with no check of `.celetis.yaml`, and the session made the entry itself. An invalid file was then not refused at the skill call.

In a cloud project thread, each person message arrives in a wrapper, so the model calls the `Skill` tool there.

## Constraints and evidence

- The probe in the spec of #637 ran on Claude Code 2.1.358 on 2026-12-27. A `PreToolUse` command hook with the matcher `Skill` in `hooks.json` runs in a thread, also in a child agent.
- The plan of #637 records a second probe, not the spec. A thread refuses a skill whose `SKILL.md` changed after the session listed it. A changed skill cannot run live in a thread before its landing.
- The native bundle imports `engine/lib/contract/entry-text.ts`. That file follows the rule that ADR-0147 and ADR-0152 state for `core.ts`: no `node:` import and no `Bun` global.
- https://code.claude.com/docs/en/hooks gives `permissionDecision`, `additionalContext`, the cap of 10,000 characters for each string, `onFailure`, and `timeout`.

## Decision

1. **The command hook makes the entry.** When the plugin copy has no `modules` line in `hooks.json`, a `PreToolUse` group runs two command handlers. The group has the matcher `Skill`; its handlers are `entry hook contract` and `entry hook project`. Each handler does nothing when the file names `modules`. Each prints nothing for a skill that is not `celetis:<name>` of this plugin.
2. **Two parts with a cap.** `contract` gives the contract block of the skill. `project` gives the facts and the custom text of the checkout. The host caps each `additionalContext` string at 10,000 characters. The gate holds only the contract part below that cap. A longer `project` part is saved to a file, which the session must read. Both handlers make the same check and both refuse. The two strings arrive in any order, and one `deny` does not stop the text of the other.
3. **A refusal is a deny.** An invalid `.celetis.yaml` gives `permissionDecision` `deny`. The line is `Celetis entry stopped: <path> <field>: <message>`. This is the form of ADR-0147 and of the native hook. The skill does not load. The turn of the session goes on, because a person in a thread sees only what the session posts. The `setup` skill is the exception: it loads on a file of an older `schema`, with no custom text (ADR-0170). The reason ends with the stop sentence of the native hook. A stop of the native hook ends the turn, but this refusal does not. A file with a newer `schema` is refused for each skill, `setup` too, with the act `run celetis update`.
4. **The root above the checkouts.** Inside a checkout, the nearest `.celetis.yaml` up to the Git top level gives the root. In a folder above the checkouts, the command looks at each direct subfolder with a `.git` entry. When no such subfolder has the file, there is no checkout, as in the native hook. When exactly one subfolder with a `.git` entry exists and it has the file, that subfolder is the root. With more than one, and the file in at least one, the command refuses the skill and tells the agent to run `cd`. A child agent has the `cwd` of its parent, so the refusal tells a child to report the reason to its parent. The refusal has no native stop sentence, because that sentence would forbid the `cd`. When Git finds no checkout, but the folder or a folder above it has a `.git` entry, the command fails by decision 5. The session then reads the project file in its own entry.
5. **A failure never blocks.** Each handler has `"onFailure": "continue"` and a `timeout` of 60 seconds. Each handler ends with `|| exit 1`. Exit 2 of a `PreToolUse` hook blocks the call (ADR-0185), so no engine exit code may be passed on as 2. A nonzero exit, invalid hook input, a missing `celetis`, or a timeout loads the skill with no block. The session then makes the entry itself, by "Entry without the hook" of `plugins/celetis/references/procedures/entry.md`.
   The maintainer picked this rule on 2026-12-27, over a refusal of every skill. The hook runs for each skill, also of other plugins, because `if` cannot select the Celetis skills, so a block would stop them all. A block would also stop `/celetis:setup`, which repairs a project. The `dispatch` hooks use the same rule (ADR-0185).
6. **The engine reads the file.** The command runs the engine, which reads `.celetis.yaml` itself. The hook makes no `Read` tool call, so a `Read` deny rule of the session does not stop this read. This departs from the permission-checked read of ADR-0032. OpenCode and each engine command already read the file in this way. The native hook keeps its checked read.
7. **The limit.** The hook sees only the `Skill` tool. In a normal session, a command typed with `/` starts no `Skill` call, so it gets no hook block. In a thread, a message that a person writes with `/` reaches the model as text, which then calls `Skill`. No person typed a `/` command during the probe; this comes from the form of the messages. When a skill comes with no blocks, the session makes the entry by "Entry without the hook" of `entry.md`.
8. **One block of the two is no entry.** The skill text needs both the `contract` and the `project` block. With one block only, the session makes the whole entry itself.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a thread cannot start a step with an invalid project file or without the contract.
- Serves: 4 Product neutrality: the hook works for each project and names no product.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A command in each `SKILL.md`.** Rejected in the spec of #637. All hosts share one `SKILL.md`, so Codex and OpenCode would get raw syntax. ADR-0013 dropped this form. It would also run where the native hook runs.
- **A second event for typed commands** (`UserPromptExpansion`). Rejected in the spec of #637. In a thread, a typed `/` arrives as text and goes through the `Skill` tool. A normal session has the native hook.
- **A `SessionStart` hook that gives the contract once.** Rejected in the spec of #637. It knows no invoked skill, so it cannot refuse one. A later change of the file or the checkout has no effect.
- **One hook for all sessions.** Rejected in the spec of #637. The issue excludes a change where the native hook runs. The native hook has a permission-checked read, the stop of the turn, and one string with no cap. A command hook has none of these.

The picked approach costs two things. Each `additionalContext` string is capped at 10,000 characters. Each skill call in a thread starts the engine, about 0.7 s.

## Consequences

- `plugins/celetis/hooks/hooks.json` gets the `PreToolUse` group. `engine/entry.ts` gets the two commands. `engine/lib/contract/entry-text.ts` holds the text builders that the native hook and the command share.
- The entry line of each `SKILL.md` names the two blocks, and "Entry without the hook" still serves each other case.
- `docs/hosts/claude-code.md`, "The command entry hook", and `plugins/celetis/docs/configuration.md`, "Skill entry", state the root rule, the refusal, and the limit of the `Skill` matcher.
- The change adds no dependency.
- Limits: it is not known whether the blocks survive a compaction. Windows with no Git Bash was not run. An engine with no `entry` command gives no block. The whole path in one thread is checked only after the landing.

## Reconsider when

- A host passes a typed `/` command to a hook as a `Skill` call, so the limit above no longer holds.
- The `additionalContext` cap of the host changes.
- A thread runs a plugin with a hooks module.
