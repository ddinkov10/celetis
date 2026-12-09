## Claude Code

- **The check.** The skills of the session list `impeccable`. Invoke it with the Skill tool, and
  bind `<impeccable>` to the base directory that the launch prints. A refused launch, for example
  by a deny rule `Skill(impeccable)`, is a failed launch.
- **Can the session ask.** It can when its tool list holds `AskUserQuestion`. A `claude -p`
  session has none.
- **The question.** Ask with `AskUserQuestion`. It takes up to 4 questions in one ask, with 2 to 4
  options each, and the answer "Other" is free text. A question that the `askUserQuestionTimeout`
  setting closes is no answer, with or without a selection: ask again.
- **The page CSP.** The tools of a server are `mcp__<name>__<tool>`: for example
  `mcp__playwright__browser_run_code_unsafe` of the background browser `playwright`, and
  `mcp__playwright-window__browser_tabs` of the window browser `playwright-window`. They are
  deferred: load the tools of the background browser with ToolSearch before `<plugin>/references/procedures/design/design.md`, "The check", and those
  of the window browser before the pick. The brief of each assessment tells it to load the tools of
  the background browser with ToolSearch before its first call.
- **The finish reviewer.** Start it with `Agent` and `subagent_type: "impeccable-finish-reviewer"`. Put no CAP line and
  no dispatch line in the prompt: it is no child of the dispatch. Send the recaptures for the verdict
  with `SendMessage` to the agent ID of the start result.
