---
{
  "schema": 1,
  "name": "match-each-verify-oracle-to-a-producing-task-step",
  "description": "Two Verify oracles covered elements that no task step produced or changed: focused cards with no scroll margin (#270), and a hover color class that was already on the plan base (#677); each FAIL came only after the final review",
  "tags": [
    "process",
    "ui",
    "false-negative"
  ],
  "date": "2026-11-05",
  "status": "active",
  "source": "The verify session of ddinkov10/celetis#677 on Claude Code, Verify V5 and fix task verify-1\n\nImplementation of ddinkov10/celetis#270, Verify V6 and fix task verify-1",
  "incidents": [
    {
      "id": "029d4970-1f7d-402d-873d-5ca59c93cd0b",
      "date": "2026-12-29",
      "action": "The plan of #677 gave Task 1 a fixed list of the places that change a color in hover, and gave V5 an oracle over each class with a hover color in the page source. The two lists were not compared before the build.",
      "expected": "Each hit of the V5 search on the base of the plan has a task step that changes it, or a recorded reason.",
      "observed": "V5 failed on engine/board/page/board/card.tsx:245 (hover:decoration-border-strong) after the final review. The class was on the plan base 87e22863 already, from #666. The fix task verify-1 (91c3bee1) removed the hover modifier.",
      "source": {
        "kind": "tool-output",
        "excerpt": "V5 search on 70c526b5: board/card.tsx:245: className=\"align-top tracking-[inherit] hover:decoration-border-strong\". git grep at 87e22863 gives the same line. Task 1, Step 6 of the plan lists 12 places and not this one.",
        "reference": "ddinkov10/celetis#677 runtime report"
      },
      "inference": "Inferred: the site list came from the needs of the report, and nobody ran the V5 search on the base. Alternative: the author saw the class and judged it outside the need, because its line shows only in hover, but no record says so.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "87e22863",
      "lesson": {
        "name": "match-each-verify-oracle-to-a-producing-task-step",
        "revision": "70c526b5276e376031a7ee84225a3d8acb512010",
        "digest": "0ef44fa9aafda6777e8f3e06baa813f108fbea6f91cb1ab527db137c0701b719"
      }
    },
    {
      "id": "b7c4f40d-8520-42f4-aacd-c4182711472f",
      "date": "2026-11-05",
      "action": "The implement coordinator of #270 ran the pre-flight scan of the plan and recorded every task 'consistent'. Task 2 Step 7 gave a scroll-margin only to the group row; V6 required 'each focused row and card partly visible between the bottom of .top and the top of .statusbar'.",
      "expected": "The pre-flight scan finds each Verify oracle element that no task step produces, and rules on it before the build.",
      "observed": "V6 failed after the final review: at 375x812 the k path left 8 child cards fully behind .top (4 at 1200x650); the base build had the same fault. Fix task verify-1 (1ab9379) gave .card the row scroll margin.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Verify report: 'k path: 8 child cards (k-241,242,255,256,260,261,265,266) end fully behind .top. Same on no-epics board and on base build'. Ledger pre-flight table: 'T2 self | ... | consistent'.",
        "reference": "ddinkov10/celetis#270 runtime report"
      },
      "inference": "Inferred: the pre-flight scan compared tasks with each other and with Global Constraints, but not each Verify oracle with the task steps that produce its behavior. The plan's acceptance table mapped the row rule to Task 2 and V6 without noting that V6 also covers pre-existing cards. Alternative: the oracle was meant for rows only and the card clause was an overreach.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "6e084fe"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "1d333810-0062-4b14-8ddb-5bee8cd77c00",
      "requestDigest": "c64ae3722d3910d82032bcf3fcc7c02a217d26cf8d520b364695880428f3d2a0",
      "date": "2026-11-05",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #270; claude child opus/high\n\nApprove under the reviewer rules. The incident is observed: the Verify report names 8 child cards behind .top on the k path, and fix commit 1ab9379 moves the scroll margin into one rule for .card and .epic-row in engine/board/board.css. The rule adds a check to the pre-flight scan; it widens no permission, weakens no check or gate, and contradicts no skill or principle: the upstream pre-flight scan compares tasks with each other, and the acceptance coverage procedure of the plugin celetis maps criteria at plan time. No active or historical lesson states this rule. The text keeps the inferred cause and its alternative apart from the facts and states applicability, action, and check.",
      "related": [
        "match-each-verify-oracle-to-a-producing-task-step"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A pre-flight table row per Verify scenario that maps each oracle element to its producing task step; it needs separate authorization."
      }
    },
    {
      "id": "9c0c309e-635f-42e7-969f-385f8e83fcce",
      "requestDigest": "752e2bda3b77aca9668435daf346afe40e429e67d3a05762d721a36038b5843a",
      "date": "2026-12-29",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #677; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed evidence: this review read V5 and Task 1, Step 6 in the local plan of #677, the line hover:decoration-border-strong at 87e22863 in engine/board/page/board/card.tsx:245, and the fix 91c3bee1. The active lesson already asks for a producing task step for each oracle element, also a pre-existing one. The proposal names that lesson and adds one act: run a search oracle on the base, already in the plan session. The survivor keeps one rule with that act and with the plan session in its applicability, both incidents, both sources, and the prior review. Correction of the proposal: the rule maps only the hits that the oracle does not accept, because a hit that has its transition or its reason already needs no task step. The related lesson compare-each-absence-oracle-with-the-text-that-the-tasks-write covers text that the tasks write, not text on the base, so it stays separate. The cause stays an inference with its alternative. Attributed addendum to the follow-up of the first review: a proposed check needs no separate authorization by the current lesson format. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "run-each-search-oracle-of-a-plan-on-its-base",
        "match-each-verify-oracle-to-a-producing-task-step"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A check of `dispatch next` in engine/lib/handoff/handoff.ts: it refuses the first task of a plan with exit 3 while the pre-flight table of progress.md has no row for a Verify scenario of the plan. It rejects the scan of #270, whose table compared the tasks and not the scenarios. It does not judge if a row is right. The incident of #677 is left out: its oracle is prose, so to find the hits of its search and to map them to steps needs judgment, and no check in code can reject that mistake.",
        "incidents": [
          "b7c4f40d-8520-42f4-aacd-c4182711472f"
        ]
      }
    }
  ]
}
---
# Match each Verify oracle element to a task step that produces it, and run each search oracle on the base

## What happened

The #270 plan's V6 required each focused row and card on the j/k path to stay clear of the sticky header. Task 2 gave only the group row a scroll margin. The pre-flight scan of implement recorded each task as consistent. V6 failed after the final review on pre-existing cards, and a verify-1 fix task added the margin to cards.

In #677, V5 required that each class with a hover color in the page source has a transition, a guard for a disabled state, or a reason in `DESIGN.md`. Task 1, Step 6 of the plan named 12 places that get a fade. The class `hover:decoration-border-strong` of `engine/board/page/board/card.tsx:245` was on the plan base 87e22863 and in no task step. V5 failed on it after the final review. The fix task verify-1 (91c3bee1) removed the hover modifier.

## Root cause

Inferred: the pre-flight scan checks task pairs and Global Constraints, not Verify oracles against task steps. Uncertain whether the plan meant the card clause.

In #677, inferred: the list of places came from the needs of the issue, and nobody ran the search of V5 on the base. Alternative: the author saw the class and judged it outside the need, because its line shows only in hover. No record says so.

## Fix

Proposed prevention, not proven enforcement: in the pre-flight scan, list each Verify oracle line and the task step that produces each element it names. An element with no producing step gets a ruling before Task 1: add it to a task, or record that the oracle excludes it. When a search of the source decides the oracle, run that search on the base while the plan is written, and give each hit a task step or a recorded reason.

Proposed check, not enforced: `dispatch next` refuses the first task while the pre-flight table has no row for a Verify scenario of the plan. It rejects a scan that skips the scenarios, as in #270. It does not judge if a row is right, and it does not find a hit of a search that the oracle gives in prose, as in #677. Judgment maps behaviors and hits to steps, so that part stays text.

## Rule

Applies when a plan session writes a Verify oracle that a search of the source decides ("each class", "each caller", "no file"), or when an implement session runs the pre-flight scan of a plan with Verify scenarios. Action: in the plan session, run the search on the base of the plan, and map each hit that the oracle does not accept to the task step that changes it or to a recorded reason. In the pre-flight scan, name for each oracle line the task step that produces each element it checks, including pre-existing elements it covers, and run a search that the plan did not run. Check: the plan or the pre-flight table names each such hit of the base run with its step or its reason; the pre-flight table has a row per Verify scenario, and each element has a producing step or a recorded ruling.

## Related lessons

[[compare-each-absence-oracle-with-the-text-that-the-tasks-write]]
