# Verify and Land are a step of their own

## Date

2026-12-14

## Related

- [Issue #423](https://github.com/ddinkov10/celetis/issues/423): the spec (the body of the issue). In this record, "Design",
  "Approaches", and "Measurement" name parts of it.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work and no
  Codex check.
- [ADR-0031](0031-plugin-development-is-independent-of-adoption.md): each product maintainer owns adoption. This record
  names no step of a product project.
- [ADR-0033](0033-one-workflow-definition-and-the-skip-rule.md): the `lanes` table stays the one source of the lane order,
  and the skip rule stays. `verify` is one position after `implement`, so a run from `implement` to `verify` is allowed.
- [ADR-0129](0129-triage-is-a-stage-before-the-lanes.md): `stages` still comes from the position of a step in its lane.
- [ADR-0045](0045-readiness-is-separate-from-build-completion.md): the `## Built` comment, the act `issue <n> built`, and
  the rule that a newer plan starts a new build stay unchanged. Only the meaning of `## Built` is stated again below.
- [ADR-0040](0040-the-planner-chooses-the-build-flow.md): the rule "A fix after the final review" and the rule that a built
  change lands with any plan stay. The rules name no skill, and they now apply in `verify`.
- [ADR-0022](0022-the-verify-gate-is-a-fast-check-and-the-full-suite-runs-before-the-landing.md),
  [ADR-0023](0023-a-landing-re-runs-a-failed-check-once.md),
  and [ADR-0029](0029-the-repository-keeps-no-tests.md): each names "Land step 3 of `implement`" in its
  Context or its evidence.
  [ADR-0036](0036-the-engine-enforces-the-lifecycle-and-the-landing.md) holds the landing guards. The full-suite rule, the re-run line, the
  roles of the verify gate and the full suite, and the landing guards are rules of the landing procedure, and they stay.
  Only the skill that runs the landing changes, and the Decision of this record states it.
- [ADR-0099](0099-the-step-before-decides-the-model-and-the-effort-of-the-next-step.md): Decision 1 ("`plan` decides
  `implement`") stays true. `implement` now decides `verify` too (Decision 7 below).
- [ADR-0063](0063-a-step-stops-only-for-an-act-outside-the-session.md): "`implement` and the landing use that answer and do
  not ask again" stays true: the landing now runs in `verify`, and `verify` asks no consent.
- [ADR-0127](0127-the-gates-are-keyed-by-lane.md) and [ADR-0096](0096-the-lanes-of-auto-mode-are-tracked-policy.md): the
  shape of `gates` and `autoLanes` stays. A lane value such as `bug: auto` now also sets `verify`.
- [ADR-0147](0147-the-config-file-records-its-schema-number.md) and
  [ADR-0170](0170-setup-converts-an-older-config-file.md): the schema number and the conversion stay. This change raises
  `configSchema` to 3 with its row and its step in `rules`, as ADR-0147 and ADR-0170 say.
- [ADR-0171](0171-a-raise-of-the-config-schema-keeps-the-file-at-the-number-of-the-installed-engine.md): a raise keeps
  `schema` of the `.celetis.yaml` of this repository at the number that the installed engine reads. So this change leaves
  that file at `schema: 2`, and it changes nothing of ADR-0171.

## Context

One `implement` session kept one context from its first task to the landing. The context starts near 60k tokens and grows
to 375k–585k tokens. Verify and Land ran after the final review with the whole history of the build in the context, so each
request re-read it: cost for each request, and recall that gets worse as the window fills. The maintainer asked to improve
the token efficiency and to keep the quality bar the same (spec, "Problem").

## Constraints and evidence

- Claude Code 2.1.332: each new session starts with a fresh context window, and auto-compaction can lose detailed
  instructions from early in the conversation (https://code.claude.com/docs/en/how-claude-code-works).
- A subagent cannot ask the user a question (https://code.claude.com/docs/en/sub-agents), and Verify asks for consents and
  live questions.
- Anthropic, "Effective harnesses for long-running agents" (2025-11-26): each session starts in a fresh context window and
  reads durable artifacts as its handoff (https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents).
- The measurement of 31 `implement` sessions that posted `## Built` and ran `land` (spec, "Measurement"; read on
  2026-11-30, Claude Code transcripts on one machine, 1,507M cache-read tokens): in 23 sessions with a findable end of the final review, the
  requests after it had a median context of 351k tokens. A fresh session would save a median of 20% of the cache-read
  tokens of a session (25th to 75th percentile: 12% to 24%), and the Land part alone a median of 9%. The limits: the
  boundary is a text match, the 30k tokens of reads of the fresh session are an assumption, and the sample is one machine.
- The code before this change: the resolver sent a planned and a built change both to `implement`; Land step 1 posted the
  build mark; a stop after the final review left the build `planned`, and the next Run built the plan again.
- The resolver, `land`, and the landing hold read only that the build mark exists. No engine reader depends on Verify before
  the mark.

## Decision

1. **The lanes.** `feature` runs `specify`, `plan`, `implement`, `verify`. `bug` runs `bug`, `plan`, `implement`, `verify`.
   `chore` and `hotfix` keep their one step.
2. **The resolver and the landing guard.** A planned build goes to `implement`. A built build (a `## Built` or a
   `## Before landing` comment after the latest `## Plan`) goes to `verify`. `land` and the landing hold accept `verify`
   with a built build, in place of `implement` with a built build. The skip rule and `lands(step)` follow from the `lanes`
   table.
3. **The step `implement`.** It keeps its entry, the task loop, the comment sweep, the final review, and the gate re-run. It
   then records the effort decision for `verify` and runs `issue <n> built`, which posts `## Built`. Its last message in a
   session with no daemon tells the person to run `/celetis:verify #<n>` in a fresh context. A hotfix has no `## Plan` and no
   build mark, so after the gate re-run `implement` hands to `celetis:verify` in the same session.
4. **The step `verify`.** The skill `verify` enters the lane worktree, reads the plan from the issue (or the micro-plan of a
   hotfix), runs the Verify phase, publishes the runtime report, and lands by the landing procedure. A Verify FAIL, a refusal
   that the change caused, and a conflict with the lane base use the rule "A fix after the final review". The human holds, the
   landing refusal, the landing hold, and re-entry keep their rules. A stop in `verify` leaves a built change, so the next
   run of `verify` runs the Verify phase again and builds nothing. `verify` decides no effort.
5. **The meaning of `## Built`.** It means built and reviewed, no longer built, reviewed, and verified. The runtime report is
   required on the issue before `land` and before `## Before landing`, no longer before `## Built`. The landing procedure
   no longer posts the build mark; its step 1 checks that the build is built, or that the change is a hotfix.
6. **The gate.** `verify` has the default gate `manual`. `gates.<lane>.verify: auto` starts it with no press, and a lane
   value `auto` sets it. After `## Built`, the next decision is a Run of `verify`, a new result, so the `implement` session
   ends at its next idle moment, and the run then checks the gate of `verify`. A session of `implement` that stops after
   `## Built` leaves a Run of `verify`, so the run reports no "no progress".
7. **The effort.** `implement` decides the pair of `verify`, and `issue <n> effort` accepts the step `verify`.
8. **The board.** `verify` joins the existing stage Implement, so the board keeps its three lane columns. A fourth column is
   a look decision and is not part of this change.
9. **The contract and the schema.** The contract version is 19 and serves only 19, and `configSchema` is 3 with its row in
   "Schema versions". This change leaves the `.celetis.yaml` of this repository at `schema: 2` (ADR-0171); the file now has `schema: 3`. The plugin text of the earlier contracts has no skill `verify`, and the engine sends each built change
   to `verify`, so an earlier plugin cannot run it. The maintainer's standing rule is no backward compatibility.
10. **An issue in flight.** An open issue that already has `## Built` goes to `verify` with no migration. Its runtime
    report is on the issue, so `verify` keeps each earlier result by "Evidence lifetime" of the runtime verification
    procedure and runs the scenarios whose inputs changed.

## Constitution

- Serves goal 3, Verified landing: Verify and Land run in a fresh context that holds no history of the build, and the
  checks of the tip that lands do not change.
- Serves goal 1, Intent to release: a session that stops after the final review no longer sends the change back to the
  build path.
- Tension with goal 2, Autonomous steps: each issue of `feature` or `bug` gets one more step session, and with the default
  gate `manual` the maintainer presses Run once more. Goal 3 ranks higher, and `gates.<lane>.verify: auto` removes the
  press. The maintainer chose `manual`.

## Alternatives considered

- **A second session inside `implement`.** A smaller engine change, but one step has two sessions: "planned to built" counts
  as progress for one step, and a continuation skips the gate. Rejected by the maintainer.
- **Compaction.** It is lossy, and the sources say that it can lose detailed instructions. Verify and Land follow exact
  procedures. Rejected.
- **A subagent for Verify and Land.** A subagent cannot ask the user a question, but Verify asks for consents and live
  questions. Rejected.
- **A fourth board column for `verify`.** A look decision. Not part of this change.

## Consequences

- Verify and Land start with no history of the build. With the default gates, the maintainer presses Run once for `verify`.
- The sites that say which step verifies or lands name `verify`: the skills table and "The full loop" of
  `plugins/celetis/README.md`, `plugins/celetis/docs/workflow.md`, `plugins/celetis/docs/issue-tracker.md`,
  `plugins/celetis/docs/setup.md`, `plugins/celetis/docs/configuration.md`, `docs/explanation/change-lifecycle.md`, and
  `docs/explanation/overview.md`. A landing rule of a product project that `custom.implement` held goes to
  `custom.verify`, because `custom.<skill>` reaches only its own skill.
- The quality claim is not proved by this change. The comparison covers the next 10 `feature` or `bug` issues that land
  through `verify`: the Verify FAIL count of each issue, the count and the severity of the final review findings, the
  exit of the first `land`, and the cache-read tokens of `implement` plus `verify`. It is a check by hand of the
  maintainer, limited by the number and the size of those issues.
- A plan whose Verify scenario depends on a fact that only the build session saw would fail or run longer in `verify`.
  `plan` carries this risk into its Verify phase.
- A product project that sets `gates.<lane>.verify` needs the new engine, and each product maintainer owns that adoption
  (ADR-0031).
- Codex is not checked (ADR-0146).

## Reconsider when

- The comparison of the next issues shows a worse Verify pass rate or more final review findings.
- A fresh `verify` session fails often for a fact that only the build session saw.
