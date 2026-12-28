# A prototype branch moves to an archive ref after its issue closes

## Date

2026-12-28

## Related

- [Issue #405](https://github.com/ddinkov10/celetis/issues/405): the first decision, that the branch stays (option A of its [`## Root cause` report](https://github.com/ddinkov10/celetis/issues/405#issuecomment-7260513509)). In this record, "The red repro" names a part of that report.
- [Issue #633](https://github.com/ddinkov10/celetis/issues/633): the intent and the spec of the archive (the body of the issue, `Spec: 2026-12-27`). "Probe 2" names a probe of that spec.
- [ADR-0044](0044-the-plugin-owns-the-prototype-skill.md): the plugin owns the prototype skill, and the captures go on the issue. This record changes neither rule.
- [ADR-0137](0137-land-finishes-when-github-refuses-a-branch-deletion.md): the end of the lane branch. A prototype branch has its own end, in this record.
- [ADR-0135](0135-github-actions-runs-only-the-documentation-deploy.md): the workflow `archive-prototypes` of this repository makes the same archive when an issue closes.
- `engine/lib/workflow/prototype.ts` (`archivePrototypes`), `engine/lib/landing/landing.ts`, `engine/lib/workflow/worktree.ts` (`removeLane`), `engine/worktree.ts`, `engine/lib/landing/press.ts`

## Context

The prototype skill keeps a prototype as a primary source on the branch `prototype/<n>-<slug>`. The `## Prototype` record of a look decision names the branch and a commit. Before #405, `land`, `worktree --remove`, and the Discard press of the board deleted each pushed prototype branch of the issue. No ref on `origin` then held the commit of the record, so a `gc` could remove it.

After #405, each pushed branch stayed on `origin` until the maintainer deleted it by hand. Finished branches collected there, and a deletion by hand made the commits of the record unreachable again.

## Constraints and evidence

- The red repro: after a deletion of the branch, no ref on `origin` contained the prototype commit. `git reflog expire --expire=now --all` with `git gc --prune=now` removed the commit.
- Probe 2: one push with `--atomic` and a lease on the tip created the archive ref and deleted the branch. With a stale tip, it changed neither ref. After `git gc --prune=now` on the remote, a fetch of the archive refs brought the commits to another clone.
- GitHub took such a push on 2026-12-27, for a test branch of #633 at a commit of `main`. A clone of depth 1 then fetched the archive ref.
- The proxy of a Claude Code cloud session refuses the deletion of a branch. It also refuses each push of a ref that is not a branch (ADR-0218).
- A clone fetches the branches and the tags, and no ref below `refs/celetis/`.
- GitHub serves a source archive of any branch or commit (https://docs.github.com/en/repositories/working-with-files/using-files/downloading-source-code-archives).
- gh 2.103.3 documents `gh issue comment --attach` only for "an image or video file".
- Prior art: Gerrit keeps a static ref under `refs/changes/` for each patch set, so reviewed work stays reachable after its review (https://gerrit-review.googlesource.com/Documentation/access-control.html).

## Decision

The maintainer asked in issue #633 that "the prototype branch must be cleaned up too". The agent decided the archive and each rule of items 1 to 4, unattended. The maintainer did not approve them.

1. **A pushed prototype branch stays on `origin` while its issue is open.** The acts `worktree --remove` and Discard remove only the local prototype branch and any leftover prototype checkout.
2. **At its end, `land <n>` on a computer archives the prototype branches of closed issues.** One atomic push with a lease creates `refs/celetis/<branch>/<commit>` and deletes the branch. The commit in the name keeps an earlier archive of the same branch. A landing in a cloud session archives nothing.
3. **Each landing takes the branches of all closed issues, not only those of its own issue.** This covers an issue that a person closed, an epic, and an earlier archive that failed.
4. **Doubt keeps the branch.** An issue that the tracker does not find is not a closed issue. The number of a pull request is not an issue. A failed read keeps the branch. A branch that is the head or the base of an open pull request stays, because its deletion can close that pull request. This check needs the tracker `github`: with another tracker, no code host gives pull requests to `land`. No result of the archive changes the exit of `land`, because the change is already on the lane base. All archive work of one landing has 60 seconds.
5. **The logic path pushes its demo.** The maintainer decided this on 2026-11-29. The path commits the HTML file of the demo on `prototype/<n>-<slug>` and pushes the branch, as the UI path does. Its record names that branch and commit. Before #405, no step pushed the demo. A direct run with no issue keeps its local branch `prototype/<slug>` and its removal commands.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the record of a look decision keeps the code that the decision chose, so a later change can read its source.
- Serves: 2 Autonomous steps: a finished prototype branch leaves `origin` with no act of a person. The new remote write after the landing cannot stop it, because each failure is a warning.
- Hard limits and non-goals: none touched. `land` stays the one landing path, and the suite still runs on the tip before the push.

## Alternatives considered

- **The branch stays, and the maintainer deletes it by hand.** This was the decision of #405, option A. Dropped: finished branches collect on `origin`, and a deletion by hand can lose the commit of a record.
- **Delete the branch only.** Rejected: no ref then holds the commit that the record names.
- **An archive tag.** Rejected: each clone fetches the tags, and the tag list holds the releases.
- **Attach a ZIP of the code and the HTML file to the issue.** Rejected: gh 2.103.3 documents `--attach` only for an image or a video, so the upload is not verified, and the code would leave Git.

## Consequences

- The variant code and the logic demo of a closed issue stay on `origin` in the archive ref. The commit in the record stays correct, but the branch name in the record no longer resolves.
- A clone gets an archived prototype only by a fetch that names the archive ref. The branch list of GitHub does not show it.
- An issue that opens again does not get its branch back.
- In a product project with no landing on a computer, the branch of a closed issue stays. In this repository, a workflow also makes the archive, at the close of the issue (ADR-0135).
- A product branch such as `prototype/2024-idea` is archived when issue 2024 is closed. The commits stay, and the line of `land` names the ref.
- The archive refs collect on `origin`, and no command removes one.
- A commit of the lane that only a prototype branch contains still counts as not pushed for `worktree --remove` and the Discard press.
- No Codex work was done and no Codex check ran (ADR-0146).

## Confirmation

The integration test `tests/integration/prototype-archive.test.ts` checks the archive through `land`. The integration test `tests/integration/archive-workflow.test.ts` runs the script of the workflow. The verify gate runs neither.

## Reconsider when

- The number of archive refs on `origin` becomes a cost.
- The code host gives a durable ref for reviewed work that needs no branch.
- A cloud session can push a ref that is not a branch.
