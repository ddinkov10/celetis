# The upgrade from v3.x to v4.0.0

This is the guide from v3.x to v4.0.0. Each break has one entry: what breaks, why, and what to do. From
v4.0.0 on, [the compatibility promise](compatibility.md) says what an update inside the major keeps
working.

## The working files move to `.celetis/scratch/`

**What breaks.** Celetis now keeps its working files in `.celetis/scratch/`. It does not read `docs/superpowers/` or `.superpowers/`. Before the setup run, git does not ignore `.celetis/scratch/`, so the new files make the checkout dirty. A dirty main checkout stops each issue. A dirty lane stops its own issue. The command `/celetis:setup` stops with exit 3 while the main checkout holds old files that only the old ignore lines hide. It lists the files and changes nothing. The release v4.0.0 has no such stop. There, the old files make the checkout dirty after the setup run. In a project that v3.x wired, `setup status` exits 0 and prints this line:

```text
setup: suggestion: .gitignore: no line .celetis/scratch/; setup adds it
```

A build in progress stops at its next plan task when its plan is only at the old path:

```text
dispatch: refused: the checkout has no plan .celetis/scratch/plans/<n>.md
```

**Why.** Celetis writes its working files under its own name, also when Superpowers runs underneath ([#507](https://github.com/ddinkov10/celetis/issues/507)).

**What to do.** Follow [Move the old working files](setup.md#move-the-old-working-files) in `setup.md` while no step runs in the checkout.

## A build in progress

**What breaks.** This applies to a feature or a bug whose build started with v3.x and is not complete. After the
[move of the old working files](setup.md#move-the-old-working-files), the next `/celetis:implement` session deletes
the folder `.celetis/scratch/build/<n>/`. This folder holds the ledger `progress.md`. The session then has no
record of the completed tasks, the rulings, and the deferred findings. The commits of the lane stay.

**Why.** The session now keeps a copy of the plan of the issue in `.celetis/scratch/plans/<n>.issue.md`. When
the issue has another plan than this copy, the session deletes the build folder. The skills of v3.x wrote no copy.

**What to do.** Do this after the move and before the next session of the issue.

1. In the lane worktree, run this command at the root. `<host>` is `claude`, `codex`, or `opencode`. On Windows,
   use Git Bash.

   ```sh
   celetis --agent <host> issue <n> view --latest '## Plan' > .celetis/scratch/plans/<n>.issue.md
   ```

2. When the command fails, run it again before you go on. With an empty file, the session also deletes the folder.
3. Start the step again in a fresh session.

## An open session with the skills of v3.x

**What breaks.** A session that is open during the update keeps the skills of v3.x. Their forms of
`dispatch` exit 2 for a plan task, and `dispatch gate` exits 2 for each other task too:

```text
dispatch: usage: a plan task takes its digits and --bias from its CAP line
dispatch: usage: gate needs its command after --
dispatch: usage: review of a plan task needs --sdd DIR and --plugin DIR
```

The first line is from `dispatch next`, the second from `dispatch gate`, and the third from
`dispatch review`. After each line, the engine prints
`celetis: when a skill or a document gave this command, run celetis update`. That hint does not help
when the update is already done.

**Why.** The engine now does the fixed steps of a plan task, so these forms take other arguments
([ADR-0198](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0198-the-engine-writes-the-prompts-of-a-plan-task.md)).
The engine no longer serves contract 23, the contract of the v3.0.0 skills.

**What to do.** After the update, end the open session. Start the same step again in a fresh session.

## Superpowers before 7.1.0

**What breaks.** The build of a plan with the line `Execution: subagent` stops at a task when the host
has Superpowers 6.4.1, 7.0.0, 7.0.1, or 7.0.2:

```text
dispatch: refused: .celetis/scratch/plans/<n>.md: the brief has no heading of Task 1 after its line of dashes
```

**Why.** The engine now reads the header of the plan from the brief that the Superpowers script
`task-brief` writes. The script of Superpowers 7.1.0 writes that header, and the older scripts do not.

**What to do.** Update Superpowers to 7.1.0 on each host that you use, then start a fresh session.

- On Claude Code, run the two commands below. For an install at the project scope, run the second
  command in the project, with `--scope project`.

  ```sh
  claude plugin marketplace update superpowers-marketplace
  claude plugin update superpowers@superpowers-marketplace
  ```

- On Codex, run these commands:

  ```sh
  codex plugin marketplace upgrade superpowers-marketplace
  codex plugin add superpowers@superpowers-marketplace
  ```

- On OpenCode, follow the next entry.

## The Superpowers pin of OpenCode

**What breaks.** This applies to a project that setup wired for OpenCode with the older pin. The build of a plan
stops, as in "Superpowers before 7.1.0". A lane starts, and `setup status` exits 0 with a suggestion line of this
form:

```text
setup: suggestion: opencode.json: plugins: "<old pin>" differs from <new pin>; setup refreshes the recorded owned item
```

**Why.** Setup pins one commit of Superpowers in `opencode.json`. The pin moved from the tag `v7.0.2` to
the tag `v7.1.0`.

**What to do.** Run `/celetis:setup` in the main checkout, and let it commit and push the change. Then
start the step again in a fresh session.

## A plan with no usable lesson revision

**What breaks.** The build of a plan with the line `Execution: subagent` stops at a task when the plan
has no line `Lessons read at: <revision>`. A plan from v1.x has no such line:

```text
dispatch: refused: .celetis/scratch/plans/<n>.md: the plan has no line "Lessons read at: <revision>". Run "The finding" of task-lessons.md one time, correct the lines in the local plan, and run the act again.
```

The build also stops for each of these values of the line:

- The value is `none`.
- The value is no revision, for example two words.
- The value is a revision that the checkout does not know.

**Why.** The engine now takes the changed lessons of a plan task from the revision in the plan. The
skills of v3.x read all lessons again in these cases.

**What to do.**

1. Start the step again in a fresh session. The session reads the lessons again and corrects the line in
   the local plan.
2. When the new value is `none` again, a file of `.celetis/lessons/` is new, deleted, or different from its
   commit. Commit each such file, or undo its change. Then do step 1 again. For files with CRLF line ends,
   follow [Lesson files with CRLF line ends](#lesson-files-with-crlf-line-ends).

## Lesson files with CRLF line ends

**What breaks.** This applies when Git checks out the files of `.celetis/lessons/` with CRLF line ends.
An example is Windows with `core.autocrlf=true` and no line for these files in `.gitattributes`. The
first line of `celetis --agent <host> lesson-store index 1` then ends with `revision none`. The build
of a plan with the line `Execution: subagent` stops at a task:

```text
dispatch: refused: .celetis/scratch/plans/<n>.md: the plan has the line "Lessons read at: none". Run "The finding" of task-lessons.md one time, correct the lines in the local plan, and run the act again.
```

The act that this line names gives `none` again in such a checkout.

**Why.** The engine now takes the changed lessons of a plan task from the revision in the plan. It gives
a revision only when the bytes of each lesson file are equal to the bytes in the commit.

**What to do.**

1. Add this line to `.gitattributes`, and land it on the trunk:

   ```text
   .celetis/lessons/*.md text eol=lf
   ```

   A new lane worktree then gets the files with LF line ends.
2. For a lane worktree that exists, wait until its branch has that line. Commit each change of a tracked
   lesson file, because the second command below overwrites it. Then run these commands in the worktree:

   ```sh
   git rm -r -q --cached .celetis/lessons
   git checkout HEAD -- .celetis/lessons
   ```

3. Start the step again in a fresh session. The session then does the act that the refusal names.

## `celetis update` stays in the installed major

**What breaks.** In v3.x, `celetis update` moves each part that follows a release to the newest release. The
command of v4.0.0 moves such a part only to a release of its installed major. Without `--to`, it also exits 3 and
changes nothing when these parts have different majors. For example, the update from v3.x skips Codex when its
command is not on `PATH`. The next `celetis update` with that command on `PATH` then prints this line:

```text
update: the parts follow different major versions (claude v4.0.0, codex v3.0.0, engine v4.0.0); run celetis update --to v4.0.0
```

**Why.** A new major can break a part that your project uses, so only `--to` selects it
([#487](https://github.com/ddinkov10/celetis/issues/487)).

**What to do.** For parts with different majors, run the command that the line names. For a later major, first
read its upgrade guide. Then run `celetis update --to v<X.Y.Z>` with the release that you want.
