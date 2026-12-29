---
{
  "schema": 1,
  "name": "name-each-read-that-supplies-a-count-before-the-count-shows",
  "description": "A count showed 0 for data that the board had not read, first on one tab, then for a second read, then on two more frames",
  "tags": [
    "ui",
    "false-positive",
    "refix"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #665 on Claude Code: the reviews of Tasks 2 and 8 and the final whole-branch review",
  "incidents": [
    {
      "id": "af9d9f0d-38bd-40a0-a2c0-fad37f75723b",
      "date": "2026-12-28",
      "action": "Task 2 of #665 showed the count of the tab Queue from `submitted?.record?.numbers.length ?? 0`, and later tasks corrected the tab, the head of Queue, and Home, but not the headings of the frames of Queue.",
      "expected": "The list of shared needs of #665: \"An unknown count shows nothing.\"",
      "observed": "With a queue that the board could not read, the tab showed 0 at 2ef07b93. At b318c4fd the frames still showed \"Started 0 issues\" and \"Up next 0 issues\".",
      "source": {
        "kind": "tool-output",
        "excerpt": "Probe of the final review: \"header\":[\"Not read yet\"], \"sectionHeads\":[\"Started 0 issues\",\"Up next 0 issues\"], \"empties\":[\"No issue is running\",\"No issue waits\"]",
        "reference": "Commits 2ef07b93 and b318c4fd (defect), a5f9e4aa and 8ad606fa (fix) of #665"
      },
      "inference": "Uncertain: each fix corrected the place that the finding named, and no fix listed each caller of the shared count part.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "b318c4fd"
    },
    {
      "id": "cd7f93e5-e9ce-4eaf-ba3c-52a192537659",
      "date": "2026-12-29",
      "action": "The repair of the counts of Home (a6cafe3e) took only the read of the tracker as the condition for Needs you and Failed.",
      "expected": "No count and no claim while one of the reads that supply the rows has failed.",
      "observed": "With a failed terminal read, Home showed \"Needs you 0\", \"Failed 0\", and \"Nothing waits for you\", because the sessions that wait come from the terminals.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Probe: \"terminal read ok, one session waits -> needs column: 1\" and \"terminal read failed (watchSessions gives []) -> needs column: 0\"",
        "reference": "Commits a6cafe3e (defect) and 574ead8c (fix) of #665"
      },
      "inference": "Stated by the fixer: it did not trace which reads supply the rows of each count.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "a6cafe3e"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "5dbcd504-31d2-4979-815a-d86615547509",
      "requestDigest": "5821056d19cf4deb670aaa6f141935bea16913aa7d19e9dc0da6caeebcdfa818",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #665; claude child opus/high\n\nEdit, then approve: the text needed a correction. The rule asked each caller to show a 0 after a complete read, but DESIGN.md of the project hides the orange Badge of the navigation at 0. The rule also did not say that kept data of an earlier read counts as data, which DESIGN.md permits for the tab Queue. The facts agree with the commits 2ef07b93, a5f9e4aa, a6cafe3e, 574ead8c, and 8ad606fa. No active lesson states the rule: treat-a-missing-current-value-as-unknown-in-a-change-detector is about a comparison with a stored value.",
      "related": [
        "name-each-read-that-supplies-a-count-before-the-count-shows"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The browser tests of tests/browser/shared-needs.test.ts (4, 14c, 14d, 16, and 19) hold the recorded cases of both incidents. For another count, no check in code knows which reads supply its rows, and a number type accepts the length of an empty list, so the rule stays text."
      }
    }
  ]
}
---
# Name each read that supplies a count before the count shows

## What happened

A shared part showed a count on tabs and frame headings. For data that the board had not read, the list was empty, and the count was 0. A review found it on one tab. A repair of another screen checked one read, but the rows came from two reads. The final review found two more headings with the same 0, beside a sentence that said that nothing was there.

## Root cause

Inferred: a failed read gives an empty list, so a count of its length looks like a real 0. Each repair corrected the place of its finding. No repair listed each caller of the count part with the reads behind its rows.

## Fix

Each caller now gives no count and the words of an unknown value while a read that supplies its rows has no result (a5f9e4aa, 574ead8c, 8ad606fa). A check in code could make the count part take a number or null, so that each caller must state the unknown case. The type does not find a caller that passes the length of an empty list, so the rule stays text.

## Rule

Applies when a change shows, moves, or repairs a count, or an empty-list sentence, whose rows come from a read that can fail or has not run. Action: list each caller of the count and each read that supplies its rows, also a read that only some rows need. While one of these reads has given no data, show no number and no claim that the list is empty. Data that an earlier read gave and the screen keeps is data. Check: for each caller, one test for each listed read makes that read fail with no kept data, and it sees no 0 and no empty claim; one test with all reads done and no rows sees the form that the design gives a real 0 (the number 0, or no mark for a signal that hides at 0).

## Related lessons

[[treat-a-missing-current-value-as-unknown-in-a-change-detector]]
[[list-the-sites-before-a-document-claims-every-site]]
