## Claude Code

- **The read.** `claude mcp list` prints one line for each server of each scope,
  `<name>: <command> <args> - <status>`, also for a project server that waits for approval.
  The command `claude mcp get <name>` prints the `Args:` and the `Environment:` of one server. Run it for each
  server that runs `@playwright/mcp` or its program `playwright-mcp`.
- **The tools.** The tools of a server are `mcp__<name>__<tool>`, for example
  `mcp__playwright-window__browser_navigate`. They are deferred: load them with ToolSearch before
  the first call.
- Claude in Chrome drives the person's own Chrome, so no act uses it.
