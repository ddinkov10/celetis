---
{
  "schema": 1,
  "name": "keep-one-message-in-each-state-of-a-read-when-a-fix-removes-one",
  "description": "A fix hid the reading line after a failed first read, and the screen was empty while the next read had no answer, because the error notice went too",
  "tags": [
    "ui",
    "regression",
    "refix"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #665 on Claude Code: the re-review of the first final fix wave",
  "incidents": [
    {
      "id": "d751d0fe-7588-49f4-be40-c4e56ac8e4b3",
      "date": "2026-12-29",
      "action": "The first final fix wave of #665 (8ad606fa) removed the line `Reading the board` when a read had ended, and left the notice of the failed read on `isError`.",
      "expected": "In each state of the read, the screen says that it reads or that the read failed.",
      "observed": "After a failed first read, the next read reset `isError`. While it had no answer, Home, Queue, and Throughput showed no notice and no line, also after 20 seconds.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Later read hangs (same at 20 s): b318c4fd \"no banner, Reading the board\"; 8ad606fa \"no banner, no line\"",
        "reference": "Commit 8ad606fa of #665, probe of the re-review"
      },
      "inference": "The two messages took their state from two conditions, `isFetched` and `isError`. The finding of the coordinator named only the state with both messages.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "8ad606fa"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "61caa3e6-a193-4ad6-8f67-0ca76be9c81d",
      "requestDigest": "6728e940ade7577ce9f9b18164646695af13f62402d44e3d97ad9f503a7ca049",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #665; claude child opus/high\n\nEdit, then approve: the text needed two corrections. The rule asked for one message in each state, also in the state success, where the screen shows the data and no message. The root cause gave an inference as a fact. The fix f4e17da2 and test 20 of tests/browser/shared-needs.test.ts agree with the record. No active lesson states the rule: check-announcements-without-a-state-change is about the announcement of new feedback.",
      "related": [
        "keep-one-message-in-each-state-of-a-read-when-a-fix-removes-one"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Test 20 of tests/browser/shared-needs.test.ts holds the recorded state: it keeps the second read open after a failed first read. For another screen, no check in code knows which messages belong to one read, so the rule stays text."
      }
    }
  ]
}
---
# Keep one message in each state of a read when a fix removes one

## What happened

Three screens showed an error notice and a reading line together. A fix removed the reading line after the first read. The error notice used another condition, and the query library resets that condition when a new read starts with no data. During a slow second read, no message was left.

## Root cause

Observed: the two messages took their state from two conditions of the same query, `isFetched` and `isError`. Inferred: the fix changed one of them for the state in the finding, and nobody listed the other states of the read.

## Fix

One condition owns the failed state, and the notice and the reading line both use it (`useBoardView`, f4e17da2). A lint rule cannot tell which messages belong to one read, so the rule stays text.

## Rule

Applies when a fix hides or moves one of two messages about the same read (loading, failed, old data, empty). Action: list the states of the read: first read, failed first read, a new read after a failure, a new read with old data, and success. For each state, name what the screen shows: one message, or the data, with one message beside old data when the last read failed. Take each message from one shared condition. Check: a test holds a new read open after a failed first read and sees exactly the one message that the list names for that state; no state in the list shows two messages, and no state without data shows none.

## Related lessons

[[check-announcements-without-a-state-change]]
