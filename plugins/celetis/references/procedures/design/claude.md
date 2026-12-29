## Claude Code

- **The check.** The skills of the session list `impeccable`. Invoke it with the Skill tool, and
  bind `<impeccable>` to the base directory that the launch prints. A refused launch, for example
  by a deny rule `Skill(impeccable)`, is a failed launch.
- **Can the session ask.** It can when its tool list holds `AskUserQuestion`. A `claude -p`
  session has none. With `- chief: yes` in the header of the session, it can ask with no such tool, by
  `<plugin>/references/procedures/stop/chief.md`.
- **The question.** Ask with `AskUserQuestion`. It takes up to 4 questions in one ask, with 2 to 4
  options each, and the answer "Other" is free text. A question that the `askUserQuestionTimeout`
  setting closes is no answer, with or without a selection: ask again.
- **The page CSP.** The tools of a server are `mcp__<name>__<tool>`: for example
  `mcp__playwright__browser_run_code_unsafe` of the background browser `playwright`, and
  `mcp__playwright-window__browser_tabs` of the window browser `playwright-window`. They are
  deferred: load the tools of the background browser with ToolSearch before `<plugin>/references/procedures/design/design.md`, "The check", and those
  of the window browser before the pick. The brief of each assessment tells it to load the tools of
  the background browser with ToolSearch before its first call.
- **The hook check.** The check of `<plugin>/references/procedures/design/hook.md` reads these
  settings files, in this order:
  1. the account `settings.json` in `$CLAUDE_CONFIG_DIR`, else in `~/.claude`;
  2. `.claude/settings.json` of the root of the project;
  3. `.claude/settings.local.json` at the main checkout root on macOS and Linux, and in the
     checkout of the session on Windows. The main checkout root is the parent of
     `git rev-parse --path-format=absolute --git-common-dir`.

  `${CLAUDE_PROJECT_DIR}` is the folder where the session started. `$HOME` and `~` are the
  `HOME` of the shell tool, which is Git Bash on Windows. Run `test -f` in the shell tool.
  The sources are pages of Claude Code 2.1.340. The files and the exception "on Windows" come from
  https://code.claude.com/docs/en/settings. `${CLAUDE_PROJECT_DIR}` comes from
  https://code.claude.com/docs/en/hooks. Git Bash comes from https://code.claude.com/docs/en/setup.
- **The finish reviewer.** Start it with `Agent` and `subagent_type: "impeccable-finish-reviewer"`. Put no CAP line and
  no dispatch line in the prompt: it is no child of the dispatch. Send the recaptures for the verdict
  with `SendMessage` to the agent ID of the start result.
