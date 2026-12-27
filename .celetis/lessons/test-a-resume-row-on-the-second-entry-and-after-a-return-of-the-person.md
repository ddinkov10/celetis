---
{
  "schema": 1,
  "name": "test-a-resume-row-on-the-second-entry-and-after-a-return-of-the-person",
  "description": "A resume row for an interrupted act read the present state, so it also matched after the person took the issue back, and it reversed that act at each later entry",
  "tags": [
    "process",
    "refix"
  ],
  "date": "2026-12-27",
  "status": "active",
  "source": "The implement session of #513 on Claude Code, task review of Task 3, 2026-12-27",
  "incidents": [
    {
      "id": "c9f15ae9-a57f-422a-8f61-acd8a909f37d",
      "date": "2026-12-27",
      "action": "Fix 77a7d9c2 of the skill quick added a Resume row that completes an interrupted move to another lane. The row matched on the last answer comment, on no later Quick check comment, and on the present lane label. The implementer tested only the first entry after a return.",
      "expected": "After a completed move, an issue that the person routes back to quick stays in quick at each later entry.",
      "observed": "Reading cases at 77a7d9c2 on two hosts moved the issue away again: after a manual route quick (case G), and at the second entry after a return with the skill (case F3).",
      "source": {
        "kind": "tool-output",
        "excerpt": "This undoes the `route quick` of the person. No row lets the person go on in `quick` in this state.",
        "reference": "https://github.com/ddinkov10/celetis/issues/513"
      },
      "inference": "The present label and the comments are the same for an interrupted move and for a return by the person, so no condition on them separates the two. An alternative cause is that the test covered only one entry.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "77a7d9c2"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "5aaeaf2e-c445-4e70-b8a7-a0c1c030350e",
      "requestDigest": "6b2094f8ae5e43e8cbe2b9a29265e1c46df2c3835423612ad3e7b3ce1a3bfdab",
      "date": "2026-12-27",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #636; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed evidence (reading cases at 77a7d9c2 on two hosts moved an issue away again after the person routed it back), and its rule states applicability, action, and check. It agrees with the principle make-operations-idempotent of the plugin celetis, widens no permission, weakens no check, and adds no network or credential act. No active lesson states this rule: trace-each-end-of-the-first-run-before-a-second-run-gets-a-new-act covers an act that a second run must still do, and list-each-remover-before-a-state-read-proves-a-past-event covers the removers of a state behind a durable record; neither covers a completed act that a person reversed. No live or historical lesson holds its incident. The body labels its cause as inference.",
      "related": [
        "test-a-resume-row-on-the-second-entry-and-after-a-return-of-the-person"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, as its Fix section says: the ways into a state need a judgment of each operation. This review changes lesson data only."
      }
    }
  ]
}
---
# Test a resume row on each way into its state, and on the second entry

## What happened

In the build of #513, a fix added a row to the table "Resume" of the skill quick. The row completes a move to another lane that a session started and did not finish. It matched on the last answer comment and on the present lane label. After the move was complete, the person routed the issue back to quick. The row matched again, and each later start of the skill moved the issue away. The re-review found this with one reading case, and the implementer confirmed it on two hosts. The fix eb85e739 reads the label history in place of the present label.

## Root cause

Inference: an interrupted act and a completed act that a person reversed can leave the same present state. The row read only the present state. An alternative is that the reading cases covered only the first entry after the return.

## Fix

Proposed prevention: the rule below, at the task that writes a resume rule. The rule stays text, because the ways into a state need a judgment of each operation.

## Detection signature

A resumed session undoes an act that the person did after the recorded answer, and does it again at the next start.

## Rule

Applies when a change adds or changes a rule that completes an interrupted act at a later start. Action: list each way into the state that the rule matches: the interruption, a refusal of the act, and a completed act that a person reversed with each command that can do it. When two ways leave the same present state, match on a recorded event, for example the label history, that only one of them has. Check: one case for each listed way, and one more case for the second start after it, gives the act that the spec names.

## Related lessons

[[trace-each-end-of-the-first-run-before-a-second-run-gets-a-new-act]], [[list-each-remover-before-a-state-read-proves-a-past-event]]
