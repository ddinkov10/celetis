---
{
  "schema": 1,
  "name": "quote-the-line-that-permits-a-fallback-path",
  "description": "Design document tasks of #546 and #576 took the hand-written path with a cause that the module does not permit, and the sheet of the #576 task held no lesson rule",
  "tags": [
    "process",
    "recurring"
  ],
  "date": "2026-12-26",
  "status": "active",
  "source": "The implement session of #576 on Claude Code, Task 6 (the design document), 2026-12-27\n\nThe build of #546, task 10, review 2",
  "incidents": [
    {
      "id": "576-task6-handwritten-path",
      "date": "2026-12-27",
      "action": "The implementer of Task 6 of #576 skipped the scan mode of document and took the hand-written path, commit 4179d41e.",
      "expected": "design/document.md permits the hand-written path only on desktop and terminal, when the skill or document is missing, or when document stops for an answer that the list does not give. The lane changed the component Card and impeccable was present, so document runs in scan mode with the choice merge.",
      "observed": "The report gave as cause that the lane adds no token and that a scan would regenerate the whole file. A ruling of the coordinator ordered the scan, and the second run found nothing to change.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Design document: hand-written: the lane diff adds no token [...] and a scan-mode run of impeccable document would regenerate all of DESIGN.md (63 KB) and ask a question that the Celetis rule answers as merge",
        "reference": "issue #576, Task 6, first report"
      },
      "inference": "Inferred: the task of the plan had no lesson rules, so the active rule on fallback paths did not reach the implementer. Alternative: the implementer judged the scan as too large for a small change and would do so with the rule too.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "90fb2790",
      "brief": "The lesson rules: None. The changed lessons: None. (task-6-implementer.md of the build of #576)",
      "lesson": {
        "name": "quote-the-line-that-permits-a-fallback-path",
        "revision": "17847f3ddbc1c6790ef080f348233641c07f0491",
        "digest": "8a39be0c58379768629cc5ae18deaf6495549073d4f14dcbbbf09b3cbcaa9ec3"
      }
    },
    {
      "id": "2981ff86-aa07-4412-9f77-cc4cf9cf9b81",
      "date": "2026-12-26",
      "action": "The implementer skipped the scan of document and edited DESIGN.md by hand.",
      "expected": "The scan runs in merge mode, and Step 3 keeps the language of the existing DESIGN.md.",
      "observed": "The report named an open question about the North Star. The module answers it: keep the language of the existing DESIGN.md.",
      "source": {
        "kind": "tool-output",
        "excerpt": "design/document.md: \"Outside it, keep the language of the existing DESIGN.md\"",
        "reference": "issue #546, task 10, review 2"
      },
      "inference": "Inferred: the implementer read \"ask no question\" and missed the bullet on Step 3.",
      "diagnosis": [
        "unknown"
      ]
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "b3e8441a-77af-44d8-80b2-c1d9ec142f93",
      "requestDigest": "ac5121bfbbfa34b7145edc93e98d5b84d5e89c8fa27b19d3a4f50b9ff2aeffd4",
      "date": "2026-12-26",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #615; claude child opus/high\n\nEdit (reviewer rule: approve a proposal after a correction of its text). The proposal has observed evidence. This review read finding 2 of task-10-findings-2.md and the rulings of progress.md in the build folder of #546, and design/document.md, \"The design document after the build\". The review of #546 refused the stated cause, because the module answers the question in its item on Step 3. The edit gives the text of the module that permits the fallback. It corrects \"two bullets below\" to the item on Step 3. It adds the later rulings of the coordinator, which kept the hand-written document for another reason. It adds an alternative to the inferred cause, and it makes the rule require that the condition holds, not only that a line is quoted. No active lesson states this rule: take-a-fallback-whole-when-a-generator-did-not-run says how to complete a fallback, not when one is permitted. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "quote-the-line-that-permits-a-fallback-path"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is part of this decision: whether the condition of a fallback holds needs a reader of the procedure."
      }
    },
    {
      "id": "b6433d2b-2ee7-47d9-b222-275c315927bd",
      "requestDigest": "9c853158c25b422f964d0087817d775a840ef2366c8fa828281507f46789e271",
      "date": "2026-12-27",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #513; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The incident of #576 is the mistake that the active lesson names: a design document task took the hand-written path with a cause that the module does not permit. The proposed rule only orders a plan to carry that lesson, so a second active lesson would only point to the first. The survivor states it as part of its applicability, which is where a plan selects a lesson, and it agrees with task-lessons.md, \"Authoring\" (include every applicable lesson). This review read the plan of #576, the sheet, the second report, and progress.md of its build folder, commit 4179d41e, and design/document.md. The plan holds no lesson section for Task 6, the sheet says \"None.\", and the ruling orders the scan. The first report was overwritten, so the retained excerpt is the evidence for its text. Attributed correction: the diagnosis not-retrieved holds for the implementer; no evidence shows whether the plan session read the rule. The structural follow-up of the proposal is replaced: an engine check that names a lesson of one project does not fit the other product projects, and it does not reject the unpermitted cause itself. The follow-up is decided again because the mistake recurs. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "carry-the-fallback-lesson-into-each-design-document-task",
        "quote-the-line-that-permits-a-fallback-path"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A check in the engine, in engine/lib/handoff, at the `dispatch next` that prepares the reviewer of the design document task: refuse a task report whose line `Design document: hand-written: <the cause>` quotes no condition of \"The hand-written path\" of design/document.md. By the retained evidence, neither recorded report quoted such a condition. The check does not cover whether the quoted condition holds, which needs a reader, and it does not cover the fallback paths of other procedures.",
        "owner": "the maintainer of the plugin celetis"
      }
    }
  ]
}
---
# Quote the line that permits a fallback path

## What happened

In #546, the design document task did not run the scan that its module orders, and it edited `DESIGN.md` by hand. Its report named an open question about the North Star as the cause. `design/document.md` permits the hand-written path when `document` stops for an answer that its list does not give. The list gives this answer in its item on Step 3: "keep the language of the existing `DESIGN.md`". The second task review refused the cause and ordered the scan.

The coordinator had first accepted the hand-written path. It withdrew that ruling after the review. It then dropped the scan by a new ruling, because a scan rewrites sections that #546 does not change. The hand-written document stayed.

In #576, the design document task again took the hand-written path (4179d41e). Its first report gave two causes: the lane adds no token, and a scan writes all of `DESIGN.md` again. Neither is a condition of `design/document.md`: the lane changed the component Card, and `impeccable` was present. The coordinator ordered the scan. The second run reported no change from the merge.

This lesson was active at the revision that the plan of #576 read. The plan gave the task no lesson section, so its sheet held "None." under the lesson rules.

## Root cause

Inference, not proven: the implementer stopped at "Ask the maintainer no question of `document`", and missed the item on Step 3. Alternative: it read that item and did not see that it answers the question. The evidence does not separate the two.

For #576, observed: the rule did not reach the implementer, because the plan did not select it. Not checked: whether the plan session read the rule and judged that it does not apply. Inference: the old rule named only a task that already leaves the normal path, so it did not look applicable to a plan. Alternative: the implementer judged the scan as too large for a small change, and would do so with the rule too.

## Fix

Proposed, not enforced: the report of a fallback path quotes the condition of the module that permits it. Whether a condition holds needs a reader, so that part of the rule stays text.

Proposed after #576, not enforced: a check in the engine refuses a report of the design document task whose line `Design document: hand-written: <the cause>` quotes no condition of the module.

## Rule

Applies when a task leaves the normal path of a procedure for a fallback path that the procedure names. Applies also when a plan gives a task such a procedure, for example the design document task. Action of the plan: put this lesson in the lesson rules of that task. Action of the task: before the fallback, read the whole section, and compare the obstacle with each item of it. Take the fallback only when its condition holds. The cost of the normal path, for example a whole rewrite for a small change, is no condition unless the procedure says so. Quote in the report the obstacle and the line that states the condition. Check: the sheet of the task holds this rule; the quoted line is in the procedure, and no other line of the section answers the obstacle.

## Related lessons

[[take-a-fallback-whole-when-a-generator-did-not-run]] [[name-each-plan-lesson-by-its-path-or-the-sheet-holds-none]]
