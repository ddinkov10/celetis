# A motion pass builds the motion of a UI change

## Date

2026-11-29

## Related

- [Issue #407](https://github.com/ddinkov10/celetis/issues/407): the intent and the spec. The maintainer decision is in [the Intent comment](https://github.com/ddinkov10/celetis/issues/407#issuecomment-7260891251).
- [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md): "The review refines and never redesigns" stays. The design review runs no command that changes the direction. This record replaces no part of ADR-0060.
- [ADR-0080](0080-a-look-decision-bypasses-the-page-csp-on-its-own-browser-tab.md): "The tab rules" stay. The motion-pass check is one more site that never gets the CSP-bypass call.
- [ADR-0100](0100-agent-browser-checks-run-in-a-background-browser.md): the motion-pass check is a background-browser row. Its row count changes in `## Supersedes`.
- [ADR-0111](0111-a-security-review-runs-security-audit-on-a-trust-boundary-change.md): the security-review task still comes after the design-review task.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work.
- [ADR-0158](0158-a-prototype-branch-stays-on-origin-after-the-landing.md) and [ADR-0159](0159-the-hand-built-prototype-picks-in-one-ask.md): the pass reads the motion of the pick from the prototype branch on `origin`.
- The changed files: `plugins/celetis/skills/plan/SKILL.md`, `plugins/celetis/references/procedures/design.md`, `plugins/celetis/references/procedures/browser.md`, and `plugins/celetis/README.md`.

## Supersedes

- [Agent browser checks run in a background browser, and only the pick opens a window](0100-agent-browser-checks-run-in-a-background-browser.md), in part: the sentence of "One table of acts" that says "Five rows use the background browser" and "The sixth row, the pick and its sign-in, uses the window browser." The table of `browser.md`, "The acts", now has six background rows, because the row "The check on the running page" of the motion pass joins them. The pick row is the seventh row, and it stays the only window row. The other clauses of that bullet stand.

## Context

The design review after the build never runs `animate`. The reason is that `animate` changes the direction, and the review may only refine (ADR-0060). `audit` checks only motion sensitivity, expensive animations, and `will-change` overuse. So the motion of a UI change was only what its build task wrote. The maintainer decided that impeccable owns the look, the design, and the motion. Emil Kowalski's vendored text stays for the prototype flow and the selection (#406).

## Constraints and evidence

- Prior art, read 2026-11-29 for the spec. gstack audits motion as one category inside the design review and makes only minimal fixes (https://raw.githubusercontent.com/garrytan/gstack/main/design-review/SKILL.md). Carbon Design System treats motion as its own design concern, with a strategy step and duration and easing tokens (https://carbondesignsystem.com/elements/motion/overview/). Emil Kowalski's skills use one skill to build motion (`animate`) and another to review it (`review-animations`), as separate passes (https://raw.githubusercontent.com/emilkowalski/skills/main/README.md). The Material 3 and Apple HIG motion pages returned no body text.
- impeccable 4.8.0, the installed copy named by `design.md`, "The commands". That copy is not tracked in this repository, so its facts are quoted here:
  - `animate` is a command of the Commands table, category Enhance, with the reference `reference/animate.md`.
  - `animate.md` has the steps "Set the motion thesis", "Timing and easing", "Implement to the runtime", "Accessibility and control", and "Verify". Its timing values are 100-150 ms for feedback, 150-300 ms for a state change, 300-500 ms for a layout or overlay, and 500-800 ms for a focal entrance. An exit is faster than an entrance.
  - `animate.md` says "Ask only when a material constraint cannot be inferred" and "Do not animate a static area merely because it exists".
  - The skill text of impeccable says "Refinement preserves; redesign replaces."
- The Playwright MCP server of 2026-11-29 (`npx @playwright/mcp@latest --isolated --headless`) has `browser_emulate_media` with `reducedMotion` set to `reduce` or `no-preference` or `null`. Its `browser_evaluate` takes a function. A probe of 2026-11-29 in headless Chromium showed that `document.getAnimations()` held a CSS transition with a duration of 300 ms, and that the list was empty 900 ms later. `document.getAnimations()` returns the Animation objects in effect, and it covers CSS animations, CSS transitions, and Web Animations (https://developer.mozilla.org/en-US/docs/Web/API/Document/getAnimations).

## Decision

A `plan` run adds a motion-pass task to a web or mobile UI change that adds or changes motion. The task comes after the build tasks and before the design-review task. The order of the last tasks is the motion pass, the design review, the security review, and then the Verify phase.

The condition holds when the spec names motion, when the picked variant of the `## Prototype` record has motion, or when the plan edits motion code. A change that only removes motion gets no pass. A desktop or terminal change gets no pass. A child of a whole-app epic gets its own pass for its own motion.

The pass runs `animate` on the elements of the change, by these rules:

- The thesis input is the motion of the pick, read from the code of the picked variant on the prototype branch at the commit of the record, the motion that the spec names, and the motion tokens of `DESIGN.md`. With no pick, or with no prototype branch, the input is the spec and the code of the build tasks.
- The picked motion binds. The pass keeps what moves, its direction, and its character. It sets only what the pick leaves open. A finding that the picked motion is wrong goes to the task report as a finding that needs a new look.
- The pass adds no motion outside the elements of the change. It changes no color, type, layout, or copy. A motion opportunity outside the change goes to the task report.
- It uses the motion tokens of `DESIGN.md` first. With no such token, it uses the values of `animate`. A new or changed token is named in the task report.
- Where `animate` would ask a question, the pass asks none. It records the open constraint in the task report, and it takes the value that the spec and `DESIGN.md` support.
- It adds no dependency. It uses the motion means of the existing stack, or the one that the plan names.
- It runs no `polish`. The design review that follows is the hand-off.
- On the web, the check runs on the running page in the background browser, at each size of the platform row. The check reads `document.getAnimations()` in the same call as each trigger, and it checks the reduced-motion path with `browser_emulate_media`. It opens no tab with the CSP-bypass call.
- On mobile, the check is on the code, by the native mode of `animate`.

When `impeccable` or `animate` is missing, or the background browser is missing, busy, or failing, or the page asks for a sign-in, the pass prints one line of `design.md`, "Missing". The pass then goes on with no PASS and no hold. The motion pass never stops the build and never holds the lane.

The design review still runs no command that changes the direction. It stays the last review before the security review (ADR-0060 and ADR-0111).

The procedure is the section "The motion pass" of `plugins/celetis/references/procedures/design.md`. The task text is in `plugins/celetis/skills/plan/SKILL.md`. The row of the motion-pass check is in `plugins/celetis/references/procedures/browser.md`, "The acts".

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1 Intent to release: the motion that a change needs is built to a standard before the landing.
- Serves: 2 Autonomous steps: the pass asks no question and adds no hold; a missing impeccable prints one line.
- Serves: 4 Product neutrality: the text names roles (the design document, the motion tokens, the pick), and each product chooses its own motion means.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **B. The design review runs `animate`.** Rejected. The review never runs a command that changes the direction, and the step would mix refinement and redesign in one pass, as the gstack pattern does.
- **C. Each build task that adds motion runs `animate`.** Rejected. Each such task would carry the impeccable check and its missing path, and the plan would have no single place for the thesis of the change.
- **D. Install the `emil` plugin and run its `animate` and `review-animations`.** Rejected by the maintainer's decision. impeccable owns the motion, and the strict review is not part of this change.

## Consequences

- A web or mobile UI change that adds or changes motion gets its motion built by a pass with its own task report: the thesis, each new or changed token, each open constraint, and each finding that needs a new look.
- A plan gets one more task for such a change, and that task costs one agent pass.
- The text is written against impeccable 4.8.0. A rename of `animate` counts as missing, and the pass prints its one line.
- A headless browser shows CSS and Web Animations. A motion that a script drives frame by frame shows only in its end state. Smoothness on a real device is not proven.
- The condition is a judgment of `plan`. A change whose spec does not name motion, and whose plan does not edit motion code, gets no pass.
- The gate checks the citations and the headings, not the behavior. The runtime proof is a Verify scenario of a plan that has the motion-pass task.
- No Codex work was done.

## Reconsider when

- impeccable renames `animate` or changes `animate.md` in a way that the pass text does not match.
- The motion quality still disappoints. The strict review (`review-animations`) is the later layer.
- A host gives a headless check of smoothness, or a frame-by-frame motion becomes common in the products that use Celetis.
