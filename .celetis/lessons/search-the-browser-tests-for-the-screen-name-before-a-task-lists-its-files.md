---
{
  "schema": 1,
  "name": "search-the-browser-tests-for-the-screen-name-before-a-task-lists-its-files",
  "description": "A task changed a screen and ran two browser test files, and a third file with a general name that opens the same screen failed on two gaps outside the written steps",
  "tags": [
    "test",
    "e2e",
    "ui",
    "process"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #373 on Claude Code, review of Task 12, 2026-12-29",
  "incidents": [
    {
      "id": "5fcfbd7d-7501-41b3-8980-52f775792ac1",
      "date": "2026-12-29",
      "action": "Task 12 of the build of #373 changed the screen Throughput and ran the browser test files throughput-chart and timeline-tab only.",
      "expected": "Each browser test file that opens the changed screen runs, as AGENTS.md, \"Verify gate\", and Step 2 of the task say.",
      "observed": "tests/browser/written-rules.test.ts opens Throughput too, and it failed at f5730516 with two gaps outside the written steps. An earlier task of the lane (83c9f7f8) had added the gap of the strip.",
      "source": {
        "kind": "tool-output",
        "excerpt": "1 failed: written-rules.test.ts:485:1 each visible part keeps the general rules; + \"Throughput: div \\\"\\\" gap 1px,1px\"; + \"Throughput: ul \\\"Triage, specify, bug ... gap 20px\"; 34 passed (56.1s)",
        "reference": "https://github.com/ddinkov10/celetis/issues/373"
      },
      "inference": "The plan says only \"Run the browser test files of each screen that a fix changes\" and names no file. My inference: the child took the files that carry the name of the changed part. Uncertain: the child can have known the other files and left them out.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "f573051603ed5546e7035595e85728a9a2738bdb"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "b80695e0-1db5-413d-a907-6faa74cac8d2",
      "requestDigest": "026bfb3cdb923c682b6815408174dbbbf422c5b6b4f0fa127b596ca9475014bd",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #676; claude child opus/high\n\nEdit, then approve (reviewer rules: edit a proposal whose text needs a correction). The description said that four tasks missed the test because each ran only the files that it had made or remembered; the retained evidence shows one task and labels that cause as inference, so the description now states only the observed facts. The body said that an earlier task had not run the file, which the evidence does not show, and that a check of gap classes would reject this mistake; that check rejects the gap, not the omitted run. This review confirmed in Git that 83c9f7f8 added the class gap-px of the strip, and that tests/browser/written-rules.test.ts opens Throughput. The rule agrees with AGENTS.md, \"Verify gate\", which orders the files that open a changed screen, and gives the search that finds them. run-each-browser-test-that-a-trunk-merge-brings-onto-a-changed-screen covers only the files that a merge brings, so the two rules are compatible and have different triggers. No live or historical lesson holds the incident. The rule widens no permission, weakens no check or gate, and adds no network or credential act.",
      "related": [
        "search-the-browser-tests-for-the-screen-name-before-a-task-lists-its-files"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which test files open a changed screen is a judgment, because no map from a test file to its screens exists. A check of gap classes would reject the design fault of the incident, not the test file that nobody ran."
      }
    }
  ]
}
---
# Search the browser tests for the screen name before a task lists its files

## What happened

The build of #373 added a chart to the screen Throughput. Task 12 changed that screen and ran two browser test files, `throughput-chart` and `timeline-tab`. The reviewer ran each file that opens Throughput, and `tests/browser/written-rules.test.ts` failed: the strip had a gap of 1px, and the key had a gap of 20px. `DESIGN.md` permits neither. The test failed also at the base of Task 12, so an earlier task of the lane had caused it. The retained evidence does not say whether that task ran the file.

## Root cause

Inference: a file such as `written-rules` opens each screen and has no screen in its name. The plan ordered the files of the changed screen and named none, so each child chose the files by their names. Uncertain: a child can have known the file and left it out.

## Fix

Proposed prevention, a text rule. A check of a class such as `gap-px` in `engine/board/page/` could reject the two gaps with no browser, but not the mistake of this lesson, which is a test file that nobody ran. The rule stays text: no map from a test file to the screens that it opens exists.

## Detection signature

The full browser run fails in a file with a general name (`written-rules`, `shared-parts`, `one-font`) on a part that the lane added.

## Rule

Applies when a task changes a screen and must run the browser tests of that screen. Action: search the browser test folder for the name of the screen and for the function that opens it (`grep -ln "<screen>" tests/browser/*.test.ts`), and run each file that opens the screen, also a file whose name does not hold the screen. Check: the task report gives the search command, its list, and one result for each file.

## Related lessons

[[run-each-browser-test-that-a-trunk-merge-brings-onto-a-changed-screen]]
