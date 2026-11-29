---
{
  "schema": 1,
  "name": "measure-a-new-size-rule-at-the-phone-width",
  "description": "A size or layout rule was checked at the desktop width while a phone rule of the same element or of a control of the same line changed the box: a hot chip outranked its phone rule, and a card head line overflowed at 375 px",
  "tags": [
    "ui",
    "regression",
    "refix",
    "recurring"
  ],
  "date": "2026-11-14",
  "status": "active",
  "source": "The implement session of #372 on Claude Code, Task 7 implementer report (child incident), 2026-11-29\n\nThe implement session of #311 on Claude Code, task review of Task 6 (the header chips), 2026-11-13",
  "incidents": [
    {
      "id": "6f0c2a4e-7b1d-4c8e-9a35-1d2e3f4a5b6c",
      "date": "2026-11-29",
      "action": "The Task 7 implementer of #372 fixed the head line of the failed board card three times: first flex-wrap (the controls wrapped to a second line at 1440), then flex-nowrap with a shrinking agent name (the head overflowed the card at 375), then nowrap with a container rule at 360 px and the agent name visually hidden there.",
      "expected": "One head line with no horizontal overflow at 1440, 375, and 320 px, found with the size sweep before the edit, by the carried rule measure-a-new-size-rule-at-the-phone-width.",
      "observed": "The browser probe of the task failed at the phone width after the second edit.",
      "source": {
        "kind": "tool-output",
        "excerpt": "FAIL phone 375px: no horizontal scroll :: {\"scroll\":375,\"client\":375,\"cardScroll\":374,\"cardClient\":323}"
      },
      "inference": "Inferred by the implementer: the phone rules of the More button (phone:size-11) and of Details (phone:min-h-11) widen the head only at the phone width, and the desktop fix was not compared with them first. The probe caught it before the commit. Alternative: the container width of the card at 375 px was not known before the probe ran.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "2c48622",
      "brief": "The Task 7 brief carried `.celetis/lessons/measure-a-new-size-rule-at-the-phone-width.md` sha256:a9d258cf6619964bc4f478a556a26b9cd2d8b45d8cca1ad7340952b0c99c9297 in its Lesson rules.",
      "lesson": {
        "name": "measure-a-new-size-rule-at-the-phone-width",
        "revision": "aa67701",
        "digest": "a9d258cf6619964bc4f478a556a26b9cd2d8b45d8cca1ad7340952b0c99c9297"
      }
    },
    {
      "id": "9720ddb4-7d56-46a2-9372-7b44e44b311e",
      "date": "2026-11-13",
      "action": "Task 6 of #311 added `.chip-needs.hot { height: 32px; padding-inline: 12px; font-size: 13.5px }` to engine/board/board.css outside any media block, and its probe asserted only `height === 32` at both sizes.",
      "expected": "At 375x812 the phone rule `.chip` inside `@media (max-width: 719px)` keeps every header chip at the phone size (44px high, 11px text) with no overflow; the 32px hot height applies to the desktop header only.",
      "observed": "The task reviewer measured at 375x812 a hot chip of 32px with 13.5px text beside 44px siblings, and scrollHeight 33 > clientHeight 30 (the label sat on the bottom border). The probe passed because it checked the number, not the phone box.",
      "source": {
        "kind": "tool-output",
        "excerpt": "hot chip h 32, scrollHeight 33 > clientHeight 30; not hot: all four chips 44px (375x812); fix d08bf24 wraps the rule in @media (min-width: 720px): hot 44px, scrollHeight 42 = clientHeight 42",
        "reference": "https://github.com/ddinkov10/celetis/issues/311 (branch feat/311-board-signals-that-mislead-the, commits 5315c31 and d08bf24)"
      },
      "inference": "Two classes (0,2,0) outrank one class (0,1,0) whatever the media block, so a desktop rule written outside a media block wins at the phone width. The probe asserted a fixed value at both sizes, so it could not see the phone layout. Alternative: the plan named only the desktop value, so the implementer had no phone target.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "5315c31"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "6cba1791-b851-4519-b7c8-9bc30438278a",
      "requestDigest": "13b9abb807edbf9a66135ee46ad86759f39c63e36d2b0126a9d48e6128c9dd4d",
      "date": "2026-11-14",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #311; claude child opus/high\n\nApprove under the reviewer rules: the incident is observed (the task reviewer measured a 32px hot chip with scrollHeight 33 > clientHeight 30 at 375x812, and commit d08bf24 of the lane scopes the rule to @media (min-width: 720px)). No active or historical lesson states the rule; check-visible-surfaces-before-composing-browser-probes covers setup visibility, not the specificity of a size rule against a phone rule. The rule states applicability, action, and check, keeps the cause labeled as inference, adds a check, weakens none, and agrees with the project rule to check a UI change at desktop width and at 375x812. Its structural follow-up stays proposed.",
      "related": [
        "measure-a-new-size-rule-at-the-phone-width"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The structural check in the Fix (a gate rule that flags a size property set both by a non-media rule of higher specificity and by a phone media rule) needs separate authorization and an owner; this review changes no gate, skill, or procedure."
      }
    },
    {
      "id": "0c1cf525-fd71-485e-bdc6-fef98efa5f1b",
      "requestDigest": "5111d58d025b2822d8ba9fb1aabc95912083dba210e5860b4da45184b4eb9bc2",
      "date": "2026-11-29",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #398; claude child opus/high\n\nMerge under the reviewer rule for a proposal that states the same rule as an active lesson: the proposal names measure-a-new-size-rule-at-the-phone-width as the carried rule of the incident, and both rules require a measurement at the phone width of a box that a phone rule changes. The incident is observed tool output (the probe of Task 7 of #372 printed FAIL phone 375px with cardScroll 374 and cardClient 323), and the cause stays labeled as inference. The survivor keeps both incidents and the prior review, widens its applicability from a size rule of the same element to a layout rule of a line whose controls have phone rules (the inferred gap of the #372 incident), and adds the measurement on the base before the first edit. The rule adds a check, widens no permission, weakens no gate, and agrees with the project rule to check a UI change at desktop width and at 375x812. The structural follow-ups stay proposed.",
      "related": [
        "run-the-size-sweep-before-a-layout-fix-of-a-card-line",
        "measure-a-new-size-rule-at-the-phone-width"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A shared size-sweep helper of the board probes (proposed in #372) and the gate rule of the Fix need separate authorization and an owner; this review changes lesson data only."
      }
    }
  ]
}
---
# Measure a size or layout rule at the phone width before and after the edit

## What happened

Task 6 of #311 gave the hot `need you` chip a height, a padding, and a font size in a rule outside any media block. The rule has two classes, so it outranked the one-class phone rule of `.chip` inside `@media (max-width: 719px)`. At 375x812 the hot chip was 32px high beside 44px siblings, and its text overflowed by 3px. The probe of the task asserted `height === 32` at both sizes and passed. The task reviewer found it with a box measurement at 375x812.

In the build of #372, Task 7, the head line of the failed board card took three layout edits. The first edit wrapped the controls to a second line at 1440 px. The second edit kept one line but overflowed the card at 375 px: the probe printed `cardScroll 374 > cardClient 323`. The third edit kept one line at each width. The brief carried this lesson. The probe caught the overflow before the commit.

## Root cause

Inferred: CSS specificity, not the media block, decides which rule wins; a desktop rule with a higher specificity wins at every width. The probe checked one fixed number at both sizes, not the phone layout. Uncertain: the plan gave only the desktop value, so the implementer may not have had a phone target in mind.

In #372, inferred by the implementer, not proven: the phone rules of two controls of the same line (`phone:size-11`, `phone:min-h-11`) make the line wider only at the phone width, and the second edit was not compared with them first. The rule of this lesson then named only a size rule of the same element, not a layout rule of the line that holds such controls. Alternative: the container width of the card at 375 px was not known before the probe ran.

## Fix

Proposed prevention, text only: before a size rule (height, padding, font size, width) or a layout rule (wrap, shrink, hide) lands, list the phone rules of the same element and of the controls of the same line, and measure the boxes and the overflow at each width of the plan, on the base before the first edit and again after each edit. A structural check (a gate rule that flags a size property that both a non-media rule of higher specificity and a phone media rule set) needs a separate authorization and its owner; it is judgment-dependent (some desktop rules should win), so the rule remains text until such a check exists. A shared size-sweep helper of the board probes, proposed in #372, also needs separate authorization.

## Detection signature

At the phone width, an element differs in size from its siblings that share the phone rule, `scrollHeight > clientHeight` on a fixed-height control, or `scrollWidth > clientWidth` on the container of a line.

## Rule

Applies when a change adds or changes a size, padding, font-size, or layout rule (wrap, shrink, hide) of a page element, and a phone media rule styles that element or a control of the same line. Action: before the first edit, measure on the base the box of the element and of each control of the line at each width of the plan, including the phone width; compare the specificity of the new rule with each phone rule of the same element, and the edit with the phone sizes of the controls of the line; scope a desktop-only rule to its own media block; and measure again at each width after each edit. Check: the evidence shows the base measurement before the first edit, and the probe at the phone width asserts the box size against the phone rule, `scrollHeight <= clientHeight`, and no horizontal overflow of the container, not only the desktop value.

## Related lessons

[[check-visible-surfaces-before-composing-browser-probes]]
