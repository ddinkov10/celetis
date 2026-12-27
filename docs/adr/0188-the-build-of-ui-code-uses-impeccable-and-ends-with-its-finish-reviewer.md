# The build of UI code uses impeccable and ends with its finish reviewer

## Date

2026-12-27

## Related

- [Issue #470](https://github.com/ddinkov10/celetis/issues/470): the spec (the body of the issue, `Spec: 2026-12-09`). It is gap 1 of [epic #467](https://github.com/ddinkov10/celetis/issues/467).
- [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md): the maintainer picks each look, and the review refines and never redesigns. An unattended session picks itself (ADR-0213). Its order sentence names the finish-review task.
- [ADR-0163](0163-a-motion-pass-builds-the-motion-of-a-ui-change.md): the closest precedent, a task that runs an `impeccable` command and its shipped reviewer. Its order sentence names the finish-review task.
- [ADR-0164](0164-a-look-decision-can-create-or-replace-the-visual-world.md) and [ADR-0111](0111-a-security-review-runs-security-audit-on-a-trust-boundary-change.md): the design document task and the security-review task still come after the design review, and now after the finish review too.
- [ADR-0186](0186-the-plugin-cites-the-references-of-impeccable-and-states-only-its-changes.md): the text names the command and the reference file, and states only the Celetis changes.
- [ADR-0192](0192-without-impeccable-the-look-decision-takes-the-hand-built-path-with-the-quality-bar.md): a build task with no `impeccable` reads the quality bar of the plugin, and the finish review keeps its one line.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work.
- The files of the decision: `plugins/celetis/references/procedures/design/build.md`, `plugins/celetis/skills/implement/SKILL.md`, and `plugins/celetis/skills/plan/SKILL.md`.
- [ADR-0213](0213-a-project-can-run-unattended.md): an unattended session picks a look itself.
- [Issue #642](https://github.com/ddinkov10/celetis/issues/642): the finish review takes its sizes from the platform row.

## Context

The build step wrote the UI code of a change with no design guidance. The skill `implement` named no `impeccable` and no craft floor. The craft floor loaded only at the look decision, for the variants and for the build of `1`. So the code that landed was written and checked with less care than the option that the maintainer picked.

`impeccable` ends its own build with a fresh `impeccable-finish-reviewer`. It gets valid captures and a written packet after all polishing. Celetis never ran it.

## Constraints and evidence

- impeccable 4.13.1 (installed). Setup step 1 of `SKILL.md` runs `context` once per session, with `--target` for a named source. Setup step 3 says to read `reference/craft-floor.md` "immediately before any UI edit, including small refinements". Setup step 1 also says: "On a Windows shell without `sh`, call `.claude/skills/impeccable/scripts/impeccable.cmd` instead."
- The same version, `reference/new-work.md`, "7. Inspect and finish": the captures, then `detect --json` once on a hookless web build, then a fresh reviewer with no forked history and a named packet. An unattended run gets one correction round, and the review after it is final whatever its word. Only a harness with no sub-agent capability runs `reference/degraded/finish-reviewer.md`. The build spawns `impeccable-documenter` after the review.
- `first-viewport` of section 7 needs a thesis selector and an action selector. Only a build of new work has them. The usage of the CLI verb `shot` in 4.13.1 is `shot <page or url> [--viewport WxH[,WxH...]] [--full] [--out <dir>]`. A run with `--viewport 1440x900,375x812 --out <dir>` writes `1440x900.png` and `375x812.png` in `<dir>`. The same command with `--help` prints the usage.
- The reviewer of `impeccable` names `desktop.png` and `mobile.png` as the full viewport set of a web page. In one run of the spec of #642, a packet named 1440x900 as the full set of the product. The reviewer gave a full review and did not ask for `mobile.png`. One run does not prove each later run.
- Claude Code 2.1.340: a sub-agent can spawn sub-agents of its own, up to three layers below the main conversation (https://code.claude.com/docs/en/sub-agents). The dispatch hook of this repository refuses a `celetis:worker` spawn with no CAP line. An `Agent` call with another `subagent_type` and no dispatch line passes (`admitCall` of `engine/lib/capability/dispatch-record.ts`).
- Prior art. The Anthropic article "Harness design for long-running application development" (2026-03-24) uses a separate evaluator for a frontend. Its reason is that "agents reliably skew positive when grading their own work" (https://www.anthropic.com/engineering/harness-design-long-running-apps). gstack `design-review` runs one agent that audits and then fixes (https://github.com/garrytan/gstack/blob/a244ab74b72fe5db11f9a39e35f36c61d9a519f7/design-review/SKILL.md.tmpl).

## Decision

- **A build task uses `impeccable`.** Each build task that edits a UI file of a web or mobile screen invokes `impeccable` and runs `context` once. It reads `craft-floor.md` immediately before its first UI edit. A UI file renders such a screen: markup, a component, a style sheet, or a token or theme source. Each child that edits one does this itself, a repair child too, because each child is a fresh context. In a plan with the design-review task, each brief carries the two paths that this needs. It carries a third, the path of the quality bar, for a missing `impeccable` (ADR-0192). Setup step 2, the playbook, does not run. The spec, the `## Prototype` record, and the plan take its place, because the look decision ran it (ADR-0060). The build asks no design question. The `NO_PRODUCT_MD` line is no failure, and the build runs no `init` and no `doctor`.
- **A finish-review task follows the design review.** The order of the last tasks is the extract task (ADR-0191), the motion pass, the design review, and the finish review. Then come the design document task (ADR-0191), the security review, and the Verify phase. The finish review reviews the final screen after all polishing. So it comes after the edits of the motion pass and the refine commands of the design review.
- **The finish review is an unattended run of section 7.** It has one correction round, also in a session with a question tool, and the review after it is final whatever its word. Each fix keeps the pick. A fix or a rebuild that would replace the composition of the pick does not run. The same holds for one that would discard approved content. The report names it as a finding that needs a new look. The report starts with the last disposition word, verbatim, and a word other than `ship` adds no hold.
- **The finish review changes parts of section 7.** `shot` at each size of the platform row replaces `first-viewport`. The packet names these sizes as the full set of the product. A `recapture` only for another size gets one answer, and a second one ends the review. The task runs no second `detect`, because the design review ran it, and its last findings are the existing findings of the packet. The task starts no `impeccable-documenter`, because `DESIGN.md` stays with the design document task. The task starts the reviewer as its one child agent. It is one layer down on the inline flow and two layers down on the subagent flow. The call has no CAP line and no dispatch line. When the session cannot start it, the degraded reviewer runs in a fresh pass, and the report names the cause.
- **A missing part prints one line and the lane goes on.** A build task prints `design: impeccable is not available; the design of the build checks the quality bar of the plugin.` in three cases. The cases are no `impeccable`, no `craft-floor.md`, and a failed `context` run. The task then reads the quality bar before its first UI edit (ADR-0192). Its report line says so. The finish-review task prints `design: impeccable is not available; the finish review does not run.` or, with no valid capture, `design: the finish review reads no page; <cause>.`. It then completes with no change and no commit. Nothing adds a hold.
- **The same text serves macOS and Windows.** The text names a CLI verb only through Setup step 1 of the loaded `SKILL.md`, which picks `impeccable.cmd` on a Windows shell without `sh`. It names no shell command of its own and no path separator.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the code that lands meets the craft floor and passes a fresh review.
- Serves: 2 Autonomous steps: a missing `impeccable`, a missing capture, or an open finding prints one line or goes into the report. Nothing adds a hold or a question.
- Serves: 4 Product neutrality: the text names roles and the reference files of a skill that each product installs.
- Tension: 2 Autonomous steps: one more task, with a reviewer and a correction round, makes each UI change longer. Goal 1 wins, because the maintainer must see no generic work.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A. The finish review after the design review.** Picked. The maintainer replied "a" in the specify session of 2026-12-09.
- **B. The finish review right after the build tasks.** Rejected. The edits of the motion pass and the refine commands of the design review would get no fresh review.
- **C. The finish review as the last step of the design-review task.** Rejected. One task would hold two reviews with different inputs, and the module of the review would grow.
- **Fixed sizes, 1440×900 and 375×812.** The first version. Dropped by #642: a product names its sizes in the platform row, and the fixed text ignored that row.
- **Build with no bar when `impeccable` is missing.** The first version of this record did so. Dropped by ADR-0192.
- **The gstack pattern.** Not offered. One agent audits and then fixes, which is the self-grading that the Anthropic article and `impeccable` reject.

## Consequences

- A web or mobile UI change gets a finish-review task, and the task costs one reviewer pass and at most one correction round.
- A build task that edits a UI file runs `context` and reads the craft floor in each child that edits one.
- A project that limits the depth of sub-agents gets the degraded reviewer when the task child cannot start the reviewer. The report names the substitution.
- A smaller change has no direction contract and no QUALITY BAR card, so the reviewer names the missing inputs and reviews the rest.
- Known gap: the direction contract of the packet comes from the surface brief of the target (`surface-brief read`). The `## Prototype` record holds the direction contract of the pick. This record does not decide that the packet gets the contract of the pick.
- A machine with no simulator or emulator of the platform row prints the line of no valid capture. An example is a Windows machine with an iOS product.
- A rename of section 7, of the reviewer, or of a reference file counts as missing, and the task prints its one line (ADR-0186).
- No Codex work was done.

## Reconsider when

- `impeccable` renames section 7 or `impeccable-finish-reviewer`, or gives `first-viewport` a form that needs no selector.
- A host removes the spawn of a named agent from a child.
- The maintainer decides that the packet gets the direction contract of the pick.
- The documenter of #472 or the detector hook of #469 changes who owns `DESIGN.md` or `detect` after the build.
