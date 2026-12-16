# A marked issue also reaches its marked branches

## Date

2026-12-16

## Related

- [Issue #521](https://github.com/ddinkov10/celetis/issues/521) holds the intent and the spec. Its sections "Approaches" and "Logic demo" hold the pick and the replies that this record names.
- [ADR-0207](0207-one-command-lands-a-long-lived-branch.md): the form `land --branch`, the combined commit, and the stops of the removal. This record replaces its limit and adds a stop.
- [ADR-0205](0205-an-issue-names-the-base-of-its-lane.md): the lane base. A marked issue lands only on the default branch.
- [ADR-0209](0209-the-field-trunk-names-the-branch-where-lanes-start-and-land.md): the field `trunk`. Where this record says "the default branch" as the landing of a marked issue and the source of a back-merge, it means the trunk. The lines of the refusals name the trunk when it differs from the default branch.
- [ADR-0008](0008-the-build-step-lands-the-change.md) and [ADR-0001](0001-agents-merge-lane-prs.md): the landing of an issue and the merge of its PR. They hold for an issue with no mark.
- [ADR-0143](0143-a-held-change-lands-only-by-its-released-content.md): the hold. It applies to the landing on the default branch, and `land --update` ignores it.
- `plugins/celetis/docs/workflow.md`, "A landing" and "A landing of a long-lived branch", states the rules for the maintainer.

## Context

A product project can have `main` and a long-lived branch, for example `develop`. The maintainer lands a small change on both. Until now a landing changed one branch and closed the issue. The maintainer then merged `main` into `develop` by hand, and nothing recorded that this merge was still to do. The way out of a conflict that ADR-0207 gave was a squash, so Git reported the same conflict again.

## Constraints and evidence

- The tag `v4.0.0` is on `origin`: `git ls-remote --exit-code origin refs/tags/v4.0.0` gives exit 0 on 2026-12-15. So major 4 is covered. The change adds parts and raises the contract version from 29 to 30.
- git 2.40.0 probe, 2026-12-14: after a conflict of `main` with `develop`, a squashed repair on `develop` gave a conflict again in `git merge-tree --write-tree`. A repair as a merge commit with both parents gave a clean merge in both directions.
- GitHub closing keywords work only when the PR targets the default branch. "Refs" is no closing keyword (GitHub documents, "Linking a pull request to an issue" and "Using keywords in issues and pull requests", read 2026-12-14).
- `PATCH /repos/{owner}/{repo}/pulls/{pull_number}` takes `body` (GitHub REST documents, "Pulls", read 2026-12-14).
- A workflow runs for `pull_request` by default only for the types `opened`, `synchronize`, and `reopened` (GitHub documents, "Events that trigger workflows", read 2026-12-14). A workflow that names only the default branch gives no check on a PR to another branch.
- Unverified on a real repository. The checks of this change used a fake `gh`, and the fake follows the documented behavior. Premise (a): `merge_commit_sha` of a squash-merged PR is the squash commit on the base. When it is null, or the default branch lacks it, the landing takes the commit of the default branch with `(#<n>)` in its message. Premise (b): a PR body with no closing keyword does not close the issue at the merge. A close by GitHub does not stop the back-merge of that run. A later start follows the rule for a closed issue. Premise (c): a change of the PR body starts no default workflow. The wait for green checks covers a new run.

## Decision

1. **The mark.** The label `also:<branch>` marks a branch that also gets the change of an issue. The act `issue <n> also <branch>` writes it. The maintainer asks for a mark, and an agent adds none. A mark counts only on its issue, never from its epic.
2. **One command, two parts.** `land <n> '<subject>'` of a marked issue puts the change on the default branch as today. Then it merges the default branch into each marked branch, in the order of the names. A stop of one branch does not stop the next. The default branch never moves in the second part. A marked issue lands only on the default branch, so another lane base is exit 3 before anything lands.
3. **The back-merge.** It is the combined commit of ADR-0207 with the two branches swapped. It is one merge commit, with the branch first and the default branch second. Its tree is the clean merge. The checks run on that commit, and that commit lands. With `merge`, a temporary worktree and a push with a lease. With `pr`, a temporary branch `celetis-update/<hash>`, a PR into the marked branch, and the method "merge commit". A change of the marked branch during the checks stops it with exit 4, and the branch is as it was. A mark that the maintainer removes during the checks is read again before the push or the merge, and the branch stays as it was. At a conflict, the landing reads the mark again before it keeps a repair worktree.
4. **The close.** The change is on the default branch while a branch waits. The issue stays open, and the lane and its worktree stay. The landing comments once with the landed commit and the waiting branches. When each marked branch has the change, it closes the issue, completes the parent epic, and removes the lane. With `pr`, the PR of a marked issue has the body `Refs #<n>`, so GitHub does not close the issue at the merge. Right before the merge, the landing changes only the link of a body that disagrees with the marks. For an issue with no mark, it changes only a body with `Refs #<n>`. Right before the merge, `land` can read a mark that the start did not read. The run then goes on as a marked issue, as a next start would. The history of the board reads `Refs` too.
5. **The next start.** The landing records the landed commit. With `merge`, it is the Git config key `branch.<lane>.celetis-landed` of the lane, written before the push, and it counts only when `origin/<default branch>` holds it. With `pr`, it is the merge commit of the merged PR of the lane tip. When that commit is missing, it is the commit of the default branch with `(#<n>)` in its message. A start after an end of the process does only what is left. A closed issue gets no back-merge. The landing removes the lane and prints one `celetis land --update <branch>` line for each branch that lacks the change.
6. **The repair.** A conflict, or checks that fail on the combined commit, keep a worktree `repair-<hash>` with the local branch `celetis-repair/<hash>`. The exit is 4 for a conflict and 5 for failed checks, and the line names the worktree. The agent repairs there, commits the merge, runs the verify gate, and lands again. The landing accepts a clean worktree with no started merge whose tip holds the branch tip and the landed commit. A moved branch is merged into the repair. Else the exit is 3, and the line names the cause. The repair is a merge commit, never a squash. The landing removes the repair after the branch has the change. The maintainer can drop it by removing the folder and the branch.
7. **`land --update <branch>`.** The back-merge and the repair with no issue. The maintainer starts it. It also serves an issue that closed with no mark and the update of `develop` before `land --branch`. It writes no issue, ignores each hold, and joins the one line of landings. It exits 0 when the branch has all of the default branch.
8. **The exits.** A stop of a back-merge keeps its class: 3, 4, 5, or 6. Exit 7 stays for a close, a removal, or a pull that stopped. With several stops, the exit is the first of these: a repair (4 or 5), a changed branch (4), each other stop. A press of Land that ends with 4 or 5 writes `## Landing refused` and `ready-for-human`.
9. **The lane after the landing.** The entry of `celetis worktree <n>` changes nothing and prints one line. The form `worktree --remove` refuses a lane that waits for a branch. The form `land <n>` refuses a lane that is not on this machine, and names `land --update`.
10. **The removal.** An open issue with the mark `also:<branch>` stops `land --branch <branch> --remove`, as an open issue with that base does.

The issue #521 records the pick of approach 1 on 2026-12-14. Its words are "the issues that the maintainer marks ("A")", "not only a command", and "not each landing on `main`". Decision 7 keeps the command for a repair.

In round 1 of "Logic demo" the maintainer replied "yes" to each of eight choices. The eight names follow.

- "Marked for develop"
- "Conflict with develop"
- "The checks for develop fail"
- "Develop changes during the checks"
- "The process ends"
- "Mark removed late"
- "Marked too late"
- "Merged by hand"

The build decided the other points. Examples are the names of the temporary branch and of the repair folder. Other examples are the record of the landed commit, the order of several stops, and the body `Refs`. The session chose the merge commit for the repair after the probe above. No maintainer act on the issue covers these points.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release. A change of the current release also reaches the next release through Celetis.
- Serves: 2 Autonomous steps. A marked change needs no act of the maintainer, and the agent repairs a conflict.
- Serves: 3 Verified landing. The checks run on the exact combined commit, and a changed branch stops the back-merge.
- Serves: 4 Product neutrality. A mark names any branch, and the project supplies its checks.
- Hard limits and non-goals: none touched. The back-merge is a part of the one landing command.

## Alternatives considered

1. **A second issue for the branch.** A normal lane does the merge. It gives a card for each merge and an agent run for each change, also with no conflict. It needs a new kind of landing, because a lane lands as a squash. Rejected.
2. **A cherry-pick of the one change.** Git does not record that the branch has the default branch. The next landing of the branch can meet the same conflicts. Rejected.
3. **A back-merge after each landing on the default branch.** The maintainer chose to start it only for the issues that the maintainer marks ("A"). Rejected.
4. **A squash repair.** The probe above shows the same conflict again. Rejected.
5. **A PR for the conflict instead of a repair worktree.** The agent that landed the change has the context to repair it. Not chosen.

## Consequences

- One act of the maintainer takes a small change to both branches, with checks on each combined commit and no act when nothing conflicts.
- All of the default branch comes along. A conflict can come from a change of another issue, and a branch that differs on purpose can conflict more often. The documents say so.
- A marked landing runs the checks two times and holds the line of landings for both parts.
- An issue with no mark closes as today. Nothing then says that the branch lacks the change, so the maintainer runs `land --update`.
- A landing on the branch from another machine during the checks stops the back-merge.
- An agent resolves a conflict, and only the checks of the project test the result. The merge commit keeps both parents, so the maintainer can revert it.
- A workflow that runs only for PRs to the default branch gives no check on the PR to another branch. The back-merge with `pr` then stops.
- A person who links the PR to the issue by hand makes GitHub close it at the merge. The back-merge of that run goes on. A later start of `land` finds a closed issue, merges nothing, and prints the command.

## Reconsider when

- A project needs the back-merge after each landing on the default branch, with no mark.
- A project needs a mark that an epic gives to its children.
- GitHub closes an issue by a keyword that a PR to another branch carries, or by "Refs".
- A check shows that a merge commit repair does not stop a repeated conflict on a real repository.
