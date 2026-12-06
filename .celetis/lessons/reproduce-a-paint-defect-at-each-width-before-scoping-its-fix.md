---
{
  "schema": 1,
  "name": "reproduce-a-paint-defect-at-each-width-before-scoping-its-fix",
  "description": "Reproduce a browser paint defect at each planned width before a fix scopes itself to one width range",
  "tags": [
    "ui",
    "false-negative",
    "process"
  ],
  "date": "2026-12-06",
  "status": "active",
  "source": "verify step of #452 (Verify FAIL of V5 at 375x812), claude session",
  "incidents": [
    {
      "id": "6bc81a86-aaac-4a71-a773-4798acf291ca",
      "date": "2026-12-06",
      "action": "The plan of #452 scoped the fix to @min-[778px] and wrote V5 \"0 stretched frames at 375x812\" with no reproduction at the phone width.",
      "expected": "A reproduction at each width of the plan before the fix scope is fixed.",
      "observed": "Verify on a3c7319 at 375x812: 3 stretched frames per run (max diff 52.6); the width-scoped clip did not cover it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "phone 375x812 card region: stretched 3, frames 33, max 52.59; tp-board scope: stretched 0, max 0",
        "reference": "https://github.com/ddinkov10/celetis/issues/452"
      },
      "inference": "The isolation ran at one width; the carried phone-width lesson covers box measurement, not the defect itself. Uncertain: a plan review could also have caught it.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "a3c7319a1b36b1c4bb6e4123670ddc35948d3852",
      "brief": "Plan #452 Verify V5 and Lesson rules of Task 1",
      "lesson": {
        "name": "measure-a-new-size-rule-at-the-phone-width",
        "revision": "a3c7319a1b36b1c4bb6e4123670ddc35948d3852",
        "digest": "f9cd190fd60a179c533b1537accf9a8db94c5b7d62eebd70d65f620574b50313"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "7cbcf1da-3583-45b1-a3c0-41de2816b7bc",
      "requestDigest": "054f67fd3e0acd776b438b3c820aa6b66c52b49e79aef541e450369a2d1b225f",
      "date": "2026-12-06",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #452; claude child opus/high\n\nEdit, then approve (the reviewer rules, \"Approve\" with \"Edit\"): the incident is observed tool output (Verify on a3c7319 at 375x812 gave 3 stretched frames per run; commit a3c7319 holds the @min-[778px]:overflow-clip scope, and commit 0aa64e1 moved the scope to #tp-board and removed that clip), the cause stays labeled as inference with its alternative, and the rule states applicability, action, and check. It adds a reproduction step, widens no permission, weakens no check or gate, and agrees with the bug skill (a capture repro at its size before the report) and with the project rule to check a UI change at desktop width and at 375x812. No live or historical lesson holds its incident. It is not a merge: measure-a-new-size-rule-at-the-phone-width measures the boxes of a size or layout rule, while this rule reproduces the defect itself at each width before a fix scope is fixed; the two rules are compatible, and the new lesson links the older one by Related lessons. The edit corrects the Action of the Rule, which said \"scope the fix only to the widths where the defect does not show after the fix\" and so contradicted its Check; the Action now says to scope the fix to cover each width where the base probe shows the defect, as the Check requires.",
      "related": [
        "reproduce-a-paint-defect-at-each-width-before-scoping-its-fix"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: its Fix section explains that width dependence is a probe result, not a static property of a plan. No structural follow-up is proposed."
      }
    }
  ]
}
---
# Reproduce a paint defect at each width before a fix scopes itself to one width

## What happened

The root cause of #452 isolated a stretched first paint of an element-scoped card move at 1440x900 only. The plan of #452 then scoped the fix (`@min-[778px]:overflow-clip` on `#columns`) to desktop widths and wrote a Verify oracle V5: "375x812 ... a move gives 0 stretched frames". No step measured the frames of a move at the phone width before the plan. Verify on lane commit a3c7319 (tool output): at 375x812, Needs-you card region, 3 stretched frames per run, max mean RGB difference 52.6 against both ends; scoping the transition to the scroller `#tp-board` gave 0. The maintainer answered "A" (fix in the lane, the transition code may change); the fix verify-1 (0aa64e1) moved the scope to `#tp-board` and removed the width-scoped clip.

## Root cause

Inference: the reproduction and the isolation ran at one width, and the plan read "the phone width keeps its current behavior" as evidence that the phone had no defect. The carried lesson measure-a-new-size-rule-at-the-phone-width asks to measure boxes and overflow at the phone width; it does not ask to reproduce the defect itself there, so the box measurement passed while the defect stayed. Alternative: a plan review could have caught the unmeasured oracle; no record of such a review is available.

## Fix

Proposed prevention, as text: before a root cause or a plan scopes a fix to a width range, reproduce the defect with the same probe at each width that the plan names, at least the desktop and the phone width, and record the result at each. A structural check is not suitable: whether a defect depends on the width is a result of a probe, not a static property of the plan.

## Rule

Applies when a root cause or a plan of a browser paint or layout defect scopes the fix to a width range (a media or container query), or writes a Verify oracle at a width where no reproduction ran. Action: run the reproduction probe on the base at each width of the plan, including the phone width, before the plan fixes the scope; scope the fix to cover each width where the base probe shows the defect, and probe each such width again after the fix. Check: the root cause or the plan records the base probe result at each width of its oracles, and each width with a nonzero base result is inside the fix scope.

## Related lessons

[[measure-a-new-size-rule-at-the-phone-width]]
