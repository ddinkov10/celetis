---
{
  "schema": 1,
  "name": "list-every-producer-before-a-consumer-requires-a-new-part",
  "description": "A consumer required a new part of a shared input, and a producer did not give it: the env file of the start folder (#308), and the model of a resumed OpenCode usage attempt (#413)",
  "tags": [
    "process",
    "regression",
    "recurring"
  ],
  "date": "2026-11-12",
  "status": "active",
  "source": "The implement session of #413 on Claude Code, task review of Task 3, 2026-11-30\n\nFinal whole-branch review of #308 (implement step session), range 8c55408..50b088e",
  "incidents": [
    {
      "id": "7090e140-9f21-48ca-8b19-5045468cd6bc",
      "date": "2026-11-30",
      "action": "Commit 20f2d40 added UsageAttempt.model and the rule that an OpenCode quota turn is blocked only when attempt.model equals the model of the turn; it set model at the step start and the interactive start, but left the resume attempt (prepareResume, engine/lib/run/activities.ts:1609) with no model.",
      "expected": "Each producer of a UsageAttempt that reaches readOpenCodeUsage (step start, resume, interactive start, adopted records) gets the new model part, or the report states why one keeps it optional.",
      "observed": "The task reviewer found that a real OpenCode limit on a resumed step session became unknown (before: blocked), which broke the acceptance row \"A step session keeps its model and its usage reads\". The implementer report named the gap with no reason. Fix commit d2d227d sets attempt.model from the export info.model in prepareUsage on a resume.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Important: engine/lib/run/activities.ts:1609, resume attempt. It has no model, so a real OpenCode limit on a resumed step session is unknown.",
        "reference": "https://github.com/ddinkov10/celetis/issues/413"
      },
      "inference": "The brief carried the rule; the implementer listed the resume producer but kept it without the part. Alternative: the rule reads as a search duty and not as a duty to give every listed producer the part.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "3bb057bd755db07aecc18b2debaef1080b0b0e02",
      "brief": "The Task 3 brief of #413 carried the rule of list-every-producer-before-a-consumer-requires-a-new-part verbatim under \"Lesson rules\".",
      "lesson": {
        "name": "list-every-producer-before-a-consumer-requires-a-new-part",
        "revision": "3bb057bd755db07aecc18b2debaef1080b0b0e02",
        "digest": "056cdf30e429fecb543d9597035f531ccd60255507790dfbd43883d14cf75e55"
      }
    },
    {
      "id": "13185b82-4472-46fe-addd-432788a097d8",
      "date": "2026-11-12",
      "action": "Task 2 of #308 made the session-start barrier require the start-folder file env and wrote it only in startSession; the coordinator start folder writes only go",
      "expected": "Every producer of a start folder (startSession and the coordinator open) writes each file that the barrier requires",
      "observed": "Barrier probe with a go-only start folder: base 8c55408 exit 0 (fake claude ran); lane 50b088e exit 1 with the env-not-valid line",
      "source": {
        "kind": "tool-output",
        "excerpt": "lane 50b088e: celetis: the session environment file …/start.XLJ3Yw/env is not valid; start the step again; lane exit=1 files: error go pid status",
        "reference": "https://github.com/ddinkov10/celetis/issues/308"
      },
      "inference": "The brief named one producer and nobody searched the other writers of startPrefix; uncertain whether a search instruction alone suffices",
      "diagnosis": [
        "unknown"
      ],
      "revision": "50b088e"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "206e2f87-59ec-482f-bc97-bec20c6a1741",
      "requestDigest": "b64874c89ba45bd5abe0dd428fd68908421310b22ea3d71b25149060d7112c73",
      "date": "2026-11-12",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #308; claude child opus/high\n\nReviewer rule Approve, with Edit first: the evidence is observed tool output, the rule states applicability, action, and check, and it widens no permission and contradicts no skill or principle. It is not a duplicate: list-every-producer-of-an-oracle-record covers records that a check asserts, and find-every-caller-of-a-refusal-before-claiming-an-input-now-passes covers the callers of a removed refusal; neither states this rule, and no live lesson holds its incident. The edit labels the claim that the coordinator session no longer started as an inference from the probe, adds the observed fix commit 893c57a, and adds why the rule stays text, as the Fix section of the format requires.",
      "related": [
        "list-every-producer-before-a-consumer-requires-a-new-part"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up of the Fix: one helper that creates a start folder with all its required files, and a probe that drives each producer of startPrefix through the session-start barrier. It needs separate authorization."
      }
    },
    {
      "id": "171aa86a-4a55-4cf6-b8d4-6024e0b42e92",
      "requestDigest": "45fac2d0cf30ef83c7dda2a52f0b06a67e4bc5e89930f5083d83b5920fd589df",
      "date": "2026-11-30",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #413; claude child opus/high\n\nMerge (reviewer rules): the proposal states the same rule as the active lesson list-every-producer-before-a-consumer-requires-a-new-part, and its own Fix says that the existing rule stays. Its incident is observed tool output (the task review of Task 3 of #413; commits 20f2d40 and d2d227d exist in the lane), and no live or historical lesson holds it. The survivor keeps both incidents and the prior review, adds the tag recurring, and sets recurrences to 1. The edit adds the #413 facts apart from the inferred cause and its alternative, and states in the Action that a listed producer needs the part or a reason. The rule widens no permission, weakens no check or gate, adds no network or credential act, and contradicts no skill or principle.",
      "related": [
        "list-the-resume-start-as-a-producer-of-a-new-usage-attempt-field",
        "list-every-producer-before-a-consumer-requires-a-new-part"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A reviewer check of a consumer change that compares the producer list of the report with each producer that lacks the new part. This structural or procedure work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# List every producer of a shared input before a consumer requires a new part of it

## What happened

In #308, Task 2 made the `session-start` barrier of `engine/daemon.ts` require a new file `env` in the start folder, and wrote it only in `startSession` of `engine/lib/run-activities.ts`. The coordinator session (`engine/lib/coordinator.ts:266-307`) makes its own start folder with `mkdtemp(state.startPrefix)` and writes only `go`. The task implementer and the task reviewer passed it. The final whole-branch review found it with a barrier probe: on base 8c55408 a start folder with only `go` started the fake `claude` (exit 0); on the lane 50b088e it gave `celetis: the session environment file …/env is not valid; start the step again` (exit 1). Inference from the probe: the coordinator session no longer started on Claude or Codex. Commit 893c57a then made `writeSessionEnv` of `engine/lib/hosts.ts` write `env` for both producers.

In #413, Task 3 (commit 20f2d40) added `model` to `UsageAttempt` and made the OpenCode usage read return `blocked` only when the failed turn ran on `attempt.model`. It set the field at the step start and at the interactive start, but not at the resume start (`prepareResume`). The task brief carried the rule of this lesson. The implementer report named the resume gap with no reason. The task reviewer found that a real OpenCode limit on a resumed step session then read as `unknown` (before: `blocked`), against the acceptance row "A step session keeps its model and its usage reads". Commit d2d227d sets `attempt.model` from the export on a resume.

## Root cause

Inference: the task brief named one producer (`startSession`), and neither the implementer nor the reviewer searched for other writers of the start folder (`startPrefix`, the `--session-start` form of `daemonArgv`). The active rule list-every-producer-of-an-oracle-record covers the oracle records of a check, not a runtime input that a consumer starts to require. Uncertain: a reviewer instruction to search the producers may have been enough.

For #413, inference: the rule was retrieved, and the resume producer was listed, but it did not get the part and no reason was stated. Alternative: the rule reads as a duty to search, not as a duty to give each listed producer the part. The evidence does not separate the two.

## Fix

Proposed prevention (text): before a consumer requires a new part of a shared input (a file, a field, an argument, an environment value), search every producer of that input and give each one the new part, or keep the part optional with a reason. Proposed structural follow-up, which needs separate authorization: one helper that creates a start folder with all its required files, so that a producer cannot skip one; a check that rejects the recorded mistake is a probe that drives each producer of `startPrefix` through the barrier. Not enforced now. The rule stays text: which inputs count as shared, and which code is a producer of one, needs judgment that no current check of the project expresses. Proposed after #413: a reviewer of a consumer change compares the producer list of the report with each producer that lacks the part, and treats a producer with no part and no reason as a finding.

## Rule

Applies when a change makes a consumer require a new part of an input that more than one producer can make (a start folder, a record, a message, a CLI argument). Action: search the code for every producer of that input (its path prefix, its constructor, its command form), list each one, and give each the new part in the same change, or keep the part optional for a producer with a stated reason and the result that the consumer then gives. A listed producer with neither the part nor a reason is not done. Check: a probe drives each listed producer through the consumer and observes the result that the acceptance requires; a search of the producer patterns names no producer that the list leaves out.

## Related lessons

[[list-every-producer-of-an-oracle-record]] [[find-every-caller-of-a-refusal-before-claiming-an-input-now-passes]]
