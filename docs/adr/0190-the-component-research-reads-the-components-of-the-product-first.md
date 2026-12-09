# The component research reads the components of the product first

## Date

2026-12-09

## Related

- [Issue #473](https://github.com/ddinkov10/celetis/issues/473): the spec (the body of the issue, `Spec: 2026-12-09`). In this record, "Decisions of the maintainer", "Approaches", "Principles", and "Risks" name parts of it.
- [Issue #467](https://github.com/ddinkov10/celetis/issues/467): the epic. Its comment "Maintainer decision: the component research looks inside the product first" (2026-12-08) is the source of decisions 1 to 3.
- [ADR-0067](0067-component-research-binds-behavior-and-guides-looks.md): the ladder, the record, "Behavior binds, looks guide", and "One research pass". This record adds rung 1 and the outcome. Each other clause of ADR-0067 holds.
- [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md): the lane never runs `extract`. This record narrows that clause: rung 1 runs `extract` as a read.
- [ADR-0186](0186-the-plugin-cites-the-references-of-impeccable-and-states-only-its-changes.md): the overlay form of a lane point. This record adds the case of a row whose file states its own missing case.
- [ADR-0100](0100-agent-browser-checks-run-in-a-background-browser.md): the browser row of the ladder is now rung 4.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): the host files of `component-research/` keep their text, and no Codex check ran.
- [Issue #472](https://github.com/ddinkov10/celetis/issues/472): it changes the same sentence on `extract` in ADR-0060 and in `design/design.md`.
- [ADR-0191](0191-the-lane-keeps-design-md-current-with-init-extract-and-document.md): the lane runs `init` at the check of a look decision, and `extract` also in the extract task. It replaces the parts of the decision on `extract` that said the lane never runs `init` and runs `extract` only at rung 1. The read of rung 1 stays.
- `plugins/celetis/references/procedures/component-research/component-research.md`, "The ladder", "The outcome", and "The record".
- `plugins/celetis/references/procedures/ui/ui.md`, steps 2 and 3.
- `plugins/celetis/references/procedures/design/design.md`, "The lane points".
- `plugins/celetis/skills/plan/SKILL.md`, "Carry the required behaviors", and `plugins/celetis/skills/bug/SKILL.md`, steps 6 and 7.

## Context

The ladder of the component research (ADR-0067) read only sources outside the product. These were catalogs, design systems, and the source of other products. It never asked whether the product already has a component with the same job. So the research could give the build one more implementation of a job that the product already has. In #451 the board had five segmented controls and six empty-state styles. Outside research alone can add a sixth.

## Constraints and evidence

- `impeccable` 4.13.1 (installed): `reference/extract.md` Step 1 finds the design system or the shared UI folder. When none exists, it says to ask with the `AskUserQuestion` tool and wait. Step 2 lists "Multiple implementations of the same concept". It also says "only extract things used 3+ times with the same intent". Steps 3 to 6 plan, build, migrate, and document.
- The same version: Setup step 3 of `SKILL.md` reads `reference/craft-floor.md` immediately before a UI edit. It does not read it for planning-only work. `reference/document.md` puts per-component behavior in the `## Components` section of `DESIGN.md`.
- `celetis issue <n> route <lane>` adds only the labels that the issue lacks, so a second route of the same lane changes nothing.
- Prior art, as the spec records it: Atomic Design (chapter 4) takes an interface inventory once. It shows the inconsistent UI before the team builds the system. GOV.UK asks that a new component is "Unique" and "Consistent". It replicates nothing that the system has, or it has evidence that it is better. The Storybook section of `AGENTS.md` makes a coding agent look up the components to reuse before it edits. Figma Code Connect connects the components of a design file to the components of the repository.

## Decision

- **The research reads the components of the product first.** A new rung 1 of the ladder looks for each component with the job of the problem sentence. A person uses such a component for the same act in the same states, whatever its name. The sources, in order, are the `## Components` section of `DESIGN.md`, and the code of the product. For each component found, the session reads its source and its uses. The rungs of ADR-0067 become rungs 2 to 5.
- **The code is read by `extract` when `impeccable` is installed.** The session runs Steps 1 and 2 of `extract` as an inventory, by its reference. The Celetis changes are these. The rung writes no file and reads no craft floor. Step 1 asks no question. The target is the job of the problem sentence across the whole product. One use counts. No `context` and no other item of "The check" runs. This keeps ADR-0186: the text names `extract` and its reference, and states only these changes. Rung 1 runs only the launch of the skill. So it runs on each path of a look decision, also with no `PRODUCT.md`.
- **Without `impeccable`, the session searches the code itself.** This holds when `impeccable` is missing, its launch fails, or the installed version has no `extract` or no `reference/extract.md`. The search takes the shared UI folder first and then each screen. It looks for the names, the roles, and the elements of the job. It gives no stop and no limit sentence. The `Method:` line of the record names the method and its cause. The plan session chose this line, because the spec says only that the record names the method.
- **Rung 1 runs in the session that talks with the maintainer.** It comes before the reference question, so the question shows what the product has. A child agent that gets the ladder gets rungs 2 to 5. Its brief carries the record of rung 1 and the reply. A session that cannot ask still runs rung 1.
- **The outside rungs still run in each case.** The models and the `(measured)` values stay references, never targets of the build (ADR-0067).
- **One of three outcomes ends the research.** One table in "The outcome" sorts them. *New*: no component has the job, and the research works as before. *Reuse*: one component has it. The change reuses or extends it. Each required behavior that it lacks is a fix of it. The models guide its look, and the design adds no second component. *Drift*: two or more have it, the research names the drift, and the session names the one component that stays. The other components move to it. The `### In the product` list of `## Prior art` records the outcome.
- **The kept component of a drift meets the most required behaviors, and on a tie it has the most uses.** The specify session of #473 set this rule. In `specify`, the approval of the written spec covers the component that stays.
- **The look decision and the plan act on the outcome.** The target of `generate` and of each hand-built variant is the component that stays. The plan changes that component in each task that builds it. It adds a build task for each component that moves. It names the screens of the uses in the Verify phase. The move does not wait for the extract task of #472.
- **A `bug` fix moves no component.** On a drift, the fix changes only the component of the bug. The report names the drift and the component that stays. The session makes a new `feature` issue for the move of the others. The maintainer chose this (see "Decisions of the maintainer"). The plan session made the lookup idempotent. Before `issue create`, the session takes an open issue with the exact title, and then routes that issue. So a repeated run makes no second issue.
- **The clause of ADR-0060 on `extract` is narrowed.** The lane never runs `doctor`. It runs `extract` as the read of rung 1 of the component research. ADR-0191 adds `init` and the extract task. ADR-0060 and ADR-0189 state both uses. #472 also changes this clause. The change that lands second merges the two edits and keeps both uses.
- **A row of the lane points can cite the file that states its missing case.** The overlay form of ADR-0186 had one such case, "Missing" of `design/design.md`. The row of rung 1 cites the ladder, which gives no stop and no limit sentence.

### Decisions of the maintainer

Source: the comment "Maintainer decision: the component research looks inside the product first" (2026-12-08) on the epic #467. The spec of #473 records it. The maintainer "agreed … and asked that the research of the best component still runs and is used". The comment states:

1. "A new first rung: the product's own components. Before the outside models, the research reads the components of the product and its `DESIGN.md` for a component with the same job. The `extract` inventory of decision 1 feeds this rung when `impeccable` is installed."
2. "The outside research still runs, in each case." For one such component, the comment says "the change reuses or extends it". Each required behavior that it lacks "becomes a fix of that shared component". The comment also says "the models guide its look through `impeccable`". The change "improves the one component everywhere, and adds no second one". For two or more, "the research names the drift". "The outside research says which behavior and look is best". The comment adds that "the spec picks the one component that stays and the ones that move to it". For none, "the research works as today".
3. "The models and the measured values stay references, never targets of the build, as today."

On 2026-12-09 the specify session of #473 asked what a `bug` fix does with two or more components. Choice A: the report names the kept component, and the fix moves the others. Choice B: the report names the drift and the kept component. The fix changes only the component of the bug, and the session makes a new `feature` issue for the move. The maintainer replied "B". The spec records the question and the reply.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a UI change improves the component that the product has. So the screens converge and get no more variant.
- Serves: 4 Product neutrality: the text names roles, such as the components of the product and the shared UI folder. Each product keeps its own components.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **An interface inventory as a one-time audit** (Atomic Design). It finds the drift. But it goes stale after the next change, and it runs outside the lane of a change.
- **A check at the proposal of a new component** (GOV.UK). Rung 1 keeps its rule: a second component needs evidence, and the outside research gives it.
- **A Celetis component catalog file.** It goes stale, and `DESIGN.md` is the catalog.
- **A gate check of duplicates.** The gate has no reliable oracle of "the same job".
- **An integration of Storybook or Code Connect.** Each product can name its own tool in its `AGENTS.md`.
- **Run "The check" of `design/design.md` for rung 1.** It would stop rung 1 on a missing `PRODUCT.md`, and rung 1 needs only the launch of the skill.
- **Option A for `bug`: the fix moves the other components.** The maintainer chose B.

## Consequences

- A change of a shared component shows on each screen that uses it. Until #475 adds the review of the screens beyond the changed one, the Verify phase of such a change names those screens. The plan decides how it checks them.
- "The same job" is a judgment of the session. A miss gives a second component. A false match bends a component to a job that it does not have. The reference question shows the list to the maintainer, and the record names the job of each line.
- A product with many screens makes rung 1 longer. The rung reads only the components with the job.
- A `bug` that finds a drift leaves the move as a `feature` issue. The drift stays until that issue lands.
- The text names `extract` and its reference only. A release of `impeccable` that renames Step 1 or Step 2 of `extract` breaks the rung, as ADR-0186 says of each lane point. A missing command or reference file runs the own search of the session.
- Windows is not checked in the lane of #473 (decision 6 of #467). Codex is not checked (ADR-0146).

## Reconsider when

- `impeccable` changes Step 1 or Step 2 of `extract`, or removes the reference.
- A gate check can judge "the same job" with a reliable oracle.
- The maintainer wants a `bug` fix to move the other components.
