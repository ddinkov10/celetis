## OpenCode

Run `worktree <n>` in the `shell` tool with `timeout: 600000`, and wait for it to exit. Bind
`workdir` of each later `shell` call and each file path to the exact printed checkout. The
OpenCode worktree tools (`worktree_create`, `worktree_list`, `worktree_remove`) do not replace the
lane. Before a landing or a removal, bind `workdir` and each file path back to the main checkout;
the lane stays.
