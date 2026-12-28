# The lane worktree

Each step that works on the branch of an issue runs the entry first (`bug`, `chore`, `feature`,
`hotfix`, `quick`, `specify`, `plan`, `implement`, `verify`).

## Contents

- The entry
- The lane base
- A conflict with the lane base
- The decisions of both sides
- A lane that diverged from origin
- Before a landing or a removal
- The removal

## The entry

Run `celetis --agent <host> worktree <n>`, and wait for it to exit: a new worktree runs the
worktree setup of the project. The script re-enters the lane branch of the issue and
brings it up to the lane base. With no local branch and no open PR, the script looks on `origin` for a lane
branch that another session pushed. It continues that branch, and prints
`worktree: #<n>: <branch> continues from origin at <commit>` on stderr. When `origin` has no such work, the
script creates a branch from the lane and the title. A local branch that is behind its branch on `origin`
moves forward first, and a line on stderr names the commit. The entry can print `the change is on <trunk> in <commit>; only the back-merge of the marked branches is left`. That line is no stop. Run no task, no Verify scenario, no gate, and no plan read. Go directly to step 3 of `<plugin>/references/procedures/landing/landing.md`. Exit 4 is a conflict
with the lane base: follow "A conflict with the lane base" below. On exit 3 with a last line that ends with a `git merge` command, follow
"A lane that diverged from origin" below. When it refuses in another way, show the user its message and stop
(`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge", gives each refusal).

In a recovery session (the step header has `- recovery: yes`), the script can keep the dirty lane
that the daemon bound for the recovery. It then prints `worktree: #<n>: the quota recovery keeps
the dirty lane; ...`, does not bring the branch up to the lane base, and prints the path. Inspect the
existing changes and the issue before an edit. A later entry with a clean lane brings it up to the
lane base.

Bind the exact path that `worktree <n>` prints, also on exit 4, to every later command, file operation,
instruction read, and child task: every later step runs there, and the main checkout never changes
branch. For a project in a subfolder, that path is the project root in the lane. Reuse the binding when the session is already in that worktree, as it is after a
same-session handoff. Read the applicable `AGENTS.md` files of that checkout before editing. Keep
the script's branch and worktree: only `celetis --agent <host> land` and the removal below remove
a lane worktree, so a session-end offer to remove it gets no. Each commit on the lane branch
references `#<n>` in its message.

## The lane base

The lane base is the branch that the lane starts from and follows. The entry prints
`worktree: #<n>: the base is <branch>` on stderr when the lane base is not the default branch. With no
such line, the lane base is the default branch. To read it later, run
`git config --get branch.<lane branch>.celetis-base` in the lane. Exit 1 of that command means that no
base is recorded: the lane base is the default branch.

The name comes from the label `base:<branch>` of the issue, else of its epic
(`<plugin>/docs/issue-tracker.md`, "Labels"). The entry moves a lane with no work of its own to a
new name. `worktree <n>` exits 3 in these cases:

- The name changed, and the lane has work of its own.
- The named branch is not on `origin`.
- The labels give no clear name.

Merge, move, or delete nothing to get past that exit. "A lane that diverged from origin" gives the one exception.

## A conflict with the lane base

On exit 4 of `worktree <n>`, the merge of the lane base into the lane branch stopped on a conflict. The script aborted
the merge: the branch is at its tip, the tree is clean, and no merge is in progress. Its last line
names the lane base, the branch, and the checkout. The session resolves the conflict itself: it is
integration work, not a task of the plan, and no stop. A skill can name another fix rule for a
conflict after its final review. In order:

1. Enter the printed checkout (`<plugin>/references/procedures/worktree/<host>.md`).
2. Read the other side: the commits of the lane base after the merge base (`git log HEAD..origin/<lane base>`).
   Read each issue that their subjects name with `celetis --agent <host> issue <m> view`. Exit 3 of
   `issue <m> view` means a pull request, which needs no read. On its exit 6, report the
   `issue: blocked:` line and stop.
3. Merge `origin/<lane base>` with the subject `Merge origin/<lane base> into <branch> (#<n>)`. Resolve
   each conflict, and keep the behavior of both sides. Resolve a conflict on a path of
   `.celetis/lessons/` by `<plugin>/references/procedures/lesson-curation/lesson-curation.md`, "Lesson conflicts".
4. Apply "The decisions of both sides" below. Then commit the merge.
5. Run `celetis --agent <host> worktree <n>` again: it completes the entry and the worktree setup.
   Another exit 4 starts again at step 2.
6. Run the verify gate of the project, and renew the affected runtime evidence
   (`<plugin>/references/procedures/runtime-verification.md`, "Evidence lifetime").

When the two sides change one behavior in mutually exclusive ways, check the spec, the plan, and the other issue. If none of them settles the choice, apply `<plugin>/references/procedures/stop/decide.md`, "The rule", in `implement` or `verify`. In each other step, ask a live question with the two behaviors (`<plugin>/references/procedures/stop/check.md`, class 2). With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md` replaces this question.

## The decisions of both sides

A merge can leave a sentence of one side false with no conflict, because a decision of the other side changed
its fact. Do these acts in order while the merge is in progress. The other side is `MERGE_HEAD`.

`gate` reads the report after the commit, when `MERGE_HEAD` is gone. After a refusal that names decision items, do
not run act 1. The list is then the items that the refusal names. The merge base is the commit before `..HEAD` in
the refusal. The other side is the second parent of each merge commit of the task. Do acts 2 to 4 for this list,
and then commit each correction.

1. **The list.** Stage the resolution. Then run this command at the project root:

   ```sh
   git diff --name-only --no-renames $(git merge-base HEAD MERGE_HEAD) -- docs/adr/
   ```

   It names the changed records of both sides. Read each `.md` file directly in `docs/adr/` that it names and
   that still exists. Leave out `README.md` and `template.md`. An item is a top-level list item with its nested
   lines, or a top-level paragraph, in a section `Decision` or `Decision Outcome`. Its number is its position
   among all items of these sections in the record, from 1. Paragraphs count too. List each item whose text no
   changed record had at the merge base. With no such item, go on to the commit.
2. **An item of the other side.** Search the merged tree for its subject word in each form: a value, a list
   item, a recipe. Historical records are records of past work, such as lessons, changelogs, and replaced
   decisions. Leave them out of the search. Correct each sentence that the item makes false.
3. **An item of the lane.** Search the records and the text that the merge brings in, also the decision of a new
   record. Correct each sentence that the item makes false. When a correction changes the text of a decision item,
   add that item to the list.
4. **The lines.** Only the implementer of a `land-<k>` task does this act. Each other session goes on to the
   commit. Write one line for each item to the report that the brief names, in one of these forms:

   ```text
   Decision <record> <i>: searched <words>; <result>
   Decision <record> <i>: no search, because <reason>
   ```

   `<record>` is the file name in the merged tree without `.md`, and `<i>` is the number of the item. The second
   form is for an item that no sentence of the other side can contradict, for example an introduction to the list.
   One line for a group of items is not valid. Keep the lines in the report in each repair, because each later
   `gate` reads them again.

## A lane that diverged from origin

On each machine, `worktree <n>` also exits 3 when the lane and its branch on `origin` each have commits that the
other lacks. Its last line names both commits and ends with a `git merge` command. The script changed nothing.
A branch with no own work, or a rewritten tip that the reflog proves as an own push, gives no stop. After the exit 3, in order:

1. When the lane has no worktree, make one with `git worktree add <path> <branch>`. Then run the printed command in the lane worktree that the line names.
2. On a conflict, follow steps 2 to 4 of "A conflict with the lane base". The other side is the printed commit, not `origin/<lane base>`. The printed command is the merge that step 3 of that section names.
3. Run `celetis --agent <host> worktree <n>` again.

Delete no branch, and force no push: each side can hold the only copy of its work.

## Before a landing or a removal

Return to the main checkout, keeping the lane. Check that the session is in the project root of the main
checkout before `land` or `worktree --remove`.

## The removal

When the issue ends with no landing by the script (`specify` closes it as `wontfix`, or makes it
an epic), run `celetis --agent <host> worktree --remove <n>`. Run it from the project root of the main checkout. It deletes the
worktree, the lane branch, and the issue's local `prototype/<n>-*` branches. Their pushed copies
stay on `origin` until a landing after the close of the issue archives them (`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge"). The script refuses → show
the user its message and keep the worktree.
