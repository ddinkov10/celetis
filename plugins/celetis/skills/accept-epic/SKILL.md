---
name: accept-epic
description: Check an epic's declared outcomes and complete the parent when current evidence permits it.
argument-hint: "#<issue key>"
disable-model-invocation: true
---

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

# /celetis:accept-epic — check the parent outcome

Input: `#<n>`. The maintainer starts this explicit session, or auto mode starts it in a project with
`unattended: true` or in the unattended time of a project. An epic has no lane worktree, build, or
landing. This skill changes no retained product code and does not rebuild completed children.

## 1. Read the current scope

Resolve the project's main checkout with `git worktree list --porcelain` and bind issue commands
there. Keep its branch and existing changes. Read its applicable `AGENTS.md` files and the project
context needed for the combined behavior. Use session-owned scratch files for checks.

Read `<plugin>/docs/issue-tracker.md`, "Epics", "Epic acceptance declaration", and "Epic acceptance
submission". Run `celetis --agent <host> issue <n> epic-state`. Read the current parent body,
children, ordered history, evidence, and holds. Read linked child and repair issues when their
scope or evidence affects acceptance. Repeat these reads on each attempt; old reports are leads,
not current proof.

- **Closed:** report the observed state and end, with no new acceptance PASS.
- **Unresolved declaration:** read `<plugin>/references/procedures/epic.md` and obtain a sourced scope
  decision. Preserve the parent body and publish the agreed definition through
  `issue <n> epic <file>`, then read its current state. With `- unattended: yes` in the header of the
  session, decide and record the missing declaration by that file.
- **Independent:** run `celetis --agent <host> issue <n> complete-epic` without runtime work. Report
  its actual result. Use step 3 for a remaining block.
- **Combined:** continue with step 2. Run available scenarios at their declared timing, including
  before child closure when permitted.

## 2. Prove the combined outcome

- **The criteria.** Read `<plugin>/references/procedures/acceptance-coverage.md`, "Mapping",
  "Review", and "Reporting". Use the approved parent criteria and current declaration as the
  source. Keep their coverage in the ordinary runtime report; the parent needs no implementation
  plan. Retain every criterion part, including obligations of a child closed as `not_planned`.
  Ask for a recorded maintainer decision before changing acceptance meaning or declaring a
  criterion inapplicable. With `- unattended: yes` in the header of the session,
  `<plugin>/references/procedures/stop/unattended.md` replaces this question.
- **The target.** Read `<plugin>/references/procedures/verification-recipes.md` and the project's
  relevant existing recipes. Read `<plugin>/references/procedures/runtime-verification.md`,
  "Confirming a target", "Evidence lifetime", and "Reports and deferred checks". Identify a safe
  current target. A dirty checkout needs its retained source snapshot; do not switch its branch
  or install a plugin to obtain proof. Unknown loaded source stays UNVERIFIED with the exact
  missing link.
- **The runs.** Run each available scenario and its independent oracle. Keep PASS, FAIL,
  BLOCKED, unrun, and UNVERIFIED results separate. Continue checks independent of a failure.
  Preserve valid unrelated evidence; renew affected proof after a source change, restart,
  reload, or target switch. Clearing a hold supplies no runtime evidence. The usage-limit
  exception can permit a child landing only; a required BLOCKED parent check still prevents
  parent completion. A scenario on a host that the project does not use is inapplicable by
  `<plugin>/references/procedures/runtime-verification.md`, "Used hosts", and is no BLOCKED
  parent check. A criterion with no check on a used host still needs the recorded maintainer
  decision of "The criteria" before it is declared inapplicable.
- **The report.** Publish the ordinary runtime report on the parent before completion. Keep
  criterion sources, separate results, source and target identities, both loading links, oracle
  observations, durable evidence references, cleanup, and remaining gaps together. Retain sourced
  inapplicability.

## 3. Resolve remaining work

Preserve existing holds. Direct their verified completion to assistance through
`<plugin>/references/procedures/assisted-completion.md`; acceptance clears none. Assistance ends after
its own completion. The maintainer then re-enters this skill. Auto mode also starts it
again, in a project with `unattended: true` or in the unattended time of a project.

For a repair, read existing linked repair issues first. Reuse the issue that covers the failed
criterion. If none exists, create and link a repair issue by the recipe of
`<plugin>/references/procedures/epic.md`, "The children", with a brief naming the failed parent criterion
and its evidence. Keep repairs in existing child lanes. A retry reuses this work and does not alter
a completed child build.

When this session cannot resolve a required decision, access need, or repair, publish a
heading-free file naming that exact block and required contribution, then run
`celetis --agent <host> issue <n> stopped <file>` and end. A question remains open until answered;
record its unresolved block when the session must end. Write no `Built` or `Before landing` on
an epic. A pending child alone is a normal wait: report it without a hold.

With `- unattended: yes` in the header of the session,
`<plugin>/references/procedures/stop/unattended.md` replaces each question of this step. An
acceptance that does not pass then ends with `stopped` and its reason. The exception is an open
repair child that this session made or found: the epic waits for that child, with no hold.

## 4. Submit current acceptance

When every required applicable check has valid PASS evidence, re-read `epic-state`. Review
coverage against the current definition and child snapshot, then review evidence lifetime
immediately before submission. Renew only affected results. With a remaining hold or pending
child, retain the report and end with the actual wait.

Prepare the exact envelope of `<plugin>/docs/issue-tracker.md`, "Epic acceptance submission",
and copy the current repository, parent, hash, and exact child snapshot from `epic-state`. Add the
current review identity, targets, results, and published parent comment references. Run
`celetis --agent <host> issue <n> complete-epic <file>`. The engine checks shape and freshness;
this session checks evidence truth, semantic coverage, and current targets.

Exit 0 of `issue <n> complete-epic <file>` reports completion or an already closed parent; distinguish them. Exit 2 requires corrected
input. Exit 3 requires current prerequisite or coverage review. Exit 6 requires the entry's
approval procedure for access failures and the partial-write repair of
`<plugin>/references/procedures/epic.md`, "A partial write". Re-read state before retrying; retain
valid evidence and never replay an uncertain write blindly. Report the confirmed outcome and end.
