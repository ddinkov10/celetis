# The decisions of a build

This file applies only in `implement` and `verify`, also for a hotfix and on re-entry. It says which
choices the session makes itself. Each other skill keeps its questions by
`<plugin>/references/procedures/stop/check.md`.

With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md`
applies in each step, in place of "The rule" and "What still asks".

## Contents

- **The rule:** the acts for each choice.
- **What still asks:** the closed list of the choices that stay questions.
- **The record:** the `Decision:` line, and the row of a criterion with a decided deviation.
- **The comment:** the decisions on the issue, with no second post.
- **The reader:** how `verify` uses a recorded decision.
- **The repair limits:** the limit of each repair loop.

## The rule

The rule applies to each choice that the session would otherwise ask the maintainer. A deviation from
the words of the spec or the plan is such a choice, also for a name. The choice can come from an
upstream skill, a Celetis module, a lesson rule, a reviewer, or a child.

1. Name the options, the recommended option, and its reason. The session makes the recommendation,
   not the reviewer or the child. To keep the present state is an option too. The place of an option
   in a list is no reason.
2. Compare the recommended option with each item of "What still asks".
3. When no item holds, write the `Decision:` line of "The record", do the option, and go on. Ask
   nothing, and announce no wait.
4. When an item holds, ask a live question by `<plugin>/references/procedures/stop/check.md`. Name
   the item and the recommended option in the question.

An item holds only with a named fact. For an open fact, run the smallest check that settles it. When
no permitted check can settle it, sort the choice as if the worse answer is true. Sort each choice by
itself: an earlier question or answer makes no later choice a question.

## What still asks

The recommended option is a question when one or more of these items hold:

1. **No way back, or an effect outside the worktree.** The option destroys data. Or it has an effect
   outside the worktree that the skill, the spec, or the plan does not order. A lane commit, an issue
   comment, and the ordered landing are no such effect.
2. **A consent or a guard.** The option needs a consent by
   `<plugin>/references/procedures/stop/check.md` or by the plan. Or a guard of the host refused the act.
3. **A security risk or a failed acceptance check.** The option accepts a security risk. Or it goes
   on after a required check of an approved criterion with FAIL or with no valid result. The item
   holds too when an open risk can make an approved criterion false. Two exceptions stay: the usage limit
   (`<plugin>/references/procedures/runtime-verification.md`, "Usage-limit exception"), and a check of
   the list "After the landing" of the plan. A deviation from the words of a criterion is item 4, not
   this item.
4. **A different result for a real user.** The option changes what a real user gets, compared with
   the approved spec. This includes a behavior that the spec does not define and that a real user
   meets. Name the input or the state that shows the difference. The item does not hold when only a
   faulty or hostile input shows the difference and no real use can reach it. A fix that makes the
   change agree with the spec changes no result.
5. **A spending limit.** The option goes over a limit for money, tokens, or runs that the maintainer
   set in the issue, the spec, the plan, or a message. The approval of one fix is no limit
   for a later fix.
6. **A look pick, or no clear recommendation.** The choice is a pick of the look by the UI
   procedures. Or the session cannot say why one option is better.

Sort an unresolved material risk of `<plugin>/references/procedures/review-evidence.md` by the same
list, as if the defect is real:

- **An item holds:** the risk keeps its path through `<plugin>/references/procedures/stop/stop.md`.
- **No item holds:** record the risk as a decision. The review can then close. The report lists the
  risk as "unverified", apart from the criteria.

## The record

Before the act, write one line to the ledger `.celetis/scratch/build/<n>/progress.md`, in this exact
form:

```text
Decision: <the choice> — took: <the option> — why: <the reason> — if wrong: <the cost> — undo: <how>
```

Use the line only for a choice that this rule took from the maintainer. A `Ruling:` line of
Superpowers keeps its use. In the last message of the step, list the decisions too, in the same words.

A criterion with a decided deviation is PASS only when each of its required checks passes. Its row
then says `PASS, with the decision: <the choice>`. No decision changes the input or the expected
value of a check.

## The comment

Write the decisions to a file, and post it with
`celetis --agent <host> issue <n> comment <file>`. The file has this exact form. The first line has no
`## `, because such a heading ends a current `## Landing refused`:

```text
Decisions of the build of #<n>

The agent made these decisions. The maintainer did not approve them.

- Decision: <the rest of the first `Decision:` line of the ledger, unchanged>
- Decision: <the rest of the next line, unchanged>
```

The skill names the time of the post. With `- unattended: yes` in the header of the session,
`<plugin>/references/procedures/stop/unattended.md`, "The record", gives the first line.

Before the post, read `celetis --agent <host> issue <n> view`. Leave out each decision that a
comment of "The reader" already holds. With no decision left, post nothing. On exit 6, the comment can
exist: repeat the read and the comparison before a new post.

An interrupted session leaves its lines in the ledger, so the next session of the step posts them. The
spec in the issue body does not change.

## The reader

`verify` reads each such comment after the latest `## Plan`. A hotfix has no `## Plan`, so it reads
each one. A recorded decision is settled: ask nothing about it, and repair nothing back to the old
text. A later message of the maintainer that rejects a decision is an instruction: undo the option.

## The repair limits

| Repair | Limit |
| --- | --- |
| Final review, subagent flow | A further wave for each demonstrated Critical or Important finding that the re-review leaves or finds. Each wave has the gate and one scoped re-review, through `dispatch`. The engine stops at round 5. |
| Final review, inline flow | A further pass for a Critical or Important finding that the session demonstrates after the pass. Each pass has its focused check and the gate. At most 5 passes in total, with no second reviewer. When such a finding is left after pass 5, ask by `<plugin>/references/procedures/stop/check.md`. |
| Verify gate of an inline task | The third and the fourth failed gate use "The rule". The fifth asks by `<plugin>/references/procedures/stop/check.md`. |
| Landing refusals that the change caused, in `verify` | The third and the fourth refusal use "The rule". The fifth asks by `<plugin>/references/procedures/stop/check.md`. |

These limits replace the limit of one fix wave or one fix pass of an upstream skill. A Minor finding
starts no wave: record it, or add it to a wave that runs for another finding. An accepted known limit
needs no wave.

Exit 8 and exit 6 of `dispatch <act>` stay holds, and the rule does not apply there. A cause outside
the change stays a stop.
