# An issue names the base of its lane

## Date

2026-12-26

## Related

- [Issue #519](https://github.com/ddinkov10/celetis/issues/519) holds the intent and the spec. Its sections "Logic demo" and "Approaches" hold the replies and the pick that this record names.
- [ADR-0008](0008-the-build-step-lands-the-change.md): each clause of its decision that said "the trunk" now says "the lane base".
- [ADR-0032](0032-shared-configuration-operation-snapshots.md): its clause on pushes now names the lease of the landing push.
- These records changed a clause that named the trunk as the base of a lane. [0004](0004-the-board-shows-what-each-agent-asks-and-unblocks-a-stuck-card.md), [0023](0023-a-landing-re-runs-a-failed-check-once.md), [0036](0036-the-engine-enforces-the-lifecycle-and-the-landing.md), [0063](0063-a-step-stops-only-for-an-act-outside-the-session.md), [0068](0068-agent-curation-at-each-landing-activates-lessons.md), [0078](0078-the-master-daemon-runs-each-landing.md), [0111](0111-a-security-review-runs-security-audit-on-a-trust-boundary-change.md), [0124](0124-land-runs-the-landing-when-no-daemon-runs.md), [0137](0137-land-finishes-when-github-refuses-a-branch-deletion.md), [0143](0143-a-held-change-lands-only-by-its-released-content.md), [0157](0157-a-runtime-result-runs-again-only-when-a-change-touches-its-inputs.md), [0173](0173-verify-and-land-are-a-step-of-their-own.md).
- [ADR-0018](0018-setup-proposes-and-tests-the-worktree-setup.md): its test lane covers only a lane on the trunk. Its clauses now say so.
- [ADR-0209](0209-the-field-trunk-names-the-branch-where-lanes-start-and-land.md): the field `trunk` is the setting of alternative 4 and of the first "Reconsider when" line. A lane with no label takes the trunk, and the board history reads the trunk.
- These records keep the default branch on purpose: [0177](0177-the-celetis-source-runs-its-own-engine-and-skills.md), [0187](0187-a-confirmed-move-follows-the-remote-trunk-in-a-celetis-source.md), [0194](0194-the-sessions-of-a-celetis-source-follow-the-trunk-copy.md).
- [ADR-0218](0218-the-lane-branch-moves-between-machines-through-origin.md): the first entry on a machine can continue a lane branch of `origin`.
- `plugins/celetis/docs/workflow.md`, "The base of an issue", states the rules for the maintainer.

## Context

Each lane started from the default branch of `origin` and landed on it. A product project can keep a second long-lived branch, for example `develop`, for work that is not ready for a release of `main`. Such work must use the normal lanes and the same landing checks. It must stay off `main`.

## Constraints and evidence

- GitHub closes an issue by a closing keyword only when the PR targets the default branch. A merge into another base does not close the issue, so Celetis closes it.
- A person can delete the lane base on `origin` after the last fetch of the landing. A plain push then makes the branch again. The build of #519 found this.
- The tag `v4.0.0` is not on `origin` (`git ls-remote --exit-code origin refs/tags/v4.0.0`, 2026-12-14). The change only adds parts, so it needs no baseline exception.

## Decision

1. **The label.** The label `base:<branch>` on an issue names its base. The same label on an epic names the base of each child that has no label of its own. Two labels stop the entry and the landing with exit 3. So do a name that is no valid branch and the lane branch of the issue itself. A failed read of the issue or of its parent is exit 6. It never falls back to the default branch, because a wrong fallback puts untested work on `main`.
2. **The act.** `celetis issue <n> base <branch>` sets the label and removes each other `base:` label. It refuses a name that is no valid branch name. It does not check `origin`. The lane makes that check.
3. **The Git record.** The first entry of a lane makes the branch from `origin/<named base>`. When `origin` has a lane branch with own work, the entry continues that branch in its place (ADR-0218). In both cases, it records the lane base as `branch.<lane branch>.celetis-base`. A lane with no record has the default branch.
4. **The four verdicts.** Each entry compares the named base with the lane base. Same base: go on. Different base with no commit of the lane's own: move the lane and change the record. Different base with a commit of its own: exit 3, and nothing changes. A named base that is not on `origin`: exit 3, and Celetis makes no branch.
5. **The landing.** `land` uses the lane base for the fetch, the checks, the suite, the squash commit, the push, and the base of the PR. The default branch stays a second value, for the trunk copy. `land` reads the name again before each checked write. A change that is already on the lane base skips that check. Celetis closes the issue after a merge into another base. A marked issue lands only on the trunk ([ADR-0208](0208-a-marked-issue-also-reaches-its-marked-branches.md)).
6. **The lease.** The push of the `merge` landing has `--force-with-lease` on the captured head of the lane base. A landing never makes a lane base again that left `origin`. The push then stops with exit 6.
7. **The board and the text.** The diff of a lane on the board compares it with its lane base. The history reads the trunk ([ADR-0209](0209-the-field-trunk-names-the-branch-where-lanes-start-and-land.md)). The agent text and the documents say "the lane base" where they said "the trunk". This holds for the start, the diff base, and the target of a lane.

The maintainer picked approach A, the label, on #519 on 2026-12-14. The maintainer also replied "yes" to Choices 1 to 6 of "Logic demo" there. The build decided the other points, including the lease. No maintainer act on the issue covers them.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release. Work for a later release goes through the normal lanes and does not stop a release of `main`.
- Serves: 3 Verified landing. The checks run on the tip that lands on the lane base, and a changed name stops the landing.
- Serves: 4 Product neutrality. Each project names its own branches, and the plugin assumes no branch name.
- Hard limits and non-goals: none touched.

## Alternatives considered

1. **A comment `Base: <branch>`.** An issue list does not show it. Celetis must also read the comments of the epic.
2. **A line `Base: <branch>` in the issue body.** A publish of a spec replaces the body, so each such act must keep the line.
3. **A project rule that maps branch names to a base, as GitLab does.** The issue list of #519 did not offer it. One rule cannot send one issue to `develop` and the next to `main`.
4. **A setting in `.celetis.yaml` with another default base.** It gives no base for one issue. [ADR-0209](0209-the-field-trunk-names-the-branch-where-lanes-start-and-land.md) adds it as the field `trunk`, and the label stays for one issue.
5. **A move of the commits of a lane to a new base.** Celetis never moves commits, so a lane with work starts again.
6. **A plain push of the landing.** It makes a deleted lane base again and closes the issue. The lease stops it.

## Consequences

- A project with one long-lived branch sees no change. An issue with no label takes the trunk, which is the default branch with no field.
- The maintainer sees and filters the base of each issue in the tracker.
- After a rename of the default branch, a lane that has work stops, because its record names the old name. The maintainer deletes the lane and starts again.
- A closed issue counts as done, also when its change is only on a long-lived branch. The documentation tells the maintainer to give related issues the same base.
- A workflow of the product that runs only for PRs to the default branch runs no check on a PR to another base. The landing `pr` then stops.
- A person who can set a label chooses where a change lands. The checks of the landing still apply.
- A very long branch name may not fit in a label.
- Celetis deletes no long-lived branch by itself. `land --branch <branch> --remove` removes one when the maintainer asks ([ADR-0207](0207-one-command-lands-a-long-lived-branch.md)).

## Reconsider when

- A project needs more than one base for one issue.
- GitHub or Plane gives a field of an issue that holds a branch name.
