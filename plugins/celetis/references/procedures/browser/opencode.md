## OpenCode

- **The read.** `opencode debug config --standalone` in the checkout prints each configuration
  source with its `mcp` servers, their `command` arrays, and their `environment`. Read it for each
  server whose `command` runs `@playwright/mcp` or its program `playwright-mcp`.
- **The tools.** The tools of a server follow the tool list of the session. When the list holds
  `execute`, the MCP tools are reached through it: its code calls `tools.<server>.<tool>(<input>)`,
  or `tools["<server>"].<tool>(<input>)` for a server name that is not a JavaScript identifier,
  for example `tools["playwright-window"].browser_tabs`, after one `search({ query: "<tool>" })` in an
  `execute` call. OpenCode 2.4.2 showed this form, with no tool named `<server>_<tool>`. Else a tool
  of a server is `<server>_<tool>`, with each character of the name other than a letter, a digit,
  `_`, and `-` as `_` (https://opencode.ai/docs/mcp-servers/).
- A failed call of a Playwright MCP server is a failed server: the act takes the outcome of its row
  of `<plugin>/references/procedures/browser/browser.md`, "The acts". The maximize call is the
  exception: "The two browsers" of that file gives its act. The form of a failed call is not checked.
