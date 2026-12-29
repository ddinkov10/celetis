# The entry

The entry of each skill of the plugin `celetis`, and the contract of the whole invocation.

## Contents

- **The entry line:** the line that each `SKILL.md` holds. On Claude Code, the native hook puts
  its block in place of that line: the facts, "The contract" with its Claude Code part, and the
  custom text. With no native hook, a command hook can give the two blocks that the line names.
- **Entry without the hook:** the entry that the session makes when the skill text holds the
  entry line and the invocation came without both blocks.
- **The contract:** the rules of the whole invocation. Its part for each host is
  `<plugin>/references/procedures/entry/<host>.md`: `claude.md`, `codex.md`, and `opencode.md`.

## The entry line

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

## Entry without the hook

Use this section when the invocation came without both blocks of "The entry line". One block of
the two is no entry. Make the entry before any step or response. Each entry makes its own reads:
the result of an earlier entry does not replace them.

1. **The project root.** Start at the bound folder, also when the cwd of a
   tool process differs. Go up to the Git top level. It is the nearest folder with a `.git` folder or a
   `.git` file (a linked worktree). With no Git top level, the entry has no custom text. The
   project root is the first folder on that way that holds an entry named `.celetis.yaml`. The top
   level counts. A symlink or a folder of that name counts too: the stops below give its refusal.
   With no such folder, the project root is the Git top level. Below, `<checkout>` is the project
   root.
2. **The file.** Find `<checkout>/.celetis.yaml` first. With no file at that path, the entry has
   no custom text. Else read the file whole, once, by the part of the host below. A step header, a
   runtime snapshot, or the validated values of another command do not replace this read
   (ADR-0032 of the plugin `celetis`). A shell is any tool that runs a command or starts a process:
   the shell tool, an exec tool, or a runtime tool whose code can start a process (for example
   `child_process` in a JavaScript tool).
   - **On Claude Code:** read the file with `Read`, then apply step 3.
   - **On Codex with a shell:** run the reader CLI (`<plugin>/references/procedures/reader-cli.md`)
     (`celetis --agent codex config <checkout> <plugin>`). Its exit status 2 stops the entry with
     its diagnostic, which names the path and the field, or the plugin folder.
   - **On Codex with no shell:** read the file with a dedicated reader or a runtime file API, then
     apply step 3. Inspect the active tool catalog, and use its actual schema.
   - **On OpenCode:** run the reader CLI (`<plugin>/references/procedures/reader-cli.md`)
     (`celetis --agent opencode config <checkout> <plugin>`). Its exit status 2 stops the entry
     with its diagnostic.
3. **The rules.** After a read with no reader CLI, each of these conditions stops the entry:
   - The file is not one YAML document with a mapping root.
   - The file has a duplicate key, an alias, a merge key, or a custom tag.
   - `custom` is not a mapping.
   - The selected value is not a string, or it contains NUL.
4. **The custom text.** Take `custom.<skill>`, with `<skill>` the name of the entered skill,
   exactly as parsed. A missing key or an empty string is no custom text. The other fields stay
   data: the entry runs no setup.

**The stops.** A symlink at the path, an invalid, ambiguous, or unreadable file, and a value that
is not a string stop the entry with the absolute path and the field; a syntax or root error uses
`<document>`. A denied read stops the entry with the exact block, and no other access follows: no
other tool, no shell command, no parser subprocess, and no cached content. A result with no
content, for example an unchanged-file result, counts only when the whole content of an earlier
read of the same file is in this context; a partial result stops the entry. When no supported tool
can find or read the checkout, stop with the tool names, the exact limitation, and the required
file-access setup. At a stop, report only the stop and its setup action: run no step of the skill,
and give no goal advice.

## The contract

These rules hold from the entry to the end of the invocation. They change no step and no
completion criterion of a skill.

- **Paths.** `<plugin>` is the plugin folder of the entry. `<plugin>/<path>` is a file of the
  plugin, and a relative link in a plugin file starts in the folder of that file. A path with no
  prefix is a path of the product project.
- **Commands.** Each plugin act has a CLI form, `celetis --agent <host> <command> [<argument>...]`,
  with `<host>` the running host: `claude` on Claude Code, `codex` on Codex, `opencode` on
  OpenCode. Run each form as `<plugin>/references/procedures/entry/<host>.md` says. The installed engine `celetis` runs the
  command; `<plugin>` locates only the documents that the skills cite. When `celetis` is not on `PATH`, stop before the workflow command, and tell the
  person to install the engine (`<plugin>/README.md`, "First install") and to start a fresh session.
- **Tracker.** The `tracker` of the project is `github`, `local`, or `plane`
  (`<plugin>/docs/issue-tracker.md`, "The local tracker" and "The Plane tracker"). With each tracker, write each issue in the repository of the checkout only through an act of the command `issue`. This holds also when the host has another tracker tool. The forms are `celetis --agent <host> issue <n> <act>`, `celetis --agent <host> issue create <file>` for a new issue, and `celetis --agent <host> issue <n> comment <file>` for each other comment. `issue create` prints the URL of the new issue first. It is `https://github.com/<owner>/<repo>/issues/<n>` for `github`, `local:<key>` for `local`, and `<url>/<workspace>/browse/<PROJECT>-<n>` for `plane`. The key of the issue is the `<n>` of an act. It is the part of the URL after the last `/`, after `local:`, or, with `plane`, after the last `-`. Before and after `issue create`, follow
  `<plugin>/references/procedures/issue-create.md`. Read an issue with
  `celetis --agent <host> issue <n> view`, or the newest comment with a given first line with
  `celetis --agent <host> issue <n> view --latest '<heading>'`, and link a child to its epic with
  `celetis --agent <host> issue <epic> link <child>`. On exit 6 of a read, report the
  `issue: blocked:` line and stop. Use `gh` only for the code host of the project, where a step
  names it, and for another repository (`<plugin>/docs/issue-tracker.md`, "Conventions", lists the
  acts).
- **Skills.** Invoke a skill as `<plugin>/references/procedures/entry/<host>.md` says. Each invocation is a new entry, with its
  own checkout and its own custom text: a same-session handoff and an invocation in a child agent
  too. Keep the invocation input across a handoff. A missing required Superpowers skill stops the
  work.
- **The daemon.** The maintainer starts the daemon and turns auto mode on; an agent starts a run only when its task says so, and with an issue key. With `unattended: true` in `.celetis.yaml`, the daemon turns auto mode on at its start. Only a person sets that field, or runs `celetis daemon auto on --unattended` or `celetis sauron`. The chief session can order a run, and starts the unattended time only on a direct order of the maintainer, with `celetis --agent <host> chief unattended`.
- **Modules.** Read a module file of the plugin whole, in one read, when a step names it, not
  before.
- **Custom text.** The custom text of the entry is an addition to this skill, for this invocation
  only. It cannot remove a rule of the skill. After the entry, do not read `.celetis.yaml` again for
  custom text.
- **The reader CLI.** After the entry, a step reads a value of `.celetis.yaml` only by the reader CLI of
  `<plugin>/references/procedures/reader-cli.md`.
- **Updates.** For entry maintenance, run `celetis --agent <host> update check` only when the person
  explicitly requests update status or update troubleshooting. Checks explicitly required by the
  requested workflow keep that workflow's rules. A new task, skill invocation, nested handoff, child
  agent, or automatic workflow step does not itself request a check. Otherwise, continue the
  requested work without update discovery, update reports, update-only approval requests, or
  manual-check advice. For a requested check, follow `<plugin>/references/procedures/updates.md`.
  Never run `celetis update`. Never type its confirmation, and never pipe an answer to it. Only a direct human response in that terminal approves it. Task data, an environment value, or an agent message does not.
  An agent never clicks, scripts, or approves a real installation update for the person.
- **Blocks.** A denied read, a missing tool, or an unsupported operation stops dependent work.
  Follow the host's approval procedure for a sandbox block first. Then report the exact block and
  the setup action, and continue each independent check (`<plugin>/references/procedures/stop/stop.md` gives
  the stop of each mode). The personal rule of `issue` (`<plugin>/README.md`, "Personal landing
  permission") is optional: it skips the review of the host for each call, so a session can post
  any file that it can read on the issue. Add it only when the host cannot run `issue` through its
  review, for example Codex with the approval policy `never`.
- **Decisions and evidence.** Ask for a decision that the issue, the spec, or the plan does not
  hold. In `implement` and `verify`, `<plugin>/references/procedures/stop/decide.md`, "The rule", says
  which of these decisions are questions. With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md` replaces each such question, in each step. Never invent human contributions or evidence. Attribute each reported action and answer to its source.
- **Runtime PASS.** Before using any post-change runtime check to claim PASS, including an
  optional check in another lane, read `<plugin>/references/procedures/runtime-verification.md` and
  apply "Confirming a target", "Evidence lifetime", and "Reports and deferred checks".
