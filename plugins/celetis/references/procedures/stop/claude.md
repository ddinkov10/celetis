## Claude Code

A shell command that the session starts in the background, or that moves to the background at its
timeout, has a task ID in its result: stop it with `TaskStop` and that ID. A child whose completion
notice says that it "is waiting on its own background work" still holds a shell: resume it with
`SendMessage` and the instruction to stop its background processes, or stop it with `TaskStop` and
its agent ID, which also stops its shells. Confirm each stop by its result: a stop with no result
counts as a process that still runs, and `No task found with ID` means that the task already ended.

In auto mode, the maintainer lifts a refusal of the classifier in the session in one of two ways:
approve the blocked action in the **Recently blocked** tab of `/permissions` (press `r`), or
type a message in the tab that names the exact action. A general "yes" is no explicit intent, so the
question names the exact command or tool call and both ways. The approval adds no permission
rule, and the retry goes through the classifier again. After 3 blocks in a row or 20 in total, auto mode pauses, and
Claude Code asks the maintainer for each action: that prompt is the host's own control. The
refusal of the classifier tells the session to try a safer method; the refusal of a `deny` rule
says only that the permission has been denied, and the maintainer cannot lift it in the session.
