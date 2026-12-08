## OpenCode

- The MCP tools of the configured servers follow the tool list of the session. When the list holds
  `execute`, they are reached through it: its code calls `tools.<server>.<tool>(<input>)`, or
  `tools["<server>"].<tool>(<input>)` for a server name that is not a JavaScript identifier, for
  example a name with a `-`, after one
  `search({ query: "<tool>" })` in an `execute` call. OpenCode 2.4.2 showed this form, with no tool
  named `<server>_<tool>`. Else a tool of a server is `<server>_<tool>`, with each character of the
  name other than a letter, a digit, `_`, and `-` as `_` (https://opencode.ai/docs/mcp-servers/).
