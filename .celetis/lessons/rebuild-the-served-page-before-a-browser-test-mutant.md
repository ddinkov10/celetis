---
{
  "schema": 1,
  "name": "rebuild-the-served-page-before-a-browser-test-mutant",
  "description": "A reviewer of #576 changed a source file of the board as a mutant, did not rebuild the page that the browser tests serve, and reported 14 passed as proof",
  "tags": [
    "test",
    "e2e",
    "false-negative"
  ],
  "date": "2026-12-27",
  "status": "active",
  "source": "The implement session of #576 on Claude Code, Task 7 review, 2026-12-27",
  "incidents": [
    {
      "id": "8b1f4d2a-6c3e-4f7a-9d15-2e70b4a9c361",
      "date": "2026-12-27",
      "action": "The reviewer emptied the label span in engine/board/page/board/parts.tsx in a scratch copy and ran the browser tests without scripts/build.ts.",
      "expected": "The mutant is in the page that the tests open, so the result says whether the tests can fail.",
      "observed": "The run gave 14 passed on the unchanged engine/board/board.js. After a rebuild, the same mutant failed 4 tests at each size.",
      "source": {
        "kind": "tool-output",
        "excerpt": "without a rebuild my label mutant had no effect, and after the rebuild it failed the tests (8 failed, 6 passed)",
        "reference": "issue #576, Task 7, re-review"
      },
      "inference": "Inferred by the reviewer: it assumed that the tests build the page from the source.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "1768fbfe"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "0c62d78e-c017-4d69-b31e-890a8269ccae",
      "requestDigest": "3839780de2dab0afe51db5a3377da623360f569614dd205a25a1864433483a08",
      "date": "2026-12-27",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #576; claude child opus/high\n\nEdit, then approve (reviewer rules: approve a proposal that no other rule rejects, merges, replaces, or skips; edit it first when its text needs a correction). The evidence is a retained excerpt of the re-review of Task 7 of #576; the build folder of #576 is gone, so this review did not read the original output. The code agrees with it: tests/browser/setup.ts only installs the browser, and engine/board/perimeter.ts serves the built board.js. No live lesson holds the incident or states this rule: delete-the-guarded-line-once-for-a-test-that-was-green-before-the-change asks for a control run and does not name a built file between the source and the test. Corrections: the check compared the built file with its committed state, which fails to show a missing rebuild when the page already has uncommitted changes, so it now compares with the bytes before the mutant. The first section now states the purpose of the mutant. The Fix now cites scripts/README.md, \"The browser tests\", which already orders the build and with which the rule agrees. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "rebuild-the-served-page-before-a-browser-test-mutant"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The global setup of the browser tests, tests/browser/setup.ts, runs `scripts/build.ts --check` and stops the run when a built file is stale. It would refuse the first mutant run of #576, because engine/board/board.js did not match the changed parts.tsx."
      }
    }
  ]
}
---
# Rebuild the served page before a browser test runs on a mutant of its source

## What happened

In #576, a reviewer changed a source file of the board as a mutant, to see whether the browser tests can fail. The tests open the built file `engine/board/board.js`. The reviewer did not run the build, so the 14 passed tests checked the unchanged page. A later run with a rebuild gave a valid result.

## Root cause

Inferred: the reviewer assumed that the tests build the page from the source.

## Fix

Proposed, not enforced: the global setup of the browser tests, `tests/browser/setup.ts`, runs `scripts/build.ts --check` and stops the run when a built file is stale. `scripts/README.md`, "The browser tests", already tells the reader to run the build after an edit of the page source, but nothing refuses a run on a stale page. No owner is known.

## Rule

Applies when a check changes page source to see a browser test fail or pass, and the tests open a built file. Action: run the build after the change and before the tests, and run it again after the source is restored. Check: during the mutant run, the built file differs from its bytes before the mutant; after the restore, it has those bytes again.

## Related lessons

- [[delete-the-guarded-line-once-for-a-test-that-was-green-before-the-change]]
- [[confirm-a-check-can-still-fail-after-its-input-moves]]
