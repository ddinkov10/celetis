## OpenCode

Before `land`, bind `workdir` and each file path to the main checkout; the lane stays. Run `land`
in the `shell` tool with `background: true` and no `timeout`. Redirect its stdout and its stderr to
one file in a temporary directory outside the checkout. Then wait for the completion notification
(`<background-result kind="shell">`) of that call: the checks can take thirty minutes. Act only on
the exit code in that notification; a read of partial output is not the exit. The notification
shortens a large output. So read the `land:` lines from the file of the redirect, and use that file
as the file of step 5.
