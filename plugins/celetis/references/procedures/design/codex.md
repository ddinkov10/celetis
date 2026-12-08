## Codex

- **The check.** The available skills of the session list `impeccable` with the path of its
  `SKILL.md`. Read that `SKILL.md`: `<impeccable>` is its folder. A failed read is a failed launch.
- **Can the session ask.** It can, unless a call of `request_user_input` gets the rejection
  `request_user_input is not supported in exec mode`. That rejection, also at a later question of
  the look decision, is the stop of `<plugin>/references/procedures/design/design.md`, "Can the session ask".
- **The question.** Ask with `request_user_input` when the session offers it. With no such tool,
  or with the rejection `request_user_input is unavailable in <mode> mode`, ask in plain text, end
  the turn, and wait for the reply, as a Codex step session asks.
- **The page CSP.** The tools of a server are `mcp__<name>__<tool>`, with each `-` of the name as
  `_`: for example `mcp__playwright__browser_run_code_unsafe` of the background browser
  `playwright`, and `mcp__playwright_window__browser_tabs` of the window browser
  `playwright-window`. They are in the session with no discovery step. An `mcp_tool_call` of `browser_run_code_unsafe` that does not complete is the failure of "The browser" at `<plugin>/references/procedures/design/design.md`, "The check". Such a call is also a failure of the call at the pick. The form of a refused call is not checked.
