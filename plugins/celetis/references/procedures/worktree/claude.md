## Claude Code

The call of `worktree <n>` waits for its result, also when it moves to a background task
(`<plugin>/references/procedures/entry/claude.md`). Enter the lane with
`EnterWorktree`, unless already there. The lane is the Git top level of the printed path
(`git -C '<printed path>' rev-parse --show-toplevel`). Directly before that call, run
`cd '<checkout>'` in the shell, with the checkout of the entry as `<checkout>`. The tool takes the repository of the shell
folder, and an earlier `cd` into `<plugin>` can leave the shell in another repository. After the call, when the
printed path is below that top level, run `cd '<printed path>'`. Before a
landing or a removal, use `ExitWorktree` with keep, then verify the main checkout.

After that entry, Claude Code refuses each `Edit`, each `Write`, and each Git command in some other
checkouts. These are the main checkout and each other worktree of the repository, also the prototype
checkout. A shell command with no Git, for example `ls` or `rm`, still runs there. Run no
`git -C` command on such a checkout, also not `status` for a last check. `git worktree list` in
the lane shows each checkout. To work in a second worktree under
`.claude/worktrees/`, first make it from the lane. Then call `EnterWorktree` with its path as
`path`. Do each write and each Git command there, also the commits and the push. Call `EnterWorktree` with the lane path
before the next write in the lane. Do the same before the removal of the second worktree.
