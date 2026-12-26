---
{
  "schema": 1,
  "name": "delete-the-guarded-line-once-for-a-test-that-was-green-before-the-change",
  "description": "A plan-ordered test of #613 for the end of a forced state ended at reportGate, which never calls the new rule, so it passed also with the guard deleted",
  "tags": [
    "test",
    "process",
    "false-negative"
  ],
  "date": "2026-12-26",
  "status": "active",
  "source": "The implement session of #613 on Claude Code, review of Task 7, 2026-12-26",
  "incidents": [
    {
      "id": "6f1d2a84-3c57-4b9e-a0d2-9b7e41c5f613",
      "date": "2026-12-26",
      "action": "Commit fe9c9d3f added the test \"a sent replacement ends the forced state\", and the report said that it guards against a too-wide forced state. The plan ordered its exact steps.",
      "expected": "The test fails when the line `if (sent) return undefined;` of forcedAction is deleted.",
      "observed": "With that line deleted, dispatch-record.test.ts gave 49 pass, 0 fail. The test ended at reportGate, which never calls forcedAction.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Copy of engine/ with `if (sent) return undefined;` deleted: \"49 pass 0 fail\". After the fix cacf7846, the same deletion gives \"48 pass, 1 fail\", received [\"replace\", null].",
        "reference": "https://github.com/ddinkov10/celetis/issues/613"
      },
      "inference": "Inferred: the test passed before the change, the report said so, and nobody ran a control with the guard removed. The plan named an act that does not reach the new rule.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "fe9c9d3fb66c642f9c5aab202d592e28a6c7193a"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "aa629a11-1fa8-4d60-8ee9-52af9b248b64",
      "requestDigest": "5604be75ece21486b6a3279805471ac94efcba03dbdcbffcdddb289d4cff7d85",
      "date": "2026-12-26",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #546; claude child opus/high\n\nApprove under the reviewer rules: the incident is observed tool output (49 pass, 0 fail with the guard deleted), and commit cacf7846 of the lane of #613 states the same defect. The rule states applicability, action, and check, adds a check, and agrees with the principle test-behavior-not-implementation, which asks that a breaking change make the check fail. No active or historical lesson holds the incident. run-a-planned-mutation-control-on-the-base-logic-before-naming-its-mismatch covers the oracle of a mutation that a plan names, and confirm-a-check-can-still-fail-after-its-input-moves covers an unchanged check whose input moves; neither covers a new test that was green before the change.",
      "related": [
        "delete-the-guarded-line-once-for-a-test-that-was-green-before-the-change"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Mutation testing of the changed lines is not in the project, and the proposal requests none. The rule stays text."
      }
    }
  ]
}
---
# Delete the guarded line once for a test that was green before the change

## What happened

Task 7 of #613 added `forcedAction` to `engine/lib/capability/dispatch-record.ts`. The plan ordered a test for its guard `if (sent) return undefined;`: send the replacement, report a gate failure, and expect a resume. `reportGate` never calls `forcedAction`, so the test passed before the change, after it, and with the guard deleted. The task reviewer found it by a deletion of the line in a copy.

## Root cause

Inferred: a red run showed the defect tests only. The report named the green tests as guards, and no control showed that they reach the guarded line.

## Fix

Proposed: for each new test that is green before the change, delete the line that it guards once and confirm that the test fails. A structural check needs mutation testing of the changed lines, which the project does not have, so the rule remains text.

## Rule

Applies when a new test passes before the change that it belongs to. Delete the line that the test guards, run the test, and confirm that it fails. Then restore the line. When the test stays green, change its steps until they reach the line. Put the failing output in the report.
