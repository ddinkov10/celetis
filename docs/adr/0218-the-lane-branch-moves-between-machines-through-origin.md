# The lane branch moves between machines through origin

## Date

2026-12-28

## Related

- [Issue #630](https://github.com/ddinkov10/celetis/issues/630): the intent, the spec (the body of the issue, `Spec: 2026-12-26`), and the plan.
- [Issue #633](https://github.com/ddinkov10/celetis/issues/633): the push from a computer in decision 1, the diverged lane in decision 2, and the rewritten lane in decision 3.
- These records changed a clause:
  - [ADR-0008](0008-the-build-step-lands-the-change.md): the read before the delete.
  - [ADR-0135](0135-github-actions-runs-only-the-documentation-deploy.md): the workflow `parked-lanes`.
  - [ADR-0137](0137-land-finishes-when-github-refuses-a-branch-deletion.md): the tip and the parking.
  - [ADR-0143](0143-a-held-change-lands-only-by-its-released-content.md): the match of a Land press with the branch.
  - [ADR-0205](0205-an-issue-names-the-base-of-its-lane.md): the first entry.
- [ADR-0139](0139-the-plain-comment-act-posts-through-rest.md): a comment with a capture used `gh issue comment --attach` on each machine. Decision 5 below changes this for a cloud session.
- [ADR-0184](0184-the-herdr-lab-is-hermetic-and-a-windows-tab-gets-the-path-and-the-homes-of-the-daemon.md): the lab, and the flag `--host claude` that a cloud session needs.
- These records do not change:
  - [ADR-0158](0158-a-prototype-branch-stays-on-origin-after-the-landing.md): the end of a prototype branch on `origin`.
  - [ADR-0207](0207-one-command-lands-a-long-lived-branch.md): the removal of a long-lived branch.
- `engine/lib/workflow/origin.ts` holds each read and write of a lane branch on `origin`. `.github/workflows/parked-lanes.yml` deletes a parked branch.

## Context

The maintainer runs each step of a lane in its own Claude Code cloud session. Each session has its own container, and the container goes away. Three gaps stopped a lane there. The commits of one step did not reach the next step. A capture could not go on the issue. The landing could not delete the lane branch.

## Constraints and evidence

The probes of the spec ran in a cloud session on 2026-12-26, at revision `d8142a6`.

- `CLAUDE_CODE_REMOTE` is `true` in a cloud session and never on a computer (https://code.claude.com/docs/en/cloud-environments).
- The GitHub proxy refuses GraphQL, a branch deletion, and a push of anything other than a branch. A deletion by push and by REST each gave HTTP 403. A move with `--force-with-lease` passed.
- Unpushed commits do not survive the container (https://code.claude.com/docs/en/claude-code-on-the-web).
- The clone is shallow. There, a lane branch showed 3 own commits in place of 1, and a merge ended with `fatal: refusing to merge unrelated histories`. After `git fetch --unshallow`, both were right. That fetch took 3 s for 537 commits.
- An image in an orphan commit gave HTTP 200 and `image/png` through a link to its commit.
- [Run 51992932820](https://github.com/ddinkov10/celetis/actions/runs/51992932820): a job with `contents: write` deleted a branch with a lease. A wrong lease was refused with `(stale info)`.
- A landing puts one squash commit on the lane base. So a landed branch still has commits that the lane base lacks, and a count of commits does not show own work.
- Prior art: the GitHub Copilot cloud agent pushes its commits to one branch, and a later session continues there (https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/agents/cloud-agent/about-cloud-agent). Two GitHub actions keep the images of a comment on a branch of the repository (https://github.com/marketplace/actions/comment-webpage-screenshot, https://github.com/opengisch/comment-pr-with-images).

## Decision

The maintainer agreed on 2026-12-26 to the push of the lane, the captures branch, and a workflow that deletes a finished branch. The session made each other choice (the spec, "Assumptions").

The maintainer asked in issue #633 for a push by default from a computer ("стандартно така да прави"). The agent decided the other rules of that push, unattended. It also decided the stop at a diverged lane on a computer, and the end of a rewritten lane. The maintainer did not approve these decisions.

**An own pushed tip.** This is a tip on `origin` that the reflog of this clone proves as its own push. The commits that the lane dropped from it are not work of another machine. "Consequences" gives the one known exception. A shallow clone, or a clone with no such reflog, proves nothing.

**Own work.** A branch on `origin` has own work when its merge into the lane base changes that base or conflicts. A branch whose tip is the head of a merged PR has no own work.

1. **The push.** On each machine, each lifecycle act of `issue <n>` except `state` pushes the lane branch before it writes to the issue. The landing pushes it once, before the hold gate.
   - A lane with no commit that its base lacks causes no push and no check of `origin`.
   - The first push has no force. A second push replaces a branch with no own work, or an own pushed tip. It has a lease on the judged tip.
   - Own work on `origin` that the lane lacks exits 6 on each machine that pushes. Nothing is written to the issue.
   - In a cloud session, another failure stops the act, and nothing is written, because the container goes away.
   - On a computer, another failure is one warning with its cause, and the act goes on. The commits stay on the computer, and the next act tries again.
   - On a computer, the push and its reads have 60 seconds together. A hook or a network that does not answer then ends as a failed push.
   - The push runs the `pre-push` hook of the project on each machine.
   - The push of the landing `pr` and the push of the Discard press also replace an own pushed tip, with a lease on it. Each other tip that the lane lacks refuses them.
   - With `pushLanes: false` in `.celetis.yaml`, a computer makes no read and no push at these acts. A cloud session ignores the field.
   - Uncommitted changes give a warning.
   - The host adapter answers whether the session is a cloud session.
2. **The entry.** On each machine, `worktree <n>` with no local lane and no open PR reads the lane branches of the issue on `origin`.
   - One branch with own work continues under its name. Several exit 3. With none, the lane starts from its base. A failed read exits 6.
   - The entry completes a shallow history before it judges a branch, and before it continues an open PR.
   - A local lane that is behind its branch on `origin` moves forward. A diverged lane exits 3 on each machine. A branch with no own work and an own pushed tip each give no stop and no move.
3. **The end.** On each machine, `land` deletes the remote lane branch only at a safe tip. The local lane or the lane base contains a safe tip, or it is an own pushed tip. Each other branch stays, with a warning. After HTTP 403, `land` parks the branch: it moves the branch to the head of the lane base, with a lease on the same tip.
4. **The workflow.** `parked-lanes.yml` of this repository deletes a lane branch when `main` contains its pushed commit. A product project gets no workflow from Celetis.
5. **The captures.** In a cloud session with the tracker `github`, a comment with an attachment stores its files on the branch `celetis/captures`.
   - The branch has no common history with the trunk. Each file has the path `<n>/<hash>/<file name>`. The address in the comment names the commit, not the branch.
   - The push has no force. After a faster writer, the act makes the commit again on the new tip. After 5 pushes it exits 6, with nothing on the issue.
   - Nothing deletes or rewrites this branch, because the addresses in the issues need it.

A person releases a held lane from a computer, because the board does not run in a cloud session. A press that finds no lane, or an old one, names `worktree <n>`. That entry merges a moved lane base, so the tip then differs from the held head. The press takes a held lane by the content rule of a release. The patch is the same, and the tip is the same head or gives the same clean merge with the lane base. The board turns Land off only when it cannot read the tip. Other content needs a new hold.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: an issue can go from its request to `main` with only cloud sessions.
- Serves: 2 Autonomous steps: the push, the entry, and the cleanup need no act of a person.
- Serves: 3 Verified landing: a cloud session can put the captures of a change on its issue.
- Tension: 4 Product neutrality: the cloud rules, such as the exit of a failed push, are for one host. The adapter of that host answers "yes", and the other adapters answer "no".
- Hard limits and non-goals: none touched. `land` stays the one landing path, and a lane push never writes to a lane base.

## Alternatives considered

- **The skills tell the agent to push.** An agent can skip the line, and each end of each skill needs it.
- **Custom refs such as `refs/celetis/`.** The proxy refuses each push that is not to a branch.
- **Only the warning after a refused deletion.** The maintainer then deletes a branch by hand for each lane. A reopened issue would take the old commits.
- **Only a warning at a diverged lane on a computer.** An earlier version of this decision did this. The work then goes on without the commits of the other machine, and a later push stops.
- **A stop at each tip that the lane lacks.** Each amend after a push then stops the entry, and the landing leaves the old branch on `origin`.
- **A workflow on the event "issue closed".** It races with the landing, and it needs its own test for lost commits.
- **A captures branch for each issue.** It needs a cleanup, and a deletion breaks the addresses in the issue.
- **A public image host.** It gives the captures to a third party.
- **The captures on the lane branch.** The landing removes that branch.

## Consequences

- A lane that one machine pushed also opens on another machine. By default, each lifecycle act and landing that pushes also reads `origin`, also for a lane that stays on one computer.
- In a public repository, the unfinished work of a lane becomes public at the first act after a commit. With `pushLanes: false`, a computer does not push at these acts.
- After a failed push on a computer, another machine cannot continue the work until a later act pushes it.
- The definition of an own pushed tip has one known exception. Someone deletes the lane branch on `origin`, and this
  clone prunes its remote-tracking ref. Git then deletes the reflog of that ref too. This clone pushes the lane again,
  and the lane then drops a commit of another machine. The next push removes that commit from the branch on `origin`.
  The spec of #633 has the check "No case removes own work of another machine from `origin`". The agent accepted this
  one exception, unattended. The maintainer did not approve it.
- A container that ends during a build loses the commits since the last act.
- Two sessions on one issue share no lock. The push without force stops the second one, but not at its start.
- A landed branch that is not parked can look like own work after the base changes the same lines again. The entry then continues it and names it on stderr.
- The workflow compares with `main` only. A branch that is parked at another lane base stays until `main` contains that commit.
- In a product project, a parked branch stays until a person deletes it. A workflow there that runs on each push also runs for a lane push.
- The captures of a public repository are public and stay. The repository grows by their size. A private repository was not checked.

## Reconsider when

- The cloud proxy permits a branch deletion or GraphQL.
- A cloud session keeps its container between the steps of a lane.
- The captures make a full clone too slow.
