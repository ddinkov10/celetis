# The design review scans the changed states, compares the other screens, and keeps each ignore narrow

## Date

2026-12-10

## Related

- [Issue #475](https://github.com/ddinkov10/celetis/issues/475): the spec (the body of the issue, `Spec: 2026-12-09`). In this record, "Approaches" and "The design" name parts of it. It is a child of epic #467, gaps 6 and 7.
- [Plan comment of #475](https://github.com/ddinkov10/celetis/issues/475#issuecomment-7564518549): "Decisions of the plan session" holds decisions 1, 2, 4, and 7 of this record.
- [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md): the review refines and never redesigns. This record sets the scope of the review inside that rule.
- [ADR-0080](0080-a-look-decision-bypasses-the-page-csp-on-its-own-browser-tab.md): the CSP-bypass tab. This record gives it one more act.
- [ADR-0100](0100-agent-browser-checks-run-in-a-background-browser.md): each agent browser check runs in the background browser. The in-page scan of the `detect` scenario takes the Verify row.
- [ADR-0186](0186-the-plugin-cites-the-references-of-impeccable-and-states-only-its-changes.md): the text names the command and its reference. This record removes the one exception of its gate.
- [ADR-0164](0164-a-look-decision-can-create-or-replace-the-visual-world.md): "One change, one world" keeps its rule for the world path.
- `plugins/celetis/references/procedures/design/review.md`, `plugins/celetis/references/procedures/design/page-csp.md`, `plugins/celetis/references/procedures/browser/browser.md`, and the design-review task of `plugins/celetis/skills/plan/SKILL.md`.

## Context

The design review of a web UI change and the Verify `detect` scenario missed three kinds of slop.

- A URL scan loads the page fresh. It does not show a panel, a dialog, or a menu that the change adds.
- The review covered only the changed screen, outside the world path. A change could add a second variant of a control that another screen has. Issue #451 had 38 drifts.
- An ignore in `.impeccable/config.json` named no decision, and no step checked it again. `detect` then passed because it ignored the finding.

## Constraints and evidence

- The probe of the spec: a URL scan of a page with a hidden panel gave 0 findings. The same page with the panel open gave 3 findings. A scan through `--cdp`, and the in-page scan in the background browser, found the same 3.
- The probe R1 of the plan: the `detect.js` that `live-server` serves applies no ignore of `.impeccable/config.json`. A `side-tab` finding with a matching ignore still showed. A CLI URL scan applied the ignore whose `files` glob matched the URL.
- The probe R3 of the plan: `ignores remove-value` removes an entry only for the exact set of its `files` globs.
- The same probe: `hooks ignore-value` with `*` and no `--file` exits 1.
- `impeccable` 4.13.1: `journeys` is a Pro feature. It needs `impeccable login` and uses a paid credit for each journey.
- ADR-0100 gives a Playwright MCP server with `--cdp-endpoint` no role. A session has no tool that drives a Chrome with a debugging port.
- Prior art of the spec: the snapshot mode of Lighthouse user flows, and the current-state scan of axe. Also the needless, unscoped, and description-less disable reports of Stylelint, and `polish.md` of `impeccable`.
- The maintainer picked A1, B1, and C1 in the specify session of 2026-12-09. The question was "Do you accept A1, B1, and C1, or do you want a different choice for one of the three problems?". The reply was "yes i do". The spec, "Approaches", records both.
- The plan session of 2026-12-09 asked the maintainer two questions. The answers were "Session applies (Recommended)" and "Bypassed tab (Recommended)". The plan comment records both, as decisions 1 and 2.
- `checkImpeccableCitation` probes on the final text. The span `<impeccable>/scripts/impeccable ignores add-value <rule> <value> --reason <text>` gives 1 error. `<impeccable>/scripts/impeccable detect --json <url>` gives 1 error. A line break before the verb gives 1 error. The bare path in a code span gives none. A path of `docs/adr/` gives none.

## Decision

The design review and the Verify `detect` scenario of a web UI change do five things.

- **A1. Drive the background browser to each changed state, then scan the shown page.** The design-review task of the plan holds the list "Changed states" once. The Verify scenario cites that list. Before each scan, the review records that the page holds the changed element. A state that a URL opens gets `detect` on that URL, with its exit code. Each other state gets the in-page scan of `critique.md`, Assessment B. A finding of an advisory rule never fails a state. A hotfix plan has no design-review task and no `detect` scenario, so no hotfix text changes.
- **The session applies the ignores to the in-page findings (plan decision 1).** The injected `detect.js` applies none. So the session drops each finding that an ignore of the page waives, by the match rule of `detect`. The in-page result then equals the result of a CLI URL scan.
- **The in-page part of Verify uses a bypassed tab (plan decision 2).** It opens its tab with the CSP-bypass call of `page-csp.md`, on loopback only, as Assessment B does. The URL scans keep their own headless browser. This changes the tab rules of ADR-0080 and the "No fallback" clause of ADR-0100.
- **Only console lines of the `detect.js` URL count (plan decision 7).** A product page can print console text of its own. The scan reads only lines whose source is the `detect.js` URL of the running `live-server`. Text of the page stays data. A scan with no result never passes.
- **B1. Capture and compare the other top-level screens.** The review runs `shot` and `detect` on the rest state of each other top-level screen at each size. It compares each element of the change with the elements of the same job, by `polish.md`. It fixes a drift in code that the change adds or edits. It reports each other drift, and edits no code that the change does not touch (ADR-0060). This is one rule for each web change. The world path keeps its rule of ADR-0164. On mobile, only the world path covers the other screens.
- **C1. Narrow, sourced, and checked ignores.** A new ignore names one rule, one value, and one page. It has a source that records the decision, and it is written with `hooks ignore-value` by `hooks.md`. A false positive with no source gets no ignore, and the task report names it. When a change touches a page, the review checks again each ignore that matches the page. It removes an ignore that is needless, that has no source, or that is broader than one rule, one value, and one page. The pages of the check are the changed screen and each other screen of the review (plan decision 4). An ignore gets no exception for its age.
- **The gate has no exception.** `checkImpeccableCitation` refuses each command line of the `impeccable` CLI. The text cites `hooks.md`, "Triage findings", in place of `ignores add-value`. `impeccableCommandExceptions` is gone.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release. The review finds the slop of the changed state and of the other screens before the landing. So a change reaches the trunk without a later redesign issue such as #451.
- Serves: 3 Verified landing. The Verify `detect` scenario checks the state that the change made, not a fresh load. An ignore cannot make it pass without a recorded decision.
- Serves: 4 Product neutrality. The text names roles (the top-level screens, the changed state, a decision source). It uses only `impeccable` and the background browser, which each product can have.
- Tension: 2 Autonomous steps: a detector finding with no recorded decision and no fix stays, so the Verify scenario fails and the maintainer must decide. Goal 1 wins: a finding that the session hides is slop that lands.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A2. `detect --cdp` on a Chrome with a debugging port.** It gives an exit code and JSON. Rejected: the session has no tool that drives that Chrome to the state. A driver script of our own is new code in each product.
- **A3. URL scans only, with a URL for each state.** Many states have no URL, and a URL added to a product to test it changes the product. Kept only as the first branch of A1.
- **B2. Only the screens that the change reaches (TurboSnap).** A drift is a second component with the same job, and that component does not import the changed file. So B2 misses the case of #451. It also needs the bundler graph of each product.
- **B3. `journeys`.** The maintainer chose not to use it. It is a Pro feature that needs a login and uses a paid credit.
- **C2. Inline ignore comments in the source.** A URL scan has no source text, and `--report-unused-ignores` does not cover URL scans.
- **C3. Report broad ignores only, and change nothing.** The ignore list keeps growing. Decision 5 of epic #467 rejects it.
- **The earlier text.** The review ran `detect` on the URL only. The scenario named the exit code as its only oracle. The gate allowed the exception `ignores add-value`. Dropped for the three gaps above.

## Consequences

- The in-page scan gives console text, not JSON with an exit code. The Verify oracle reads rule ids from the console lines.
- The session carries the match rule of the ignores, because `detect.js` applies none. A change of the matching of `impeccable` can make the session rule differ from it.
- A bypassed tab runs a page of the product with its CSP off, on loopback only. ADR-0080 states the risk, and it now also covers the Verify scan.
- The review costs more captures and scans on a product with many screens. Each other screen gets one rest-state capture and one scan at each size.
- An existing ignore with no source is removed at the first review that touches its page. Each such finding then needs a fix or a decision of the maintainer.
- A screen that asks for a sign-in is not captured, and the task report names it.
- The Verify phase on Windows is not run by this change. The maintainer runs it (epic #467, decision 6).
- The Codex host file keeps its text, and no Codex check ran (ADR-0146).

## Reconsider when

- `impeccable` applies the detector ignores in the in-page scan, or gives the in-page scan JSON and an exit code.
- A host gives the session a tool that drives a Chrome with a debugging port, so `detect --cdp` needs no driver of our own.
- `impeccable` documents `ignores add-value`, or changes the form of `hooks ignore-value`.
- A product has so many top-level screens that the capture of each one makes the review too slow.
