## OpenCode

- **The check.** The skill list of the session holds `impeccable`. Load it with the `skill` tool,
  and bind `<impeccable>` to the base directory in its result. A refused call, or a skill that the
  list does not hold, is a failed launch.
- **Can the session ask.** It can when its tool list holds `question`.
- **The question.** Ask with `question`.
- **The page CSP.** The tools of a server follow the tool list of the session. When the list holds `execute`, the
  MCP tools are reached through it: its code calls `tools.<server>.<tool>(<input>)`, or
  `tools["<server>"].<tool>(<input>)` for a server name that is not a JavaScript identifier, for
  example a name with a `-`, after one
  `search({ query: "<tool>" })` in an `execute` call. OpenCode 2.4.2 showed this form, with no tool
  named `<server>_<tool>`. Else a tool of a server is `<server>_<tool>`, with each character of the
  name other than a letter, a digit, `_`, and `-` as `_` (https://opencode.ai/docs/mcp-servers/). For example
  `tools.playwright.browser_run_code_unsafe` of the background browser `playwright`, and
  `tools["playwright-window"].browser_tabs` of the window browser `playwright-window`. The brief
  of each assessment tells it to run the `search` before its first call. A failed
  `browser_run_code_unsafe` call is the failure of "The browser" at `<plugin>/references/procedures/design/design.md`, "The check", and a failure
  of the CSP-bypass call at the pick. The form of a failed call is not checked.
- **The finish reviewer.** Start it with the `subagent` tool, `agent` set to `impeccable-finish-reviewer`, and no
  `sessionID`. Send the recaptures for the verdict with `subagent` and the `sessionID` of that child.
  A refused call, or an agent that the list does not offer, is a refused spawn.
