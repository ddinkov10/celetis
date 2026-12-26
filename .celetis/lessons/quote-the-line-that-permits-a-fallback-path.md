---
{
  "schema": 1,
  "name": "quote-the-line-that-permits-a-fallback-path",
  "description": "A design document task of #546 took the hand-written path with a cause that the module text answers, and the report quoted no condition that permits that path",
  "tags": [
    "process"
  ],
  "date": "2026-12-26",
  "status": "active",
  "source": "The build of #546, task 10, review 2",
  "incidents": [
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
  "recurrences": 0,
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
    }
  ]
}
---
# Quote the line that permits a fallback path

## What happened

In #546, the design document task did not run the scan that its module orders, and it edited `DESIGN.md` by hand. Its report named an open question about the North Star as the cause. `design/document.md` permits the hand-written path when `document` stops for an answer that its list does not give. The list gives this answer in its item on Step 3: "keep the language of the existing `DESIGN.md`". The second task review refused the cause and ordered the scan.

The coordinator had first accepted the hand-written path. It withdrew that ruling after the review. It then dropped the scan by a new ruling, because a scan rewrites sections that #546 does not change. The hand-written document stayed.

## Root cause

Inference, not proven: the implementer stopped at "Ask the maintainer no question of `document`", and missed the item on Step 3. Alternative: it read that item and did not see that it answers the question. The evidence does not separate the two.

## Fix

Proposed, not enforced: the report of a fallback path quotes the condition of the module that permits it. The rule stays text, because whether a condition holds needs a reader.

## Rule

Applies when a task leaves the normal path of a procedure for a fallback path that the procedure names. Action: before the fallback, read the whole section, and compare the obstacle with each item of it. Take the fallback only when its condition holds. Quote in the report the obstacle and the line that states the condition. Check: the quoted line is in the procedure, and no other line of the section answers the obstacle.

## Related lessons

[[take-a-fallback-whole-when-a-generator-did-not-run]]
