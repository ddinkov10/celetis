# The lane keeps DESIGN.md current with init, extract, and document

## Date

2026-12-20

## Related

- [Issue #472](https://github.com/ddinkov10/celetis/issues/472): the intent and the spec (the body of the issue, `Spec: 2026-12-09`), with its external facts, its approaches, and its risks. "R1", "R3", "R4", and "R7" in this record name risks of that spec.
- [Issue #467](https://github.com/ddinkov10/celetis/issues/467): the epic. Its comment "Maintainer decisions", decision 1, is the source of the change.
- [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md): this record replaces clauses of it about `init`, `extract`, `document`, and a missing `PRODUCT.md`. One is "It never runs its `init` or `doctor`." in its part on `init`. Another is "It runs `document` only in the design document task of a world change (ADR-0164)." The clause "It runs `extract` only as the read of rung 1 of the component research (ADR-0190)." loses its "only". The read of rung 1 stays. The last is "A missing `PRODUCT.md` stops a look decision". Its other clauses stay, also the rule that the lane never runs `doctor`.
- [ADR-0190](0190-the-component-research-reads-the-components-of-the-product-first.md): rung 1 of the component research runs `extract` as a read. This record keeps that use. It replaces the clause "The lane never runs `init` or `doctor`." of ADR-0190 in its part on `init`. It also replaces "It runs `extract` only as the read of rung 1 of the component research."
- [ADR-0164](0164-a-look-decision-can-create-or-replace-the-visual-world.md): its decision 6 ("only place where a lane commits `.impeccable/design.json`") is replaced by this record. The rules of the design document task on the world path stay.
- [ADR-0163](0163-a-motion-pass-builds-the-motion-of-a-ui-change.md) and [ADR-0188](0188-the-build-of-ui-code-uses-impeccable-and-ends-with-its-finish-reviewer.md): the order of the last tasks has the extract task before the motion pass.
- [ADR-0189](0189-setup-turns-on-the-impeccable-hook-and-a-check-tests-its-launcher.md): setup is not the lane. This record changes no rule of it.
- [ADR-0111](0111-a-security-review-runs-security-audit-on-a-trust-boundary-change.md): the security-review task comes after the design document task of each UI change.
- [ADR-0186](0186-the-plugin-cites-the-references-of-impeccable-and-states-only-its-changes.md): the lane points of this record use the overlay form.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): no Codex part changes, and no Codex check runs.
- `plugins/celetis/references/procedures/design/design.md`, "The check" and "The lane points"; `plugins/celetis/references/procedures/design/product-files.md`; `plugins/celetis/references/procedures/design/extract.md`; `plugins/celetis/references/procedures/design/document.md`; `plugins/celetis/skills/plan/SKILL.md` (the extract task, the design document task, and the order of the last tasks).
- [ADR-0213](0213-a-project-can-run-unattended.md): an unattended session takes the hand-built path and runs neither `init` nor `document` with a person.

## Context

`DESIGN.md` got out of date. The lane ran `document` only in the design document task of a change of the visual world (ADR-0164), and it never ran `extract` or `init`. So each other UI change could add a token or a component that `DESIGN.md` did not show. Drift built up in the code: in #451 the board had five segmented controls and six empty-state styles. A product with no `PRODUCT.md` stopped at the look decision, with `/impeccable init` as the setup action (ADR-0060).

In this repository on 2026-12-09, `impeccable context` printed `CONTEXT_STALE`: `DESIGN.md` was edited after `.impeccable/design.json` was written.

The maintainer decided in epic #467, decision 1 (2026-12-08), quoted as the spec of #472 has it:

- "Remove: the lane never runs `init`. The lane runs `init` when `PRODUCT.md` is missing, in place of the stop."
- "Remove: the lane never runs `extract`."
- "Remove: `document` runs only on a world change. It runs after each change of tokens or components."
- "Keep: the lane never runs `doctor`."
- "Keep: Celetis never installs or updates `impeccable`, and it is no dependency of the plugin."

In the specify session of #472 (2026-12-09), the maintainer replied "A" to what `extract` does in the lane. Option A merges the repeated components and tokens into one and changes each use. Option B makes a list only. The maintainer replied "a" to what the lane does for a product with no `DESIGN.md`. Option a runs `document` with the maintainer in the look decision, and both files land with the change. The maintainer replied "A" to the three approaches of the spec.

## Constraints and evidence

The facts are from `impeccable` 4.13.1 (engine 0.1.35), read on 2026-12-09.

- `init` writes `PRODUCT.md`, and it writes no `DESIGN.md`. Its Step 3 interviews the person with the structured question tool. Its Step 5 ends with the configuration of live mode, and writes the build path to `.impeccable/config.json` when image generation is available. Its "Completion gate" requires `PRODUCT.md`.
- `document` asks refresh, overwrite, or merge for an existing `DESIGN.md`. Its Step 3 asks the qualitative language, and its Step 4b writes `.impeccable/design.json`.
- `extract` Step 1 asks the person when no design system exists. Its Step 2 says "only extract things used 3+ times with the same intent". Its Step 5 changes each use and deletes the old code.
- A probe in two scratch Git folders: `context` with no `PRODUCT.md` and no `DESIGN.md` exited 0 and printed `NO_PRODUCT_MD`. With a `PRODUCT.md` and no `DESIGN.md`, it printed no `NO_PRODUCT_MD` line and no `NO_DESIGN_MD` line, and it printed `WORLD_DISCOVERY_REQUIRED`. So the check finds a missing `DESIGN.md` from the root of the product.
- The text of `impeccable`: "Never repair drift as a side effect of a design task. A `CONTEXT_STALE` finding is reported, not acted on, unless the user asks." The tasks of this record are named tasks of the plan. They run no repair of `CONTEXT_STALE`.
- Prior art: docs as code (Write the Docs) changes a document in the same change as its code. Storybook Autodocs makes the document from the code. Style Dictionary keeps one token source for each use.

## Decision

The maintainer decided points 1 to 3 and the rule of point 6 (decision 1 of #467, and the replies "A", "a", and "A" above). The other points are calls of the specify session of #472.

1. **The check runs `init` and `document`** (`product-files.md`). On the `impeccable` path of a look decision, a missing `PRODUCT.md` runs `init` with the maintainer, in place of the stop. A missing `DESIGN.md`, outside the world path, runs `document` in scan mode with the maintainer. The session commits each result on the lane branch before the options. `init` skips the configuration of live mode. The session commits `PRODUCT.md` and `.impeccable/config.json` only. A session that cannot ask stops, as before. An unattended session is the exception: it takes the hand-built path and runs neither `init` nor `document` with a person (ADR-0213). When `init` ends with no `PRODUCT.md`, the look decision stops with the same setup action. When `document` ends with no `DESIGN.md`, the look decision goes on.
2. **The extract task** (`extract.md`). A web or mobile UI change has an extract task after the build tasks and before the motion pass. When the lane diff adds or changes a token or a component, the task runs `extract`. It merges the repeated patterns of the same intent across the product into the shared ones, and changes each use. Otherwise it completes with no change. The task asks no question and writes no `DESIGN.md`.
3. **The design document task runs for each UI change** (`document.md`). It comes after the last design task and before the security-review task. When the lane diff adds or changes a token or a component, it merges the change into `DESIGN.md` with no question. After a full run of `document`, it also writes `.impeccable/design.json`. On the world path it overwrites `DESIGN.md`, as ADR-0164 says. Outside the world path, a product with no `DESIGN.md` gets none from the task: the report names `/impeccable document`.
4. **The order of the last tasks.** The extract task comes first, then the motion pass, the design review, and the finish review. Then come the design document task, the security review, and the Verify phase.
5. **The files under `.impeccable/`.** The look decision commits `PRODUCT.md` and `.impeccable/config.json` in one commit, and `DESIGN.md` with `.impeccable/design.json` in another, at the check. The design document task commits `.impeccable/design.json` after a full run of `document`. The extract task commits no file under `.impeccable/`. The motion pass and the design review keep their rule for these files.
6. **The lane never runs `doctor`.** It never installs or updates `impeccable`, and `impeccable` is no dependency of the plugin. The text names each of the commands `init`, `extract`, and `document` as a lane point, with the overlay form of ADR-0186.
7. **With no `impeccable`**, the extract task prints `design: impeccable is not available; the extract pass does not run.` The design document task takes its hand-written path. The lane adds no stop and no hold. With no `impeccable`, the look decision takes the hand-built path with the quality bar of the plugin (ADR-0192).
8. **The parity scenario.** A plan with the extract task has a Verify scenario. It captures each other screen whose code the task changed, on the lane and at the merge base. A visible change is FAIL (R1).

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a missing `PRODUCT.md` no longer stops a UI change, and the `DESIGN.md` of the trunk matches the landed code.
- Serves: 2 Autonomous steps: the stop for `init` becomes a live question in the tab of the step, and the build tasks ask nothing.
- Serves: 4 Product neutrality: the text names roles (the shared components, the token source, `DESIGN.md` of the product), and each product owns its files.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **Approach B: one task at the end.** `extract` and `document` run together after the design review. The code that `extract` changes gets no design review. Rejected.
- **Approach C: a gate check.** A check compares `DESIGN.md` with the code, for example with `design.md diff`. It finds drift and does not fix it, and it cannot judge the prose. `diff` compares two versions of `DESIGN.md`, not `DESIGN.md` with the code. ADR-0060 rejects a script around `impeccable`. Rejected.
- **`extract` makes a list only.** Rejected by the maintainer ("A" to what `extract` does).
- **The task skips a missing `DESIGN.md`, and the hand-over names `/impeccable document`.** Rejected by the maintainer ("a" for the look decision). The task keeps that act for the case that the look decision did not run.
- **Keep the stop for a missing `PRODUCT.md`** (ADR-0060). Dropped by decision 1 of #467.

## Consequences

- On the `impeccable` path, a look decision for a product with no `PRODUCT.md` asks the maintainer in the session. Outside the world path, a missing `DESIGN.md` asks too. Each answer becomes one commit on the lane branch.
- R3: the commits of the check land only with the change. When the issue ends with no landing, the trunk gets neither `PRODUCT.md` nor `DESIGN.md` from the check. The next look decision asks again.
- R1: until #475 lands, the design review covers only the screens that `review.md` names. A merge of the extract task on any other screen gets no design review. The parity scenario of the Verify phase is the only check of that screen.
- R4: "a change of a token or a component" is a judgment of the agent on the lane diff. A wrong "no change" leaves `DESIGN.md` stale for that change. The task report names the decision and each file that it read.
- A reference of `impeccable` can ask in a step that the overlay does not answer. The design document task then takes its hand-written path, and the extract task completes with no change. The report names the question.
- `init` or `document` in the check needs a session that can ask. A step that cannot ask stops with the setup action of "Missing", as before. An unattended session takes the hand-built path (ADR-0213).
- R7: the Windows check is not done. Decision 6 of #467 plans a Verify pass on Windows by the maintainer, after the landing. The Codex parts are not checked (ADR-0146).
- A change of the questions of `init`, `document`, or `extract` can break the overlay.

## Reconsider when

- `impeccable` changes the steps or the questions of `init`, `document`, or `extract`.
- The design review covers the screens beyond the changed one (#475). The parity scenario can then move into that review.
- A check of `DESIGN.md` against the code exists in `impeccable`, and it fixes the drift.
- The maintainer wants the lane to repair `CONTEXT_STALE`.
