---
{
  "schema": 1,
  "name": "compare-a-new-wait-of-a-command-with-the-time-limit-of-each-caller",
  "description": "Compare a new wait of a command with the time limit of each process that starts it",
  "tags": [
    "process",
    "regression"
  ],
  "date": "2026-12-28",
  "status": "active",
  "source": "Final review of the build of #633, wave 1 (step implement, unattended)",
  "incidents": [
    {
      "id": "e582f96b-f1cf-4add-b61a-d5a89700da35",
      "date": "2026-12-28",
      "action": "The lane of #633 added a push with a limit of 60 s before the first write of each lifecycle act of the command issue, and left the 30 s limit of the board call that starts issue <n> hold.",
      "expected": "A slow push on a computer gives one warning, and the act goes on with its normal exit (spec of #633, section 1, table \"Results\").",
      "observed": "With a pre-push hook that sleeps 40 s, the press Hold landing ended after 30 s with an error, and the label hold-landing was not written. With pushLanes: false the same press passed.",
      "source": {
        "kind": "tool-output",
        "excerpt": "PROBE {\"hook\":\"exec sleep 40\",\"end\":\"ERROR Command failed: .../engine/celetis issue 1 hold\",\"seconds\":30,\"labels\":[\"bug\"]} PROBE {\"hook\":\"exec sleep 40\",\"extra\":\"pushLanes: false\",\"end\":\"ok\",\"labels\":[\"bug\",\"hold-landing\"]}",
        "reference": "engine/board/adapter.ts at c970f730, fixed in 6ce10350; test in tests/integration/lane-push.test.ts"
      },
      "inference": "Inferred: neither the plan nor the task reviews listed the processes that start the command, so nobody compared the two limits. The whole-branch review found it.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "c970f730124953facd1ab922d8e868194dd4fde1"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "2022e00f-4ca9-4555-ac01-3aeef57af9ce",
      "requestDigest": "73f3868f4d18b987f128eac4daf0f8c115e6b9da8e36dcfdacdf26367c4d24e8",
      "date": "2026-12-28",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #551; claude child opus/high\n\nApprove (reviewer rules: no rule rejects, merges, replaces, or skips it). The commit 6ce10350 confirms the incident: the board ran issue hold with a limit of 30 seconds, the act could wait computerLimit (60 seconds, engine/lib/workflow/origin.ts), and the fix sets the limit of the caller to computerLimit + 30_000. Not a merge into start-a-grace-at-the-request-not-at-the-return-of-its-call: that rule sets the start of a grace period, and this rule compares a new wait of a command with the limit of each caller. No live or historical lesson holds the incident. The rule gives applicability, action, and check. It widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "compare-a-new-wait-of-a-command-with-the-time-limit-of-each-caller"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "A check in code cannot find which wait a change adds to a command, or which callers have a shorter limit for it. The rule stays text."
      }
    }
  ]
}
---
# Compare a new wait of a command with the time limit of each process that starts it

## What happened

The lane of #633 added a push of the lane branch before the first write of each lifecycle act of the command `issue`. On a computer, this push has a limit of 60 s, and a push that fails is only a warning. The board starts `issue <n> hold` for the press Hold landing, with its own limit of 30 s. With a slow `pre-push` hook, the board ended the command after 30 s, and the label `hold-landing` was not written. Five task reviews passed. The whole-branch review found the defect with a probe.

## Root cause

Inferred: no step listed the processes that start the command. The limit of the caller stands in another folder than the new wait, and no test used a wait longer than that limit.

## Fix

The call of the board now takes its limit from the constant of the push, plus 30 s. An integration test runs the press with a hook that outlasts the push limit. Proposed prevention: the rule below. It stays text, because a check in code cannot find which wait a change adds to a command.

## Rule

Applies when a change adds a wait, a network act, or a longer time limit to a command or a function that other code starts. Action: search for each process and each caller that starts it with a time limit of its own (a board press, a daemon act, a hook, a tool server). Give each one a limit above the new wait, derived from the same constant, or state what its early end leaves undone. Check: a test runs each such caller with the new wait at its limit, and sees the normal result of the command.
