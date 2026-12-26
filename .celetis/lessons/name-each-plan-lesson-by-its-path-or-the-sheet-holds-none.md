---
{
  "schema": 1,
  "name": "name-each-plan-lesson-by-its-path-or-the-sheet-holds-none",
  "description": "The plan of #615 named its lesson rules by the bare lesson name, so the engine wrote \"None.\" into the lesson section of the first task sheet and the child applied no lesson",
  "tags": [
    "process",
    "false-negative"
  ],
  "date": "2026-12-26",
  "status": "active",
  "source": "implement of #615, subagent flow, coordinator session",
  "incidents": [
    {
      "id": "2b8f4d10-7a63-4c1e-8f52-615c0de4a901",
      "date": "2026-12-26",
      "action": "The plan of #615 wrote each line of **Lesson rules:** as the bare lesson name and a summary, for example \"- `a-failed-create-is-ambiguous-unless-the-server-refused-it`: say that ...\", and the coordinator dispatched Task 1 with no check of the sheet.",
      "expected": "Each line gives the lesson path .celetis/lessons/{name}.md and its title (task-lessons.md, \"Authoring\"), and the sheet of the task holds each rule with its digest.",
      "observed": "The sheet of Task 1 held \"## The lesson rules\" with \"None.\", and the implementer reported \"The sheet has no lesson rules, so none were applied.\" After the coordinator put the paths into the local plan, the next sheet held the three rules with their digests.",
      "source": {
        "kind": "tool-output",
        "excerpt": "task-1-implementer.md: \"## The lesson rules\n\nNone.\" Later task-1-reviewer.md: \"### .celetis/lessons/a-failed-create-is-ambiguous-unless-the-server-refused-it.md (digest ffc140d3...)\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/615"
      },
      "inference": "Inferred from the two sheets, not from the engine source: the engine takes a lesson from a plan line only when the line holds its path, and it gives no error for a line with no path.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "217bb1e8fe83c774308aa8c2d1569ef9602000a9"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "a24a5ecc-12c9-415f-9438-09716748076c",
      "requestDigest": "e51e4f0e6dd387cf76631d9d4bcb979037be57942abf5d4cc02e8b3674fc9996",
      "date": "2026-12-26",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #615; claude child opus/high\n\nEdit (reviewer rule: approve a proposal after a correction of its text). The proposal has observed tool-output evidence. This review read the plan on issue #615, whose lesson lines hold bare names, and engine/lib/handoff/plan.ts, sheet.ts, and handoff.ts. The source confirms the cause that the incident gives as an inference: a line that does not start with the lesson path in backticks is dropped with no error, and the sheet prints None. The incident stays unchanged. This review did not find the two sheets, so the retained excerpt is the evidence for them. The edit puts the confirmed cause in Root cause, gives the exact line form in the rule, and adds the case of a replaced lesson to the check. No active lesson states this rule. The rule agrees with task-lessons.md, \"Authoring\", and adds the check of the sheet. It widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "name-each-plan-lesson-by-its-path-or-the-sheet-holds-none"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "dispatch next or issue <n> plan refuses a **Lesson rules:** line that names no lesson path and is not none. The structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of the plugin celetis"
      }
    }
  ]
}
---
# Name each plan lesson by its path, and check that the sheet holds its rule

## What happened

The plan of #615 named the lessons of Tasks 1 to 4 by the bare name and a summary. The sheet of Task 1 then held no lesson rule ("None."), and no act refused the plan. The implementer applied no lesson of the sheet. The coordinator found it from the report of the child, put the paths into the local plan, and the next sheet held the rules.

## Root cause

Confirmed in the engine source: `engine/lib/handoff/plan.ts` takes a lesson only from a line that starts, after an optional list mark, with `.celetis/lessons/{name}.md` in backticks. It drops each other line of the section with no error. `engine/lib/handoff/sheet.ts` then prints "None." for the empty list.

Inference: the writer of the plan did not follow the line form of `task-lessons.md`, "Authoring", and the coordinator did not read the sheet before the spawn.

## Fix

Proposed, not enforced: `dispatch next` or `issue <n> plan` refuses a `**Lesson rules:**` section with a line that names no lesson path and is not `none`. It needs a separate authorization. Until then the rule stays text.

## Detection signature

A plan task with a `**Lesson rules:**` section, and a sheet whose section "The lesson rules" is "None."

## Rule

Applies when a plan names lesson rules for a task, or a coordinator dispatches such a task. Action: start each line with `.celetis/lessons/{name}.md` in backticks, then write the title of the lesson. After the first `dispatch next` of the task and before the spawn, compare the lesson sections of the sheet with the lines of the plan. Check: each active lesson of the plan is in "The lesson rules" of the sheet with a digest, and each replaced lesson shows its replacement under "The changed lessons".
