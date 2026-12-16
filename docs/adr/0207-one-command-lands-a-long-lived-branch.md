# One command lands a long-lived branch

## Date

2026-12-16

## Related

- [Issue #520](https://github.com/ddinkov10/celetis/issues/520) holds the intent and the spec. Its sections "Approaches" and "Logic demo" hold the pick and the replies that this record names.
- [ADR-0205](0205-an-issue-names-the-base-of-its-lane.md): the label `base:<branch>`, which the stops of the removal read.
- [ADR-0208](0208-a-marked-issue-also-reaches-its-marked-branches.md): the label `also:<branch>`, the form `land --update`, and the way out of a conflict. It replaces decision 7 and adds a stop of the removal.
- [ADR-0209](0209-the-field-trunk-names-the-branch-where-lanes-start-and-land.md): the field `trunk`. Where this record says "the default branch" as the target of `land --branch`, it means the trunk. The form refuses the trunk, and its line says to set the trunk to the default branch first when the field names the branch. This is the move of the work from a trial branch.
- [ADR-0001](0001-agents-merge-lane-prs.md), [ADR-0008](0008-the-build-step-lands-the-change.md), [ADR-0072](0072-one-master-daemon-runs-every-issue-run.md), [ADR-0078](0078-the-master-daemon-runs-each-landing.md), [ADR-0124](0124-land-runs-the-landing-when-no-daemon-runs.md), [ADR-0137](0137-land-finishes-when-github-refuses-a-branch-deletion.md), [ADR-0141](0141-the-daemon-keeps-a-lifecycle-log-of-its-own.md): each had one clause that named the landing of an issue as the only landing. Each clause now says "for an issue" or names this record.
- `plugins/celetis/docs/workflow.md`, "A landing of a long-lived branch", states the rules for the maintainer.
- Matches of the search that stay unchanged. Each speaks of the squash or the one landing path of an issue. That stays true. The records are ADR-0009, ADR-0020, ADR-0062, ADR-0068, ADR-0102, ADR-0110, ADR-0111, ADR-0120, ADR-0125, ADR-0126, ADR-0130, ADR-0157, ADR-0158, ADR-0160, ADR-0161, ADR-0162, ADR-0187, ADR-0206, and `docs/explanation/overview.md` and `records.md`. ADR-0035 holds evidence of a lock file. ADR-0143 holds the hold. A landing of a branch ignores it, because a held change is on no branch.

## Context

With ADR-0205, issues land on a long-lived branch. No command then took that branch to the default branch. `land` takes the lane branch of one issue, squashes it, and closes the issue. A product project has two kinds of long-lived branch. A feature-type branch collects work for about a month, goes to the default branch, and is removed. A brand-type branch differs from the default branch and stays.

## Constraints and evidence

- The tag `v4.0.0` is on `origin`: `git ls-remote --exit-code origin refs/tags/v4.0.0` gives exit 0 on 2026-12-15. So major 4 is covered. The change only adds parts.
- A squash of a long-running branch brings the same conflicts again at the next landing. GitHub and GitLab advise a merge commit for it. A merge queue and merged results pipelines test a temporary commit that combines both branches.
- git 2.40.0 probe, 2026-12-14: `git merge-tree --write-tree` with `git commit-tree` and two parents makes a merge commit that a push with no force puts on `main`. A deletion with `--force-with-lease` on an old tip is refused.
- GitHub binds the merge of a PR to the head with the field `sha`. It does not bind the base. A branch protection rule can require the branch to be up to date. By default, such a rule does not apply to a login with admin permissions (GitHub, "About protected branches", read 2026-12-15). Unverified: the refusal of a merge by that rule on a real repository.
- Unverified: the answer of GitHub to a merge method that the repository does not allow. A refused merge is exit 4 when the default branch moved. It is exit 6 when the branch did not move. So the design does not depend on the answer.

## Decision

1. **A second form of `land`.** `land --branch <branch> [--remove]` takes no issue and no subject. The maintainer starts it. An agent runs it only when the maintainer asks for that branch by name. The engine has no guard for this, as it has none for who starts `land <n> '<subject>'`. The form writes no issue and ignores each hold.
2. **The combined commit.** One merge commit with two parents, the default branch first, with the clean merge as its tree. The checks run on that commit, and that commit is the one that lands. The commit of each issue stays visible and can be reverted on the default branch.
3. **Two mechanisms.** With `merge`, the commit is checked out in a temporary worktree. The setup and the suite run there. The push has a lease on the tip that was read. With `pr`, the commit goes to a temporary branch `celetis-land/<hash>` and a PR. GitHub merges the PR with the method "merge commit" at the checked commit. The temporary branch gives the checks the combined content. It keeps the PR fixed while the long-lived branch moves. It also keeps the setting that deletes the head branch away from the long-lived branch. The default branch then has two merge commits with `pr`, one with `merge`, both with the same tree. A repository that does not allow merge commits gets exit 3, and Celetis never squashes.
4. **The window of `pr`.** The merge request binds the head and not the base. After the last read, a move of the default branch gives a tree that no check read. Celetis does not close this window itself. By the documents of GitHub, the option "Require branches to be up to date before merging" does. It does so only when it applies to the login of `gh`, because `land` merges with that login. By default, a branch protection rule does not apply to a login with admin permissions. The setting "Do not allow bypassing the above settings" makes it apply. The documents of Celetis tell the project to turn both on, or to land when no run lands on the default branch. With both, a merge that GitHub refuses after a move of the default branch is exit 4, and the PR stays open. No run of this change observed that refusal, because each probe used a fake `gh`. The landing `merge` has no window.
5. **The removal is optional.** The branch stays unless the maintainer passes `--remove`. The removal stops with exit 3 in these cases. An open issue or epic names the branch. A lane has work from it. An open issue has the mark `also:<branch>`. A checkout is dirty or unpushed. The main checkout or start folder is on it. A failed read is exit 6. Celetis makes the checks again right before the removal. It deletes the remote branch only at the tip that it checked. It treats HTTP 403 as ADR-0137 does.
6. **The daemon.** A landing of a branch joins the one line of landings. It takes a lock ref of its own. The status and the lifecycle log show the branch. A second request for the same branch is exit 3. The form `land --update` joins the same line ([ADR-0208](0208-a-marked-issue-also-reaches-its-marked-branches.md)).
7. **Limit.** A repair through an issue is a squash, so it clears a conflict only when it takes the text of the default branch. The way out is `land --update <branch>` of [ADR-0208](0208-a-marked-issue-also-reaches-its-marked-branches.md). It merges the default branch into the branch as a merge commit.

The maintainer picked approach 1, a second form of `land`, on #520 on 2026-12-14 ("A"). In round 1 of "Logic demo" the maintainer said to make the deletion of the long-running branch optional. In round 2 the maintainer accepted the ten choices with the reply "accept it like this". The session chose the merge commit and told the maintainer before the pick. The build decided the other points, including the name of the temporary branch, the window, and the exit of each stop. No maintainer act on the issue covers them.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release. The work of a long-lived branch reaches the default branch through Celetis.
- Serves: 3 Verified landing. The checks run on the exact combined commit, and a changed tip stops the landing. The window of the landing `pr` is the known exception. The documents name the settings of GitHub that close it, and no run observed them.
- Serves: 4 Product neutrality. The command takes any branch name, and the project supplies its checks.
- Hard limits and non-goals: none touched. The form is a part of the one landing command.

## Alternatives considered

1. **An issue for each landing.** It gives a card and a history. It needs a second kind of lane, because the landing of an issue squashes its branch. It also needs more acts of the maintainer for each landing. Rejected.
2. **A squash of the branch.** It repeats the conflicts for a branch that stays and lands again, and it hides the commits of the issues. Rejected.
3. **A PR from the long-lived branch itself.** A push changes the PR while the checks run. The checks read no combined content. The deletion of the head branch after a merge removes a branch that must stay. Rejected.
4. **A removal with each landing.** A brand-type branch must stay. The maintainer asked for an optional removal.
5. **A repair through an issue with the base of the branch, then a hand merge.** The first version named it as the way out of a conflict. A squash repair brings the same conflict again at the next merge. A hand merge leaves no record. Dropped on 2026-12-15 for `land --update`.

## Consequences

- One act of the maintainer takes the work of a month from a long-lived branch to the default branch, with checks on the exact content.
- A brand-type branch lands all of its differences. The documents warn the maintainer.
- The board can miss an issue that landed on the branch through a PR. It reads the default branch and matches a commit through a PR to it.
- Celetis does not look for open PRs that people opened to the branch by hand. The documents tell the maintainer to look before `--remove`.
- Each change of the default branch or of the branch during the checks stops the landing.

## Reconsider when

- A project needs the landing of one branch on another long-lived branch, or of a part of a branch.
- GitHub gives a merge of a PR that binds the base.
- A board card or an issue for the landing is needed.
