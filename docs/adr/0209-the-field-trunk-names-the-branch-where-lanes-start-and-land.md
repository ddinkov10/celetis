# The field trunk names the branch where lanes start and land

## Date

2026-12-16

## Related

- [Issue #534](https://github.com/ddinkov10/celetis/issues/534) holds the intent and the spec. Its sections "Approaches", "Design", and "Logic demo" hold the pick and the replies that this record names.
- [ADR-0205](0205-an-issue-names-the-base-of-its-lane.md): its alternative 4 and its "Reconsider when" bullet about one default base for each repository are the case of this record. The label `base:<branch>` keeps its rules.
- [ADR-0017](0017-setup-writes-the-wiring-of-a-product-project.md): setup wires a project. It now also wires a branch that is not the default branch, after a question.
- [ADR-0207](0207-one-command-lands-a-long-lived-branch.md): `land --branch` is the move of the work to the default branch. Its target is now the trunk.
- [ADR-0149](0149-the-board-shows-one-issue-and-polls-the-local-refs.md) and ADR-0205 decision 7: the history and the diff of the board now read the trunk.
- [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md): each Celetis choice lives in `.celetis.yaml`. The field is such a choice.
- [ADR-0206](0206-the-start-folder-proposes-the-base-of-a-new-issue.md), [ADR-0208](0208-a-marked-issue-also-reaches-its-marked-branches.md), and [ADR-0008](0008-the-build-step-lands-the-change.md): each clause that names the default branch as the start or the target of a lane now names the trunk. With no field, the two are the same branch.
- These records keep the default branch on purpose: [0177](0177-the-celetis-source-runs-its-own-engine-and-skills.md), [0187](0187-a-confirmed-move-follows-the-remote-trunk-in-a-celetis-source.md), [0194](0194-the-sessions-of-a-celetis-source-follow-the-trunk-copy.md). Their "trunk copy" is a copy of the default branch.
- [ADR-0210](0210-a-product-project-is-the-folder-of-its-celetis-yaml.md): the project root holds `.celetis.yaml`. The refusals of decision 5 read the file there.
- `plugins/celetis/docs/workflow.md`, "The trunk setting and the move", states the rules for the maintainer.

## Context

A maintainer wants to try Celetis in one clone, on a branch such as `celetis-trial`, with the default branch of `origin` unchanged. Setup stopped when the main checkout was not on the default branch. Each lane started from the default branch and landed on it. The label `base:<branch>` moves one issue at a time, and setup still could not run. The maintainer asked for a visible setting that a later change can change or remove.

## Constraints and evidence

- The tag `v4.0.0` is on `origin`: `git ls-remote --exit-code origin refs/tags/v4.0.0` gave exit 0 on 2026-12-16. So major 4 is covered. The change adds a field, a flag, an output, and refusals in new states. It raises the config schema to 7 with an empty conversion step, and the contract version to 32.
- GitHub closes an issue by a closing keyword only for a merge into the default branch. The source is the GitHub documents, "Linking a pull request to an issue", read 2026-12-16. A landing on a trial trunk must close the issue itself.
- Dependabot (`target-branch`), Renovate (`baseBranchPatterns`), Changesets (`baseBranch`), and Nx (`defaultBase`) each name the base branch in a committed config file. The default branch is the value when the field is absent. No source changes the default branch of the host for this purpose.
- The logic demo of #534 found a gap: with the field removed, a lane would start from a branch with no wiring. The maintainer picked option A on 2026-12-16: a new lane refuses to start (decision 5).
- Unverified. The landing `pr` on GitHub, because the checks used a fake `gh` that follows the documented behavior. Codex, because ADR-0146 defers it.

## Decision

1. **The field.** `.celetis.yaml` takes the optional field `trunk`, a branch name. With no field, the trunk is the default branch. A value equal to the default branch is valid and changes nothing. The reader refuses `HEAD`, a lane branch form, and a `prototype/` form. The engine reads the field from the main checkout only, so a lane changes the trunk only by a change that lands.
2. **One trunk.** A lane with no `base:` label starts from `origin/<trunk>` and lands on it. The trunk also serves `worktree`, `celetis base`, `land`, `land --branch`, `land --update`, the marks `also:`, and the landing `pr`. It serves `celetis-visual` and the diff and the history of the board. The default branch stays for five things. These are the close by a closing keyword and a lane with no base record. The line `worktree: #<n>: the base is <base>` prints only when the base is not the default branch. The trunk copy of a Celetis source and the check that the default branch did not change during a landing are the last two. Celetis closes the issue and completes its epic itself after a landing on a trunk that is not the default branch.
3. **The base record.** Each new lane records `branch.<lane>.celetis-base`, also on the default branch. A lane with no record, an older lane, has the default branch. A later change of the trunk then meets the four verdicts of ADR-0205. A lane with no work of its own moves. A lane with work stops with exit 3. The landing reads the base again before its checked write. The maintainer names the old trunk with `base:<branch>`, or deletes the lane.
4. **Setup.** When the main checkout is on a branch that is not the trunk, and no field names a trunk, setup asks before it writes. A yes writes `trunk: <branch>` as an owned entry, and the commit and the push go to that branch. A no stops with the line to switch to the default branch. A branch that is not on `origin` stops setup before a write. A rerun on the named trunk asks nothing. `setup check` reports the branch, the default branch, and whether a field names a trunk. The flag `--trunk <branch>` carries the answer to `write` and `try`. The command `push` takes no flag, and it pushes to the trunk. `setup status` prints one line that names the trunk.
5. **The refusals of a start.** A new lane refuses to start in two states, also from the daemon, both with exit 3. A field names a trunk that the main checkout is not on. The trunk on `origin` has no `.celetis.yaml` at the project root. The lines name the branches and the next act. `plugins/celetis/docs/workflow.md` quotes them.
6. **The move.** The maintainer changes the field to the default branch in a normal lane, which lands on the trial branch. Then `celetis land --branch <trial branch>` lands the trial branch on the default branch, with the checks of ADR-0207. Then the maintainer switches the main checkout to the default branch and pulls. The field can stay, or a later change removes it. No new command moves the work.
7. **The refusal of the landing.** `land --branch` refuses the branch that is the trunk. When the field names that branch, the line says to set the trunk to the default branch first. So the trial branch cannot land on the default branch while it holds a field that names itself.

The issue #534 records the pick of the field and of option A. Its words are "i want it to be visible it can be later changed or removed" and "A". The maintainer replied that they approve and continue to the seven choices of "Logic demo". The build decided the other points, for example the name of the field, the exit class of the refusals, and the form of the flag.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release. The work of a trial branch reaches the default branch through Celetis, with the checks of the landing.
- Serves: 3 Verified landing. The checks run on the tip that lands on the trunk, and the move lands the trial branch with the checks of ADR-0207.
- Serves: 4 Product neutrality. A project names its own trunk, and the plugin assumes no branch name.
- Hard limits and non-goals: none touched.

## Alternatives considered

1. **A local setting in `.celetis.local.yaml`.** It does not travel. No other clone and no reviewer sees it, and a second clone of the trial branch lands its lanes on the default branch. It fails "visible". Rejected.
2. **No setting: the branch of the main checkout is the trunk.** Nothing shows the choice. It also changes the meaning of a main checkout on `develop` in ADR-0206. Rejected.
3. **Change the default branch of `origin`.** It needs no Celetis change. But the default branch must stay as it is, and GitHub shows that branch to each visitor. Rejected.
4. **A `base:` label on each issue (ADR-0205).** It covers one issue at a time, and setup still stops. It stays for one issue. Rejected as the answer to this need.
5. **A new command for the move.** `land --branch` already lands a long-lived branch with checks. The new part is the refusal that holds the order. Rejected.

## Consequences

- One clone can run Celetis on a trial branch with the default branch unchanged. The field shows the choice in the repository and in a diff.
- A project with no field sees no change, except the refusal of decision 5. It stops a project whose trunk on `origin` has no `.celetis.yaml` at the project root.
- The move is three acts of the maintainer. A lane that is open across the move stops at its landing until the maintainer names its base or deletes it.
- The default branch gets a field that names the trial branch only by a hand merge. The refusal of decision 7 stops the normal path.
- While the main checkout is on the trial branch, the default branch gets no lane. A product workflow that runs only for PRs to the default branch gives no check on a PR to the trial branch. Then the landing `pr` stops. The workflow must run on the trial branch too.
- The labels and the issue comments stay on the one shared repository, so a trial shows in the tracker of the project.
- One clone has one trunk at a time.

## Reconsider when

- A project needs more than one trunk in one clone.
- A project needs the trunk as a setting that a clone does not share.
- A project needs a command that does the three acts of the move in one step.
