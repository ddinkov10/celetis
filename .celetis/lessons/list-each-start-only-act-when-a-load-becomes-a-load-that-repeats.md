---
{
  "schema": 1,
  "name": "list-each-start-only-act-when-a-load-becomes-a-load-that-repeats",
  "description": "A record that failed to load at the start was read again later, but the repair of the start and two readers of the record did not follow, so a question stayed stuck and a new session missed its open items",
  "tags": [
    "process",
    "false-negative"
  ],
  "date": "2026-12-30",
  "status": "active",
  "source": "The implement session of #557 on Claude Code, final review of the branch, 2026-12-30",
  "incidents": [
    {
      "id": "557-final-review-I-1",
      "date": "2026-12-30",
      "action": "Commit 378eec2a made one reader of daemon/questions.json refuse while the record is unread, with a new read each 30 seconds. The repair of a sent post stayed only in adopt, which runs one time at the start, and tell, comments, and the reply form got no check.",
      "expected": "Each repair of the start and each reader of the record also holds after a later first read, and after one failed write.",
      "observed": "A probe of the desk at 2be7e0a6: after one failed write behind a post, the row stays {\"state\":\"posts\",\"tries\":1,\"again\":false} for 20 passes with no look. A new chief session gets no line for the open question after the record is readable again.",
      "source": {
        "kind": "tool-output",
        "excerpt": "PROBE1 1 [{\"state\":\"posts\",\"tries\":1,\"again\":false,\"sentAt\":1767225630000}]; PROBE2 types only \"the question is posted\" and no \"the question is open\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/557"
      },
      "inference": "Not certain: the fix covered the command of the finding, and nobody listed the other readers of the record or the acts of the start. Alternative: the repair of adopt was written for a restart only, and a failed write was not a named case of the plan.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "378eec2a"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "efd37763-ec5d-4c54-8446-1d676b6fbf6b",
      "requestDigest": "eae4c9e732a734220d2d636523cee52d9abf766946fe9985adfc8e02082ec186",
      "date": "2026-12-30",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #557; claude child opus/high\n\nApprove (reviewer rules): the incident has observed probe output, and the source agrees with it. At 2be7e0a6, the repair of a sent post was only in adopt of engine/lib/channel/desk.ts, and tell, comments, and the reply form had no check of the load. Commit c22b3637 moved the repair to serve and gave the three readers a check. This curation did not run the probes again. The rule states applicability, action, and check. It widens no permission, weakens no check or gate, and adds no network or credential act. It agrees with the principle make-operations-idempotent, which asks that a run resumes after an interruption. No live or historical lesson holds the incident. No active lesson states the same rule: a-failed-process-read-is-not-an-exit is about a failed read of a process, set-a-value-on-every-path-that-reaches-its-reader is about a value that a path does not set, and keep-a-waiting-message-in-a-record-until-it-is-sent is about a message that only the memory holds. The body keeps the inferred cause apart from the facts.",
      "related": [
        "list-each-start-only-act-when-a-load-becomes-a-load-that-repeats"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a check in code cannot tell which act of a start is a repair that a later load needs too, or which reader needs a check of the load. The unit tests that c22b3637 added to engine/lib/channel/desk.test.ts reject the recorded mistake in the desk of the channel only."
      }
    }
  ]
}
---
# List each start-only act when a load becomes a load that repeats

## What happened

The daemon of #557 keeps the questions of a channel in a record. Its first read can fail, and a later pass
reads it again. A security fix made one reader refuse until that read. The repair of a sent post stayed in the
code of the start, and three other readers got no check. So a question could stay stuck until a restart, and a new
chief session could miss its open question. The final review found both with probes.

## Root cause

Inferred, not certain: the fix answered the one command of the finding. No list named the other readers and the
acts that run only at the start.

## Fix

Proposed prevention, not enforced: the list below. This stays text, because a check in code cannot tell which
act of a start is a repair that a later read needs too.

## Rule

Applies when a change lets a component go on after a failed first load of its state, or loads that state again
later. Action: list each act that runs only at the start, and each reader of the state. Move each repair to the
place that also runs after a later load, and give each reader one shared check of the load. Check: one test
fails the first load and one test fails a write after an outside act. Each test then lets the next load
or write succeed, and expects the same end as with no failure.
