---
name: quick
description: The lane for one small change that you want on the lane base now, checked and landed in one session. Only you can start it
argument-hint: "<#issue key or text>"
disable-model-invocation: true
---

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

# /celetis:quick — one small change, landed now

One problem, one session: show the problem, change the code, check it, and land it. No reviewer reads the change.
Only a person starts this lane.

## The Iron Law

Apply `<plugin>/references/procedures/lane-start.md`, "The Iron Law".

```
NO LANDING WITHOUT A CHECK THAT FAILED FIRST.
```

The check that failed on the old code shows that the change fixes the problem. The lane has no waiver of it.

## Flow

**Before step 1.** Check the wiring per `<plugin>/references/procedures/lane-start.md`, "Before step 1".

At each step, "Bigger than expected" below applies. Post each comment of this lane with
`celetis --agent <host> issue <n> comment <file>`. The first line of the file is the exact plain line that the step gives, never a heading.

1. **One problem.** In this order:
   - For a given `#<n>`, run `celetis --agent <host> issue <n> view` and `celetis --agent <host> issue <n> state`.
     Then apply "The work of another lane" below, and the first three rows of "Resume".
     For an issue with the label `lesson-check`, then apply
     `<plugin>/references/procedures/lesson-curation/lesson-curation.md`, "The lines of the issue".
   - Read the request. It can hold several problems, or leave a product decision open. Then name them, make no issue, change no label, and stop.
     In a step session, hand that stop to the issue by `<plugin>/references/procedures/stop/step-session.md`.
   - With one problem, start the issue per `<plugin>/references/procedures/lane-start.md`, "Start the issue", with
     `quick` as `<lane>`. A given `#<n>` is routed too. When the person picks an existing issue there, do the first act of this step for it first.
     When the route refuses, show its line and stop.
   - When a sign of "Bigger than expected" is already true, ask after this start. The question is a comment on the issue.
     Do not ask here when the issue already has a `Quick question` comment: "Resume" decides that.
2. **Worktree.** Enter the issue's worktree per `<plugin>/references/procedures/worktree/worktree.md`. For the back-merge line of the entry, do the act of "The entry" in that module.
   On a re-entry, apply "Resume" below.
3. **Show the problem.** In this order:
   - Read the project context per `<plugin>/references/procedures/project-context.md`, and the code that the change touches.
     Settle a fact about a library or a platform per `<plugin>/references/procedures/docs-lookup.md`.
   - Write the smallest check that shows the problem, and run it on the old code. Where the project keeps tests of that kind, the check is a test that stays.
     Else it is a command or a runtime scenario that the session runs before and after the change.
     For a test, apply `<plugin>/references/principles/test-behavior-not-implementation.md`.
   - Also run the nearest case that works today.
   - **The check fails:** post one comment with the first line `Quick check`. It gives the check, its failing result, and the nearest case with its result.
     Change no product code before this comment. Then go on.
   - **The check passes:** ask ("The question").
4. **Change.** In this order:
   - Make the smallest complete change. For a change of types or signatures, apply `<plugin>/references/principles/type-system-discipline.md`.
   - Search for the callers, for copies of the same fault, and for the documents that describe the behavior.
     Fix a copy of the same fault when it is the same change.
   - Apply `<plugin>/references/procedures/behavior-documentation.md`, "Assessment" and "Change work", to the documents.
5. **Check.** The check of step 3 passes, the nearest case still works, and the verify gate of the project passes. Look at a visible change on the screen.
   A failure counts for "The limit of three failures". Fix it by step 4, and do this step again.
6. **Record and commit.** Commit on the issue's branch with no question first. The subject is `<type>(<area>): <what>`, and `<type>` matches the change (`fix`, `feat`).
   The body is one line that says what changed, and it ends with `#<n>`.
   Then post one comment with the first line `Quick change`. It gives the change, the passing result of the check and of the nearest case, and the places searched.
   With the `Quick check` comment, it is the only record for a later reader, because no reviewer read the change.
   Before step 7, confirm that the issue's branch holds this commit and that `git status --porcelain` in the lane prints nothing.
7. **Land.** Follow `<plugin>/references/procedures/landing/landing.md` from its step 2, with the commit subject of step 6 as the subject of `celetis --agent <host> land <n> '<subject>'`.
   - **A refusal that the change caused** counts for "The limit of three failures". Its fix rule: fix it in this session, do step 5 again, and commit before the next landing.
     Apply `<plugin>/references/procedures/behavior-documentation.md`, "Repairs and re-entry", to each fix.
   - **A cause outside the change** stops the landing by step 5 of that module, with its `## Landing refused` comment. The change waits on its branch.
     Tell the person that the next `/celetis:quick #<n>` goes on. In a step session, the stop also sets `ready-for-human`. The person clears that hold first, on the board or with `/celetis:assist #<n>`.

Invoking this lane authorizes the commit and the landing.

When the session ends during the landing, a landing in the daemon goes on. With no daemon, `land` ends with the session.
The next `/celetis:quick #<n>` goes on from the branch, or reports the change that landed.

## The work of another lane

This check comes before the route. It reads the `lane:` line of `celetis --agent <host> issue <n> state`.

- **`none` or `quick`:** go on.
- **Another lane:** the issue has work when one of these is true:
  - The `plan:` line of that command is not `none`.
  - A lane branch has its own commits above its base. Run `git fetch origin`, then find the branches with
    `git for-each-ref --format='%(refname:short)' 'refs/heads/*/<n>-*' 'refs/remotes/origin/*/<n>-*'`. A `prototype/` branch is no lane branch.
    For each other one, run `git log --oneline origin/<lane base>..<branch>` (`<plugin>/references/procedures/worktree/worktree.md`, "The lane base").

With work, name that work and the command of its lane from the `line:` line. Change nothing, and stop. With no work, go on: the route moves the issue to this lane.

## Bigger than expected

At each step, ask ("The question") when one of these is true:

- The change needs a product decision or a look decision that the request does not answer.
- The change changes a public interface, a file format, or stored data, or it adds a dependency.
- The change touches a security boundary: a login, a permission, a secret, or input from outside.
- The cause is in another part of the product than the request says, or the change spreads to a second part with its own behavior.
- No check in the session can show the problem.
- A rule of the project needs the recorded yes of the maintainer.

After "continue", the same sign asks again only for a new part of the change, or when a new check still shows no problem.

## The limit of three failures

A failure of step 5 and a refusal of the landing that the change caused count together. At the third, ask ("The question").
This session holds the count: a new session starts at 0. After "continue", the count starts again.

## The question

1. Post a comment with the first line `Quick question`, and the text of the question. Do this each time, also for the same question again.
2. Ask in the session, and wait for the answer (`<plugin>/references/procedures/stop/check.md`, class 2).
   Say what the session found, in one or two sentences. Then give the two answers below.
3. After the answer, post it as a comment with the first line of that answer.

**Continue in `quick`** (`Quick answer: continue`). Go back to step 3 when no check showed the problem yet, else to step 4.
"Continue" never skips the check, the verify gate, or the full suite.
With no check that shows the problem, it is one more try with a different check. When that check also shows no problem, ask again.
Then say what the session needs from the person: a way to see the problem, or the move.

**Move to another lane** (`Quick answer: move to <lane>`). In the question, recommend `bug` or `feature`.
`chore` is no target: its re-entry lands a committed branch, and the open work changes behavior. In this order:

1. Commit the open work on the branch.
2. Post the answer.
3. Run `celetis --agent <host> issue <n> route <lane>`. It moves the line of the issue (`<plugin>/references/procedures/stop/act-that-moves-the-line.md`).
   When it refuses, show its line and stop.
4. Tell the person the first command of that lane, `/celetis:<lane> #<n>`. Start no step of it.

## Resume

`/celetis:quick #<n>` reads the state of the issue. The first match of this table decides.
Step 1 applies the first three rows before the route. Step 2 applies the others in the worktree.

| State | Act |
|---|---|
| The issue is closed | Report that the change landed, and stop. For another reason in the `line:` line, report that reason |
| A landing of the issue still runs: `celetis --agent <host> next-step <n>` prints `stop the landing of #<n> runs` | Wait for it, as `<plugin>/references/procedures/landing/landing.md`, "Step 3: the landing", says. Then read the state again |
| The `line:` line gives a hold, for example `ready-for-human` | Say what the hold names and that the person clears it first, and stop |
| The last `Quick question` comment has no `Quick answer` comment after it | Ask the same question again |
| The last `Quick answer` comment is `Quick answer: move to <lane>`. Read after the route of step 1, the `history` of `celetis --agent <host> issue <n> view` shows no new `quick-lane` label after that answer | Complete that move from its act 3 ("The question"), and stop. Ask nothing again |
| The issue has no `Quick check` comment. Or the branch has no commit of its own for the change, and the last `Quick change` comment is newer than the last `Quick check` comment | Go to step 3. The tree holds no product change yet. An older `Quick check` comment belongs to an earlier change |
| The issue has a `Quick check` comment, and the tree is dirty or the branch has no commit of the change | Go to step 4, on the open work |
| The issue has a `Quick check` comment, the branch has a commit of the change, and the tree is clean | Do step 5. When no `Quick change` comment is newer than the last `Quick check` comment, post one as step 6 says. Then do step 7. With `refusal: current` in the state, first handle the latest `## Landing refused` comment. Use `<plugin>/references/procedures/landing/landing.md`, "Re-entry after a refusal", and the fix rule of step 7 |

The worktree entry can refuse a lane with open work, because the lane base moved. Then commit the open work, and run the entry again. That commit is open work for this table.
