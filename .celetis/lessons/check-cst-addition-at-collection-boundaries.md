---
{
  "schema": 1,
  "name": "check-cst-addition-at-collection-boundaries",
  "description": "Required YAML additions failed at a trailing comma and after nested content without a final newline, and a hunk that moved comments above a key wrote invalid YAML in a flow mapping",
  "tags": [
    "config",
    "test",
    "false-negative",
    "process"
  ],
  "date": "2026-11-05",
  "status": "active",
  "source": "The implement session of #616 on Claude Code, Task 2 review, 2026-12-26\n\nTask 2 review and coordinator reproduction of ddinkov10/celetis#46",
  "incidents": [
    {
      "id": "439329c1-3f10-476c-b600-412dcd01225a",
      "date": "2026-12-26",
      "action": "The plan hunk for editConfig, shipped in 3b213ee4, put the comments of a replaced list in front of its key with no check of the white space before them",
      "expected": "Valid YAML that keeps the comment",
      "observed": "The input \"agents: {order: [claude, # m\\n  codex]}\" gave \"agents: {# m\\n  order: [codex, claude]}\", which does not parse",
      "source": {
        "kind": "tool-output",
        "excerpt": "Comments must be separated from other tokens by white space characters at line 1, column 10",
        "reference": "#616, Task 2 review 1; fixed in fcb8e349"
      },
      "inference": "The tests of the plan had no comment inside a flow mapping. The active lesson check-cst-addition-at-collection-boundaries names an added mapping item, not a moved comment. Not certain that it would have caught the case.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "3b213ee4"
    },
    {
      "id": "celetis-46-cst-add-boundaries",
      "date": "2026-11-05",
      "action": "Task 2 added required YAML keys by appending CST items while handling a trailing separator and final newline only for some token shapes.",
      "expected": "Setup adds required suite to valid current YAML while retaining unrelated tokens and parsed custom values.",
      "observed": "A flow map with a trailing comma, a final nested plain scalar without a final newline, and a final nested literal scalar without a final newline all passed readConfig first, then setup write refused the required addition before writes.",
      "source": {
        "kind": "tool-output",
        "excerpt": "On bd69ed0, `{ landing: pr, } # product\\n` failed with `Unexpected , in flow map`; final nested plain content failed with `Nested mappings are not allowed in compact mappings`; final nested `|-` content failed with `suite: required field`. All calls used setup write --hosts codex --landing merge --suite verify.ts. Initial readConfig succeeded and no-write snapshots matched.",
        "reference": "#46 Task 2 review I1/I2 and coordinator run /private/tmp/celetis46-review2-EDflCE/review-1793894175720-claude-{1,2,3}-yaml-add-edge"
      },
      "inference": "The review identifies separate separator and final-nested-token handling defects in the insertion helper. Why the initial checks covered trailing-comma removal and simple addition but omitted these insertion combinations is uncertain. The findings remain separate repairs.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "bd69ed04f499000ddf7d2dabf4631fab7f0f0470"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "840bc471-84f8-404f-b9cf-d58154004a36",
      "requestDigest": "c0b6dcc0373d073efc957debac6b4b74524afcee39759df932895f83933e8465",
      "date": "2026-11-05",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #46; codex child host default/high\n\nApprove under the reviewer rules: the retained coordinator reproduction establishes valid YAML inputs that required insertion failed to update, while the no-write snapshots establish safe refusal. The rule gives applicability, operation-specific boundary cases, and a public success and preservation check. It agrees with boundary discipline and behavioral verification and differs from the active reversible-byte lesson by checking insertion boundaries. No tracked test or proven enforcement is claimed.",
      "related": [
        "check-cst-addition-at-collection-boundaries"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The check depends on the affected operation. No structural follow-up is required by this review."
      }
    },
    {
      "id": "9a94d650-8be6-4aab-99b2-47535dc3785a",
      "requestDigest": "e8eda23f289af27e1484fc25825e7c7cb5001b3dd2db148857ce1ceacf8e5066",
      "date": "2026-12-26",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #546; claude child opus/high\n\nMerge under the reviewer rule for a proposal that states the same rule as an active lesson: both rules require a check of a CST edit in each parent and boundary shape, with a parse of the output, and the proposal itself asks to extend check-cst-addition-at-collection-boundaries. The incident is observed tool output (the parser error of the moved comment in a flow mapping), and commits 3b213ee4 and fcb8e349 agree with it. The survivor keeps both incidents and the prior review, and widens the applicability from an added mapping item to an inserted or moved token. The cause stays labeled as inference.",
      "related": [
        "parse-the-output-of-a-cst-edit-that-moves-comments-in-each-parent-shape",
        "check-cst-addition-at-collection-boundaries"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A table test of the boundary shapes in engine/lib/config/edit.test.ts needs its own authorization and an owner; this review changes lesson data only."
      }
    }
  ]
}
---
# Check a CST insertion or move at collection boundaries

## What happened

The Task 2 review of #46 found two separate required-key insertion defects in the YAML CST editor. A valid trailing-comma flow map received a second separator. A valid block mapping with final nested content and no final newline received an unsafe appended key. Both plain and literal nested values were checked separately. The coordinator reproduced every refusal on the reviewed source. Preflight validation prevented project or label writes, but setup could not perform the required refresh.

In #616, setup replaced a list in `.celetis.yaml` and moved the comments of the list above its key. In a flow mapping, the comment followed the opening brace with no space, and the result did not parse.

## Root cause

In #46, the observed code and output establish separate separator and final-token handling gaps. The cause of the missing insertion combinations in the initial verification is uncertain. Passing replacement or removal checks for a syntax shape did not exercise addition at that shape's boundary.

In #616, inferred: the tests of the plan covered block parents and one-line lists only. The rule of this lesson then named an added mapping item, not a moved comment. It is not certain that the rule would have caught the case.

## Fix

Proposed prevention: pair each supported collection boundary with each insertion or move operation, and compare unrelated bytes, kept comments, and parsed values after a successful command. The supported syntax and the permitted edit authority vary by parser and task, so the rule stays a scoped text rule. For the YAML editor of this repository, a table test in `engine/lib/config/edit.test.ts` can hold the shapes. That table is a proposal, not a proven structural enforcement.

## Rule

Applies when a CST editor adds a mapping item, or inserts or moves a token (a comment, a space, a new line). Action: check the operation in each supported boundary shape: a block parent and a flow parent, the item first and after a comma, an existing trailing separator, and final nested content without a final newline. Establish that each input is valid first. Check: the public operation succeeds, its output parses, and it preserves unrelated bytes, parsed values, and the comments that it must keep. Replacement or removal evidence does not prove insertion.

## Related lessons

[[keep-byte-preserving-transformations-reversible]]
