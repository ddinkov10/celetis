# A motion pass builds the motion of a UI change

## Date

2026-12-09

## Related

- [Issue #407](https://github.com/ddinkov10/celetis/issues/407): the intent and the spec. The maintainer decision is in [the Intent comment](https://github.com/ddinkov10/celetis/issues/407#issuecomment-7260891251).
- [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md): "The review refines and never redesigns" stays. The design review runs no command that changes the direction.
- [Issue #441](https://github.com/ddinkov10/celetis/issues/441): the motion pass runs the "Verify" of `animate` 4.13.1. Its spec (the issue body, `Spec: 2026-12-03`) holds the maintainer's pick of option A, and its plan is the comment [Plan](https://github.com/ddinkov10/celetis/issues/441#issuecomment-7386571194).
- [ADR-0186](0186-the-plugin-cites-the-references-of-impeccable-and-states-only-its-changes.md): the text cites `animate.md` and names only the changes of the pass.
- [ADR-0111](0111-a-security-review-runs-security-audit-on-a-trust-boundary-change.md): the security-review task still comes after the design-review task.
- [ADR-0188](0188-the-build-of-ui-code-uses-impeccable-and-ends-with-its-finish-reviewer.md): the finish-review task comes between the design review and the security review.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work.
- [ADR-0158](0158-a-prototype-branch-stays-on-origin-after-the-landing.md) and [ADR-0159](0159-the-hand-built-prototype-picks-in-one-ask.md): the pass reads the motion of the pick from the prototype branch on `origin`.
- The files of the decision: `plugins/celetis/skills/plan/SKILL.md` and `plugins/celetis/references/procedures/design.md`.

## Context

The design review after the build never runs `animate`. The reason is that `animate` changes the direction, and the review may only refine (ADR-0060). `audit` checks only motion sensitivity, expensive animations, and `will-change` overuse. So the motion of a UI change was only what its build task wrote. The maintainer decided that impeccable owns the look, the design, and the motion. Emil Kowalski's vendored text stays for the prototype flow and the selection (#406).

## Constraints and evidence

- Prior art, read 2026-11-29 for the spec. gstack audits motion as one category inside the design review and makes only minimal fixes (https://raw.githubusercontent.com/garrytan/gstack/main/design-review/SKILL.md). Carbon Design System treats motion as its own design concern, with a strategy step and duration and easing tokens (https://carbondesignsystem.com/elements/motion/overview/). Emil Kowalski's skills use one skill to build motion (`animate`) and another to review it (`review-animations`), as separate passes (https://raw.githubusercontent.com/emilkowalski/skills/main/README.md). The Material 3 and Apple HIG motion pages returned no body text.
- impeccable 4.8.0, the installed copy of 2026-11-29. That copy is not tracked in this repository, so its facts are quoted here:
  - `animate` is a command of the Commands table, category Enhance, with the reference `reference/animate.md`.
  - `animate.md` has the steps "Set the motion thesis", "Timing and easing", "Implement to the runtime", "Accessibility and control", and "Verify". Its timing values are 100-150 ms for feedback, 150-300 ms for a state change, 300-500 ms for a layout or overlay, and 500-800 ms for a focal entrance. An exit is faster than an entrance.
  - `animate.md` says "Ask only when a material constraint cannot be inferred" and "Do not animate a static area merely because it exists".
  - The skill text of impeccable says "Refinement preserves; redesign replaces."
- The Playwright MCP server of 2026-11-29 (`npx @playwright/mcp@latest --isolated --headless`) has `browser_emulate_media` with `reducedMotion` set to `reduce` or `no-preference` or `null`. Its `browser_evaluate` takes a function. A probe of 2026-11-29 in headless Chromium showed that `document.getAnimations()` held a CSS transition with a duration of 300 ms, and that the list was empty 900 ms later. `document.getAnimations()` returns the Animation objects in effect, and it covers CSS animations, CSS transitions, and Web Animations (https://developer.mozilla.org/en-US/docs/Web/API/Document/getAnimations).
- impeccable 4.13.1 (engine 0.1.35), read 2026-12-03 for the spec of #441. The "Verify" section of `reference/animate.md` starts with two captures by the CLI verb `motion-capture` (normal, and with `--reduced-motion`), then a fresh `impeccable-motion-reviewer` sub-agent with the dispositions `ship`, `fix`, and `recapture`, two rounds at most. With no sub-agent capability, the session runs `reference/degraded/motion-reviewer.md` (https://github.com/pbakaus/impeccable/blob/skill-v4.13.1/.claude/skills/impeccable/reference/animate.md).
- A probe of the plan of #441 (2026-12-03): `motion-capture file:///<fixture>/index.html --click '#t' --region '#box' --out-dir <dir>` exited 0 in about 2 s. It wrote nine frames, `filmstrip.png`, and `report.json`, whose JSON holds `"viewport":{"width":1000,"height":760}`. The verb has no viewport flag, needs a click, hover, or key step, and waits up to 10 s for the page to rest (https://github.com/pbakaus/impeccable/blob/engine-v0.1.35/crates/browser/src/motion.rs).

## Decision

A `plan` run adds a motion-pass task to a web or mobile UI change that adds or changes motion. The task comes after the build tasks and before the design-review task. The order of the last tasks is the motion pass, the design review, the finish review (ADR-0188), the security review, and then the Verify phase. On the world path, the design document task comes after the finish review and before the security review (ADR-0164).

The condition holds when the spec names motion, when the picked variant of the `## Prototype` record has motion, or when the plan edits motion code. A change that only removes motion gets no pass. A desktop or terminal change gets no pass. A child of a whole-app epic gets its own pass for its own motion.

The pass runs `animate` on the elements of the change, by these rules:

- The thesis input is the motion of the pick, read from the code of the picked variant on the prototype branch at the commit of the record, the motion that the spec names, and the motion tokens of `DESIGN.md`. With no pick, or with no prototype branch, the input is the spec and the code of the build tasks.
- The picked motion binds. The pass keeps what moves, its direction, and its character. It sets only what the pick leaves open. A finding that the picked motion is wrong goes to the task report as a finding that needs a new look.
- The pass adds no motion outside the elements of the change. It changes no color, type, layout, or copy. A motion opportunity outside the change goes to the task report.
- It uses the motion tokens of `DESIGN.md` first. With no such token, it uses the values of `animate`. A new or changed token is named in the task report.
- Where `animate` would ask a question, the pass asks none. It records the open constraint in the task report, and it takes the value that the spec and `DESIGN.md` support.
- It adds no dependency. It uses the motion means of the existing stack, or the one that the plan names.
- It runs no `polish`. The design review that follows is the hand-off.
- On the web, the check is the "Verify" section of `animate` (maintainer, option A of #441). For each motion of the thesis, the pass runs `motion-capture` twice, normal and with `--reduced-motion`, with the same URL, interaction, and region. Then the motion reviewer of `animate` reviews the captures, and the pass acts on its disposition, in at most two rounds.
- The degraded reviewer of `animate` runs in the session when the session has no sub-agent capability, when the reviewer cannot start, or when its return stays empty or incomplete after one respawn. The task report names the substitution and its cause. `animate` itself names only the first case. The spec of #441 adds the other two, so that a reviewer that cannot start never leaves the pass with no review.
- A motion that no click, hover, or key step triggers, a motion on a page that does not rest, a motion whose capture exits non-zero, and a motion whose frames stay invalid after a recapture get no capture. The pass checks such a motion on the code, and the task report names it with its cause.
- The pass commits no file under `.impeccable/`, and it removes the untracked files that it wrote there.
- On mobile, the check is on the code, by the native mode of `animate`.

When `impeccable`, `animate`, or a reference file of the pass is missing, or the `context` run fails, the pass prints `design: impeccable is not available; the motion pass does not run.` When no motion gets a capture, for example because the page does not load, asks for a sign-in, or `motion-capture` is missing, the pass prints `design: the motion pass reads no page; <cause>.` and checks the code. The pass then goes on with no PASS and no hold. The motion pass never stops the build and never holds the lane.

The design review still runs no command that changes the direction. The finish review follows it, and the security review comes after both (ADR-0060, ADR-0111, and ADR-0188).

The procedure is the section "The motion pass" of `plugins/celetis/references/procedures/design.md`. The task text is in `plugins/celetis/skills/plan/SKILL.md`.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the motion that a change needs is built to a standard before the landing, and the captures and the reviewer give evidence of it.
- Serves: 2 Autonomous steps: the pass asks no question and adds no hold; a missing impeccable, or a page with no capture, prints one line.
- Serves: 4 Product neutrality: the text names roles (the design document, the motion tokens, the pick), and each product chooses its own motion means.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **B. The design review runs `animate`.** Rejected. The review never runs a command that changes the direction, and the step would mix refinement and redesign in one pass, as the gstack pattern does.
- **C. Each build task that adds motion runs `animate`.** Rejected. Each such task would carry the impeccable check and its missing path, and the plan would have no single place for the thesis of the change.
- **D. Install the `emil` plugin and run its `animate` and `review-animations`.** Rejected by the maintainer's decision. impeccable owns the motion, and the strict review is not part of this change.
- **E. The check in the background browser** (the web check of this decision until 2026-12-03). The pass read `document.getAnimations()` in the background browser at each size of the platform row, and emulated reduced motion with `browser_emulate_media`. Dropped by the maintainer's pick of option A in the spec of #441 (2026-12-03): it kept the pass off its reference, because `animate` 4.13.1 names its own captures and reviewer.

## Consequences

- A web or mobile UI change that adds or changes motion gets its motion built by a pass with its own task report: the thesis, each new or changed token, each open constraint, and each finding that needs a new look.
- A plan gets one more task for such a change, and that task costs one agent pass.
- A rename of `animate`, or a move of `animate.md` or `degraded/motion-reviewer.md`, counts as missing, and the pass prints its one line.
- `motion-capture` runs at a fixed 1000×760 viewport (the probe of #441), so the other sizes of the platform row get no capture. Sampled frames do not prove smoothness on a slow device.
- A motion that no click, hover, or key step triggers gets only a check on the code. Examples are a load entrance, a scroll reveal, a route change, and a timer or data change.
- The condition is a judgment of `plan`. A change whose spec does not name motion, and whose plan does not edit motion code, gets no pass.
- The gate checks the citations and the headings, not the behavior. The runtime proof is a Verify scenario of a plan that has the motion-pass task.
- No Codex work was done.

## Reconsider when

- impeccable renames `animate` or changes `animate.md` in a way that the pass text does not match.
- The motion quality still disappoints. The strict review (`review-animations`) is the later layer.
- `motion-capture` gets a viewport flag or a trigger for a motion with no click, hover, or key step.
- A host gives a check of smoothness on a slow device.
