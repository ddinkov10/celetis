---
{
  "schema": 1,
  "name": "compare-each-red-failure-with-its-named-cause",
  "description": "A new browser test failed before the repair for another cause than the named one, and nobody found why, so the test stayed flaky after the repair",
  "tags": [
    "test",
    "e2e",
    "false-positive"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #676 on Claude Code, review of Task 2, 2026-12-29",
  "incidents": [
    {
      "id": "676-task2-red-cause-4f1c2a9e",
      "date": "2026-12-29",
      "action": "The implementer took the failure \"element(s) not found\" of test 676-4 as its red result, and reported that the test passed after the repair",
      "expected": "The red result fails for the cause that the test names, a div on a 12px line, and the test passes when it runs alone",
      "observed": "At e07ecbf5, after the repair, the test failed in 7 of 15 runs when it ran alone, because the search opened before the first board answer",
      "source": {
        "kind": "tool-output",
        "excerpt": "-g \"676-4 \" --repeat-each=15 at e07ecbf5: 7 failed, 8 passed, \"element(s) not found\"; at 96571b8c: 15 passed",
        "reference": "#676, Task 2 review"
      },
      "inference": "Inferred: the text of the red failure was not compared with the expected cause, and the green run was the whole file, where an earlier test warms the server",
      "diagnosis": [
        "unknown"
      ],
      "revision": "e07ecbf5"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "2bb02ac8-8a85-4d97-b17b-b72b25e41da3",
      "requestDigest": "667e371d11d1bc20ded5447fffa301221656fa5d874a6e39641b6ac2c53b5ba7",
      "date": "2026-12-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #679; claude child opus/high\n\nApprove (reviewer rules: no rule rejects, merges, replaces, or skips the proposal). The evidence is observed test output: 7 of 15 runs failed at e07ecbf5 and 15 passed at 96571b8c. This review read test 676-4 at e07ecbf5, whose locator also matches a div, so a red result for the named fault is a failed tag or line-height assertion and not a missing element. It also read 96571b8c, which waits for the slots button in openPlaces. This review did not run the tests again. The rule states applicability, action, and check, only adds a check, and agrees with the principle test-behavior-not-implementation, with \"The test\" of references/procedures/e2e.md of the plugin celetis, and with \"Verify gate\" of AGENTS.md, which gives a task the browser test files that it adds. Not a merge: delete-the-guarded-line-once-for-a-test-that-was-green-before-the-change covers a new test that passes before the change, and run-a-planned-mutation-control-on-the-base-logic-before-naming-its-mismatch covers a mutation control of a plan. No live or historical lesson holds the incident. The proposal labels its inferred causes. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "compare-each-red-failure-with-its-named-cause"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: only a reader can compare the text of a failure with the cause that the test names."
      }
    }
  ]
}
---
# Compare each red failure with its named cause

## What happened

In #676, test 676-4 had to fail because a group name was a `div` on a 12px line. It failed because the list of the search was empty. The implementer noted the difference as a concern, repaired the page, and saw the test pass in a run of the whole file. Alone, the test then failed in 7 of 15 runs.

## Root cause

The search opened before the first board answer. Inferred: the red result was accepted because it was a failure, and the run of the whole file hid the race.

## Fix

Repaired in 96571b8c: the shared open helper waits for an element that only the board answer draws. This stays a rule in text, because only a reader can compare a failure text with the cause that the test names.

## Rule

Applies when a new test must fail before a repair. Action: compare the failing expression and its received value with the cause that the test names. When they differ, find the cause of the difference before the repair. After the repair, run each new browser test alone and with repeats, for example `--repeat-each=10`. Check: the report gives the received value of each red result, and it is the value of the fault, not a missing element or a timeout of another cause.
