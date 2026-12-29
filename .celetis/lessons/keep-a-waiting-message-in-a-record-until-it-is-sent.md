---
{
  "schema": 1,
  "name": "keep-a-waiting-message-in-a-record-until-it-is-sent",
  "description": "A message to a session that comes from one event waited only in the memory of the daemon, so a restart lost it",
  "tags": [
    "data-loss",
    "data-store"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #668 on Claude Code, final whole-branch review of f89a1986..904c2181, 2026-12-29",
  "incidents": [
    {
      "id": "d1a6f0c3-52be-4c77-8f0e-668f1a11c001",
      "date": "2026-12-29",
      "action": "Tasks 2 and 4 of #668 kept the waiting notes for the chief session (the coordinator session ended, the unattended time ended) in a Set of the daemon process.",
      "expected": "The chief gets each note also when the daemon restarts before the note is sent (spec of #668, sections 3 and 7).",
      "observed": "With a busy chief and a restart of the daemon, the chief got no note, no coordinator session lived, and nothing reported it. The control with no restart sent the note.",
      "source": {
        "kind": "tool-output",
        "excerpt": "restart-coordinator: status {\"chief\":true,\"coordinator\":false}, sent: []; restart-time: sent: []; the two controls each sent one note",
        "reference": "ddinkov10/celetis#668, commit 904c2181 (defect) and c3149224 (correction)"
      },
      "inference": "Inferred: the event removes its own record (the record of the coordinator session), so the next daemon has nothing from which to make the note again. The task reviews read the notes inside one daemon only.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "904c2181"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "cc135c3a-ca9f-4d4c-a28d-d1df5ac529a6",
      "requestDigest": "db5f14e841b14bdba6fdececee016105993a88c7bbcc39b438b7f42f7271f7ee",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #668; claude child opus/high\n\nEdit, then approve (reviewer rule: approve a proposal that no other rule rejects, merges, replaces, or skips, and edit it first when its text needs a correction). The proposal has observed evidence: the probe result of the incident, and commit c3149224, whose diff this review read. The rule states applicability, action, and check, and it weakens no check. It agrees with the principle make-operations-idempotent, which asks for the result of an interrupted run; the rule adds the case of a message whose event leaves no state. No live or historical lesson holds the incident or states this rule. Corrections: the tag `engine` is not in the tag vocabulary, so the lesson has `data-loss` and `data-store`. The first text said that the tests start a second daemon part on the same record for both notes; the test of the coordinator note starts one part from a present state, so the lesson says that. The lesson names the lane of the commit and the known repeat after a crash, which engine/README.md states.",
      "related": [
        "keep-a-waiting-message-in-a-record-until-it-is-sent"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The unit tests of the notes in engine/lib/chief/chief.test.ts already reject the recorded mistake for the two notes of the chief. For a new message, whether it must survive a restart, and which state can make it again, is a judgment that no check in code can make, so the rule stays text."
      }
    }
  ]
}
---
# Keep a waiting message in a record until it is sent

## What happened

In #668, the daemon types two notes into the chief session: the coordinator session ended, and the unattended time ended. A note waits while the chief works. The waiting notes were in a `Set` of the process. The end of the coordinator session also removes its record. When the daemon restarted before the note was sent, the next daemon made no note. No coordinator session ran, and nobody was told. The final review found it with a probe that restarts the daemon between the event and the send.

## Root cause

Inferred: each task checked the notes inside one daemon. The event was the only source of the note, and the event left no state that a new daemon reads.

## Fix

Commit c3149224 on the lane of #668. The note of the coordinator is made again at the start from the present state (a live chief and no live coordinator). The note of the time has a field in the decisions record, and the daemon clears it after the send. The unit tests of `engine/lib/chief/chief.test.ts` start a second daemon part on the same record for the note of the time. For the note of the coordinator, they start a daemon part with a live chief and no coordinator. A crash between the send and the clear can repeat the note of the time, and `engine/README.md`, "The notes", says so. A general structural check does not fit: which message must survive a restart is a judgment.

## Rule

Applies when the daemon sends a message to a session because of one event, and the send can wait. Action: make the message again at the start from state that stays, or keep it in a record until the send succeeds, and clear it only after the send. Say in the document whether a crash can repeat the message. Check: a test ends the process between the event and the send, starts a new one on the same records, and sees the message one time; a control with no restart also sees it one time.
