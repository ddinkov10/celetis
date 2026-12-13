# The upgrade from v3.x to v4.0.0

This is the guide from v3.x to v4.0.0. Each break has one entry: what breaks, why, and what to do. From
v4.0.0 on, [the compatibility promise](compatibility.md) says what an update inside the major keeps
working.

## The working files move to `.celetis/scratch/`

**What breaks.** Celetis now keeps its working files in `.celetis/scratch/`. It does not read `docs/superpowers/` or `.superpowers/`. Before the setup run, git does not ignore `.celetis/scratch/`, so the new files make the checkout dirty. A dirty main checkout stops each issue. A dirty lane stops its own issue. In a project that v3.x wired, `setup status` exits 0 and prints this line:

```text
setup: suggestion: .gitignore: no line .celetis/scratch/; setup adds it
```

A build in progress stops at its next plan task when its plan is only at the old path:

```text
dispatch: refused: the checkout has no plan .celetis/scratch/plans/<n>.md
```

**Why.** Celetis writes its working files under its own name, also when Superpowers runs underneath ([#507](https://github.com/ddinkov10/celetis/issues/507)).

**What to do.** Follow [Move the old working files](setup.md#move-the-old-working-files) in `setup.md` while no step runs in the checkout.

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
has Superpowers 7.0.0, 7.0.1, or 7.0.2:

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
