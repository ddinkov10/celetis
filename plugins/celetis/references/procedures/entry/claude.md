### Claude Code

- **The entry.** The native hook (`<plugin>/hooks/entry.js`) gives one block: the facts, this contract,
  and the custom text. With no native hook, a command hook gives two blocks: this contract, and the
  facts with the custom text. Apply them before any response, and do not repeat their reads. Read a
  block that came as a saved file whole from that file.
- **`.celetis.yaml` after the entry.** After the native hook, a later `Read` of the file gives no
  content. A step that needs a value of the file runs the reader CLI.
- **Skills.** Invoke a skill with the Skill tool, with the invocation input as its arguments.
- **Commands.** Call the MCP tool of a form, not the shell.
  - The tool name is `mcp__plugin_celetis_celetis__` followed by the literal words of the form,
    joined by `_`: each word that is not a placeholder, an enum word, or a `--x` flag. For
    example, `issue <n> route <lane>` is `mcp__plugin_celetis_celetis__issue_route`,
    `lesson-store read active` is `mcp__plugin_celetis_celetis__lesson-store_read`, and
    `worktree --remove <n>` is `mcp__plugin_celetis_celetis__worktree`.
  - Each placeholder, enum word, and flag is a parameter of the tool, by the name that its schema
    gives. The parameter `checkout` is the absolute path of the project root of the act. For the
    entry, it is the `- checkout:` line of the block. After the lane entry, it is the printed path.
    Where a step names the main checkout (for example for `land`), it is the project root of that
    checkout.
  - Pass each file argument as an absolute path: the form runs in `checkout`, not in the folder of
    the session.
  - When the tool is deferred, load it with `ToolSearch` before its first call.
  - The result gives the exit: `code` is the exit status of the form, and `class` is its class.
    Each exit rule of the text applies to `code`. The stdout of the form is in `json` when it is
    one JSON document, else in `stdout` as text; its stderr is in `stderr`. A result with
    `saved` is a long error result: `saved` is the absolute path of a file that holds the whole
    result, so read the lines that a step needs from that file.
  - When the session has no tool of that name, run the form as a shell command. For example,
    `dispatch`, `update check`, and `agents read` have no tool, and no form has a tool when the
    server did not connect. Never run one act both ways. Run a long form in the shell (for example
    `land`, `worktree`, or `setup`) as a background Bash command with a `timeout` of 3600000, and
    wait for its real exit: a time limit or a move to the background is not its end.
  - A call of the main conversation that runs longer than two minutes moves to a background task.
    The act is complete only at the notification of its result: wait for it, and never call the act
    again while it waits.
  - A tool call runs outside the Bash sandbox. The permission review of Claude Code reviews it: a
    prompt, auto mode, or an allow rule. A denied tool call is a block ("Blocks" above): never run
    the same act in the shell after a denial.
  - A call that ends with no result (a transport error, a server that ended, a session that ended)
    can have run its act. Before a new attempt, read the current state with a read act, for example
    `issue list` after `issue create`, or `issue <n> state`. Never retry blindly, through the tool
    or the shell.
- **The approval procedure for a sandbox block.** It applies to a shell command. Run the command
  again once, with the same command and cwd and with `dangerouslyDisableSandbox: true`, before you
  report a setup stop. The retry goes through the permission review of Claude Code: a prompt, auto
  mode, or an allow rule. A refused or ignored retry is a setup stop.
- **Session recovery.** Give the person `claude --resume '#<n> <step>'` from the project root of the main checkout.
