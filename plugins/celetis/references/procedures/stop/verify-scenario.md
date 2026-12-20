## A Verify scenario that cannot run

In a step session, a Verify scenario that the session cannot run has no PASS. The `detect`
scenario of `<plugin>/references/procedures/design/review.md`, "The detect scenario", is the exception. When `impeccable` is
missing by `<plugin>/references/procedures/design/design.md`, "Missing", print its one line, and go on with no hold. Before creating a hold, apply
`<plugin>/references/procedures/runtime-verification.md`, "Usage-limit exception".
When it permits continuation, publish its report and continue the normal landing path.
Otherwise the change does not land without the scenario. A guard that refuses its command
(the host's approval review, the auto-mode classifier, the worktree guard, a `deny` rule) is a
limit: try one safer form of the command, and take no other route. Run each other scenario. When the safer form fails and the maintainer can lift the guard in the session (`<plugin>/references/procedures/stop/<host>.md`), ask a live question. The question names the exact command, why the scenario needs it, and how to approve it. After an approval, run that command once more. With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md` replaces this question. A "no", a second refusal, or a guard
that the maintainer cannot lift in the session (a `deny` rule, or the worktree guard after its
safer form) makes the hold of this section.

Then the scenario is a human precondition of the landing. Write a new `## Before landing` comment
for this build to a file, with no heading: the scenario, its commands, the expected result, and the
refusal. For missing runtime proof, read `<plugin>/references/procedures/runtime-verification.md` and
apply "Reports and deferred checks" to the report and precondition. Then run
`celetis --agent <host> issue <n> before-landing <file>` as the last act of the
turn. The comment records the change as built.

On a later run, keep the built change and follow the skill's re-entry rule. Require a trusted
completion report or a label-removal event after the `## Before landing` comment for
this build. Assistance completion follows `<plugin>/references/procedures/assisted-completion.md`.
An absent `ready-for-human` label is not completion evidence.

- Without evidence, restore that label with `celetis --agent <host> issue <n> ready-for-human` as
  the last act, using the existing comment as the reason, and stop.
- With workflow completion evidence, apply `<plugin>/references/procedures/runtime-verification.md`,
  "Reports and deferred checks", before skipping deferred runtime scenarios. Continue to the
  human precondition of the landing only when that procedure permits it
  (`<plugin>/references/procedures/landing/landing.md`, "Step 2: the human precondition").
- A `## Before landing` comment that names an act of "During the build" of the plan is the
  exception: follow the re-entry rule of the skill, which runs the scenarios that waited for that
  act.
