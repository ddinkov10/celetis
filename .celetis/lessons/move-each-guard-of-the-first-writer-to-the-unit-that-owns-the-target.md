---
{
  "schema": 1,
  "name": "move-each-guard-of-the-first-writer-to-the-unit-that-owns-the-target",
  "description": "A second writer to a shared target reads each guard of the first writer",
  "tags": [
    "process",
    "regression"
  ],
  "date": "2026-12-28",
  "status": "active",
  "source": "Task 4 of the build of #668, from the review of commit 7f497f16",
  "incidents": [
    {
      "id": "2d1bd4af-23b9-4734-b413-f094b891056d",
      "date": "2026-12-28",
      "action": "Task 4 of #668 added a second sender, Session.type, to the coordinator tab. The exit hold stayed a private variable of coordinator.ts, where the new sender did not read it (7f497f16).",
      "expected": "After a board end, chief answer exits 3, types nothing, and writes nothing.",
      "observed": "Status 200. The ready line was typed after /exit, and the answer and an entry were saved.",
      "source": {
        "kind": "tool-output",
        "excerpt": "hc: send co /exit, then hc: send co -- [celetis daemon note] An answer for #7 is saved…, status 200",
        "reference": "Commits 7f497f16 (defect) and 061b3413 (fix) of #668"
      },
      "inference": "Uncertain: the brief asked for \"the checks of send\" and did not name the hold, which was a private variable of another unit.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "7f497f16"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "0aa7a7f9-3926-4ba8-a65a-c8a12afec2d2",
      "requestDigest": "49a616a9430946b480194433f64851f9b20462909bdd652090be948dd3406308",
      "date": "2026-12-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #665; claude child opus/high\n\nApprove: no reviewer rule rejects, merges, or replaces the proposal. The defect commit 7f497f16 and the fix 061b3413 are in the repository, and the fix moves the hold from coordinator.ts into session.ts, where type and note both read it. The rule gives applicability, action, and check. No active lesson states it: check-each-writer-of-a-field-when-its-null-value-gets-a-meaning is about a value with a new meaning, and carry-each-write-lesson-to-each-task-that-adds-a-write is about the lessons of a brief. It agrees with the principle separate-before-serializing-shared-state.",
      "related": [
        "move-each-guard-of-the-first-writer-to-the-unit-that-owns-the-target"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: no check in code knows which private variables and waits of a writer guard the shared target. The fix 061b3413 holds the test of this one guard in tests/integration/queue-send.test.ts."
      }
    }
  ]
}
---
# A second writer to a shared target reads each guard of the first writer

## What happened

The coordinator tab had one unit that typed into it. A hold in that unit stopped each note for up to 10 seconds after an exit request. A change added a second sender for the same tab in another unit. The new sender checked the state of the tab, but not the hold. A probe showed a text that was typed after `/exit` and was reported as sent.

## Root cause

Inferred: the brief asked for "the checks of send" and did not name the hold. The hold was a private variable of the first unit, so a read of the interface did not show it.

## Fix

The hold moved into the session unit that owns the tab, and both senders read it (061b3413). A check in code cannot list the guards of a writer in general, so the rule stays text.

## Rule

Applies when a change adds a second writer or sender to a target that already has one (a terminal, a file, a record, a queue). Action: before the code, list each guard of the first writer, also its private variables and its waits. Move each guard to the unit that owns the target, and let both writers read it there. Check: for each listed guard, a test or a probe sets the guard and shows that the new writer refuses and writes nothing.

## Related lessons

[[carry-each-write-lesson-to-each-task-that-adds-a-write]]
