---
{
  "schema": 1,
  "name": "validate-each-store-state-that-a-fixture-merges-before-a-scenario-uses-it",
  "description": "The replay fixture of #457 wrote two new lessons by hand with no reviews key; up validated only the lane branch, so each read after a merge of T1 exited 2 and two V6 scenarios ran on an invalid store",
  "tags": [
    "test",
    "e2e",
    "data-store",
    "false-negative"
  ],
  "date": "2026-12-07",
  "status": "active",
  "source": "The verify session of #457 (ddinkov10/celetis), Verify V6c and V6d on Claude Code, lane commit a78a8bb981a4e9635414ebdbf794103ab640e4a9",
  "incidents": [
    {
      "id": "be4e55a7-6cd4-4d03-82db-5f6bec791a86",
      "date": "2026-12-07",
      "action": "Task 3 of #457 built the fixture lessons of the trunk commits T1 and T2 by a copy of a real lesson header with `delete j.reviews`, and its `up` checked `lesson-store read active` only on the lane branch, before any merge of T1 or T2.",
      "expected": "Each store state that a scenario reaches (after `merge T1` and after `merge T2`) validates with `lesson-store read active` before a session uses it, and the new lessons come from a valid record form.",
      "observed": "After `fixture.ts merge T1`, each read of the Claude Code sessions of V6c and V6d exited 2 with `lesson-store: .celetis/lessons/count-the-words-of-each-added-sentence-against-both-ste-limits.md: missing reviews`, and each session stopped on a context problem (`Rule set: none`). With `j.reviews = []`, `read active` exited 0 after both merges, and `index --since R 1` listed exactly the three changed lessons.",
      "source": {
        "kind": "tool-output",
        "excerpt": "CALL Bash celetis --agent claude lesson-store index --since ea030b0e... 1 -> Exit code 2, lesson-store: .celetis/lessons/count-the-words-of-each-added-sentence-against-both-ste-limits.md: missing reviews; after the fixture fix: read active after T1: exit 0; read active after T2: exit 0",
        "reference": "https://github.com/ddinkov10/celetis/issues/457"
      },
      "inference": "Inferred: the fixture derived the new lesson records by hand and checked the store only at the state of `up`, so the invalid record entered only through a later merge. The build ran its base control only for V6a, which has no merge, so no earlier run reached this state. Alternative: a fixture that writes new lessons through `lesson-store capture` and a review apply would get a valid record from the real producer.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "a78a8bb981a4e9635414ebdbf794103ab640e4a9",
      "brief": "Plan of #457, Task 3, Lesson rules: `.celetis/lessons/derive-fixture-state-from-real-producers.md` Derive fixture state from its real producer.",
      "lesson": {
        "name": "derive-fixture-state-from-real-producers",
        "revision": "8ae05a205bd3569340514b5a8cde8edfb8d58b0c",
        "digest": "6b5a3120b18883a52f50e20e8b0b0936d0dda4c502c1aec327a6f2539f133660"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "22681fd9-98b7-47e9-adef-a8f431865b61",
      "requestDigest": "30236147b0023b6f52848f8d184fdb34a9758dae2e09f6c34c2b8bc3c58127a6",
      "date": "2026-12-07",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #457; claude child opus/high\n\nApprove (reviewer rules: approve a proposal that no rule rejects, merges, replaces, or skips). The incident is observed tool output of Verify V6c and V6d of #457: after `fixture.ts merge T1`, each lesson read exited 2 with `missing reviews`, and with `reviews: []` the read exited 0 after both merges. No live or historical lesson holds the incident. The rule states applicability (a fixture prepares commits or records that a scenario merges or applies later), action (reach each prepared state in a scratch copy and run the read of its real consumer, or write each record through its real producer), and check (a zero exit of that read for each prepared state before the results count). It is not a merge into derive-fixture-state-from-real-producers: that rule covers a derived state that a fixture must produce for a check, and this rule covers the validation of each later store state that a fixture prepares; the proposal links it. The cause stays labeled as inference with its alternative. The tags are in the vocabulary. The rule adds a check, weakens none, widens no permission, and adds no network or credential act.",
      "related": [
        "validate-each-store-state-that-a-fixture-merges-before-a-scenario-uses-it"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A fixture `up` that merges each prepared commit in a scratch clone and runs the consumer read before the first session. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Validate each store state that a fixture merges before a scenario uses it

## What happened

The replay fixture of #457 wrote the new lessons of its trunk commits `T1` and `T2` from a copy of a real lesson header, and removed the `reviews` key. Its `up` ran `lesson-store read active` only on the lane branch. After `merge T1`, each lesson read of the V6c and V6d sessions exited 2 with `missing reviews`, and the sessions stopped on a context problem. With an empty `reviews` list, the store validated after both merges.

## Root cause

Inferred: the fixture built the records by hand and checked the store only at its first state. The invalid record entered through a later merge, which no earlier run reached.

## Fix

Proposed, not enforced: a fixture that changes a store between scenario steps validates each reachable store state with the read of its consumer before the first session, or writes each record through its real producer. A structural follow-up is a fixture `up` that merges each prepared commit in a scratch clone and runs the consumer read; it needs separate authorization. The rule stays text, because the fixture is a scratch file.

## Detection signature

A session of a scenario stops on a context problem right after a fixture merge, with a validation error that names a file of the merged commit.

## Rule

Applies when a fixture prepares commits or records that a scenario merges or applies after the fixture starts. Action: before the first session, reach each prepared state in a scratch copy and run the read of its real consumer (for the lesson store, `lesson-store read active`), or write each record through its real producer. Check: the fixture evidence holds a zero exit of that read for each prepared state before the scenario results count.

## Related lessons

[[derive-fixture-state-from-real-producers]]
[[check-retained-verification-fixtures-against-current-boundaries]]
