---
{
  "schema": 1,
  "name": "check-each-reader-of-a-command-output-when-a-change-adds-a-line",
  "description": "Check each program that reads the output of a command by position when a change adds a line to that output",
  "tags": [
    "process",
    "regression"
  ],
  "date": "2026-12-28",
  "status": "active",
  "source": "Final review of the build of #633, wave 2 (step implement, unattended)",
  "incidents": [
    {
      "id": "dc174f86-5134-4e74-966d-b8bf4a3d4d69",
      "date": "2026-12-28",
      "action": "The lane of #633 made each lifecycle act of the command issue print warnings on stderr on a computer, before the line of its exit. The board still took the first line of stderr as the cause of a failed act.",
      "expected": "A failed press Hold landing names the cause of the exit.",
      "observed": "With a refused push and a failed tracker write, the press named the warning of the push as its cause, and the real cause did not show. The first fix wave changed the same call and did not find it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "\"end\":\"ERROR issue: warning: cannot push bugfix/1-change to origin; another machine cannot continue this work until a later act pushes it\",\"seconds\":1,\"labels\":[\"bug\"]",
        "reference": "engine/board/adapter.ts at 6ce10350, fixed in 0620671a; test in tests/integration/lane-push.test.ts"
      },
      "inference": "Inferred: no step searched for the programs that read the stderr of the command when the warnings were added.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "6ce1035067eaa7e7493f4fd206fb7ff3ccd8175f"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "fc85cb0e-e903-4c56-b068-a10a533127d7",
      "requestDigest": "ec239720f641e6639ac1b72051d8d14ce937ec2696a1f189c75f5d47e9847e73",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #551; claude child opus/high\n\nEdit (reviewer rules: no rule rejects, merges, replaces, or skips it; one sentence goes past the evidence). The body said that the maintainer saw a wrong cause. The evidence is the final review of the build and its test output, and 6ce10350 is not on the trunk, so the body now says that the press named a wrong cause and that the final review found it. The incident and the rule stay unchanged. The commit 0620671a confirms the incident: hold of engine/board/adapter.ts took the first nonblank stderr line, and the fix takes the last line that starts with the class prefix of the exit, with a case in tests/integration/lane-push.test.ts. Not a merge into classify-tool-output-by-the-forms-that-the-tool-writes: that rule covers text of a lower-trust party in the output of a tool, and this rule covers a line that a change adds to an own command and the readers of that output. No live or historical lesson holds the incident. The rule gives applicability, action, and check. It widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "check-each-reader-of-a-command-output-when-a-change-adds-a-line"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "A check in code cannot tell which added line of a command a reader takes as the cause, because each reader has its own rule for the line that it selects. The case of tests/integration/lane-push.test.ts keeps the corrected reader."
      }
    }
  ]
}
---
# Check each program that reads the output of a command by position when a change adds a line to that output

## What happened

The lane of #633 added warnings to the stderr of each lifecycle act of the command `issue` on a computer. The board runs `issue <n> hold` for the press Hold landing, and it showed the first line of stderr as the cause of a failure. After the change, that line was a warning. The press then named a wrong cause. The final review found this before the landing.

## Root cause

Inferred: the change was checked at the command and at the sessions that run it. Nobody searched for a program that takes a line of that output by its position.

## Fix

The board now takes the last line that has the exact form of the exit line, with the class of the exit code. An integration test has two warnings and a hook that prints lookalike lines. Proposed prevention: the rule below. It stays text, because a check in code cannot tell which new line a reader takes as the cause.

## Rule

Applies when a change adds or moves a line in the stdout or the stderr of a command that other code runs. Action: search for each program that starts the command, and read how it uses the output: the first line, the last line, the whole text, or a form. Correct each reader that takes a line by position, so that it decides by the exact form of the line that it needs. Check: a test of each such reader has the new line in the output and a real failure, and the reader gives the cause of the failure.

## Related lessons

- [[classify-tool-output-by-the-forms-that-the-tool-writes]]
