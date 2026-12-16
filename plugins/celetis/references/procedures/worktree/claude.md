## Claude Code

The call of `worktree <n>` waits for its result, also when it moves to a background task
(`<plugin>/references/procedures/entry/claude.md`). Enter the lane with
`EnterWorktree`, unless already there. The lane is the Git top level of the printed path
(`git -C '<printed path>' rev-parse --show-toplevel`). Directly before that call, run
`cd '<checkout>'` in the shell, with the checkout of the entry as `<checkout>`. The tool takes the repository of the shell
folder, and an earlier `cd` into `<plugin>` can leave the shell in another repository. After the call, when the
printed path is below that top level, run `cd '<printed path>'`. Before a
landing or a removal, use `ExitWorktree` with keep, then verify the main checkout.
