# Issue create

The acts before and after `issue create`, for the **Tracker.** rule of `<plugin>/references/procedures/entry.md`,
`ideate`, `<plugin>/references/procedures/epic.md`, and `<plugin>/references/procedures/new-issue.md`.

With a URL on stdout, the issue exists,
also on a nonzero exit: continue with its key, and never create it again. With no URL on stdout, the exit line says
whether the issue can exist: when it can, list the open issues with
`celetis --agent <host> issue list` before a new create.
