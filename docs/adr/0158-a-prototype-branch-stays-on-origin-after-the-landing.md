# A prototype branch stays on origin after the landing

## Date

2026-11-29

## Related

- [Issue #405](https://github.com/ddinkov10/celetis/issues/405): the intent (the issue body). In this record, "The red repro", "Intended behavior", and "Prior art" name parts of its [`## Root cause` report](https://github.com/ddinkov10/celetis/issues/405#issuecomment-7260513509).
- [ADR-0044](0044-the-plugin-owns-the-prototype-skill.md): the plugin owns the prototype skill, and the captures go on the issue. This record changes neither rule.
- `engine/lib/workflow/worktree.ts` (`removeLane`), `engine/lib/landing/landing.ts`, `engine/worktree.ts`, `engine/lib/landing/press.ts`

## Supersedes

- [The build step lands the change](0008-the-build-step-lands-the-change.md), in part: in "Decision", the clause "It then removes the prototype branches of the issue, the lane worktree, and the lane branch, locally and on `origin`", for the prototype branches on `origin`. The script still removes the local prototype branches, the lane worktree, and the lane branch, and it still deletes the lane branch on `origin`.
- [Land finishes when GitHub refuses a branch deletion](0137-land-finishes-when-github-refuses-a-branch-deletion.md), in part: its rule for a pushed prototype branch. No command deletes a prototype branch on `origin`, so no refusal of that deletion and no warning for it can come. The rule stays for the lane branch.

## Context

The prototype skill keeps a prototype as a primary source on the branch `prototype/<n>-<slug>`, and the `## Prototype` record of a look decision names the branch and the commit that its cleanup pushes. But `land`, `worktree --remove`, and the Discard press of the board all called `removeLane`, which deleted each pushed prototype branch of the issue on `origin`. After the landing, no ref on `origin` held the prototype commit, so the record pointed at code that a `gc` can remove.

The logic path of the prototype skill named the same branch for the HTML file of its demo, but no step made, committed, or pushed it. So a logic demo was never on `origin`.

## Constraints and evidence

- The red repro: a fixture with a bare `origin`, a pushed `prototype/7-x` with `variant-b.tsx` and `demo.html`, and a call of `removeLane` as `land` makes it. After the call, no ref on `origin` contained the prototype commit, and `git reflog expire --expire=now --all` with `git gc --prune=now` removed it.
- gh 2.103.3 documents `gh issue comment --attach` only for "an image or video file".
- GitHub serves a source archive of any branch or commit, so a kept branch opens with no clone (https://docs.github.com/en/repositories/working-with-files/using-files/downloading-source-code-archives).
- Prior art: Gerrit keeps a static ref under `refs/changes/` for each patch set, so reviewed work stays reachable after its review (https://gerrit-review.googlesource.com/Documentation/access-control.html).

## Decision

The maintainer decided on 2026-11-29 (option A of the report):

1. **A pushed prototype branch stays on `origin`** after `land`, `worktree --remove`, and the Discard press. Each of the three removes only the local prototype branch and any leftover prototype checkout. The removal of the lane worktree and the lane branch does not change.
2. **The maintainer deletes a kept remote prototype branch by hand** when it is no longer needed. No command deletes it.
3. **The HTTP 403 warning for a prototype branch goes**, with its text. The 403 rule of ADR-0137 stays for the lane branch.
4. **The logic path pushes its demo.** It commits the HTML file of the demo on `prototype/<n>-<slug>`, pushes the branch, and its record names that branch and commit, as the UI path does. A direct run with no issue keeps its local branch `prototype/<slug>` and its removal commands.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 2 Autonomous steps: `land` gets no new remote write after the change is on the trunk, so no new failure or hold can come, and the 403 warning for a prototype branch goes.
- Serves: 1 Intent to release: the record of a look decision keeps the code that the decision chose, so a later change can read its source.
- Hard limits and non-goals: none touched. `land` stays the one landing path, and the suite still runs on the tip before the push.

## Alternatives considered

- **B. Archive a tag, then delete the branch.** The work stays reachable by the tag. Rejected: it adds a remote write after the change is on the trunk, which can fail or be refused, and the record names a branch that is then gone.
- **C. Attach a ZIP of the code and the HTML file to the issue.** Rejected: gh 2.103.3 documents `--attach` only for an image or a video, so the upload is not verified, and the code would leave Git.

## Consequences

- The variant code and the logic demo of a landed issue stay on `origin`, and the record of the look decision stays correct.
- Prototype branches accumulate on `origin` until the maintainer deletes them.
- A commit of the lane that only a kept prototype branch contains still counts as not pushed for `worktree --remove` and the Discard press.
- No Codex work was done and no Codex check ran (ADR-0146).

## Reconsider when

- The number of kept prototype branches on `origin` becomes a cost.
- The code host gives a durable ref for reviewed work that needs no branch.
