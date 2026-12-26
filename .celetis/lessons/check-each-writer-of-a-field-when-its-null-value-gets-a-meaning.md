---
{
  "schema": 1,
  "name": "check-each-writer-of-a-field-when-its-null-value-gets-a-meaning",
  "description": "When a change gives a meaning to the null value of a stored field, check each writer of that field.",
  "tags": [
    "ui",
    "data-store",
    "regression"
  ],
  "date": "2026-12-26",
  "status": "active",
  "source": "The build of #612, Task 5, review 1. The task reviewer found the defect, and the coordinator ran the probe again.",
  "incidents": [
    {
      "id": "612-t5-got-it-first-use-20261226",
      "date": "2026-12-26",
      "action": "Task 5 changed observe of engine/board/page/inbox/inbox.ts so that looked stays null until the first board with a history, and did not change rowHandled, which also writes looked.",
      "expected": "looked stays null until a board has a history. Until then, an issue with no earlier entry raises nothing.",
      "observed": "The act \"Got it\" set looked before a history. The next board with a history then raised ENTERED_NEEDS_YOU for a new issue.",
      "source": {
        "kind": "tool-output",
        "excerpt": "looked null; looked after mark-all 1798310339911; raised [[\"2\",\"ENTERED_NEEDS_YOU\"]]",
        "reference": "commit 796bb5a0 (defect), commit 88312273 (fix), issue #612"
      },
      "inference": "Inferred: the implementer did not search all the writers of the field. The plan also named only observe. Alternative: the plan caused the gap alone.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "796bb5a0"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "8556d299-a519-4ad3-9494-f9bf08c58d36",
      "requestDigest": "edec7f9b01d3303397b93932843d963ffa84c2b82a87aeafb01139e973b89431",
      "date": "2026-12-26",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #612; claude child opus/high\n\nEdit (reviewer rule: approve a proposal after a correction of its text). The proposal has observed tool-output evidence. This review read commits 796bb5a0 and 88312273, and the root cause report and the plan on issue #612. The source confirms the defect of rowHandled and the gap of handleUndone. The report contradicts one part of the inferred cause: it listed the write of rowHandled (inbox.ts:193) as a producer of a time with the meaning \"normal use\", so that writer was listed, but not judged for the null state. The edit puts this fact in What happened, corrects Root cause, and makes the rule require the effect of each writer, not only a list. The incident stays unchanged; its inference that no search of the writers was made is corrected here. No active or historical lesson states this rule: set-a-value-on-every-path-that-reaches-its-reader covers a path that skips a setter, and treat-a-missing-current-value-as-unknown-in-a-change-detector covers a blank current value. The rule agrees with the principles model-the-domain and test-behavior-not-implementation. It widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "check-each-writer-of-a-field-when-its-null-value-gets-a-meaning"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Commit 88312273 of #612 holds the browser tests of both writers in tests/browser/inbox.test.ts. No general check knows the meaning of a special value, so the rule stays text."
      }
    }
  ]
}
---
# Check each writer of a field when its null value gets a meaning

## What happened

Task 5 of #612 (796bb5a0) gave the null value of the stored field `looked` a meaning: the first use of the Inbox is still open. The task changed `observe`, which keeps `looked` null until a board has a history. The act "Got it" (`rowHandled`) still wrote a time to `looked` while it was null. The next board with a history then raised `ENTERED_NEEDS_YOU` for a new issue (tool output). The task review found it.

A source read of 796bb5a0 shows a second writer with the same gap. `handleUndone` restored the null of its undo record, also after a history had set a time. Commit 88312273 corrects both writers and adds a browser test for each one.

The root cause report on the issue listed two code places that write a time to `looked`: `inbox.ts:139` and `inbox.ts:193`. The second place is in `rowHandled`, and the report gave both the meaning "normal use". It did not list `handleUndone`. The plan gave the task only the lines 75-140 of `inbox.ts`.

## Root cause

Inferred: the report listed writers, but nobody asked what each writer does while the field holds null. The undo writer was not on the list. Alternative: the line range of the plan alone kept the implementer from the other writers. The evidence does not separate the two.

## Fix

Proposed prevention, not enforced: list each writer of the field before the edit, and give each one its effect on the special value. The plan names each writer that must change. The rule stays text, because the meaning of a value needs a judgment.

## Rule

Applies when a change gives a meaning to the null value, or to another special value, of a stored or shared field. It also applies when a change makes the field hold that value in a new state. Action: search each writer of the field, also an undo and a reset. For each writer, state whether it can end or start that meaning while the field holds the special value. A list of the writers with no such statement is not done. Correct each writer that breaks the meaning in the same change. Check: a test runs each such writer while the field holds the special value, and the reader still gives the required result.

## Related lessons

- [[set-a-value-on-every-path-that-reaches-its-reader]]
- [[treat-a-missing-current-value-as-unknown-in-a-change-detector]]
