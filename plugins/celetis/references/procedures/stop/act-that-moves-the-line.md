## The act that moves the line

These acts move the line of the issue in the resolver of the daemon
(`celetis --agent <host> next-step`): a label, a comment with a heading that the resolver reads, a
published spec, and a closed issue. A session that the daemon started ends at its first idle moment
after such an act (`<plugin>/docs/workflow.md`, "The step end"). So, in each session:

- Get each answer from the user before the act.
- Do each other act of the skill, and each act that the custom text of the entry adds, in the same
  turn, before the act: the act is the last act of the turn.
- The exception is an act that the skill names after the act, for example the removal of a lane
  worktree, which needs a closed issue or an epic, or the report of the result. It comes after the
  act, in the same turn.
- Before the act, stop each background process that the session or a child of the step started
  and that still runs, such as a server, a watcher, or a long command that moved to the
  background. A host can report a working session while such a process runs, so the session does
  not end (`<plugin>/docs/workflow.md`, "The step end"). Stop each by the part of the host
  (`<plugin>/references/procedures/stop/<host>.md`). A child that still holds one gets the
  instruction to stop it, and is stopped when it does not. When a process cannot be stopped, post
  `celetis --agent <host> issue <n> comment <file>` before the act, with no `## ` first line and
  with each such process, its command, and the reason, so that the maintainer sees why the session
  can stay open.

Each skill that cites this section names its acts that move the line, and the acts after each.
