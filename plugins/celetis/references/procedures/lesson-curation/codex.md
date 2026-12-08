## Codex

A lane `apply` writes the Git index of the lane in `.git/worktrees/<lane>/` of the main checkout,
and the queue in `_pending/` of the main checkout; `recover` writes the same paths. Both lie
outside the lane checkout, and `workspace-write` denies their writes, also when
`.git/worktrees/<lane>/` is a writable root. So request the escalation of the approval procedure (`<plugin>/references/procedures/entry/codex.md`) for a sandbox block. Do it on the first call of each `apply` and each `recover` of the curation. Use the same command, arguments, and cwd. A
refused or ignored approval is a setup stop: the curation ends with that cause, and the landing
runs.
