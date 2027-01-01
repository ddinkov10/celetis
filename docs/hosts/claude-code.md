# Claude Code

A maintainer document: how the plugin `celetis` integrates with Claude Code. No session reads it
at entry, and no skill or module cites it. Each agent rule of a host operation lives in the module of its procedure. It is in the host file `claude.md` of the module folder ("The module index").

This file is not named `claude.md`: on a case-insensitive file system, for example on macOS,
Claude Code loaded the earlier file of that name as a nested `CLAUDE.md` memory file when a session
read a file in its folder (ADR-0047).

## The native entry hook

`plugins/celetis/hooks/hooks.json` names one hooks module, `./entry.js`. `scripts/build.ts` builds it
from `engine/hooks/entry.ts` with exactly Bun 1.4.4, and `build --check` in the verify gate
compares its bytes. The hook runtime has no Node and no DOM: a module that the hook imports has no
`node:` import and no `Bun` global, and `engine/hooks/tsconfig.json` types it against
`engine/hooks/native-host.d.ts`.

The same file has a command hook for `SessionStart`. It adds a line to the file of
`CLAUDE_ENV_FILE`, which Claude Code runs before each Bash command
(https://code.claude.com/docs/en/hooks, "Persist environment variables"). The line sets
`no_nomatch` in zsh, so that a glob with no match does not stop the whole command. Other shells
skip it. The hook writes no line when `CLAUDE_CODE_SHELL`, else `SHELL`, names bash. Bash needs
no line. On Windows with no Git Bash, the hook runs in PowerShell and adds no line. Also,
PowerShell commands receive no variable of the file when one line is no plain assignment (the same
page, "Persisted variables in PowerShell commands").

- **`skill.prompt`.** For a skill `celetis:<name>` of this plugin (`source`, `pluginName`, and
  `path` of the event), the hook marks the expansion with a ticket. Other skills pass through.
- **`session.append`.** When the marked skill text reaches the context of a bound agent loop, the
  hook makes its own permission-checked `Read` of the `.git` boundary and of `.celetis.yaml`; at a
  stop on a newer `schema`, also of the install record of Claude Code and of `config-schema.json`
  of an installed copy (`plugins/celetis/docs/configuration.md`, "Skill entry"). The hook binds
  the marked text when the engine delivers it as a note of a slash command, or when a tool row
  delivers it, whatever tool the host names, because the ticket proves the expansion; a `Skill`
  call of a REPL script can reach the hook before the host stores its call, and the host then
  names the tool `unknown`. A
  slash command can put the other blocks of the person's message (images, a document, text) before
  the skill text in its note (recorded on Claude Code 2.1.337). So the hook binds a note when its
  marked text is the last block; in a child agent, a block must come before it. A tool row binds
  only as one block. When the hook cannot bind the marked text of a Celetis skill, the stop line
  names the door, the origin, the block kinds, and the marked positions.
  A main loop and a child agent start from the cwd of the session. The hook uses no
  `$.fs.read`, because its permission semantics are not documented. It parses and validates the
  text of the `Read` with `parseConfigText` and `validateConfig` of `engine/lib/config/core.ts`,
  the full validation of the reader CLI. After the validation, it stats
  `<plugin>/skills/<key>/SKILL.md` for each `custom` key with `$.fs.stat`. It stops the entry when
  that path is not a regular file with no symlink. Then it puts its block in place of the entry
  line of the skill:

  ```text
  Celetis entry: celetis:<name>
  - host: claude
  - plugin: <absolute plugin root>
  - checkout: <absolute checkout> | none
  - custom: none | after the contract

  <"The contract" of plugins/celetis/references/procedures/entry.md>

  <plugins/celetis/references/procedures/entry/claude.md>

  Custom text of celetis:<name>:
  <custom.<name>, when present>
  ```

  The block holds no host manual and no raw YAML. Custom text comes only after its marker line,
  so it cannot change a facts line. An empty string is `- custom: none`.
- **The contract** comes from `plugins/celetis/references/procedures/entry.md` and
  `plugins/celetis/references/procedures/entry/claude.md` at build time. The file `engine/hooks/entry.ts` imports both files as text, so the bundle holds them. The function `entryParts` of `engine/lib/contract/entry-text.ts` takes
  "The entry line" and "The contract" to the end of `entry.md`, then the whole of `entry/claude.md`. That one
  parser has these users: the hook, `scripts/build.ts`, `engine/entry.ts`, and, in
  `scripts/verify/`, `checkCitations` and `checkSizes`. So a missing or renamed heading fails the
  build and the verify gate. The native hook makes no runtime read of plugin text: the check of the `custom` keys stats each skill
  file and reads none. The verify gate checks that each `SKILL.md` holds that entry line once
  (`checkCitations` in `scripts/verify/citations.ts`).
- **`file_unchanged`.** A `Read` of a file that the session read before returns no content. The
  hook then reuses its own parsed result for that path, keyed by `size` and `mtimeMs` from
  `$.fs.stat`. The cache lives for the session, so a child agent that sees the parent's read
  reuses the parent's result. With no cached result, or with a changed stat, the entry stops; for
  the install record and `config-schema.json`, the stop gives the act with "could not be checked". The
  cached install record holds every record, and each entry applies its own checkout. An
  edit that keeps both the size and the millisecond of the modification time is a residual risk.
- **A stop.** A denied, partial, or invalid read, or a `custom` key with no skill file, replaces
  the skill text with a line that says the Celetis entry stopped, with the path, the field, and the
  message. Then `turn.step` ends each
  later turn of that agent loop natively, with no model call and no usage. A hook that throws or overruns its budget
  of 10,000 ms gives the same stop through its `.catch` handler.
- **A hook that makes no entry** leaves the entry line in the skill text. On a release before
  2.1.299, the hook runs but finds no skill name in the event, so it makes no entry. The session
  then makes the entry itself, by "Entry without the hook" of `plugins/celetis/references/procedures/entry.md`.
  On a plugin copy with no `modules` line, the command hook gives two blocks for a `Skill`
  call. When it gives none, this bullet applies.
- **After the entry.** A later `Read` of `.celetis.yaml` in the same session returns
  `file_unchanged` with no content.

## The command entry hook

A plugin copy whose `plugins/celetis/hooks/hooks.json` has no `modules` line runs no native entry
hook. The same file has a `PreToolUse` group with the matcher `Skill` for that case
(https://code.claude.com/docs/en/hooks). Its two command handlers run `entry hook contract` and
`entry hook project` of `engine/entry.ts`.

- **The `modules` test.** Each handler searches `"$CLAUDE_PLUGIN_ROOT/hooks/hooks.json"` for a
  `"modules":` key. With the key, the handler starts no engine and prints nothing. The pattern does
  not match its own text, because JSON writes that text as `\"modules\"`.
- **Only the `Skill` tool.** The hook sees only a call of the `Skill` tool. A command that a person
  or a program types with `/` starts no such call (https://code.claude.com/docs/en/hooks,
  `UserPromptExpansion`). That skill loads with no check and no block, and the session makes the
  entry itself. In a cloud project thread, each message of a person arrives in a wrapper. So the
  model calls the `Skill` tool there. This comes from the probe of the spec of #637, where no person
  typed a `/` command.
- **Other skills.** For a skill that is not `celetis:<name>`, the command reads no project file and
  prints nothing.
- **The root.** In an intact checkout, the root is the one that the native hook takes. A folder that is
  above the checkouts, as in a project thread, is not in a checkout. There, the command looks at
  each direct subfolder with a `.git` entry. When none of them has a `.celetis.yaml`, there is no
  checkout. When only one such subfolder exists and it has the file, that subfolder is the root.
  With more than one, and the file in at least one, the command refuses the skill and tells the
  agent to run `cd`. When Git finds no checkout, but the folder or a folder above it has a `.git`
  entry, the command fails and prints no block. One example is a linked worktree whose Git folder
  is gone. The session then makes the entry itself.
- **The read.** The engine reads and validates the file with the reader of the CLI, which includes
  `checkSkills`. The hook makes no `Read` tool call, so no read permission of the session applies.
- **The refusal.** An invalid file gives `permissionDecision` `deny` with the path, the field, and
  the message. The skill does not load. One exception exists: `setup` loads on a file of an
  older `schema`, with no custom text. Unlike a stop of the native hook, a refusal does not end
  the later turns. In a normal session, a command typed with `/` starts no `Skill` call, so it
  gets no refusal.
- **The two blocks.** `contract` gives a first line that names the skill, then "The contract".
  `project` gives the facts lines, then the custom text. Each arrives as one `additionalContext`
  string. Claude Code caps each string at 10,000 characters. It saves a longer string to a file and
  gives the path and a preview. `checkSizes` of `scripts/verify/sizes.ts` holds the contract block below
  the cap. No check holds the `project` block, which grows with the custom text.
- **A failure never blocks the call.** Only a printed `deny` blocks. Each handler turns a nonzero
  exit into exit 1, and each has `"onFailure": "continue"` and a `timeout` of 60 seconds. So a
  missing `celetis` on `PATH`, an engine with no `entry` command, invalid hook input, or a timeout
  lets the skill load with no block.
- **Windows with no Git Bash.** The handler is written for a POSIX shell. The hooks documentation
  says that Claude Code then runs it in PowerShell, where it can fail, and that
  `"onFailure": "continue"` lets the call go ahead. This was not run.

## The message router

The hooks file has two more command hooks: one on `PostToolBatch` and one on `UserPromptSubmit`, with
no matcher (https://code.claude.com/docs/en/hooks). Both run the same check. When mail waits for the
session, `message-router check` of `engine/message-router.ts` gives it as the `additionalContext` of
the event. So a note comes after a batch of tool calls and before the next model request, or with the
next prompt of the person.

- **The claim folder.** The check works only in a linked worktree. The files of a session are in
  `celetis-message-router/<session id>/` in the Git folder of that worktree. The first check of a
  session makes this folder and starts the engine one time. The folder is the claim: no later check
  starts the engine again for the same purpose, also when the first start failed.
- **No mail, no engine.** After that, the shell command runs one `git rev-parse` and looks for `mail.json`. It starts the engine
  only when the file exists. The engine removes the file after it wrote the note. So a crash can
  repeat a note, but it loses none.
- **The registration.** That first start writes `session.json` one time, when the worktree has a lane
  branch. The file holds the lane, the path of the transcript, and the start mark. The start mark is a
  merge base. Its inputs are `HEAD` and the tip of `origin/<lane base>` at the first transcript row
  with a time. The hook input can name a transcript that is not there. Then the engine looks
  for its file name in the other project folders. The tip comes from the reflog. With
  no such entry or time, the current tip counts. The engine writes no `session.json` with no lane base,
  during a move of the lane to another base, or with no merge base.
- **A mail that the engine cannot read** becomes `mail.refused.json`. No later check reads it.
- **A subagent takes no mail.** Its hook input has `agent_id`, and the check stops there. The mail stays
  for the main session. The shell looks for the text `"agent_id":` in the whole input. So a tool call of
  the main session with an input field of that name also delays the mail to the next check.
- **A failure is quiet.** The command drops the error text and exits 0. Each hook also has
  `"onFailure": "continue"` and a `timeout` of 10 seconds. The engine waits at most 2 seconds for the
  lock of the session folder.

Observed on Claude Code 2.1.358 on 2026-12-28 (#563), in one `claude -p` session on macOS that
entered a linked worktree with `EnterWorktree` and started one subagent:

- The `additionalContext` of both events reached the model.
- `CLAUDE_CODE_SESSION_ID` was equal to `session_id` in each hook run, also in the subagent.
- From the batch of `EnterWorktree` on, `cwd` was the worktree, and `transcript_path` was in the project
  folder of that worktree. The transcript file was then only there.
- Only the batch of the subagent had `agent_id`. Its `session_id` and `transcript_path` were those of
  the main session. The rows of the subagent were not in that transcript.

## The daemon

`stepArguments` of `engine/lib/host/claude/adapter.ts` starts a step as
`claude --permission-mode auto --model <model> --effort <level> -n '#<n> <step>' --append-system-prompt <step text> '/celetis:<command> #<n>'`.
The step text is the facts header (`stepHeader`) and `step-prompt.md` at the plugin root of the
header. A `specify` session gets the step text only in two cases. The chief is on duty at the start of the step, or the issue has a link to a channel. For each step, the daemon puts `--session-id <uuid>` first.
That ID is the identity of the step. The session runs in a tab of its own, and the daemon ends
the step with `hc send <terminal> /exit` from its own terminal, with no `HC_TERMINAL_ID` in the
environment of that call (ADR-0058, ADR-0062). `<model>` and `<level>` are the start pair of the
step ([The start of a step](../../engine/README.md#the-start-of-a-step)). Claude Code ranks
`--model` above `ANTHROPIC_MODEL` and the `model` setting, so the daemon changes no variable for
the model. A resume runs `claude --resume <id> --effort <level>` with the level of the session
record and no `--model`; on the Anthropic API, Claude Code keeps the model of the transcript,
unless `ANTHROPIC_MODEL` is set in the environment of the daemon ([Limits](../../engine/README.md#limits)).
`stepEnv` of `engine/lib/host/claude/adapter.ts` removes `CLAUDE_CODE_EFFORT_LEVEL` from the environment
of the session and of a resume, because Claude Code ranks that variable above `--effort`. A
settings `env` value of that variable, `maxEffortLevel`, and an organization cap stay with Claude
Code ([Limits](../../engine/README.md#limits)). The plugin root of the header is the result of
`installedRoot('claude', …)` in `engine/lib/plugin/metadata.ts`, resolved with `realpath`, which
`requireContract` of `engine/lib/contract/check.ts` returns
(`plugins/celetis/docs/workflow.md`, "How a step runs").

## Permissions

- The daemon starts each step with `--permission-mode auto`. A tool call runs outside the Bash
  sandbox, and the permission review of Claude Code reviews it.
- In one `claude -p` run with `--permission-mode auto` (Claude Code 2.1.330, Windows 11), the tool
  write `mcp__plugin_celetis_celetis__issue_comment` ran with no prompt and no denial. The control
  run with `--permission-mode default` was denied ("Claude requested permissions to use
  mcp__plugin_celetis_celetis__issue_comment, but you haven't granted it yet.")
  ([issue #358](https://github.com/ddinkov10/celetis/issues/358#issuecomment-7080696662)). The classifier of auto mode
  judges each call in its context, so this run does not cover an interactive session or a step
  session of the daemon.
- The personal rule of `land`, `mcp__plugin_celetis_celetis__land`, and the optional rules of the
  `issue_*` write tools are in `plugins/celetis/README.md`, "Personal landing permission". A rule of an
  MCP tool names the whole tool and has no folder scope: it cannot limit the parameter `checkout`.

## Dispatch

The plugin hooks run `dispatch hook before` and `dispatch hook after` for each `Agent` and
`SendMessage` call (ADR-0185). The engine refuses a wrong call that names a dispatch before the call
runs. After the call, the engine writes the execution from the native result, with the provenance
`host-observed`. When the hook before the call fails, the call runs unchecked and unrecorded. The gate
then finds no started worker.

The observed follow-up tool has no model or effort control, so the engine stops a changed pair
before a resume. In the checks of #104, native results exposed no applied effort to the calling
agent. A native `Agent` result of 2.1.330 names its model in `resolvedModel` and has no `effort` field
(#367).

## Versions

- 2.1.299 is the floor: the hook reads the `skill.prompt` fields `source`, `pluginName`, and
  `path`, which came in that release (`plugins/celetis/README.md`, "Requirements").
- 2.1.354 is the recommended version: the vendor documentation names it for Opus 5.6 and Sonnet 5.6.
  The aliases `opus` and `sonnet` were observed in `claude -p` runs on macOS with the Anthropic API
  on 2026-12-23 (#558). They ran Opus 5.5 and Sonnet 5.5 on 2.1.299 and 2.1.353. They ran Opus 5.6
  and Sonnet 5.6 on 2.1.357. Each run completed its tool calls. The floor stays, because no evidence shows that an
  older version stopped working with Celetis (`plugins/celetis/docs/compatibility.md`, "The
  exceptions").
- 2.1.312 is the release on which the facts entry was built (#105).
- 2.1.330, observed with a private home on 2026-11-23 (#370): a new session with no reload loads
  the install record. The `reload_plugins` control request loads the copy at the `HEAD` of the
  marketplace clone, also a detached `HEAD`. `claude plugin update` refreshes a registered Git
  marketplace to its branch head before it installs. `claude plugin marketplace update` replaces a
  detached clone with a clone at the branch head, and keeps a local change when the clone is already
  at that head. A reload loads a local change of the clone.
- 2.1.331 in a cloud session on 2026-11-24 (#386): the GitHub proxy refuses GraphQL requests and branch deletions, as #386 reports.
- A cloud session on 2026-12-26 (#630): the GitHub proxy refuses GraphQL, so the act `issue <n>
  comment` stores captures on the branch `celetis/captures` there (ADR-0139).
- 2.1.358 in a cloud session on 2026-12-26 (#630): the platform changes a Markdown image before the
  text reaches GitHub. It removes the `!` and puts the address in code marks. It does the same with the
  address of a plain link. So the comment shows no image, and a reader copies each address into a
  browser (ADR-0139).
- `plugins/celetis/docs/workflow.md`, "Acceptance status", separates observed versions from open checks.

## The module index

| Host operation | Module and section |
| --- | --- |
| Skill entry with no hook: the `Read` of `.celetis.yaml` | [entry.md](../../plugins/celetis/references/procedures/entry.md), "Entry without the hook" |
| The hook block, skill invocation with the Skill tool, the MCP tool of each form, `.celetis.yaml` after the entry, the sandbox approval procedure, and session recovery | [entry/claude.md](../../plugins/celetis/references/procedures/entry/claude.md) |
| Lane worktree entry and return: `EnterWorktree`, `ExitWorktree` with keep | [worktree/claude.md](../../plugins/celetis/references/procedures/worktree/claude.md) |
| The return before `land`, and the call of the tool of `land` | [landing/claude.md](../../plugins/celetis/references/procedures/landing/claude.md) |
| Child spawn and resume (`Agent`, `SendMessage`), and the report shapes | [dispatch/claude.md](../../plugins/celetis/references/procedures/dispatch/claude.md) |
| Captures in a cloud session | [ui/claude.md](../../plugins/celetis/references/procedures/ui/claude.md) |
