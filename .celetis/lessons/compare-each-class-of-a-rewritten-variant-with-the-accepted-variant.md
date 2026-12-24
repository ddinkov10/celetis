---
{
  "schema": 1,
  "name": "compare-each-class-of-a-rewritten-variant-with-the-accepted-variant",
  "description": "A production row lost the lead alignment of the accepted variant for one of its two sizes, and only the comparison of the build with the pick found it",
  "tags": [
    "ui",
    "process",
    "false-negative"
  ],
  "date": "2026-12-24",
  "status": "active",
  "source": "The verify session of #545 on Claude Code, scenario V3, 2026-12-24",
  "incidents": [
    {
      "id": "7e299593-cb5d-4f1d-b445-26775e5f56d9",
      "date": "2026-12-24",
      "action": "The child of Task 1 of #545 wrote the accepted row again as IssueRow in engine/board/page/board/row.tsx (36be2533) with items-start in the base class of the row for both sizes.",
      "expected": "The compact row centers its lead on the height of the row from 720px up, as the accepted variant does (look.tsx line 106 at c9e20f73).",
      "observed": "The lead of a compact row stood 20px from the top of a 59px row, and 30px in the variant. The task reviews, the design review, and the final review did not report it. V3 of Verify found it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "look.tsx:106: size === 'line' ? 'items-center py-[9px] phone:items-start phone:py-3' : 'items-start py-[14px]'. row.tsx at 36be2533: 'flex items-start gap-3 ...'. Measured at 1366px, center of the lead from the top of the row: pick 30, build 20.",
        "reference": "https://github.com/ddinkov10/celetis/issues/545 (commits 36be2533 and 2db29550)"
      },
      "inference": "Inferred, not proven: the child moved the shared classes of the two sizes into one base class and kept the alignment of the large size. Alternative: the child took the alignment as a detail that the spec does not name.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "36be2533"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "4185b8a0-d199-4fcb-ad56-e58ef9157338",
      "requestDigest": "90120f13ab6a31810bdb9c96cf32c1034dc450afd3d97ed088b37ffb56329223",
      "date": "2026-12-24",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #545; claude child opus/high\n\nEdit (reviewer rule: approve a proposal after a correction of its text). The evidence is observed: this review read line 106 of look.tsx at c9e20f73, the items-start base class of row.tsx at 36be2533, and the correction 2db29550; it did not measure the rows again. The proposed rule accepted only a spec sentence as the source of a difference. That contradicts \"The build beside the pick\" of references/procedures/ui/captures.md of the plugin celetis, which says that a difference of production rules (real copy, tokens, or error handling) is no FAIL. The edited rule accepts the spec or a rule of production code as the source, and the check uses the same exception. No live or historical lesson holds the incident or states this rule: measure-a-new-size-rule-at-the-phone-width covers a size or layout edit against the phone rules, and assert-the-value-that-a-check-name-claims covers a claimed value. The rule adds a check before the report and replaces no Verify scenario. It widens no permission, weakens no check, and adds no network or credential act. The cause stays an inference with its alternative.",
      "related": [
        "compare-each-class-of-a-rewritten-variant-with-the-accepted-variant"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The production code can reach the same layout with other classes, so the comparison needs judgment and the rule stays text."
      }
    }
  ]
}
---
# Compare each class of a rewritten variant with the accepted variant

## What happened

The maintainer accepted a prototype variant with two row sizes. In the large row, the lead stands on the first line of the title. In the compact row, it is centered on the row above the phone width. Task 1 of #545 wrote the row again as production code with one alignment for both sizes. The reviews of the build did not report the difference. The Verify scenario that puts the build beside the pick found it, and commit 2db29550 fixed it.

## Root cause

Inference: the child moved the classes of the two sizes into one base class and kept the alignment of one size. Alternative: the child saw the alignment and took it as a detail outside the spec. The evidence does not separate the two.

## Fix

Proposed prevention (text): the task that writes an accepted variant again lists the layout classes of each size and each breakpoint of the variant, with the place of each one in the new code. A structural check is not suitable, because the production code can reach the same layout with other classes, and only a person or a measurement can judge it.

## Detection signature

Two elements of the build and the pick have the same row height and a different offset of one child.

## Rule

Applies when a task writes an accepted prototype variant again as production code, and the variant has more than one size, state, or breakpoint. Action: before the report, list each layout class of the variant (alignment, direction, wrap, padding, gap) for each size and breakpoint, and pair it with the new code. For each pair that differs, name the spec sentence or the rule of production code (for example a design token) that asks for the difference, or correct the code. Check: the report holds the list, and a measurement of one row of each size, in the build and in the variant, gives the same offset of the lead and of the acts, except for each difference that the list names with its source.

## Related lessons

[[assert-the-value-that-a-check-name-claims]]
