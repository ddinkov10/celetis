---
{
  "schema": 1,
  "name": "check-each-caller-of-a-shared-function-against-its-no-change-constraint",
  "description": "A Verify fix of #521 put a new stop for one caller into the shared waitForGreen, so the lane PR landing of an issue with no mark lost the result of today that Global Constraint 1 requires",
  "tags": [
    "regression",
    "process",
    "refix"
  ],
  "date": "2026-12-15",
  "status": "active",
  "source": "The verify session of #521 on Claude Code, fix task verify-1 and the V21 replay, 2026-12-15",
  "incidents": [
    {
      "id": "1e06e43b-b644-48d5-957f-a624ea893e99",
      "date": "2026-12-15",
      "action": "The coordinator brief of fix task verify-1 named the cause in waitForGreen of engine/lib/landing/checks.ts and said \"Keep the change small and in the shared code\". The fix made waitForGreen run preflight on each PR head or base mismatch. The task review approved it, and the session reran only V5 and later the scenarios of the marked flow.",
      "expected": "The fix gives exit 4 for a moved target during the checks of a back-merge PR (V5), and an issue with no mark keeps the output, the exits, and the code host calls of today (Global Constraint 1 of the plan).",
      "observed": "The V21 replay at 2b3f2349 gave exit 4 after about 22 seconds for pr/moved-main, an issue with no mark, where the record of today has exit 6 after the 15-minute wait. The other 14 cases stayed equal.",
      "source": {
        "kind": "tool-output",
        "excerpt": "V21 at HEAD 2b3f2349: 14 of 15 cases PASS, pr/moved-main FAIL. It now stops in about 22 seconds with exit 4, and the record has exit 6 after 15 minutes. Commit 4201b886 (\"run preflight when the PR head or base does not match in waitForGreen\") makes this change.",
        "reference": "issue ddinkov10/celetis#521, task verify-1, commit 4201b886"
      },
      "inference": "Inference: the brief listed the callers of waitForGreen as all needing the fix and gave no instruction to check the no-change constraint of the plan for each other caller; the reviewer checked each caller for the new behavior, not for the unchanged behavior. The related lesson about a shared function was not in the brief, and its rule covers only a limit for an untrusted value, so it is uncertain that it would have applied. A run of the replay before close would have found it.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "4201b886",
      "brief": ".celetis/scratch/build/521/task-verify-1-brief.md: \"Fix it by TDD. ... Keep the change small and in the shared code.\"",
      "lesson": {
        "name": "bound-an-untrusted-value-at-the-caller-that-has-it-not-in-a-shared-function",
        "revision": "d2343761",
        "digest": "a80113b1c85c85193e40797982c26954bfeb34c096d04dfa2fd8138e20c15c3b"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "7085a52b-e98d-4cdf-9582-121e9df372ef",
      "requestDigest": "7706c462106d87496abaa884c405763a089bec5996fb440f6ccaa2f019a5c5af",
      "date": "2026-12-15",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #521; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (the V21 replay at 2b3f2349 gave exit 4 for pr/moved-main where the record has exit 6; commit 4201b886 made the change, and d6b0c5ef scoped it to the PR of a branch); its rule states applicability, action, and check; it widens no permission, skips or weakens no check or gate, adds no network or credential act, and agrees with the fix rule of the skill verify, whose fix brief already carries the Global Constraints of the plan. No live or historical lesson holds its incident. It is no merge: bound-an-untrusted-value-at-the-caller-that-has-it-not-in-a-shared-function covers only a limit for an untrusted value, and scope-shared-prohibitions-against-required-callers covers shared instruction text; neither states this rule for a behavior change of a shared function, and the rules are compatible. The body keeps the inference apart from the facts, so it needs no edit.",
      "related": [
        "check-each-caller-of-a-shared-function-against-its-no-change-constraint"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up named by the Fix section, not authorized: the verify step could run again each no-change replay scenario of the plan after each fix task. It stays proposed until a separate authorization and a check."
      }
    }
  ]
}
---
# Check each caller of a shared function against its no-change constraint

## What happened

The Verify scenario V5 of #521 (landing pr) failed: develop changed during the checks of the back-merge PR, and the run waited 15 minutes and gave exit 6, where the spec requires exit 4. The coordinator wrote the fix brief of task verify-1 with the cause in `waitForGreen` and the order to keep the change in the shared code. The fix made `waitForGreen` run `preflight` on a mismatch. `waitForGreen` has two callers: the PR of a branch (the back-merge) and the lane PR of an issue. The task review approved the fix, and V5 passed. The later V21 replay, which compares an issue with no mark with the record of today, gave exit 4 after 22 seconds for pr/moved-main, where today has exit 6 after the wait. Global Constraint 1 of the plan requires the result of today for an issue with no mark.

## Root cause

Inference: the brief and the review checked the new behavior at each caller, and no step compared each other caller with the constraint that keeps its behavior. The related lesson [[bound-an-untrusted-value-at-the-caller-that-has-it-not-in-a-shared-function]] was not in the brief, and it covers a limit for an untrusted value only. It is uncertain whether a wider rule alone would have prevented the result, or only the replay before close.

## Fix

Proposed: before a fix changes a shared function for the scenario of one caller, list each caller and the constraint that holds for its behavior (a "keeps today" or no-change constraint of the plan or the spec). Put the new behavior only at the callers that need it, and run the replay or check of each other caller before close. The rule stays text: a program cannot know which caller a constraint protects. A possible structural follow-up needs separate authorization: the verify step could rerun each no-change replay scenario of the plan after each fix task; a check that rejects the recorded mistake is the V21 replay at the fix commit.

## Rule

Applies when a fix changes a shared function, and the plan or the spec has a constraint that some caller keeps its present behavior. Action: list each caller of the function and its constraint. Put the change only at the callers that need it, unless each caller needs it. Before close, run the check of each caller with a no-change constraint. Check: the no-change replay or test of each other caller gives the recorded result at the fix commit.

## Related lessons

[[bound-an-untrusted-value-at-the-caller-that-has-it-not-in-a-shared-function]]
[[scope-shared-prohibitions-against-required-callers]]
