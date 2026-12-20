# The start folder proposes the base of a new issue

## Date

2026-12-20

## Related

- [Issue #522](https://github.com/ddinkov10/celetis/issues/522) holds the intent and the spec. Its sections "Approaches", "Risks", and "Logic demo" hold the pick and the replies that this record names.
- [ADR-0205](0205-an-issue-names-the-base-of-its-lane.md): the label `base:<branch>`, the act that saves it, and the record of the lane base.
- [ADR-0209](0209-the-field-trunk-names-the-branch-where-lanes-start-and-land.md): the trunk replaces the default branch in decisions 1, 3, 4, and 5 and in the consequences below. `celetis base` also prints the trunk. With no field, the two are the same branch.
- [ADR-0179](0179-a-free-text-request-checks-the-open-issues-in-agent-text.md): the module `new-issue.md`, which now also gets and saves the base.
- `plugins/celetis/docs/workflow.md`, "The base of an issue", states the rules for the maintainer.
- [ADR-0213](0213-a-project-can-run-unattended.md): an unattended session decides the base by the rule in place of the question.

## Context

ADR-0205 lets an issue name the base of its lane, but a person had to name it by hand. A request that started in a checkout of `develop` went to the default branch, and no text said so. Work for a later release could then land on the default branch.

## Constraints and evidence

- A new branch of Git starts from the current `HEAD`, so the folder gives the start of the work. GitHub Copilot cloud agent lets the person select the base. The design combines the two.
- The form of a lane branch, the record of the lane base, and the default branch are facts of the engine.
- The daemon in auto mode takes an issue from the tracker. While no issue exists, it has nothing to take.
- The tag `v4.0.0` is on `origin` (`git ls-remote --exit-code origin refs/tags/v4.0.0`, 2026-12-14). The change only adds parts, so it needs no baseline exception.

## Decision

1. **The command.** `celetis base` prints the proposed base of its checkout and the default branch. A lane gives its lane base. Another branch gives itself, except a `prototype/` branch. A proposal that is not on `origin` becomes the default branch. The command writes nothing and reads no issue. A failed read is a nonzero exit and never gives the default branch.
2. **The order of the sources.** The module `new-issue.md` takes the base from the first source that applies. The order is the branch that the request names for the work, the base of the epic that the request names, and the folder. The folder never overrides a label.
3. **The question before the create.** When the base is the default branch, the session asks no new question. Else it shows the intent and the base with its source, and it creates no issue before the answer. After the question, the session does not read the folder again. An opt-out of the questions does not skip it, because the base decides what the next release contains. The yes also answers the "proceed?" of the caller. After a failed read with no named base, the session asks which branch is the base. An unattended session asks neither question: the rule of `stop/unattended.md` decides the base (ADR-0213).
4. **The save.** Directly after the create, the session saves the confirmed base with the act of ADR-0205. After a refused save, it starts no route, no `triage`, no record, and no lane. It saves again when the cause is gone, and it never creates a second issue. After a failed `celetis base`, it always saves the named branch, because it does not know the default branch.
5. **The `land:` line.** After a landing on a lane base that is not the default branch, `land` names the worktree that is on that base. It tells the maintainer to run `git pull` there. It does not move the worktree.

The maintainer picked approach 1, the command, on #522 on 2026-12-14 ("A"). On that date, the maintainer also replied "ok" to the three choices of "Logic demo" there. They are the folder on a branch that is not on `origin`, the folder that changes its branch during the question, and the refused save. The reply "B" put the question before the create. The build and the spec decided the other points.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release. A request goes to the release line where the maintainer started it.
- Serves: 4 Product neutrality. The branch comes from the folder and from `origin`, and the plugin assumes no branch name.
- Hard limits and non-goals: none touched.

## Alternatives considered

1. **The agent text computes the proposal.** It needs no new command. The agent then makes about four checks itself, and no unit test covers them. The text must also name the Git setting of the lane base.
2. **The entry of each skill shows the base.** The hook runs only on Claude Code, and each skill pays for the read. The line is old when the folder changes its branch.

## Consequences

- A request from the folder of a long-lived branch on `origin` shows its base before the issue exists.
- A request whose base is the default branch sees no change.
- `celetis base` is one more public command that a later release must keep.
- Celetis cannot tell a long-lived branch from a personal branch on `origin`, so it proposes both. The base line shows the branch, and the maintainer can name another one.
- The daemon can take the issue in the seconds between the create and the save. A lane with no commit then moves to the saved base at its next entry. When the session ends before the save, the issue has no base, and its lane uses the default branch.
- While the question about the base has no answer, the request is only a local draft in `.celetis/scratch/intents/`, not an issue.
- A request from a branch that is not on `origin` uses the default branch and shows no line.

## Reconsider when

- A project needs a list of its long-lived branches, so that a personal branch gets no proposal.
- The create of an issue can set its base label in the same write.
