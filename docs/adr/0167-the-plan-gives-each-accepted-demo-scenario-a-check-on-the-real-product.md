# The plan gives each accepted demo scenario a check on the real product

## Date

2026-11-30

## Related

- [Issue #411](https://github.com/ddinkov10/celetis/issues/411): the intent and the spec (the body of the issue, `Spec: 2026-11-30`), with its prior art, its approaches A to D, and its calls of the session. The plan is the comment [Plan](https://github.com/ddinkov10/celetis/issues/411#issuecomment-7276938158). "D1" to "D11" in this record name the points of the addition in that plan.
- [ADR-0165](0165-a-logic-decision-of-specify-gets-its-logic-demo-with-no-request.md): `specify` builds the logic demo of each logic decision and records it in the spec as `## Logic demo`.
- [ADR-0158](0158-a-prototype-branch-stays-on-origin-after-the-landing.md): the prototype branch of a demo stays on `origin`, so a later plan can read the demo at the commit of its round.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work.
- `plugins/celetis/skills/plan/SKILL.md`, the addition "Check the accepted demo scenarios"; `plugins/celetis/skills/prototype/LOGIC.md`, "The record"; `plugins/celetis/references/procedures/acceptance-coverage.md`, "Mapping" and "Review"; `plugins/celetis/docs/issue-tracker.md`, "What lives on the issue", "Logic demo".

## Supersedes

- [A logic decision of specify gets its logic demo with no request](0165-a-logic-decision-of-specify-gets-its-logic-demo-with-no-request.md), "Consequences", the clause "no new plan task and no new Verify scenario come from it". Each accepted scenario of the record now gives a row of the acceptance coverage, with a check on the real product or a stated reason. The rest of that bullet stays true: `plan` still reads the `## Logic demo` section as a part of the spec.

## Context

On the trunk at b210112, `specify` builds a logic demo for each logic decision, and the maintainer accepts its scenarios in the verdict (ADR-0165). But `plan` made no task and no Verify scenario from the `## Logic demo` record. So an edge case that the demo showed, for example a restart during a save, could land with no check on the real product. The maintainer accepted this point in the design conversation of 2026-11-29, as the spec of #411 quotes it.

## Constraints and evidence

- The prior art of the spec: Cucumber BDD automates each agreed example by connecting it to the system as a test; `@xstate/test` and `@xstate/graph` run each event of a path against the real application and check the state after each event, with expected states that come from the model.
- `LOGIC.md` puts each module of a demo in a `<script>` block of its own, as a pure module, and the page computes the cards from the replay of each scenario script. So the steps and the expected values can come from a run of the module, not from a person. `LOGIC.md` fixes no export names and no form of a script, so a plan session must read the module and the scripts before a run.
- No logic demo was on `origin` when the spec was written, so the plan of #411 checks the premise with a demo built from `LOGIC.md` in its Verify phase.
- The lessons of #409 show that builders drop or shorten parts of a record with several slots, so values copied by hand into a spec can drift from the demo.

## Decision

Approach A of the spec: the plan replays the demo for the expected values. The values then have one source, the module that the maintainer accepted. `plan/SKILL.md` holds the rule in the addition "Check the accepted demo scenarios":

1. **The trigger and the scenarios (D1, D2).** The rule applies to a spec with a `## Logic demo` record. The accepted scenarios are the scenarios of the latest round. With no complete verdict for that round, acceptance meaning is missing, and the rule of acceptance coverage applies before any row of the demo.
2. **One row for each scenario (D3).** Each accepted scenario is an approved criterion of the acceptance coverage, with its tasks and its check, or a reason. The rules of the mapping and its review apply unchanged, so "the check is hard to build" is no reason.
3. **The check (D4, D5, D6).** It drives the code that lands from the initial state of the scenario, runs each event in order through its real act, and compares after each step the facts of the comparison list (a compare demo) or the observable state facts (a single-module demo). A refused step stays refused with no change. A fact that the plan cannot observe is named in the row with its reason. The name of the check names its scenario. A scenario of a hard-case kind needs the real cause of its kind. The existing sort rule of `plan` places each check.
4. **The source of the values (D7, D8).** The plan session reads the demo at the branch, the path, and the commit of the latest round, takes the steps from the scripts of the page, and runs the Proposed module with Bun from a temporary file outside the checkout. The output goes into the plan verbatim as a replay block, with one labeled line for each step, in the task or the Verify scenario that owns the check. The build does not read the prototype branch again.
5. **The gaps (D9, D10).** For a gap that the verdict closed in words, from the first step where the replay breaks that rule, the check asserts the rule and the facts that the closure names. For a gap that the verdict accepted, the check expects the replay values.
6. **A missing source (D11).** When the branch, the commit, or the file cannot be read, or a script or the module cannot run, the plan stops and names the part. It never falls back to values by hand.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1 Intent to release: an edge case that the maintainer saw in the design reaches the landing with a check, not with a hope.
- Serves: 3 Verified landing: each accepted scenario has its own outcome in the report before the landing.
- Serves: 4 Product neutrality: the rule names the kinds of cases and the roles of a check, not parts of a product.
- Tension: 2 Autonomous steps: a hard-case check can need a device or a real restart, so a plan can get more acts in "During the build" or more checks by hand after the landing. The higher goal 1 wins, and the existing sort rule of `plan` keeps each check in the Verify phase when an agent can run it.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **B. The spec holds the steps and the expected values.** `specify` would copy the values by hand, so they can drift from the demo after a new round, and builders drop or shorten parts of a record with several slots.
- **C. A check for each path of the model (XState).** It makes checks for paths that the maintainer did not accept, each product needs an adapter from each model event to a real act, and it comes close to the "Not now" of the issue. The "Done when" of the issue names only the accepted scenarios.
- **D. Runtime monitoring of the rules (P PObserve).** Each product would need logs of each event and a monitor, and it checks rules, not the accepted scenarios.

## Consequences

- Each accepted scenario of a logic demo reaches the build with a named check and expected values from the accepted module, and `implement` reports its outcome through the existing acceptance-coverage report.
- A hard-case check can add acts of "During the build" or checks by hand after the landing.
- A plan session runs code of the prototype branch of its own project, with the trust of the lane code.
- When the prototype branch is gone from `origin`, the plan stops; only the maintainer deletes it (ADR-0158).
- The plan rule for the steps after the first breaking step of a closed gap is a call of the plan of #411, not of the spec.
- The text is unchecked on Codex. No Codex work was done and no Codex check ran (ADR-0146).

## Reconsider when

- A checked model of all event sequences (the Quint layer) comes into scope.
- `LOGIC.md` fixes export names and a form of the scenario scripts, so a replay needs no read of the module first.
- Replay values drift from the real product often enough that the maintainer wants the values in the spec.
