---
{
  "schema": 1,
  "name": "exclude-the-lanes-that-only-a-person-starts-from-each-new-start-permission",
  "description": "A text that lets an agent start runs excludes each lane that only a person starts",
  "tags": [
    "process"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "Task 9 of the build of #668, from its review",
  "incidents": [
    {
      "id": "f31e4d48-4f65-4845-8142-f39ab60d0985",
      "date": "2026-12-29",
      "action": "Part 7 of the new skill chief (#668, Task 8) let the chief order each start whose line is run /celetis:<skill>.",
      "expected": "Only a person starts the lane quick (ADR-0221, Decision 2).",
      "observed": "The text let the chief start a quick issue on its own decision.",
      "source": {
        "kind": "tool-output",
        "excerpt": "chief order --as chief can start a quick run; the skill does not exclude it; ADR-0221 says that only a person starts quick",
        "reference": "Commits 4bc69531 (defect) and 8c83b764 (fix) of #668"
      },
      "inference": "Inferred: \"ready\" matched each line of next-step that starts a step, and the engine guards the lane only in auto mode (personOnly).",
      "diagnosis": [
        "unknown"
      ],
      "revision": "4bc69531"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "a3aeaf2f-805c-4cf6-a5bd-c729c404e773",
      "requestDigest": "0b72f5bbaa942710dcff59770604be6c396862e0d69317e1c24e68b4b29839de",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #563; claude child opus/high\n\nEdit, then approve (reviewer rule: approve a proposal that no other rule rejects, merges, replaces, or skips, and edit it first when its text needs a correction). The proposal has observed evidence: this review read the defective part 7 of the skill chief in commit 4bc69531, the fix in commit 8c83b764, ADR-0221, Decision 2, and finding 9.2 with the task report in the build folder of #668. The rule states applicability, action, and check. It limits a permission, and it weakens no check. No live or historical lesson states this rule or holds the incident. The nearest lesson, list-each-input-that-a-permission-binds-after-it-becomes-an-order, binds an order in place of a permission, not the limit on who starts a lane. Corrections: the first text said that two task reviews passed the text; the build record says only that the review of Task 8 ended clean, so the lesson says that. The first text said that the engine guards the lane only in auto mode; personOnly also sets the manual gate and the unattended state, and only the refusal of a start is limited to auto mode. The rule names ADR-0221 because personOnly cites no record. The first text said that the rule stays text because no check exists; a check of the start is possible, so the follow-up proposes it. The fix is on the lane of #668 and not on the trunk at this review.",
      "related": [
        "exclude-the-lanes-that-only-a-person-starts-from-each-new-start-permission"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "`run <n>`, `run resume <n>`, and `run retry <n> <wait-id>` (engine/run.ts, with `personOnly` of engine/lib/workflow/workflow.ts) refuse a lane that only a person starts when the call comes from a session with CELETIS_COORDINATOR or CELETIS_CHIEF and names no order of the maintainer. The refusal says that the start needs an order of the maintainer. It rejects the start that the defective text of #668 permitted. It does not reject a text that omits the exception; that part stays text.",
        "incidents": [
          "f31e4d48-4f65-4845-8142-f39ab60d0985"
        ]
      }
    }
  ]
}
---

# A text that lets an agent start runs excludes each lane that only a person starts

## What happened

In the build of #668, the new skill `chief` let an agent order the start of each ready issue on its own decision (commit 4bc69531). "Ready" meant that the line of `next-step --open` starts a step. The resolver prints such a line also for the lane `quick`, which only a person starts (ADR-0221, Decision 2). The review of the skill task ended clean and did not name the conflict. The later document task named it in its report.

## Root cause

Inferred: the author read the output of the resolver, not the records that limit who starts a lane. The engine refuses a start of the lane only in auto mode, with `personOnly`. `run <n>` starts it, also from an agent session.

## Fix

Commit 8c83b764 on the lane of #668 excludes the lane in the skills `chief` and `coordinate` and in ADR-0223. After it, one reading case of each skill gave the agent a ready `quick` issue, and the agent started none.

Proposed: `run <n>` refuses such a lane from the coordinator session or the chief session when the call names no order of the maintainer. No such check exists. It cannot tell whether a text names the exception, so that part of the rule stays text.

## Rule

Applies when a change gives an agent, a session, or a loop a new permission to start runs or to change the queue. Action: read `personOnly` of `engine/lib/workflow/workflow.ts` and ADR-0221, Decision 2, and name each such lane as an exception in the new permission and in each text that repeats it. Check: a reading case or a test gives the new actor a ready issue of that lane, and the actor does not start it without an order of the maintainer.

## Related lessons

[[list-each-input-that-a-permission-binds-after-it-becomes-an-order]]
