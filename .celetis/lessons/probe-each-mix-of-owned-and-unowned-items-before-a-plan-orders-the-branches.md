---
{
  "schema": 1,
  "name": "probe-each-mix-of-owned-and-unowned-items-before-a-plan-orders-the-branches",
  "description": "A plan put a pin-equal branch before the warning branch of an identity claim, so a pin plus an unrecorded differing item gave no warning and every rerun exited 3",
  "tags": [
    "process",
    "config"
  ],
  "date": "2026-11-29",
  "status": "active",
  "source": "implement step session of #318, Task 2 task review and coordinator rerun, 2026-11-29",
  "incidents": [
    {
      "id": "eb2cb62a-f75a-46e5-b81f-21f570aa9397",
      "date": "2026-11-29",
      "action": "The plan of #318, Task 2 steps 4.4 and 4.6, ordered the plugins branches of planOpenCode as: an item equal to the pin is owned as it is; else a claimed item is replaced; else each differing Superpowers item gets a warning; and it stopped a claimed write with two or more Superpowers items. Its probe matrix (C1-C15) had no state with the pin and a second, differing Superpowers item. The implementer built the plan as written.",
      "expected": "Spec #318, Design: \"An unrecorded Superpowers item of the product that differs from the pin stays with an exact warning\"; a rerun of setup write reaches the same state (make-operations-idempotent); removing opencode removes the recorded owned items.",
      "observed": "Coordinator rerun at lane 0471170, product opencode.json {\"plugins\": [\"<pin>\", \"superpowers@git+https://github.com/obra/superpowers.git\"]}: run 1 --hosts opencode exit 0 with no setup: warning and a claim of the pin; run 2 after a commit exit 3 \"setup: opencode.json: plugins holds more than one Superpowers item; remove the extra copy by hand first\"; run 3 --hosts claude exit 3 with the same line.",
      "source": {
        "kind": "tool-output",
        "excerpt": "run 2: setup: opencode.json: plugins holds more than one Superpowers item; remove the extra copy by hand first / exit 3; run 3 (--hosts claude): same line / exit 3",
        "reference": "https://github.com/ddinkov10/celetis/issues/318"
      },
      "inference": "Inferred: the plan session checked each branch alone and did not list the states where two branches both match (a pin-equal item and a differing item in one array), so the earlier branch removed the warning of the later one, and the stop guard then refused the state that the first run made. Alternative: the plan session judged the mixed state impossible; no evidence of either.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "0471170f5cc6310a2a68467155ad1beb6ed6b3cb",
      "brief": "Plan of #318, Task 2, step 4.6 and the Lesson rules block of Task 2 (which carries plan-condition-must-not-narrow-a-spec-rule)",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "d0cf7175b44daf77808e0336339413639496d44a",
        "digest": "820af2189eec0a34590aed23f2d3d979dea1362e739aaf16dc0e03630c5af0b5"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "b86dae8a-280f-4201-ad4f-cd1ebad5b1fc",
      "requestDigest": "0da2fdef99009d2b35421487a8221b7c0f920f03880c5a2a3a567f953464f758",
      "date": "2026-11-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #318; claude child opus/high\n\nApprove with an edit (reviewer rules): the proposal has observed tool-output evidence (a rerun of setup write exited 3 on the state that the first write made); its rule states applicability, action, and check; it widens no permission, weakens no check, and adds no network or credential act; it agrees with the principles make-operations-idempotent and model-the-domain of the plugin celetis. No live or historical lesson holds its incident. The active lesson plan-condition-must-not-narrow-a-spec-rule asks for a probe case for each mode that a change of a spec rule can exclude, but it has no trigger for the branch order of a write over a collection of mixed item kinds and no rerun or removal case for a state that a first run makes, so this is a separate rule, not a merge. Edit: the tag regression is removed, because nothing that worked before broke; the failure was in new code of the lane.",
      "related": [
        "probe-each-mix-of-owned-and-unowned-items-before-a-plan-orders-the-branches"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, because the mixes of item kinds depend on the domain. This review changes lesson data only."
      }
    }
  ]
}
---
# Probe each mix of owned and unowned items before a plan orders the branches

## What happened

The plan of #318 (Task 2) ordered the branches of the `plugins` write of `planOpenCode`: a pin-equal item is owned; else a claimed item is replaced; else each differing Superpowers item gets a warning. A guard stopped a claimed write with two or more Superpowers items. The probe matrix had no state with the pin and a second, differing item. A task review and a coordinator rerun showed: the first write gave no warning and claimed the pin; the rerun and the removal then exited 3 with "plugins holds more than one Superpowers item".

## Root cause

Inferred: each branch was checked alone. The state where two branches both match was not listed, so the first branch removed the spec warning of the last branch, and the stop guard refused the state that the first write made. The plan carried the lesson plan-condition-must-not-narrow-a-spec-rule, which asks for a probe case for each mode that a change can exclude; the mixed mode got none.

## Fix

Proposed: when a plan orders branches over a collection (owned, claimed, unowned, equal, differing), list each mix of item kinds that one collection can hold, and give each mix the result of each spec rule and one rerun case. This stays text: the mixes depend on the domain, and no generic check can list them.

## Rule

Applies when a plan or a brief orders the branches of a write over a collection whose items can be of more than one kind (owned or unowned, equal or differing, claimed or not), or adds a stop guard on the count of such items. Action: list each mix of item kinds that one collection can hold, also a mix that the first run of the write itself makes; for each mix, state the result that each spec rule gives and the result of a rerun and of the removal; add a probe case for each mix. Check: the probe matrix holds a case for each listed mix with a rerun, and no mix that a first run produces is refused by a later run.

## Related lessons

[[plan-condition-must-not-narrow-a-spec-rule]]
[[compare-each-known-limit-with-the-spec-rule-that-it-narrows]]
