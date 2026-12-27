# The landing

`celetis --agent <host> land` puts the change on the lane base by `landing` in `.celetis.yaml`
(ADR-0008 of the plugin `celetis`). The lane base is the branch that the lane starts from and follows.
It is the trunk, or the branch that the issue or its epic names. The form `land <n> '<subject>'` is the one landing path of an agent for an issue. The form `land --branch <branch> [--remove]` lands a long-lived branch. An agent runs it only when the maintainer names that branch. No step runs it. The skill that cites
this module names the step that it starts from. It also names its fix rule for a refusal that the
change caused (step 4).

## Contents

- **Re-entry after a refusal:** a built change with a `## Landing refused` comment.
- **Step 1: the build check:** a built change, or a hotfix.
- **Step 2: the human precondition:** an act that only a human can do before the landing.
- **Step 3: the landing:** the curation of the lesson queue, the run of `land`, and each exit
  status.
- **A back-merge that stops:** a stop line of a marked branch, in `<plugin>/references/procedures/landing/back-merge.md`.
- **Step 4: a refusal that the change caused:** the fix, then a new landing.
- **Step 5: the refusal limit, or a cause outside the change:** `## Landing refused`, and the stop.
- **The part of each host:** the return to the main checkout and the run of `land` on each host,
  in `<plugin>/references/procedures/landing/<host>.md`: `claude.md`, `codex.md`, and
  `opencode.md`.

## Re-entry after a refusal

When a skill finds on re-entry that an earlier run built the change, read the latest
`## Landing refused` comment of the issue:

- When the change made the cause that the comment names, fix it as step 4 says.
- When the cause is outside the change and the lane base now holds its fix, the worktree entry brought
  that fix into the branch. Run the verify gate of the project, so that the checks run on a new
  head.

The repair or a change of the lane base can affect evidence, and runtime checks can be deferred. For both, read
`<plugin>/references/procedures/runtime-verification.md`. Apply "Evidence lifetime", "Reports
and deferred checks", and "Usage-limit exception" before going to step 2.

## Step 1: the build check

Run `celetis --agent <host> issue <n> state`. Go on to step 2 with `build: built`, or with
`build: none` in a hotfix, whose micro-plan has no `## Plan` comment. A `## Built` or a
`## Before landing` comment after the latest `## Plan` comment records a built change. This step
posts no build mark. With each other `build:` line, the change is not built: show the user the
output, and stop. In a step session, hand the stop to the issue by
`<plugin>/references/procedures/stop/step-session.md`.

## Step 2: the human precondition

An act of "During the build" in `### Your steps` of the plan is done when a `## Human steps done`
comment after the latest `## Plan` comment reports it. A consent of "Answers before the build" is
no human act of the landing: use the recorded answer.

Before creating a new runtime hold, apply `<plugin>/references/procedures/runtime-verification.md`,
"Usage-limit exception". It preserves existing human holds and all other prerequisites.

Before the file below is written, sort each act by `<plugin>/references/procedures/stop/check.md`: do the agent work, and ask each answer in words in the session. With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md` replaces this question. The file names only
acts outside the session. In `verify`, post the new decisions by
`<plugin>/references/procedures/stop/decide.md`, "The comment", before you run `before-landing`.

The change can need an act that only a human can do before it reaches the lane base. Write a file for
that act when no such report holds it and one of these is true:

- The issue has no `## Before landing` comment for this build.
- The act is an act of "During the build", and no such comment names it.

The file has no heading. It names each such act, with the report form of each act of "During the build".
As the last act of the turn, run `celetis --agent <host> issue <n> before-landing <file>`, and stop. Put
`--during-the-build` after the file when it names an act of "During the build". The command
posts the file with `## Before landing` as its first line. The maintainer supplies the
required contribution. Assistance can record verified completion
and clear the hold by `<plugin>/references/procedures/assisted-completion.md`; lane sessions keep this
precondition and its evidence requirements.

Before landing on re-entry, read the `open:` lines of `celetis --agent <host> issue <n> state`:
the engine reads the completion evidence of each `## Before landing` comment of this build from
the issue timeline (`<plugin>/docs/issue-tracker.md`, "Completing a human precondition"). An
absent label is not completion evidence. The engine reads that a `## Human steps done` comment
exists, not which acts it reports. So with an `open:` line, or with a `## Before landing` comment
of this build that names an act of "During the build" that no later `## Human steps done` comment
reports, keep the change built, run `celetis --agent <host> issue <n> ready-for-human` as the
last act of the turn, using the existing comment as the reason, and stop. That act needs no new
approval. For deferred runtime checks or evidence affected by changes since the previous run, apply
`<plugin>/references/procedures/runtime-verification.md`, "Reports and deferred checks", "Evidence
lifetime", and "Usage-limit exception", before continuing. With that procedure satisfied,
`open: none`, and a report of each such act, continue to step 3.

## Step 3: the landing

While the change is not on the lane base, each run of this step starts in the lane checkout. The return to the main checkout comes later. Each such run also starts with the curation of the lesson queue by `<plugin>/references/procedures/lesson-curation/lesson-curation.md`, "Curation at a landing". In `verify`, while the change is not on the lane base, post the new decisions by `<plugin>/references/procedures/stop/decide.md`, "The comment". Post them in the lane checkout. A run after a refusal
curates again. An empty queue starts no child, and a curation failure goes into the report: the
step goes on to `land`. A run of `land <n> '<subject>'` again curates nothing when the change is on the lane base.
This is so after exit 7, and after a landing that stopped once a `land:` line said that the change is there.
It is also so for the retry after a 128+n or after `so the change can be on it` (the 128+n bullet below says why).

The full suite runs once, on the tree that lands, so the session runs no full suite before
`land`: with the landing `merge`, `land` runs the `suite` file of `.celetis.yaml` in the lane, at
the tip that it lands; with the landing `pr`, the CI of the lane PR runs it.

When a master daemon of the repository runs, it runs the landing, with the environment of the shell
that started it, except `PORT`, which only its board reads, and `land` prints its output and exits
with its status. With a daemon of another engine revision, `land <n> '<subject>'` exits 3 with a
line that names the restart of the daemon (exit 3 below). With no daemon, `land` runs the landing in its own process,
with the environment of its own shell, and the same lines and exit classes.

When a daemon runs, it runs one landing at a time for the repository, in the order of the requests. A landing
that waits behind another prints `land: #<n> waits for the landing of #<m> in the daemon PID
<pid>` first and nothing more until its turn. That is no stall: wait for its exit. At its turn it
starts from the state that the earlier landing left, so `land <n> '<subject>'` can end with exit
4 (`repair`) at its start, as step 4 says.

Return to the main checkout, keeping the lane, and check that the session is in the main checkout
(`<plugin>/references/procedures/landing/<host>.md`). Run `celetis --agent <host> land <n> '<subject>'`
there, as `<plugin>/references/procedures/landing/<host>.md` says, and go on when it ends: the checks and one re-run of a
failed check can take 30 minutes.
Wait for its real exit; a yield or a timeout is not completion. Never start a second landing of
the same issue while one runs or waits. The subject, `<type>(<area>): <what>`, is the squash subject of the change, without
the issue key: the script adds ` (#<n>)`. When the lane branch holds one commit, pass the
subject of that commit: the squash commit can take the subject of that commit in place of the
argument.

The exit status of `land <n> '<subject>'` gives the result (`<plugin>/docs/workflow.md`, "A landing", gives each class). A stop line that starts with `land: the change of #<n> is on` goes to `<plugin>/references/procedures/landing/back-merge.md`. The exits below hold for the landing on the trunk.

- **Exit 0** ends the step: the change is on the lane base, and the local worktree and branch are gone.
  The remote branch is gone unless a line names `origin/<branch>`.
  **An act of the maintainer** is each `land:` line except these:
  - `land: #<n> is on <lane base>`
  - `land: <branch> and its worktree are gone`
  - `land: the worktree of <branch> is gone; origin/<branch> has no own work at <commit> and can be deleted at any time`

  An example is
  `land: the main checkout did not move to origin/<trunk>; run git pull on <trunk> there`. It is no
  stop. Quote each such line verbatim in the last message of the step. Run no command for it, post no
  comment, and add no label for it. **A check by hand** (an item of "After the landing" in
  `### Your steps` of the plan) is no stop either: quote that list verbatim in the last message of
  the step, after the quoted `land:` lines, run no command for it, and post no comment and add no
  label for it.
- **Exit 2** (`usage`) is **an error that the session caused** (the usage line, a run from inside the
  lane worktree, a lane worktree that is dirty). It is no refusal, and step 5 does not count it:
  correct it, and run the script again. A second exit 2 with the same line is a cause outside the
  change (step 5).
- **Exit 3** (`prerequisite`): `land <n> '<subject>'` finds that the state does not permit the
  landing, and the line starts with `land: prerequisite:`.
  - `the lock land-<n> has the owner PID …`: another landing of the issue still runs. Wait until
    it ends, then run the script again. It is no refusal, and step 5 does not count it.
  - `the daemon runs the engine at …` and `this engine at … is not the installed engine …`: a version skew
    of the daemon. The line names the act that ends it. Show the user the line, and stop. In a step session, hand it to the issue with a `## Stopped`
    comment by `<plugin>/references/procedures/stop/step-session.md`.
  - `the move of <branch> to its base stopped`: run `celetis --agent <host> worktree <n>`, then run the script
    again. It is no refusal, and step 5 does not count it.
  - Another line about the base of the issue. The name changed after the lane started, the base is not on
    `origin`, or the labels give no clear name. The maintainer selects the base. Show the user the line,
    and stop. In a step session, hand it to the issue with a `## Stopped` comment by
    `<plugin>/references/procedures/stop/step-session.md`. Change no label, branch, or record to get past it.
  - `#<n> is not ready to land`: the issue is not ready to land, and the line quotes the line of
    the resolver. Run `celetis --agent <host> issue <n> state`. Each `line:` is a stop: show the
    user the output, and stop. In a step session, hand it to the issue with a `## Stopped` comment by `<plugin>/references/procedures/stop/step-session.md`. A `## Landing refused` comment is not possible here, because that comment of step 5 needs a landing step on that line.
- **Exit 4** (`repair`) is a refusal that the change caused: step 4.
- **Exit 5** (`checks`) is a red check or a failed suite. Decide whether the diff caused it: step 4
  when it did, else step 5.
- **Exit 6** (`blocked`) and **Exit 1** are causes outside the change: step 5. Three lines of status 6
  first get one retry. The retry is no refusal of the change, and
  step 5 does not count it:
  - `incomplete transaction`: a lesson write stopped. Run
    `celetis --agent <host> lesson-store recover` once, then run the script again. A nonzero exit
    of `recover` is a cause outside the change (step 5).
  - `busy: timed out waiting for the lesson lock`: a lesson write still runs. Run the script again
    once.
  - `so the change can be on it`: the push gave no answer, and `land` could not read the lane base.
    Run the script again once, and curate nothing.

  A second 6 with the same line is a cause outside the change (step 5).
- **Exit 7** (`cleanup`) is **a stop after the landing** (a `land:` line that says
  `run celetis --agent <host> land again`). It is no refusal, and step 5 does not count it. The
  change is on the lane base, so do what the line says and run the script again. A second exit 7 with the
  same line is a cause outside the change (step 5).
- **Exit 9** (`held`) ends the step. The change is held and nothing landed. Report that, write no
  `## Landing refused` comment, and stop. The maintainer lands or discards it on the board.
- **Exit 128+n** is **a signal that stopped `land`**, for example the time limit of a background
  `land`, or a stop of the daemon (143). The change can be on the lane base or not: a signal to the
  client after the push prints no cleanup line to the client. It is no refusal, and step 5 does
  not count it: run the script again once, and curate nothing on that run (the first run already
  curated the queue, and a lesson commit of the lane after the push would land again). A second
  exit 128+n is a cause outside the change (step 5).

## Step 4: a refusal that the change caused

This step applies to status 4 of `land <n> '<subject>'`, or to a status 5 that the diff caused, before the change is on the lane base:

- A check or the suite fails on the diff.
- The lane conflicts with the lane base, or does not contain its head.
- The head of the lane base or the lane tip changed during the landing.
- The lane has no net change against the lane base.

Enter the issue's worktree again (`<plugin>/references/procedures/worktree/worktree.md`, "The entry"). Fix the
cause by the fix rule of the skill that runs the landing and commit. Before going to step 3,
renew affected runtime confirmation and scenarios per
`<plugin>/references/procedures/runtime-verification.md`, "Evidence lifetime", then apply its
"Usage-limit exception" before a new runtime hold or continuation. Debug a red
check or a failed suite with `superpowers:systematic-debugging`, and start from the test that
failed in CI or in the suite. For a stale branch or a moved lane base, the worktree entry brought the
lane base in. Run the verify gate of the project and renew affected runtime evidence as above, then
go to step 3. On exit 4 of `worktree <n>`, the merge is the fix. Resolve it by the fix rule of the skill and `<plugin>/references/procedures/worktree/worktree.md`, "A conflict with the lane base". Then go on as for a moved lane base. When `worktree <n>` refuses with another status, show the user its message and stop.

A refusal whose line names the lessons of the lane (`the lessons of <branch> do not validate`) is
fixed by `<plugin>/references/procedures/lesson-curation/lesson-curation.md`, "Lesson conflicts"; a fix task brief
carries that path.

On `has no net change against`, when the issue still needs a change, build and commit it in the lane, then
go on as for each other fix. Else the lane has nothing to land: go to step 5. Do not discard the issue:
Discard is an act of the maintainer.

## Step 5: the refusal limit, or a cause outside the change

This step applies at the refusal limit of one session, for a lane that has nothing to land, and for a cause
outside the change. These results of `land <n> '<subject>'` come here before the limit:

- Status 1.
- Status 4 with `has no net change against`, when the issue needs no change (step 4).
- Status 6, when step 3 does not retry it.
- Status 5, when the diff did not cause it.
- A second exit 2, 3, 6, or 7 with the same line.
- A second exit 128+n, or a failed `recover`.

Examples of a cause outside the change:

- A check that fails on an advisory for a dependency that the change did not touch.
- No check that ran, or checks that did not finish.
- A tracker or a code host that does not answer.
- A main checkout on the lane base that is dirty or has commits that this branch on `origin` does not have.

In `verify`, the refusal limit comes from `<plugin>/references/procedures/stop/decide.md`, "The repair limits".
In `chore`, the limit is the third refusal.

Before the stop, apply `<plugin>/references/procedures/stop/check.md`. At the refusal
limit, a pick between repair options that lets this session go on is a live question. Give the
options and the `land:` lines. The count of refusals stays. Post the `## Landing refused`
comment only for a stop of class 3; the comment is the verbatim output. In `verify`, first post the
new decisions by `<plugin>/references/procedures/stop/decide.md`, "The comment".

With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md` replaces
this question. The act `landing-refused` below is then the hold, in place of the act `stopped` of that file.
The comment `## Landing refused` is verbatim output, so first post one plain comment with the act that clears the hold.

Write the output of the script to a file in a temporary directory outside the checkout, run
`celetis --agent <host> issue <n> landing-refused <file>`, which posts it with `## Landing refused`
as its first line, show the user the output, and stop. Do not pass the output as a quoted
argument: a message of `gh` can hold a backtick, and the shell runs it inside double quotes.
