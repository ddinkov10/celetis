---
{
  "schema": 1,
  "name": "give-agent-text-on-an-event-a-case-of-a-session-that-starts-after-it",
  "description": "The text of a session that acts on notes and passes held only for a session that lived before the event, so a new session could take a late reply as an answer and wait for a pass that never comes",
  "tags": [
    "process",
    "false-negative"
  ],
  "date": "2026-12-30",
  "status": "active",
  "source": "The implement session of #557 on Claude Code, task review of Task 8, 2026-12-30",
  "incidents": [
    {
      "id": "557-task-8-findings-1.1-1.2",
      "date": "2026-12-30",
      "action": "Commit b5840311 wrote plugins/celetis/skills/chief/CHANNEL.md for the normal order of the events only. \"A reply\" did not look at the field closed of the question, and \"An errand\" waited for a pass of the coordinator.",
      "expected": "The text and the note line hold also for a chief session that starts after the event: a reply after the close is late, and a coordinator that lived before the session gets an order for a new pass.",
      "observed": "createDesk gave a new chief the line \"the maintainer replied on the work item\" for a closed question. A coordinator with an unchanged attention sends no second pass, so the errand waited with no comment on the work item.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Red unit test of 89d542bc received \"- #412 4fd314b0: the maintainer replied on the work item\" for a closed question. Review: \"An errand can wait for a pass that never comes.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/557"
      },
      "inference": "Not certain: none of the five reading cases of the plan started a session after the event, so no case showed the gap. Alternative: the note line of the engine was wrong first, and the text followed it.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "b5840311"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "b699ea32-7b0d-4a2b-8d4b-55fff485bf20",
      "requestDigest": "af3ea5f06a3587a87f2ba62e0bfbbb5fd91319d2181ea5bed78e3964a7be7974",
      "date": "2026-12-30",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #681; claude child opus/high\n\nEdit, then approve (reviewer rules: approve a proposal that no rule rejects or merges; edit it first when its text needs a correction). The proposal has observed evidence: this review read commit 89d542bc, which changes openLines of engine/lib/channel/desk.ts, \"A reply\" and \"An errand\" of CHANNEL.md, and adds the unit test. No active lesson states this rule: keep-a-waiting-message-in-a-record-until-it-is-sent binds the sender of a message in the daemon, and test-a-resume-row-on-the-second-entry-and-after-a-return-of-the-person binds a rule that completes an interrupted act. Corrections: the evidence shows what the text and the note line said, not a live chief session that waited, so the description and What happened now say so. The Fix names the unit test that holds the note line. Root cause gives the alternative of the incident. The Check adds a question to a planned reading case when its input fits, as the principle scale-reading-checks-to-the-change of the plugin celetis orders. The cause stays an inference. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "give-agent-text-on-an-event-a-case-of-a-session-that-starts-after-it"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The unit test \"a new chief session reads a late reply as late, also after an earlier session got its note\" of commit 89d542bc in engine/lib/channel/desk.test.ts rejects the wrong note line. The remaining mistake is in agent text: no check in code can read which event a rule waits for, or who sends that event to a new session."
      }
    }
  ]
}
---
# Give agent text on an event a case of a session that starts after it

## What happened

Task 8 of #557 wrote how the chief session acts on a reply and on a pass. Both rules held for a session
that lived when the event came. A new chief session got the line of a normal reply for a closed question,
and "A reply" did not tell it to look at the close. In a session that the daemon opened for one item, the
text told it to wait for a pass that the coordinator had sent before. The task review found both by reading
and with a unit test, and commit 89d542bc fixed them.

## Root cause

Inferred, not certain: the reading cases gave each pass and each note in their input, so no case showed a
session that starts after the event. Alternative: the note line of the engine was wrong first, and the text
followed it.

## Fix

Enforced only for the note line of a late reply: a unit test of 89d542bc in `engine/lib/channel/desk.test.ts`
starts a new chief session after the close. Proposed prevention for the text, not enforced: a reading case
with the late start. This part stays text, because a check in code cannot read which event a rule waits for.

## Rule

Applies when agent text tells a session to act on a note, a pass, or another event, and that session can
start after the event. Action: for each such event, name the record that a new session reads, and the act
that it does when the event does not come again. Check: a reading case of the changed act gives a
session that starts after the event, and the reader names the record and the act. Add this as a question to
a planned case when its input fits. Each waiting rule names who sends the event to a new session.
