# Without impeccable the look decision takes the hand-built path with the quality bar

## Date

2026-12-20

## Related

- [Issue #471](https://github.com/ddinkov10/celetis/issues/471): the spec (the body of the issue, `Spec: 2026-12-09`). It is gap 2 of [epic #467](https://github.com/ddinkov10/celetis/issues/467). In this record, "Approaches", "Prior art", and "Risks" name parts of it.
- [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md): the maintainer picks each look. An unattended session picks itself (ADR-0213). This record replaces its decision "A missing `impeccable` stops a look decision and skips the review", and the two Consequences of a missing `impeccable`.
- [ADR-0159](0159-the-hand-built-prototype-picks-in-one-ask.md): this record replaces the end of decision 3 (the hand-over says that no craft floor was loaded). It also replaces the last sentence of decision 10 (a failed `impeccable` check still stops a look decision).
- [ADR-0164](0164-a-look-decision-can-create-or-replace-the-visual-world.md): this record replaces the sentence "Mobile has no hand-built form" of decision 2.
- [ADR-0186](0186-the-plugin-cites-the-references-of-impeccable-and-states-only-its-changes.md): the quality bar is in Celetis words and restates no line of the craft floor.
- [ADR-0188](0188-the-build-of-ui-code-uses-impeccable-and-ends-with-its-finish-reviewer.md): this record replaces the build-task sentence of "A missing part prints one line and the lane goes on".
- [ADR-0191](0191-the-lane-keeps-design-md-current-with-init-extract-and-document.md): a missing `PRODUCT.md` of an installed `impeccable` runs `init`, and the extract pass keeps its one line.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work.
- `plugins/celetis/references/procedures/ui/quality-bar.md`, "Missing" and "The craft floor" of `plugins/celetis/references/procedures/design/design.md`, "The two paths" of `plugins/celetis/references/procedures/ui/look-decision.md`, "The build tasks" of `plugins/celetis/references/procedures/design/build.md`, and "Without `impeccable`" of `plugins/celetis/references/procedures/design/review.md`.
- [ADR-0213](0213-a-project-can-run-unattended.md): an unattended session picks a look itself.

## Context

With no `impeccable`, a UI change had one of three results:

- A web look decision stopped and asked for an install or a repair.
- A hand-built variant loaded no craft floor, and the hand-over only said so.
- A build task and the design review had no bar. The review printed one line and did not run.

So the lane either stopped, or built UI with no written quality bar. Decision 2 of epic #467 is the need. The maintainer chose option A on 2026-12-08, in the section "Maintainer decisions" of [epic #467](https://github.com/ddinkov10/celetis/issues/467). It says that the hand-built path takes a quality bar of its own in the plugin, with craft rules and anti-patterns, "not today's bar alone". In the specify session of #471 on 2026-12-09, the maintainer picked approach A of the spec with the reply "A". The spec of [issue #471](https://github.com/ddinkov10/celetis/issues/471) records it in its line "**Source:**".

## Constraints and evidence

- `impeccable` 4.13.1 (installed): Setup step 3 of `SKILL.md` says to read `reference/craft-floor.md` before any UI edit. The file has a "Verify" list and a "Refuse" list. A pinned brief or the committed visual world overrides each line except a ban.
- ADR-0186: Celetis text cites the references of `impeccable` and restates none of their content. The installed skill folder has no licence file, so a copy has no licence to cite.
- Prior art (the spec, "Prior art"): gstack (main `7eecfa5`) owns one catalog of design rules in its own voice. Every review renders from it, and `impeccable` is an optional engine. The skill `frontend-design` of anthropics/skills (`c82f95b`) lists the traits of a generated page, and lets the words of the brief win. The Vercel Web Interface Guidelines (`434b7f9`) are a checklist of concrete rules that a command reviews a file against. WCAG 2.2 gives SC 1.4.3, SC 1.4.11, and SC 2.5.8. The Apple and Android guides give the touch targets of 44 pt and 48 dp.
- Check of the wording: the 5-word phrases of each added line of `ui/quality-bar.md` were compared with four sources. They are the craft floor of `impeccable`, `frontend-design`, the Vercel README, and the catalog of gstack. One phrase of the craft floor matched, and its line was reworded. No line has the wording of a source.
- No shell command, no path separator, and no `open` is in the added text, so the same text serves macOS and Windows.

## Decision

- **The quality bar is a module of the plugin.** `ui/quality-bar.md` has checks on the rendered result ("Verify"). It also has a list of generic defaults to refuse ("Refuse"), for web, mobile, and desktop. It is in Celetis words. A rule of `DESIGN.md` or of the brief beats an item of "Refuse", and an accessibility minimum of "Verify" is never beaten. A rule of a product that breaks such a minimum goes into the hand-over. A terminal variant keeps the terminal text of `PICKER.md`. On a new or replaced visual world, a world variant is the product for the palette and font items of "Refuse".
- **"Missing" is decided at each lane point, by one rule.** `impeccable` is missing at a lane point in three cases. The skill list has no `impeccable`. Its launch fails or the host refuses it. Or the installed version lacks a command, a CLI verb, or a reference file of that lane point. The source of the craft floor is the quality bar where `impeccable` is missing at that lane point, and `craft-floor.md` elsewhere. One write never loads both. So one change can use the craft floor at its look decision and the bar at its design review. An old version that lacks `generate` takes the bar at its look decision.
- **A look decision with no `impeccable` takes the hand-built path and stops for no setup.** This holds for each web column, the whole web app, and a mobile visual world. Each variant meets the bar. Step 1 shows the line of "Missing" with the cause and the setup action as information. The hand-over and the record of the prototype hold it. With an installed `impeccable`, a missing `PRODUCT.md` runs `init` (ADR-0191), and a missing browser keeps its stop.
- **A build task reads the bar before its first UI edit.** Its task reviewer checks the report line and the diff against the bar, and names each finding. Each brief carries the path of the bar.
- **The design review checks the rendered screen against the bar.** It fixes each finding that keeps the direction, in at most two rounds, with no refine command and no `detect`. A finding that needs a new look goes into the report. With no browser or simulator, it checks the code only. The review adds no stop and no hold.
- **With `impeccable` installed and working, nothing changes.** Its craft floor applies and the bar does not load. The extract pass (ADR-0191), the motion pass, the finish review, and the `detect` scenario keep their one line when `impeccable` is missing.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a UI change with no `impeccable` reaches the trunk, and its variants and code meet a written bar.
- Serves: 2 Autonomous steps: a missing `impeccable` is no stop and no hold. The hand-over and the reports carry the cause.
- Serves: 4 Product neutrality: the bar names roles, and the `DESIGN.md` of each product beats its "Refuse" list.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **B. Copy the Vercel guidelines word for word (MIT).** Rejected: web only, no list of generic defaults, and about 19 KB, over the limit of a module.
- **C. Adapt the craft floor of `impeccable` (Apache-2.0), as gstack partly does.** Rejected: it breaks ADR-0186, and two copies of one list drift apart.
- **Require `frontend-design` as the fallback skill.** Not offered: it is one more optional install, so it is no bar of the plugin, and it does not cover mobile and desktop.
- **The earlier rule: stop the look decision, and build with no bar.** Dropped: it left the maintainer with a stop or with generic work.
- **A flag for the whole session in place of a rule at each lane point.** Dropped: the check already decides "missing" for each lane point, and one change can have both sources.
- **A design lint script or a slop score (gstack has both).** Not now: the maintainer's review of the landed screen is the proof of the bar.

## Consequences

- R1. A weaker bar. Agent text with no detector is weaker than `impeccable` with its hook and `detect`. The review of the landed screen by the maintainer is the only proof.
- R2. The whole-app path with no `impeccable` is new. No run of a hand-built diagnosis and skeleton existed before this change. Its mechanical scan does not run, and the post says so.
- R6. A `DESIGN.md` rule that fails an accessibility minimum of "Verify" is not obeyed. The finding goes into the hand-over.
- A pattern that the screens of the product already use, and that the change keeps, is no finding. A check can name it as a finding of today. So the review does not redesign the product (ADR-0060).
- The bar and the craft floor can disagree on a line. A change with both sources has two rule sets, one for each lane point.
- Windows and macOS use the same text. The maintainer runs the Verify phase on Windows (decision 6 of epic #467).
- OpenCode is not checked beyond the reading runs of the issue, and no Codex check ran (ADR-0146).

## Reconsider when

- `impeccable` ships a licence and a stable list, so a shared source can replace the bar.
- The review of landed screens shows that the bar misses defects that the craft floor of `impeccable` finds.
- A host gives a check that the plugin can run on a rendered page with no `impeccable`.
- A host or `impeccable` makes the check of "missing" unreliable.
