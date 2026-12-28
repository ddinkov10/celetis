# Land finishes when GitHub refuses a branch deletion

## Date

2026-12-28

## Related

- Issue: https://github.com/ddinkov10/celetis/issues/40
- The observed refusal: https://github.com/ddinkov10/celetis/issues/40#issuecomment-7110705599
- Issue: https://github.com/ddinkov10/celetis/issues/630 (the tip of the deletion, and the parking)
- Issue: https://github.com/ddinkov10/celetis/issues/633 (the tip that this clone pushed and then rewrote)
- [ADR-0218](0218-the-lane-branch-moves-between-machines-through-origin.md): why a lane branch is on `origin`, and why
  `land` parks it
- `engine/lib/workflow/origin.ts` (`endRemoteLane`), `engine/lib/workflow/worktree.ts` (`deleteBranchAt`),
  `engine/lib/landing/landing.ts`

## Context

The GitHub proxy of a Claude Code cloud session refuses each branch deletion. `land` read that
refusal as a cleanup that a new run can complete, so it exited 7 after the change was on the trunk.
Each new run failed the same way, and the local lane stayed. The removal of a pushed prototype
branch had the same failure, in `land` and in `worktree --remove`.

## Constraints and evidence

- In a cloud session on Claude Code 2.1.330, `git push origin --delete` printed
  `error: RPC failed; HTTP 403 curl 22 The requested URL returned error: 403`, and the branch stayed
  on the remote (the comment of the observed refusal above).
- The text of a `remote:` line, the reason of a `! [remote rejected]` line, and the text of an `ERR`
  packet (`fatal: remote error:`) come from the remote, so they can hold the words `HTTP 403` with no
  refusal by the proxy.
- `gh pr merge --delete-branch` of GitHub CLI v2.104.0 treats a 404 or 422 on the deletion as
  already deleted, and returns an error for each other failure:
  https://github.com/cli/cli/blob/v2.104.0/pkg/cmd/pr/merge/merge.go

## Decision

The maintainer decided on 2026-11-23 that a landed change with a leftover remote branch is complete.
The function `endRemoteLane` ends the remote lane branch for `land`. The form `worktree --remove` deletes no remote branch. A pushed
prototype branch has its own end (ADR-0158).

`land` first reads the tip of the branch on `origin`. A failed read is a stop. With no branch, the end is finished. The
tip is safe to lose when the local lane or the lane base on `origin` contains it. It is also safe when the reflog of
this clone proves that the clone pushed it itself (ADR-0218, "An own pushed tip"). The agent decided this second case
unattended, and the maintainer did not approve it. Any other tip has commits that the landing did not see. `land` then
keeps the branch, prints a warning that names the tip, and finishes.

The deletion of a safe tip has a lease on that tip:

| Push | `ls-remote` | Git stderr | Result |
| --- | --- | --- | --- |
| Exit 0 | Not read | Any | Finished |
| Failed | Failed | Any | Stop |
| Failed | No branch | Any | Finished |
| Failed | The branch has another tip | Any | Finished, with a warning that names the new tip |
| Failed | The branch has the same tip | A line starts with `error: RPC failed; HTTP 403 `, or is `fatal: unable to access <url>: The requested URL returned error: 403` | `land` parks the branch |
| Failed | The branch has the same tip | No match | Stop |

To park the branch, `land` moves it to the head of the lane base, with a lease on the judged tip. The branch then has no
own work, and one line says that it can be deleted. When the move fails, `land` reads the tip on `origin` again:

- The head of the lane base: the move arrived, and `land` prints the same line as after a move.
- Another tip: the branch stays, and the warning names the new tip.
- No branch: the end is finished.
- The same tip, or a failed read: the warning says to delete the branch.

Each of these results is finished.

A stop after the change is on the lane base keeps exit 7 in `land`. On each finished result, the command removes the
local lane. The removal of a long-lived branch by `land --branch --remove` treats HTTP 403 the same way ([ADR-0207](0207-one-command-lands-a-long-lived-branch.md)).

## Constitution

This decision serves "Autonomous steps": a refusal that no retry can clear no longer creates a hold.
`land` stays the one landing path, and the suite still runs on the tip before the push.

## Alternatives considered

- **Keep exit 7, as the GitHub CLI keeps an error.** Each run in a cloud session then ends in a hold
  that no new run can clear.
- **Finish on each failed deletion.** A network failure then hides a cleanup that a new run can
  complete.
- **Delete through the REST API.** The proxy refuses that write with HTTP 403 too.
- **Only the warning after a refusal.** An earlier version of this decision did this. The maintainer then deleted each
  branch by hand, and a reopened issue could take the old commits.
- **Keep each tip that the lane or its base lacks.** An earlier version of this decision did this. After an amend and a
  failed push, the old commits of the lane then stayed on `origin` for a person to delete.
- **Delete without a look at the tip.** An earlier version of this decision did this. A computer with an old lane could
  then delete newer commits of a cloud session.

## Consequences

- A landing in a cloud session leaves a parked branch on the remote. In this repository, a workflow deletes it (ADR-0135).
  In a product project, a person deletes it.
- The rule depends on the text of the Git error. When that text changes, a refusal exits 7 again,
  which is the safe result.
- A server that puts a line break inside its own error text can still imitate a refusal. The result
  is a visible warning and a leftover branch, on a change that is already on the lane base.

## Reconsider when

- The cloud proxy allows branch deletions.
- Git prints a refused deletion in another form.
