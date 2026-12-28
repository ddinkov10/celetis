---
{
  "schema": 1,
  "name": "list-each-input-that-a-permission-binds-after-it-becomes-an-order",
  "description": "A fix of agent text wrote an order where the finding asked for \"only when\", so the text ordered a check proposal for a mistake that no check can reject",
  "tags": [
    "process",
    "refix"
  ],
  "date": "2026-12-28",
  "status": "active",
  "source": "agent review: re-review of Task 3 of #661, celetis:implement",
  "incidents": [
    {
      "id": "46598833-69a8-4eb8-bf94-8da7043b71f8",
      "date": "2026-12-28",
      "action": "In the build of #661, the fix of finding 1.3 (commit 6719d0ab) changed the merge rule of lesson-curation.md to \"When the choice leaves a mistake, the follow-up is `proposed`\". The finding asked for \"only when\", a condition on the return to `proposed`.",
      "expected": "The base text said that a merge that adds an incident decides the follow-up again. So a reviewer that judges a mistake as not checkable can write `not-needed`. Spec section 5 of #661 keeps that act.",
      "observed": "The new sentence orders `proposed` for each mistake that is left, also for a mistake that this reviewer is the first to judge not checkable. `proposed` must name a check that rejects the mistake, so the text then orders an act that no reviewer can do.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Re-review: \"lesson-curation.md:62 orders proposed for a mistake that the reviewer finds not checkable\". Task report, audit item 5: \"'only when' permits `proposed` but does not order it | Fixed: `lesson-curation.md:62`\".",
        "reference": "ddinkov10/celetis#661 Task 3, round 2"
      },
      "inference": "Inferred: an audit item asked for a clear order, and the writer turned a permission into an order with no list of the inputs that it then binds. No reading case had an input that only the act of the base text covers. Uncertain: whether the finding text itself led to the order.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "6719d0ab"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "fed1628d-a6e9-4412-9ea3-c5b75cc01806",
      "requestDigest": "7b76d4c26c0178a8a6ec71bc5b17b6ba3fd80e28f7f0291c1b6197e0bdca8408",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #661; claude child opus/high\n\nEdit, then approve (reviewer rule: approve a proposal that no other rule rejects, merges, replaces, or skips, and edit it first when its text needs a correction). The proposal has observed evidence, and this review read it in the commits 6719d0ab and 6dca65d8 and in spec section 5 of #661. The rule states applicability, action, and check. It widens no permission, weakens no check, and adds no network or credential act. No live or historical lesson holds the incident. The nearest lesson, plan-condition-must-not-narrow-a-spec-rule, binds a change of a rule that the approved spec states. This rule binds an order in place of a permission, also when only the base text or a finding holds the permission, so it is not the same rule. scope-shared-prohibitions-against-required-callers covers prohibitions, exclusive triggers, and conditions, not orders. Corrections: the first text said that the fix changed the sentence \"only when the choice leaves a mistake\", but no commit of plugins/ holds that sentence; \"only when\" is in the finding and in the commit message. So \"What happened\", the description, and the applicability now say that. The check cites the principle of the reading cases. The tags ui, recurring, and false-negative go, because the incident is one incident of agent text. The review did not find the task report or the re-review text; their words come from the excerpt of the incident.",
      "related": [
        "list-each-input-that-a-permission-binds-after-it-becomes-an-order"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: no check in code can tell whether a sentence of agent text permits or orders an act, or which inputs a new order binds. The proposal changes only agent text."
      }
    }
  ]
}
---
# List each input that a permission binds after it becomes an order

## What happened

In the build of #661, a review finding asked for a condition ("only when") on the return of a follow-up to `proposed`. The fix (commit 6719d0ab) wrote an order: "When the choice leaves a mistake, the follow-up is `proposed`". The message of that commit still says "only when a mistake is left to propose". The re-review found that the order also binds a mistake that the reviewer is the first to find not checkable. The base text said only that the merge "decides the follow-up again", so it permitted `not-needed` for that input. Commit 6dca65d8 sets aside such a mistake before the order applies.

## Root cause

Inferred: an audit item called the permission unclear, and the writer settled it with an order. Nobody listed the inputs that the order binds. The reading cases of that round had no input that only the act of the base text covers. Uncertain: the words of the finding can have led to the order.

## Fix

Proposed: list the inputs of the new order before the commit, and give one reading case an input that has another act in the base text. This rule stays text, because no code can tell whether a sentence permits or orders an act.

## Rule

Applies when a fix or a writing pass writes an order into agent text where the base text, the spec, or the review finding gives a permission or a condition ("can", "only when", "decides"). Action: list each input that the new order binds, compare the act of the base text for each one, and keep each other act of the base text with its condition. Check: the task report names these inputs, and one reading case under the principle `scale-reading-checks-to-the-change` has an input for which the base text gives another act than the order, and gives that act on the new text.

## Related lessons

[[plan-condition-must-not-narrow-a-spec-rule]]
[[scope-shared-prohibitions-against-required-callers]]
